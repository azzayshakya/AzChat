import React from "react";
import AIChatHeader from "./components/AIChatHeader.jsx";
import AIMessageList from "./components/AIMessageList.jsx";
import AIEmptyState from "./components/AIEmptyState.jsx";
import AIMessageInput from "../MessageInput/AIMessageInput.jsx";

export default function AIChatSection({
  user,
  mode,
  messages,
  selectedModel,
  availableModels,
  onModelChange,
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

      {messages.length === 0 ? (
        <AIEmptyState onQuickPrompt={(prompt) => onSend(prompt)} />
      ) : (
        <AIMessageList messages={messages} user={user} sending={sending} />
      )}

      <AIMessageInput
        value={text}
        onChange={onTextChange}
        onSend={() => onSend()}
        onStop={onStop}
        sending={sending}
        onQuickAction={(prefix) =>
          onTextChange((prev) => (prev ? `${prefix}\n\n${prev}` : `${prefix} `))
        }
      />
    </div>
  );
}
