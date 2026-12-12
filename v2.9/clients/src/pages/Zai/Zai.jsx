import React, { useState, useEffect, useRef } from "react";
import { message as antMsg } from "antd";
import { useAuth } from "../../AuthContext.jsx";
import { AISideBar } from "./sidebar/AISideBar.jsx";
import AIChatSection from "./ChatSection/AIChatSection.jsx";

const OLLAMA_BASE_URL =
  import.meta.env.VITE_OLLAMA_URL || "http://localhost:11434";

const AVAILABLE_MODELS = [
  { label: "Qwen3-Coder 30B (Local)", value: "qwen3-coder:30b" },
  { label: "Qwen3.8 27B (Local)", value: "qwen3.8:27b" },
  { label: "Qwen2.5-Coder 7B (Fast)", value: "qwen2.5-coder:7b" },
  { label: "Gemma 4 12B", value: "gemma4:12b" },
];

const SYSTEM_PROMPTS = {
  assistant:
    "You are AZ AI, a helpful, concise, and intelligent AI assistant integrated into AZChat.",
  coder:
    "You are AZ Coding Partner, an expert full-stack software engineer. Provide clean, production-ready code with clear explanations and edge-case handling.",
};

export function Zai() {
  const { user } = useAuth();

  const [sessions, setSessions] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("az_ai_sessions") || "[]");
    } catch {
      return [];
    }
  });
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [mode, setMode] = useState("assistant"); // "assistant" | "coder"
  const [selectedModel, setSelectedModel] = useState(AVAILABLE_MODELS[0].value);
  const [ollamaOnline, setOllamaOnline] = useState(false);

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const abortControllerRef = useRef(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const messages = activeSession?.messages || [];

  // Save sessions to localStorage
  useEffect(() => {
    localStorage.setItem("az_ai_sessions", JSON.stringify(sessions));
  }, [sessions]);

  // Check Ollama connection status
  useEffect(() => {
    const checkOllama = async () => {
      try {
        const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
        setOllamaOnline(res.ok);
      } catch {
        setOllamaOnline(false);
      }
    };
    checkOllama();
    const interval = setInterval(checkOllama, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleNewChat = (targetMode = mode) => {
    if (sending) handleStopGeneration();
    setMode(targetMode);
    setActiveSessionId(null);
    setText("");
  };

  const handleDeleteSession = (sessionId) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
    }
    antMsg.success("AI chat deleted");
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setSending(false);
    }
  };

  const handleSend = async (overridePrompt) => {
    const promptText = (overridePrompt ?? text).trim();
    if (!promptText || sending) return;

    if (!ollamaOnline) {
      antMsg.error("Ollama is offline. Start Ollama on Ubuntu first.");
      return;
    }

    setText("");
    setSending(true);

    const userMsg = {
      id: `msg_${Date.now()}`,
      role: "user",
      content: promptText,
      createdAt: new Date().toISOString(),
    };

    const aiMsgId = `msg_${Date.now() + 1}`;
    const placeholderAiMsg = {
      id: aiMsgId,
      role: "assistant",
      content: "",
      model: selectedModel,
      createdAt: new Date().toISOString(),
    };

    let currentSessionId = activeSessionId;
    let historyForApi = [];

    if (!currentSessionId) {
      currentSessionId = `session_${Date.now()}`;
      const newSession = {
        id: currentSessionId,
        title: promptText.slice(0, 32) + (promptText.length > 32 ? "..." : ""),
        mode,
        model: selectedModel,
        updatedAt: new Date().toISOString(),
        messages: [userMsg, placeholderAiMsg],
      };
      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(currentSessionId);
      historyForApi = [userMsg];
    } else {
      const existing = sessions.find((s) => s.id === currentSessionId);
      historyForApi = [...(existing?.messages || []), userMsg];
      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSessionId
            ? {
                ...s,
                updatedAt: new Date().toISOString(),
                messages: [...s.messages, userMsg, placeholderAiMsg],
              }
            : s
        )
      );
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: selectedModel,
          stream: true,
          messages: [
            { role: "system", content: SYSTEM_PROMPTS[mode] },
            ...historyForApi.map((m) => ({
              role: m.role,
              content: m.content,
            })),
          ],
        }),
      });

      if (!response.ok) throw new Error("Failed to connect to Ollama");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n").filter(Boolean);

        for (const line of lines) {
          try {
            const parsed = JSON.parse(line);
            if (parsed.message?.content) {
              accumulatedText += parsed.message.content;
              setSessions((prev) =>
                prev.map((s) =>
                  s.id === currentSessionId
                    ? {
                        ...s,
                        messages: s.messages.map((m) =>
                          m.id === aiMsgId
                            ? { ...m, content: accumulatedText }
                            : m
                        ),
                      }
                    : s
                )
              );
            }
          } catch {
            // Ignore partial JSON chunks
          }
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        antMsg.error("Ollama failed to respond. Check local service.");
        setSessions((prev) =>
          prev.map((s) =>
            s.id === currentSessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === aiMsgId
                      ? {
                          ...m,
                          content:
                            "⚠️ Error communicating with local Ollama model.",
                        }
                      : m
                  ),
                }
              : s
          )
        );
      }
    } finally {
      setSending(false);
      abortControllerRef.current = null;
    }
  };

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
        onSelectSession={(session) => {
          if (sending) handleStopGeneration();
          setActiveSessionId(session.id);
          setMode(session.mode || "assistant");
        }}
        onNewChat={handleNewChat}
        onSelectMode={(newMode) => handleNewChat(newMode)}
        onDeleteSession={handleDeleteSession}
      />

      <AIChatSection
        user={user}
        mode={mode}
        messages={messages}
        selectedModel={selectedModel}
        availableModels={AVAILABLE_MODELS}
        onModelChange={setSelectedModel}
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
