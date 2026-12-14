import React from "react";
import { Spin } from "antd";
import AIChatHeader from "./components/AIChatHeader.jsx";
import AIMessageList from "./components/AIMessageList.jsx";
import AIEmptyState from "./components/AIEmptyState.jsx";
import AIMessageInput from "../MessageInput/AIMessageInput.jsx";

export default function AIChatSection({
  user,
  mode,
  messages,
  loadingMsgs,
  selectedModel,
  availableModels,
  onModelChange,
  modelAvailable,
  modelError,
  ollamaOnline,
  text,
  sending,
  onTextChange,
  onSend,
  onStop,
}) {
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: "var(--dark-bg)",
      }}
    >
      <AIChatHeader
        mode={mode}
        selectedModel={selectedModel}
        availableModels={availableModels}
        onModelChange={onModelChange}
        ollamaOnline={ollamaOnline}
      />

      {!modelAvailable && modelError && (
        <div
          style={{
            background: "#ff4d4f22",
            borderBottom: "1px solid #ff4d4f66",
            color: "#ff7875",
            padding: "8px 24px",
            fontSize: 13,
            fontWeight: 500,
            textAlign: "center",
          }}
        >
          ⚠️ {modelError}
        </div>
      )}

      {loadingMsgs ? (
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Spin size="large" />
        </div>
      ) : messages.length === 0 ? (
        <AIEmptyState
          onQuickPrompt={(prompt) => onSend(prompt)}
          disabled={!modelAvailable || !ollamaOnline}
        />
      ) : (
        <AIMessageList messages={messages} user={user} sending={sending} />
      )}

      <AIMessageInput
        value={text}
        onChange={onTextChange}
        onSend={(files) => onSend(undefined, files)}
        onStop={onStop}
        sending={sending}
        disabled={!modelAvailable || !ollamaOnline}
        onQuickAction={(prefix) =>
          onTextChange((prev) => (prev ? `${prefix}\n\n${prev}` : `${prefix} `))
        }
      />
    </div>
  );
}
