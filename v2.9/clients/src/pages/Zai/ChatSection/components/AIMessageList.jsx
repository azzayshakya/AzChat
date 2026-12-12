import React, { useEffect, useRef } from "react";
import { Button, message as antMsg } from "antd";
import { RobotOutlined, CopyOutlined, CheckOutlined } from "@ant-design/icons";
import UserAvatar from "../../../../components/UserAvatar.jsx";
import { getProfileImage } from "../../../../utils/getProfileImage.js";

function FormattedContent({ content }) {
  const [copiedIdx, setCopiedIdx] = React.useState(null);

  // Split markdown triple-backtick code blocks from normal text
  const parts = content.split(/(```[\s\S]*?```)/g);

  const handleCopy = (code, idx) => {
    navigator.clipboard.writeText(code);
    setCopiedIdx(idx);
    antMsg.success("Code copied");
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {parts.map((part, idx) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          const lines = part.slice(3, -3).split("\n");
          const lang = lines[0]?.trim() || "code";
          const code = lines.slice(1).join("\n");

          return (
            <div
              key={idx}
              style={{
                background: "#090914",
                border: "1px solid #2a2a4a",
                borderRadius: 10,
                overflow: "hidden",
                margin: "4px 0",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "6px 14px",
                  background: "#141428",
                  borderBottom: "1px solid #2a2a4a",
                  fontSize: 12,
                  color: "var(--text-muted)",
                }}
              >
                <span>{lang}</span>
                <Button
                  type="text"
                  size="small"
                  icon={
                    copiedIdx === idx ? (
                      <CheckOutlined
                        style={{ color: "var(--online-status)" }}
                      />
                    ) : (
                      <CopyOutlined />
                    )
                  }
                  onClick={() => handleCopy(code, idx)}
                  style={{ color: "var(--text-highlight)", fontSize: 12 }}
                >
                  {copiedIdx === idx ? "Copied" : "Copy Code"}
                </Button>
              </div>
              <pre
                style={{
                  margin: 0,
                  padding: "14px 16px",
                  overflowX: "auto",
                  fontSize: 13,
                  lineHeight: 1.55,
                  color: "#e2e8f0",
                  fontFamily: "'Fira Code', 'JetBrains Mono', monospace",
                }}
              >
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        return (
          <div
            key={idx}
            style={{
              whiteSpace: "pre-wrap",
              lineHeight: 1.65,
              fontSize: 14,
              color: "var(--text-white)",
            }}
          >
            {part}
          </div>
        );
      })}
    </div>
  );
}

export default function AIMessageList({ messages, user, sending }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  return (
    <div
      style={{
        flex: 1,
        overflowY: "auto",
        padding: "20px 28px",
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      {messages.map((msg, index) => {
        const isUser = msg.role === "user";
        const isStreamingLast =
          !isUser && sending && index === messages.length - 1;

        return (
          <div
            key={msg.id}
            style={{
              display: "flex",
              gap: 14,
              padding: "16px 20px",
              borderRadius: 14,
              background: isUser
                ? "rgba(255, 255, 255, 0.03)"
                : "var(--dark-bg-light)",
              border: isUser
                ? "1px solid #1e1e3a"
                : "1px solid rgba(102, 126, 234, 0.25)",
              borderLeft: isUser
                ? "1px solid #1e1e3a"
                : "3px solid var(--primary-color)",
            }}
          >
            {/* Avatar */}
            {isUser ? (
              <UserAvatar
                name={user?.username}
                size={34}
                image={getProfileImage(user)}
              />
            ) : (
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  background: "var(--brand-gradient)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff",
                  fontSize: 17,
                  flexShrink: 0,
                }}
              >
                <RobotOutlined />
              </div>
            )}

            {/* Message Body */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 6,
                }}
              >
                <span
                  style={{
                    fontWeight: 600,
                    fontSize: 13,
                    color: isUser
                      ? "var(--text-highlight)"
                      : "var(--accent-light)",
                  }}
                >
                  {isUser ? user?.username : "AZ AI"}
                </span>
                <span style={{ fontSize: 11, color: "var(--text-dim)" }}>
                  {new Date(msg.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>

              {msg.content ? (
                <FormattedContent content={msg.content} />
              ) : (
                isStreamingLast && (
                  <span style={{ color: "var(--text-muted)", fontSize: 13 }}>
                    Thinking locally...
                  </span>
                )
              )}
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
