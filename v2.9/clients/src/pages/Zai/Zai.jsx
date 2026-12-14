import React, { useState, useEffect, useRef, useCallback } from "react";
import { message as antMsg } from "antd";
import { useAuth } from "../../AuthContext.jsx";
import { api } from "../../api.js";
import { getToken } from "../../utils/auth-storage.js";
import { AISideBar } from "./sidebar/AISideBar.jsx";
import AIChatSection from "./ChatSection/AIChatSection.jsx";

const API_BASE = import.meta.env.VITE_API_URL || "";

export function Zai() {
  const { user } = useAuth();

  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const [mode, setMode] = useState("assistant"); // "assistant" | "coder"
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [modelAvailable, setModelAvailable] = useState(true);
  const [modelError, setModelError] = useState("");
  const [ollamaOnline, setOllamaOnline] = useState(false);

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const abortControllerRef = useRef(null);

  // 1. Fetch curated models & availability from Express backend
  const fetchModels = useCallback(async () => {
    try {
      const { data } = await api.get("/ai/models");
      const fetchedModels = data.data || [];
      setOllamaOnline(Boolean(data.ollamaOnline));
      setModels(fetchedModels);

      // Auto-select first available model on initial load
      setSelectedModel((prev) => {
        if (prev) return prev;
        const firstAvailable = fetchedModels.find((m) => m.available);
        const defaultId = firstAvailable?.id || fetchedModels[0]?.id || "";
        const isDefaultAvail = Boolean(firstAvailable);
        setModelAvailable(isDefaultAvail);
        setModelError(
          isDefaultAvail
            ? ""
            : "Model is not available for response. Please use another model."
        );
        return defaultId;
      });
    } catch {
      setOllamaOnline(false);
    }
  }, []);

  // 2. Fetch current user's saved AI sessions from Express backend
  const fetchSessions = useCallback(async () => {
    try {
      const { data } = await api.get("/ai/sessions");
      setSessions(data.data || []);
    } catch {
      antMsg.error("Failed to load AI history");
    }
  }, []);

  useEffect(() => {
    fetchModels();
    fetchSessions();
  }, [fetchModels, fetchSessions]);

  // 3. Validate model immediately when user switches dropdown option
  const handleModelChange = async (newModelId) => {
    setSelectedModel(newModelId);
    try {
      const { data } = await api.post("/ai/models/check", {
        model: newModelId,
      });
      if (data.available) {
        setModelAvailable(true);
        setModelError("");
      }
    } catch (err) {
      const errMsg =
        err?.response?.data?.error ||
        "Model is not available for response. Please use another model.";
      setModelAvailable(false);
      setModelError(errMsg);
      antMsg.warning(errMsg);
    }
  };

  // 4. Open an existing session and load its messages from backend
  const handleSelectSession = async (session) => {
    if (sending) handleStopGeneration();
    setActiveSessionId(session.id);
    setMode(session.mode || "assistant");
    setLoadingMsgs(true);
    setMessages([]);

    try {
      const { data } = await api.get(`/ai/sessions/${session.id}/messages`);
      setMessages(data.data || []);
    } catch {
      antMsg.error("Failed to load conversation messages");
    } finally {
      setLoadingMsgs(false);
    }
  };

  const handleNewChat = (targetMode = mode) => {
    if (sending) handleStopGeneration();
    setMode(targetMode);
    setActiveSessionId(null);
    setMessages([]);
    setText("");
  };

  // 5. Delete session from backend
  const handleDeleteSession = async (sessionId) => {
    try {
      await api.delete(`/ai/sessions/${sessionId}`);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (activeSessionId === sessionId) {
        setActiveSessionId(null);
        setMessages([]);
      }
      antMsg.success("AI chat deleted");
    } catch {
      antMsg.error("Failed to delete AI chat");
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setSending(false);
    }
  };

  // 6. Send prompt to Express /api/ai/chat & stream NDJSON response
  // Inside Zai.jsx — replace handleSend with this:
  const TEXT_EXTENSIONS = new Set([
    "txt",
    "md",
    "js",
    "jsx",
    "ts",
    "tsx",
    "py",
    "java",
    "c",
    "cpp",
    "json",
    "csv",
    "html",
    "css",
    "sql",
    "xml",
    "yaml",
    "yml",
    "log",
  ]);

  const extractReadableFiles = async (files = []) => {
    const sections = [];
    for (const file of files) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      const isTextLike =
        file.type.startsWith("text/") ||
        file.type === "application/json" ||
        TEXT_EXTENSIONS.has(ext);

      if (isTextLike) {
        try {
          const content = await file.text();
          sections.push(`--- File: ${file.name} ---\n${content}`);
        } catch {
          sections.push(`--- File: ${file.name} (could not read text) ---`);
        }
      }
    }
    return sections.join("\n\n");
  };

  const handleSend = async (overridePrompt, attachedFiles = []) => {
    const rawPrompt = (overridePrompt ?? text).trim();
    const hasFiles = Array.isArray(attachedFiles) && attachedFiles.length > 0;

    if ((!rawPrompt && !hasFiles) || sending) return;

    if (!ollamaOnline || !modelAvailable) {
      antMsg.error(
        modelError ||
          "Model is not available for response. Please use another model."
      );
      return;
    }

    // Build attachment metadata + local preview URLs for immediate display in chat bubble
    const attachmentPreviews = hasFiles
      ? attachedFiles.map((file) => ({
          name: file.name,
          size: file.size,
          type: file.type,
          previewUrl: file.type?.startsWith("image/")
            ? URL.createObjectURL(file)
            : null,
        }))
      : [];

    // Read code/text files client-side so Ollama receives their content immediately
    const extractedFileText = hasFiles
      ? await extractReadableFiles(attachedFiles)
      : "";

    const displayPrompt =
      rawPrompt || `Uploaded ${attachedFiles.length} file(s)`;

    const fullPromptForAI = [rawPrompt, extractedFileText]
      .filter(Boolean)
      .join("\n\n");

    setText("");
    setSending(true);

    const tempUserMsg = {
      id: `temp_user_${Date.now()}`,
      role: "user",
      content: displayPrompt,
      attachments: attachmentPreviews,
      createdAt: new Date().toISOString(),
    };

    const tempAiMsgId = `temp_ai_${Date.now() + 1}`;
    const placeholderAiMsg = {
      id: tempAiMsgId,
      role: "assistant",
      content: "",
      model: selectedModel,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg, placeholderAiMsg]);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const token = getToken();

      // Send FormData when files are attached (for backend Multer/PDF/image parsing),
      // or standard JSON when text-only so existing Express body-parser works unchanged.
      let fetchOptions;
      if (hasFiles) {
        const formData = new FormData();
        if (activeSessionId) formData.append("sessionId", activeSessionId);
        formData.append("prompt", fullPromptForAI);
        formData.append("displayContent", displayPrompt);
        formData.append("mode", mode);
        formData.append("model", selectedModel);
        attachedFiles.forEach((file) => formData.append("files", file));

        fetchOptions = {
          method: "POST",
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          signal: controller.signal,
          body: formData,
        };
      } else {
        fetchOptions = {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          signal: controller.signal,
          body: JSON.stringify({
            sessionId: activeSessionId,
            prompt: fullPromptForAI,
            mode,
            model: selectedModel,
          }),
        };
      }

      const response = await fetch(`${API_BASE}/api/ai/chat`, fetchOptions);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(
          errData.error ||
            "Model is not available for response. Please use another model."
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulatedText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const event = JSON.parse(line);

            if (event.type === "meta" && event.session) {
              setActiveSessionId(event.session.id);
              setSessions((prev) => {
                const exists = prev.some((s) => s.id === event.session.id);
                if (exists) {
                  return prev.map((s) =>
                    s.id === event.session.id ? event.session : s
                  );
                }
                return [event.session, ...prev];
              });
            } else if (event.type === "chunk" && event.content) {
              accumulatedText += event.content;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAiMsgId ? { ...m, content: accumulatedText } : m
                )
              );
            } else if (event.type === "done" && event.message) {
              setMessages((prev) =>
                prev.map((m) => (m.id === tempAiMsgId ? event.message : m))
              );
              fetchSessions();
            } else if (event.type === "error") {
              throw new Error(event.error);
            }
          } catch (parseErr) {
            if (parseErr.message && !parseErr.message.includes("JSON")) {
              throw parseErr;
            }
          }
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        antMsg.error(err.message || "Failed to generate AI response");
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempAiMsgId
              ? {
                  ...m,
                  content: `⚠️ ${err.message || "Error generating response."}`,
                }
              : m
          )
        );
      }
    } finally {
      setSending(false);
      abortControllerRef.current = null;
    }
  };

  // Format curated backend models for Ant Design <Select> with availability dots
  const dropdownOptions = models.map((m) => ({
    value: m.id,
    label: (
      <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: m.available
              ? "var(--online-status)"
              : "var(--offline-status)",
            display: "inline-block",
          }}
        />
        <span>{m.label}</span>
        {!m.available && (
          <span style={{ fontSize: 11, color: "#ff4d4f" }}>(Unavailable)</span>
        )}
      </span>
    ),
  }));

  return (
    <div
      style={{
        display: "flex",
        height: "100%",
        overflow: "hidden",
        background: "var(--dark-bg)",
      }}
    >
      <AISideBar
        currentUser={user}
        sessions={sessions}
        activeSessionId={activeSessionId}
        mode={mode}
        selectedModel={selectedModel}
        ollamaOnline={ollamaOnline}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onSelectMode={(newMode) => handleNewChat(newMode)}
        onDeleteSession={handleDeleteSession}
      />

      <AIChatSection
        user={user}
        mode={mode}
        messages={messages}
        loadingMsgs={loadingMsgs}
        selectedModel={selectedModel}
        availableModels={dropdownOptions}
        onModelChange={handleModelChange}
        modelAvailable={modelAvailable}
        modelError={modelError}
        ollamaOnline={ollamaOnline}
        text={text}
        sending={sending}
        onTextChange={setText}
        onSend={handleSend}
        onStop={handleStopGeneration}
      />
    </div>
  );
}
