import React from "react";
import { Select, Tag } from "antd";
import { RobotOutlined, CodeOutlined } from "@ant-design/icons";

export default function AIChatHeader({
  mode,
  selectedModel,
  availableModels,
  onModelChange,
  ollamaOnline,
}) {
  const isCoder = mode === "coder";

  return (
    <div
      style={{
        height: 64,
        padding: "0 24px",
        borderBottom: "1px solid #1e1e3a",
        background: "var(--dark-bg-light)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexShrink: 0,
      }}
    >
      {/* Left: AI Title & Subtitle */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: "var(--theme-bg-light)",
            border: "1px solid rgba(102, 126, 234, 0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--accent-light)",
            fontSize: 18,
          }}
        >
          {isCoder ? <CodeOutlined /> : <RobotOutlined />}
        </div>

        <div>
          <div
            style={{
              color: "var(--text-white)",
              fontWeight: 600,
              fontSize: 15,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            {isCoder ? "AZ Coding Partner" : "AZ AI Assistant"}
            <Tag
              style={{
                background: "rgba(102, 126, 234, 0.16)",
                border: "1px solid rgba(102, 126, 234, 0.35)",
                color: "var(--accent-light)",
                borderRadius: 6,
                fontSize: 11,
                margin: 0,
              }}
            >
              Ollama Local
            </Tag>
          </div>
          <div style={{ color: "var(--text-muted)", fontSize: 12 }}>
            Powered by local Ubuntu inference • Private LAN session
          </div>
        </div>
      </div>

      {/* Right: Model Switcher & Live Status */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Select
          value={selectedModel}
          onChange={onModelChange}
          options={availableModels}
          style={{ width: 220 }}
          popupStyle={{ background: "#1a1a2e", border: "1px solid #2a2a4a" }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "5px 12px",
            borderRadius: 20,
            background: "rgba(255,255,255,0.04)",
            border: "1px solid #2a2a4a",
            fontSize: 12,
            color: ollamaOnline
              ? "var(--online-status)"
              : "var(--offline-status)",
            fontWeight: 500,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: ollamaOnline
                ? "var(--online-status)"
                : "var(--offline-status)",
            }}
          />
          {ollamaOnline ? "Online" : "Offline"}
        </div>
      </div>
    </div>
  );
}
