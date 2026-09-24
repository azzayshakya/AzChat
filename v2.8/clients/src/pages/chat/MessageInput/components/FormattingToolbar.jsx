// components/FormattingToolbar.jsx
import React from "react";
import {
  BoldOutlined,
  CodeOutlined,
  OrderedListOutlined,
  CheckSquareOutlined,
  ItalicOutlined,
} from "@ant-design/icons";
const FORMATS = [
  {
    key: "bold",
    icon: <BoldOutlined />,
    wrap: ["", ""],
    tip: "Bold (Ctrl+B)",
  },
  {
    key: "italic",
    icon: <ItalicOutlined />,
    wrap: ["", ""],
    tip: "Italic (Ctrl+I)",
  },
  {
    key: "code",
    icon: <CodeOutlined />,
    wrap: ["", ""],
    tip: "Code (Ctrl+E)",
  },
  { key: "bullet", icon: <OrderedListOutlined />, prefix: "• ", tip: "Bullet" },
  { key: "task", icon: <CheckSquareOutlined />, prefix: "[ ] ", tip: "Task" },
];
export default function FormattingToolbar({
  activeFormats,
  onFormat,
  onToggleEmoji,
  showEmojiPicker,
}) {
  return (
    <div
      style={{
        display: "flex",
        gap: 4,
        padding: "6px 10px",
        borderRadius: 11,
        borderBottom: "1px solid #1e1e3a",
        background: "var(--dark-bg)",
        // border: "2px red solid",
      }}
    >
      {FORMATS.map((f) => (
        <button
          key={f.key}
          title={f.tip}
          onClick={() => onFormat(f)}
          style={{
            background: activeFormats.includes(f.key)
              ? "#2a2a4a"
              : "transparent",
            border: activeFormats.includes(f.key)
              ? "1px solid #667eea"
              : "1px solid transparent",
            color: activeFormats.includes(f.key) ? "#667eea" : "#666",
            borderRadius: 6,
            width: 28,
            height: 28,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 13,
            transition: "all 0.15s",
          }}
        >
          {f.icon}
        </button>
      ))}
      <button
        onClick={onToggleEmoji}
        // style={styles.emojiToggleBtn}
        style={{
          background: "none",
          fontSize: "1.2rem",
          border: "none",
          cursor: "pointer",
        }}
        title="All emojis"
      >
        {showEmojiPicker ? "😂" : "😊"}
      </button>
    </div>
  );
}
