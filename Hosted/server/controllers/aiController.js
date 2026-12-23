const crypto = require("crypto");
const path = require("path");
const pdfParseModule = require("pdf-parse");
const mammoth = require("mammoth");
const XLSX = require("xlsx");
const { readDB, writeDB } = require("../models/db");
const {
  OLLAMA_URL,
  CURATED_MODELS,
  SYSTEM_PROMPTS,
} = require("../config/aiConfig");
const {
  validateFile,
  saveFileToDisk,
  deleteFileFromDisk,
  getFileCategory,
} = require("../utils/fileUtils");

const pdfParse =
  typeof pdfParseModule === "function"
    ? pdfParseModule
    : typeof pdfParseModule.default === "function"
      ? pdfParseModule.default
      : null;
const { PDFParse } = pdfParseModule;

const MAX_EXTRACTED_CHARS = 30000;
const MAX_HISTORY_MESSAGES = 12;

const ALLOWED_AI_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".csv",
  ".png",
  ".jpg",
  ".jpeg",
]);

const ALLOWED_AI_MIMETYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "application/csv",
  "image/png",
  "image/jpeg",
  "image/jpg",
]);

const VISION_MODEL_PREFIXES = [
  "gemma4",
  "llava",
  "bakllava",
  "moondream",
  "minicpm-v",
];

// ─── File & Model Validation Helpers ──────────────────────────────────────────

function isSupportedAIFile(file) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mime = (file.mimetype || "").toLowerCase();
  return ALLOWED_AI_EXTENSIONS.has(ext) || ALLOWED_AI_MIMETYPES.has(mime);
}

function isVisionModel(modelId = "") {
  const normalized = modelId.toLowerCase();
  return VISION_MODEL_PREFIXES.some((prefix) => normalized.includes(prefix));
}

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

// ─── File Parsing Helpers ─────────────────────────────────────────────────────

async function parsePdfBuffer(buffer) {
  if (pdfParse) {
    const pdfData = await pdfParse(buffer);
    return (pdfData.text || "").trim();
  }
  if (PDFParse) {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return (result.text || "").trim();
    } finally {
      await parser.destroy().catch(() => {});
    }
  }
  throw new Error("pdf-parse export not recognized");
}

async function extractTextFromBuffer(file) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mime = (file.mimetype || "").toLowerCase();

  if (ext === ".pdf" || mime === "application/pdf") {
    return parsePdfBuffer(file.buffer);
  }

  if (
    ext === ".docx" ||
    mime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return (result.value || "").trim();
  }

  if (ext === ".doc" || mime === "application/msword") {
    return file.buffer
      .toString("latin1")
      .replace(/[^\x20-\x7E\r\n\t]/g, " ")
      .replace(/\s{3,}/g, "\n")
      .trim();
  }

  if (
    [".xls", ".xlsx", ".csv"].includes(ext) ||
    [
      "text/csv",
      "application/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ].includes(mime)
  ) {
    const workbook = XLSX.read(file.buffer, { type: "buffer" });
    return workbook.SheetNames.map((sheetName) => {
      const csv = XLSX.utils.sheet_to_csv(workbook.Sheets[sheetName]);
      return `Sheet [${sheetName}]:\n${csv.trim()}`;
    })
      .join("\n\n")
      .trim();
  }

  return "";
}

async function processUploadedFiles(uploadedFiles) {
  const attachments = [];
  const imageBase64List = [];
  const extractedFileSections = [];

  for (const file of uploadedFiles) {
    const category = getFileCategory(file.mimetype, file.originalname);

    if (category === "image" && file.buffer) {
      imageBase64List.push(file.buffer.toString("base64"));
    } else if (file.buffer) {
      const extractedText = await extractTextFromBuffer(file);
      if (extractedText) {
        extractedFileSections.push(
          `--- File: ${file.originalname} ---\n${extractedText.slice(0, MAX_EXTRACTED_CHARS)}`,
        );
      } else {
        extractedFileSections.push(
          `[File ${file.originalname} contained no extractable text]`,
        );
      }
    }

    const saved = await saveFileToDisk(file);
    attachments.push({
      name: file.originalname,
      type: saved.mimetype,
      category,
      size: saved.size,
      url: saved.url,
    });
  }

  return { attachments, imageBase64List, extractedFileSections };
}

// ─── Session & Prompt Helpers ─────────────────────────────────────────────────

function getOrCreateSession(
  db,
  { sessionId, userId, titleText, mode, model, now },
) {
  if (sessionId) {
    const existing = db.aiSessions.find(
      (s) => s.id === sessionId && s.userId === userId,
    );
    if (existing) {
      existing.updatedAt = now;
      existing.model = model;
      return existing;
    }
  }

  const newSession = {
    id: crypto.randomUUID(),
    userId,
    title: titleText.slice(0, 35) + (titleText.length > 35 ? "..." : ""),
    mode,
    model,
    createdAt: now,
    updatedAt: now,
  };
  db.aiSessions.push(newSession);
  return newSession;
}

function buildConversationHistory(
  db,
  sessionId,
  currentUserMsgId,
  imageBase64List,
) {
  const recentMessages = db.aiMessages
    .filter((m) => m.sessionId === sessionId)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(-MAX_HISTORY_MESSAGES);

  return recentMessages.map((msg, idx) => {
    const isCurrentTurn =
      idx === recentMessages.length - 1 && msg.id === currentUserMsgId;
    const entry = {
      role: msg.role,
      content: msg.aiPrompt || msg.content,
    };
    if (isCurrentTurn && imageBase64List.length > 0) {
      entry.images = imageBase64List;
    }
    return entry;
  });
}

// ─── Route Handlers ───────────────────────────────────────────────────────────

async function getAIModels(req, res) {
  const { online, installed } = await getInstalledOllamaModels();

  const models = CURATED_MODELS.map((m) => ({
    ...m,
    available: online && isModelInstalled(installed, m.id),
  }));

  return res.json({ ollamaOnline: online, data: models });
}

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

function getAISessions(req, res) {
  const currentUserId = req.user.userId;
  const db = readDB();

  const sessions = db.aiSessions
    .filter((s) => s.userId === currentUserId)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  return res.json({ data: sessions });
}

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

  db.aiMessages
    .filter((m) => m.sessionId === sessionId && Array.isArray(m.attachments))
    .forEach((m) => {
      m.attachments.forEach((att) => {
        if (att.url) deleteFileFromDisk(att.url);
      });
    });

  db.aiSessions.splice(sessionIndex, 1);
  db.aiMessages = db.aiMessages.filter((m) => m.sessionId !== sessionId);
  writeDB(db);

  return res.json({ ok: true, sessionId });
}

async function streamAIChat(req, res) {
  const currentUserId = req.user.userId;
  const {
    sessionId,
    prompt = "",
    displayContent,
    mode = "assistant",
    model,
  } = req.body || {};

  const uploadedFiles = Array.isArray(req.files) ? req.files : [];
  const cleanPrompt = prompt.trim();

  if (!cleanPrompt && uploadedFiles.length === 0) {
    return res.status(400).json({ error: "Prompt or file is required" });
  }
  if (!model) {
    return res.status(400).json({ error: "Model is required" });
  }

  // 1. Validate uploaded files
  for (const file of uploadedFiles) {
    const fileError = validateFile(file);
    if (fileError) {
      return res.status(400).json({ error: fileError });
    }
    if (!isSupportedAIFile(file)) {
      return res.status(400).json({
        error: `Unsupported file "${file.originalname}". Allowed formats: PDF, DOC/DOCX, XLS/XLSX, CSV, PNG, JPG/JPEG.`,
      });
    }
  }

  // 2. Validate model availability & vision capability
  const { online, installed } = await getInstalledOllamaModels();
  if (!online || !isModelInstalled(installed, model)) {
    return res.status(400).json({
      error: "Model is not available for response. Please use another model.",
    });
  }

  const hasImages = uploadedFiles.some(
    (f) => getFileCategory(f.mimetype, f.originalname) === "image",
  );
  if (hasImages && !isVisionModel(model)) {
    return res.status(400).json({
      error: `Model "${model}" does not support images. Switch to gemma4:e4b to analyze images/screenshots.`,
    });
  }

  // 3. Extract text / base64 images & persist uploaded files
  let parsedFiles;
  try {
    parsedFiles = await processUploadedFiles(uploadedFiles);
  } catch (err) {
    console.error("[processUploadedFiles]", err.message);
    return res.status(400).json({
      error:
        "Unable to read one of the attached files. It may be corrupted or password-protected.",
    });
  }

  const { attachments, imageBase64List, extractedFileSections } = parsedFiles;
  const effectivePrompt =
    [cleanPrompt, ...extractedFileSections].filter(Boolean).join("\n\n") ||
    "Please analyze the attached image/file.";
  const visibleUserText =
    (displayContent && displayContent.trim()) ||
    cleanPrompt ||
    `Uploaded ${uploadedFiles.length} file(s)`;

  // 4. Save session & user message
  const db = readDB();
  const now = new Date().toISOString();
  const session = getOrCreateSession(db, {
    sessionId,
    userId: currentUserId,
    titleText: visibleUserText,
    mode,
    model,
    now,
  });

  const userMessage = {
    id: crypto.randomUUID(),
    sessionId: session.id,
    userId: currentUserId,
    role: "user",
    content: visibleUserText,
    aiPrompt: effectivePrompt,
    attachments,
    createdAt: now,
  };
  db.aiMessages.push(userMessage);
  writeDB(db);

  const history = buildConversationHistory(
    db,
    session.id,
    userMessage.id,
    imageBase64List,
  );

  // 5. Stream response from Ollama as NDJSON
  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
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
      const errBody = await ollamaRes.text().catch(() => "");
      console.error("[Ollama Error]", ollamaRes.status, errBody);
      throw new Error(errBody || `Ollama returned HTTP ${ollamaRes.status}`);
    }

    const reader = ollamaRes.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const lines = decoder.decode(value, { stream: true }).split("\n");
      for (const line of lines) {
        if (!line.trim()) continue;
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
