import React, { useEffect, useState } from "react";
import { Dropdown, Modal, Spin, message as antMsg } from "antd";
import {
  DeleteOutlined,
  CheckOutlined,
  FilePdfOutlined,
  FileZipOutlined,
  FileTextOutlined,
  FileOutlined,
  DownloadOutlined,
} from "@ant-design/icons";
import { api } from "../../../../api";
import { features } from "../../../../utils/features";

const isOnlyEmoji = (text) => {
  if (!text) return false;
  const emojiRe =
    /^(\p{Emoji_Presentation}|\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+$/u;
  return emojiRe.test(text.trim()) && text.trim().length <= 110;
};

const isGif = (url = "") =>
  /\.gif(\?.*)?$/i.test(url) ||
  url.includes("tenor.com") ||
  url.includes("giphy.com");

const fileIcon = (name = "") => {
  const ext = name.split(".").pop()?.toLowerCase();
  if (["pdf"].includes(ext)) return <FilePdfOutlined />;
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext))
    return <FileZipOutlined />;
  if (["txt", "md", "doc", "docx"].includes(ext)) return <FileTextOutlined />;
  return <FileOutlined />;
};

const formatSize = (bytes) => {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatInline = (text) => {
  const parts = [];
  const re = /(\*\*(.+?)\*\*|_(.+?)_|`(.+?)`)/g;
  let last = 0,
    m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[0].startsWith("**"))
      parts.push(<strong key={m.index}>{m[2]}</strong>);
    else if (m[0].startsWith("_")) parts.push(<em key={m.index}>{m[3]}</em>);
    else
      parts.push(
        <code
          key={m.index}
          style={{
            background: "rgba(0,0,0,0.35)",
            borderRadius: 4,
            padding: "1px 5px",
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 11,
            letterSpacing: 0,
          }}
        >
          {m[4]}
        </code>
      );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length ? parts : text;
};

const renderMarkdown = (text) => {
  if (!text) return null;
  return text.split("\n").map((line, li) => {
    if (/^\[( |x)\] /i.test(line)) {
      const done = line[1].toLowerCase() === "x";
      return (
        <div
          key={li}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 7,
            margin: "2px 0",
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: 4,
              border: `1.5px solid ${done ? "var(--accent-light)" : "rgba(255,255,255,0.25)"}`,
              background: done ? "var(--accent-light)" : "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {done && (
              <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                <path
                  d="M1 4l2 2 4-4"
                  stroke="#fff"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </span>
          <span
            style={{
              textDecoration: done ? "line-through" : "none",
              opacity: done ? 0.55 : 1,
            }}
          >
            {formatInline(line.slice(4))}
          </span>
        </div>
      );
    }
    if (line.startsWith("• ") || line.startsWith("- ")) {
      return (
        <div
          key={li}
          style={{
            display: "flex",
            gap: 7,
            alignItems: "flex-start",
            margin: "1px 0",
          }}
        >
          <span style={{ opacity: 0.5, marginTop: 1, flexShrink: 0 }}>•</span>
          <span>{formatInline(line.slice(2))}</span>
        </div>
      );
    }
    const empty = line.trim() === "";
    return (
      <div key={li} style={{ minHeight: empty ? "0.6em" : undefined }}>
        {empty ? null : formatInline(line)}
      </div>
    );
  });
};

const ImageBubble = ({ url, name, text }) => {
  const [loaded, setLoaded] = useState(true);
  const gif = isGif(url);

  return (
    <div>
      <div
        style={{
          position: "relative",
          borderRadius: 10,
          overflow: "hidden",
          background: "rgba(0,0,0,0.25)",
          maxWidth: 240,
          minHeight: 120,
        }}
      >
        {!loaded && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              color: "#aaa",
            }}
          >
            <Spin />
            <span style={{ fontSize: 12 }}>
              {gif ? "Loading GIF..." : "Loading image..."}
            </span>
          </div>
        )}

        <img
          src={url}
          alt={name}
          onLoad={() => setLoaded(true)}
          style={{
            display: "block",
            maxWidth: 240,
            maxHeight: 300,
            width: "100%",
            objectFit: "cover",
            borderRadius: 10,
            opacity: loaded ? 1 : 0,
            transition: "opacity 0.3s",
          }}
        />
      </div>

      {text && (
        <div style={{ marginTop: 5, fontSize: 13 }}>{renderMarkdown(text)}</div>
      )}
    </div>
  );
};

const FileBubble = ({ url, name, size, text, isMine }) => {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(url, { method: "HEAD" }).finally(() => setLoading(false));
  }, [url]);

  if (loading) {
    return (
      <div
        style={{
          padding: 12,
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Spin size="small" />
        <span>Loading file...</span>
      </div>
    );
  }
  return (
    <div>
      <a
        href={url}
        download={name}
        target="_blank"
        rel="noreferrer"
        style={{ textDecoration: "none" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: isMine
              ? "rgba(255,255,255,0.12)"
              : "rgba(255,255,255,0.06)",
            borderRadius: 10,
            padding: "10px 13px",
            cursor: "pointer",
            transition: "background 0.2s",
            minWidth: 180,
            maxWidth: 260,
          }}
        >
          <span
            style={{
              fontSize: 22,
              opacity: 0.85,
              color: isMine ? "black" : "#4790fd",
            }}
          >
            {fileIcon(name)}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: "#fff",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {name}
            </div>
            {size && (
              <div
                style={{
                  fontSize: 13,
                  opacity: 0.7,
                  marginTop: 1,
                  color: isMine ? "black" : "#4790fd",
                }}
              >
                {formatSize(size)}
              </div>
            )}
          </div>
          <DownloadOutlined
            style={{
              opacity: 0.8,
              fontSize: 15,
              color: isMine ? "black" : "#4790fd",
            }}
          />
        </div>
      </a>
      {text && (
        <div style={{ marginTop: 5, fontSize: 13 }}>{renderMarkdown(text)}</div>
      )}
    </div>
  );
};

const SeenIcon = ({ status }) => {
  if (status === "seen")
    return (
      <span style={{ position: "relative", display: "inline-block" }}>
        <CheckOutlined
          style={{ color: "var(--seen-tick-color)", fontSize: 14 }}
        />
        <CheckOutlined
          style={{
            color: "var(--seen-tick-color)",
            fontSize: 12,
            marginLeft: -10,
            filter: "drop-shadow(0 0 2px var(--seen-color))",
          }}
        />
      </span>
    );
  return (
    <CheckOutlined
      style={{
        color: "var(--sent-tick-color)",
        fontSize: 12,
      }}
    />
  );
};

export default function MessageBubble({
  message,
  isMine,
  onDeleted,
  isGroup,
  isAnonymous = false,
  groupMembers,
}) {
  const [deleting, setDeleting] = useState(false);

  if (message.deletedFor === "everyone") {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: isMine ? "flex-end" : "flex-start",
        }}
      >
        <div
          style={{
            padding: "7px 14px",
            borderRadius: 12,
            background: "rgb(255 0 0 / 36%)",
            border: "1px solid rgba(255,255,255,0.08)",
            color: "rgb(255, 255, 255)",
            fontSize: 12,
            fontStyle: "italic",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span style={{ fontSize: 14 }}>🚫</span> This message was deleted
        </div>
      </div>
    );
  }

  const handleDelete = (deleteFor) => {
    Modal.confirm({
      title:
        deleteFor === "everyone" ? "Delete for everyone?" : "Delete for me?",
      content:
        deleteFor === "everyone"
          ? "This action cannot be undone."
          : "Only you will stop seeing this.",
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: async () => {
        setDeleting(true);
        try {
          await api.delete(`/messages/${message.id}`, { data: { deleteFor } });
          onDeleted?.(message.id, deleteFor);
        } catch {
          antMsg.error("Failed to delete message");
        } finally {
          setDeleting(false);
        }
      },
    });
  };

  const menuItems = [];
  if (isMine && features.deleteOwnMessage)
    menuItems.push({
      key: "me",
      label: "Delete for me",
      icon: <DeleteOutlined />,
      onClick: () => handleDelete("me"),
    });
  if (isMine && features.deleteForEveryone)
    menuItems.push({
      key: "everyone",
      label: "Delete for everyone",
      icon: <DeleteOutlined />,
      danger: true,
      onClick: () => handleDelete("everyone"),
    });

  // Sender label: in anonymous groups always show alias (e.g., ann_01)
  const senderName = isAnonymous
    ? isMine
      ? `${message.anonymousAlias || "ann_??"} (you)`
      : message.anonymousAlias || "ann_??"
    : isGroup && !isMine
      ? groupMembers?.find((m) => m.id === message.senderId)?.username ||
        "Unknown"
      : null;

  const renderContent = () => {
    const { file, text } = message;

    if (file) {
      const { category, url, name, size } = file;
      const fullUrl = `${import.meta.env.VITE_API_URL}${url}`;

      if (category === "image" || category === "gif") {
        return <ImageBubble url={fullUrl} name={name} text={text} />;
      }
      return (
        <FileBubble
          url={fullUrl}
          name={name}
          size={size}
          text={text}
          isMine={isMine}
        />
      );
    }

    if (isOnlyEmoji(text)) {
      return (
        <div
          style={{
            fontSize: 36,
            lineHeight: 1.2,
            background: "none",
            padding: 0,
            textAlign: isMine ? "right" : "left",
          }}
        >
          {text}
        </div>
      );
    }

    return <div style={{ lineHeight: 1.55 }}>{renderMarkdown(text)}</div>;
  };

  const emojiOnly = !message.file && isOnlyEmoji(message.text);
  const avatarChar = isAnonymous ? "🕵️" : senderName?.[0]?.toUpperCase();

  const bubble = (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: 8,
        maxWidth: "72%",
        flexDirection: isMine ? "row-reverse" : "row",
      }}
    >
      {/* Hacker/mask avatar for anonymous group messages, initial avatar for normal groups */}
      {isGroup && !isMine && (
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: "50%",
            background: isAnonymous ? "#020617" : "var(--brand-gradient)",
            border: isAnonymous ? "1.5px solid #22c55e" : "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: isAnonymous ? 15 : 12,
            fontWeight: 700,
            color: isAnonymous ? "#4ade80" : "#fff",
            flexShrink: 0,
            boxShadow: isAnonymous
              ? "0 0 10px rgba(34,197,94,0.3)"
              : "0 2px 8px rgba(102,126,234,0.35)",
            marginBottom: 2,
          }}
        >
          {avatarChar}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: isMine ? "flex-end" : "flex-start",
          gap: 3,
        }}
      >
        {senderName && (
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: isAnonymous ? "#4ade80" : "var(--accent-light)",
              paddingLeft: isMine ? 0 : 4,
              paddingRight: isMine ? 4 : 0,
              letterSpacing: 0.4,
              fontFamily: isAnonymous
                ? "'JetBrains Mono', monospace"
                : undefined,
              textTransform: isAnonymous ? "none" : "uppercase",
            }}
          >
            {senderName}
          </div>
        )}

        <div
          style={{
            padding: emojiOnly ? "0" : "10px 14px",
            borderRadius: isMine ? "18px 18px 5px 18px" : "18px 18px 18px 5px",
            background: emojiOnly
              ? "transparent"
              : isAnonymous
                ? isMine
                  ? "linear-gradient(135deg, #064e3b 0%, #065f46 100%)"
                  : "#0b1120"
                : isMine
                  ? "var(--brand-gradient)"
                  : "rgba(255,255,255,0.07)",
            backdropFilter: emojiOnly ? "none" : "blur(8px)",
            border: emojiOnly
              ? "none"
              : isAnonymous
                ? isMine
                  ? "1px solid rgba(74, 222, 128, 0.35)"
                  : "1px solid rgba(34, 197, 94, 0.2)"
                : isMine
                  ? "1px solid rgba(255,255,255,0.12)"
                  : "1px solid rgba(255,255,255,0.07)",
            color: "var(--text-white)",
            fontSize: 13,
            boxShadow: emojiOnly
              ? "none"
              : isMine
                ? isAnonymous
                  ? "0 4px 16px rgba(16, 185, 129, 0.2)"
                  : "0 4px 20px rgba(102,126,234,0.3)"
                : "0 2px 12px rgba(0,0,0,0.3)",
            opacity: deleting ? 0.4 : 1,
            transition: "opacity 0.2s",
            cursor: menuItems.length ? "context-menu" : "default",
            position: "relative",
          }}
        >
          {renderContent()}

          {!emojiOnly && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: 4,
                marginTop: 5,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  color: isMine
                    ? "rgba(255,255,255,0.55)"
                    : "rgba(255,255,255,0.3)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {new Date(message.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              {features.messageSeenStatus && isMine && !isGroup && (
                <SeenIcon status={message.status} />
              )}
            </div>
          )}
        </div>

        {emojiOnly && (
          <div
            style={{
              fontSize: 10,
              color: "rgba(255,255,255,0.25)",
              paddingLeft: isMine ? 0 : 4,
              paddingRight: isMine ? 4 : 0,
            }}
          >
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      style={{
        display: "flex",
        justifyContent: isMine ? "flex-end" : "flex-start",
        paddingLeft: isMine ? "20%" : 0,
        paddingRight: isMine ? 0 : "20%",
      }}
    >
      {menuItems.length > 0 ? (
        <Dropdown menu={{ items: menuItems }} trigger={["contextMenu"]}>
          {bubble}
        </Dropdown>
      ) : (
        bubble
      )}
    </div>
  );
}
