import React from "react";
import {
  RobotOutlined,
  CodeOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";

export default function AIEmptyState({ onQuickPrompt }) {
  const starters = [
    {
      title: "Debug Express / React code",
      sub: "Paste an error stack or component to fix bugs",
      prompt:
        "Help me debug a React useEffect infinite loop and optimize state updates.",
    },
    {
      title: "Generate backend middleware",
      sub: "Write JWT auth, rate limiters, or Socket.IO handlers",
      prompt:
        "Write an Express.js JWT authentication middleware with clean error handling.",
    },
    {
      title: "Explain system architecture",
      sub: "Break down Linux networking, Redis, or algorithms",
      prompt:
        "Explain how TCP/IP handshake and socket buffers work under the hood.",
    },
  ];

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          padding: "40px 36px",
          borderRadius: 24,
          background: "var(--dark-bg-light)",
          border: "1px solid rgba(102,126,234,0.14)",
          maxWidth: 440,
          width: "100%",
          position: "relative",
        }}
      >
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            marginBottom: 20,
            background:
              "linear-gradient(135deg,rgba(102,126,234,0.18),rgba(118,75,162,0.18))",
            border: "1px solid rgba(102,126,234,0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 32,
            color: "var(--primary-color)",
          }}
        >
          <RobotOutlined />
        </div>

        <div
          style={{
            fontSize: 19,
            fontWeight: 600,
            color: "var(--text-white)",
            marginBottom: 8,
          }}
        >
          AZ AI Workspace
        </div>
        <div
          style={{
            fontSize: 13,
            color: "var(--text-muted)",
            lineHeight: 1.6,
            marginBottom: 24,
          }}
        >
          Running locally via Ollama on your Ubuntu machine.
          <br />
          Ask anything or pick a starter prompt below.
        </div>

        {starters.map((item) => (
          <div
            key={item.title}
            onClick={() => onQuickPrompt(item.prompt)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "11px 14px",
              borderRadius: 12,
              width: "100%",
              marginBottom: 10,
              textAlign: "left",
              cursor: "pointer",
              background: "rgba(102,126,234,0.06)",
              border: "1px solid rgba(102,126,234,0.12)",
              transition: "all 0.15s",
            }}
          >
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                flexShrink: 0,
                background: "rgba(102,126,234,0.14)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--accent-light)",
              }}
            >
              <ThunderboltOutlined />
            </div>
            <div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: "var(--text-highlight)",
                }}
              >
                {item.title}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                {item.sub}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
