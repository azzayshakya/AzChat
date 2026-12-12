import React from "react";
import { Input, Button } from "antd";
import {
  SendOutlined,
  StopOutlined,
  BugOutlined,
  CodeOutlined,
  ExperimentOutlined,
  BulbOutlined,
} from "@ant-design/icons";

const { TextArea } = Input;

const QUICK_CHIPS = [
  {
    label: "Debug code",
    icon: <BugOutlined />,
    prefix: "Debug this code and explain the fix:",
  },
  {
    label: "Explain logic",
    icon: <CodeOutlined />,
    prefix: "Explain how this logic works step by step:",
  },
  {
    label: "Write unit test",
    icon: <ExperimentOutlined />,
    prefix: "Write comprehensive unit tests for:",
  },
  {
    label: "Refactor code",
    icon: <BulbOutlined />,
    prefix: "Refactor this code for better performance and readability:",
  },
];

export default function AIMessageInput({
  value,
  onChange,
  onSend,
  onStop,
  sending,
  onQuickAction,
}) {
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!sending) onSend();
    }
  };

  return (
    <div
      style={{
        padding: "12px 24px 18px",
        borderTop: "1px solid #1e1e3a",
        background: "var(--dark-bg-light)",
        flexShrink: 0,
      }}
    >
      {/* Top Quick Prompt Chips */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 10,
          flexWrap: "wrap",
        }}
      >
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => onQuickAction(chip.prefix)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 8,
              background: "rgba(102, 126, 234, 0.1)",
              border: "1px solid rgba(102, 126, 234, 0.22)",
              color: "var(--text-highlight)",
              fontSize: 12,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            <span style={{ color: "var(--accent-light)" }}>{chip.icon}</span>
            {chip.label}
          </button>
        ))}
      </div>

      {/* Bottom Input Row */}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
        <TextArea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask AZ AI anything or paste your code... (Enter to send, Shift+Enter for new line)"
          autoSize={{ minRows: 1, maxRows: 5 }}
          style={{
            background: "#1a1a2e",
            border: "1px solid #2a2a4a",
            color: "var(--text-white)",
            borderRadius: 10,
            padding: "10px 14px",
            fontSize: 14,
            resize: "none",
          }}
        />

        {sending ? (
          <Button
            onClick={onStop}
            icon={<StopOutlined />}
            style={{
              height: 42,
              padding: "0 18px",
              borderRadius: 10,
              background: "#ff4d4f22",
              border: "1px solid #ff4d4f66",
              color: "#ff4d4f",
              fontWeight: 600,
            }}
          >
            Stop
          </Button>
        ) : (
          <Button
            type="primary"
            onClick={onSend}
            disabled={!value.trim()}
            icon={<SendOutlined />}
            style={{
              height: 42,
              padding: "0 18px",
              borderRadius: 10,
              background: value.trim() ? "var(--brand-gradient)" : "#1e1e3a",
              border: "none",
              color: "#fff",
              fontWeight: 600,
            }}
          />
        )}
      </div>
    </div>
  );
}
