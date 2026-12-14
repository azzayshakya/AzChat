import React, { useRef, useState } from "react";
import { Input, Button, Tooltip, message } from "antd";
import {
  SendOutlined,
  StopOutlined,
  BugOutlined,
  CodeOutlined,
  ExperimentOutlined,
  BulbOutlined,
  PaperClipOutlined,
  CloseOutlined,
  FileTextOutlined,
  FileImageOutlined,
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

const MAX_FILE_SIZE_MB = 20;
const ACCEPTED_FILE_TYPES =
  ".txt,.md,.js,.jsx,.ts,.tsx,.py,.java,.c,.cpp,.json,.csv,.html,.css,.sql,.xml,.yaml,.yml,.log,.pdf,.png,.jpg,.jpeg,.webp";

const formatFileSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function AIMessageInput({
  value,
  onChange,
  onSend,
  onStop,
  sending,
  onQuickAction,
  files: controlledFiles,
  onFilesChange,
}) {
  const fileInputRef = useRef(null);
  const [internalFiles, setInternalFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  // Supports both controlled (via props) and uncontrolled file state
  const attachedFiles = controlledFiles ?? internalFiles;
  const updateFiles = onFilesChange ?? setInternalFiles;

  const canSend = Boolean(value.trim() || attachedFiles.length > 0);

  const handleAddFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const validFiles = [];
    for (const file of incoming) {
      if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        message.warning(`${file.name} exceeds ${MAX_FILE_SIZE_MB}MB limit`);
        continue;
      }
      const alreadyAdded = attachedFiles.some(
        (f) => f.name === file.name && f.size === file.size
      );
      if (!alreadyAdded) {
        validFiles.push(file);
      }
    }

    if (validFiles.length > 0) {
      updateFiles([...attachedFiles, ...validFiles]);
    }
  };

  const handleRemoveFile = (indexToRemove) => {
    updateFiles(attachedFiles.filter((_, idx) => idx !== indexToRemove));
  };

  const triggerSend = () => {
    if (sending || !canSend) return;
    onSend(attachedFiles);
    if (!controlledFiles) {
      setInternalFiles([]);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      triggerSend();
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleAddFiles(e.dataTransfer.files);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{
        padding: "12px 24px 18px",
        borderTop: isDragging
          ? "1px dashed var(--accent-light)"
          : "1px solid #1e1e3a",
        background: isDragging
          ? "rgba(102, 126, 234, 0.08)"
          : "var(--dark-bg-light)",
        flexShrink: 0,
        transition: "background 0.15s ease, border-color 0.15s ease",
      }}
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={ACCEPTED_FILE_TYPES}
        style={{ display: "none" }}
        onChange={(e) => {
          handleAddFiles(e.target.files);
          e.target.value = "";
        }}
      />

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

      {/* Attached Files Preview Strip */}
      {attachedFiles.length > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 10,
            flexWrap: "wrap",
          }}
        >
          {attachedFiles.map((file, index) => {
            const isImage = file.type?.startsWith("image/");
            return (
              <div
                key={`${file.name}-${file.size}-${index}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 10px",
                  borderRadius: 8,
                  background: "#1a1a2e",
                  border: "1px solid #2a2a4a",
                  color: "var(--text-white)",
                  fontSize: 12,
                  maxWidth: 230,
                }}
              >
                <span style={{ color: "var(--accent-light)", flexShrink: 0 }}>
                  {isImage ? <FileImageOutlined /> : <FileTextOutlined />}
                </span>
                <span
                  title={file.name}
                  style={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {file.name}
                </span>
                <span style={{ color: "#8c8ca8", fontSize: 11, flexShrink: 0 }}>
                  ({formatFileSize(file.size)})
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveFile(index)}
                  disabled={sending}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#ff6b6b",
                    cursor: sending ? "not-allowed" : "pointer",
                    padding: 0,
                    marginLeft: 2,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <CloseOutlined style={{ fontSize: 11 }} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Input Row */}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
        <Tooltip title="Attach code, text, PDF, or image files">
          <Button
            type="default"
            onClick={() => fileInputRef.current?.click()}
            disabled={sending}
            icon={<PaperClipOutlined style={{ fontSize: 16 }} />}
            style={{
              height: 42,
              width: 42,
              borderRadius: 10,
              background: "#1a1a2e",
              border: "1px solid #2a2a4a",
              color: "var(--text-highlight)",
              flexShrink: 0,
            }}
          />
        </Tooltip>

        <TextArea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask AZ AI anything, paste code, or drop files... (Enter to send, Shift+Enter for new line)"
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
            onClick={triggerSend}
            disabled={!canSend}
            icon={<SendOutlined />}
            style={{
              height: 42,
              padding: "0 18px",
              borderRadius: 10,
              background: canSend ? "var(--brand-gradient)" : "#1e1e3a",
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
