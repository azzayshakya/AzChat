const crypto = require("crypto");
const { readDB, writeDB } = require("../models/db");
const {
  OLLAMA_URL,
  CURATED_MODELS,
  SYSTEM_PROMPTS,
} = require("../config/aiConfig");

// Helper: Check if Ollama is running & which models are installed locally
async function getInstalledOllamaModels() {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`);
    if (!res.ok) return { online: false, installed: [] };
    const data = await res.json();
    const installed = (data.models || []).map((m) => m.name);
    return { online: true, installed };
  } catch {
    return { online: false, installed: [] };
  }
}

function isModelInstalled(installedList, targetModel) {
  return installedList.some(
    (name) => name === targetModel || name.startsWith(`${targetModel}:`),
  );
}

// ─── GET /api/ai/models ───────────────────────────────────────────────────────
async function getAIModels(req, res) {
  const { online, installed } = await getInstalledOllamaModels();

  const models = CURATED_MODELS.map((m) => ({
    ...m,
    available: online && isModelInstalled(installed, m.id),
  }));

  return res.json({
    ollamaOnline: online,
    data: models,
  });
}

// ─── POST /api/ai/models/check ────────────────────────────────────────────────
async function checkModelAvailability(req, res) {
  const { model } = req.body;
  if (!model) {
    return res
      .status(400)
      .json({ available: false, error: "Model is required" });
  }

  const { online, installed } = await getInstalledOllamaModels();
  const available = online && isModelInstalled(installed, model);

  if (!available) {
    return res.status(400).json({
      available: false,
      error: "Model is not available for response. Please use another model.",
    });
  }

  return res.json({ available: true });
}

// ─── GET /api/ai/sessions (Current user's history only) ──────────────────────
function getAISessions(req, res) {
  const currentUserId = req.user.userId;
  const db = readDB();

  const sessions = db.aiSessions
    .filter((s) => s.userId === currentUserId)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  return res.json({ data: sessions });
}

// ─── GET /api/ai/sessions/:sessionId/messages ────────────────────────────────
function getAISessionMessages(req, res) {
  const currentUserId = req.user.userId;
  const { sessionId } = req.params;
  const db = readDB();

  const session = db.aiSessions.find(
    (s) => s.id === sessionId && s.userId === currentUserId,
  );
  if (!session) {
    return res.status(404).json({ error: "AI session not found" });
  }

  const messages = db.aiMessages
    .filter((m) => m.sessionId === sessionId && m.userId === currentUserId)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  return res.json({ data: messages });
}

// ─── DELETE /api/ai/sessions/:sessionId ───────────────────────────────────────
function deleteAISession(req, res) {
  const currentUserId = req.user.userId;
  const { sessionId } = req.params;
  const db = readDB();

  const sessionIndex = db.aiSessions.findIndex(
    (s) => s.id === sessionId && s.userId === currentUserId,
  );
  if (sessionIndex === -1) {
    return res.status(404).json({ error: "AI session not found" });
  }

  db.aiSessions.splice(sessionIndex, 1);
  db.aiMessages = db.aiMessages.filter((m) => m.sessionId !== sessionId);
  writeDB(db);

  return res.json({ ok: true, sessionId });
}

// ─── POST /api/ai/chat (Validate -> Save User Msg -> Stream -> Save AI Msg) ──
async function streamAIChat(req, res) {
  const currentUserId = req.user.userId;
  const { sessionId, prompt, mode = "assistant", model } = req.body;

  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: "Prompt is required" });
  }
  if (!model) {
    return res.status(400).json({ error: "Model is required" });
  }

  // 1. Verify selected model is actually available on Ollama
  const { online, installed } = await getInstalledOllamaModels();
  if (!online || !isModelInstalled(installed, model)) {
    return res.status(400).json({
      error: "Model is not available for response. Please use another model.",
    });
  }

  const db = readDB();
  const now = new Date().toISOString();

  // 2. Find existing user session or create a new one
  let session = sessionId
    ? db.aiSessions.find(
        (s) => s.id === sessionId && s.userId === currentUserId,
      )
    : null;

  if (!session) {
    session = {
      id: crypto.randomUUID(),
      userId: currentUserId,
      title:
        prompt.trim().slice(0, 35) + (prompt.trim().length > 35 ? "..." : ""),
      mode,
      model,
      createdAt: now,
      updatedAt: now,
    };
    db.aiSessions.push(session);
  } else {
    session.updatedAt = now;
    session.model = model;
  }

  // 3. Save user prompt to DB
  const userMessage = {
    id: crypto.randomUUID(),
    sessionId: session.id,
    userId: currentUserId,
    role: "user",
    content: prompt.trim(),
    createdAt: now,
  };
  db.aiMessages.push(userMessage);
  writeDB(db);

  // 4. Build recent conversation context (last 12 messages)
  const history = db.aiMessages
    .filter((m) => m.sessionId === session.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(-12)
    .map((m) => ({
      role: m.role,
      content: m.content,
    }));

  // 5. Prepare NDJSON streaming headers
  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  // Send session metadata first so frontend knows the sessionId immediately
  res.write(`${JSON.stringify({ type: "meta", session })}\n`);

  const abortController = new AbortController();
  req.on("close", () => abortController.abort());

  let fullAssistantReply = "";

  try {
    const ollamaRes = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: abortController.signal,
      body: JSON.stringify({
        model,
        stream: true,
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS.assistant,
          },
          ...history,
        ],
      }),
    });

    if (!ollamaRes.ok) {
      throw new Error("Ollama inference request failed");
    }

    const reader = ollamaRes.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split("\n").filter(Boolean);

      for (const line of lines) {
        try {
          const parsed = JSON.parse(line);
          if (parsed.message?.content) {
            fullAssistantReply += parsed.message.content;
            res.write(
              `${JSON.stringify({ type: "chunk", content: parsed.message.content })}\n`,
            );
          }
        } catch {
          // Ignore incomplete JSON line fragments
        }
      }
    }
  } catch (err) {
    if (err.name !== "AbortError") {
      console.error("[streamAIChat]", err.message);
      res.write(
        `${JSON.stringify({ type: "error", error: "Failed to generate response from Ollama" })}\n`,
      );
    }
  } finally {
    // 6. Save completed (or partially stopped) AI response to DB
    if (fullAssistantReply.trim()) {
      const latestDb = readDB();
      const aiMessage = {
        id: crypto.randomUUID(),
        sessionId: session.id,
        userId: currentUserId,
        role: "assistant",
        content: fullAssistantReply,
        model,
        createdAt: new Date().toISOString(),
      };
      latestDb.aiMessages.push(aiMessage);

      const sIdx = latestDb.aiSessions.findIndex((s) => s.id === session.id);
      if (sIdx !== -1) {
        latestDb.aiSessions[sIdx].updatedAt = aiMessage.createdAt;
      }

      writeDB(latestDb);
      res.write(`${JSON.stringify({ type: "done", message: aiMessage })}\n`);
    }
    res.end();
  }
}

module.exports = {
  getAIModels,
  checkModelAvailability,
  getAISessions,
  getAISessionMessages,
  deleteAISession,
  streamAIChat,
};
