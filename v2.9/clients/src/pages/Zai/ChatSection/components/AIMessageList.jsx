import React, { useEffect, useRef, useState, memo } from "react";
import { Button, Image, message as antMsg } from "antd";
import {
  RobotOutlined,
  CopyOutlined,
  CheckOutlined,
  FileTextOutlined,
  FilePdfOutlined,
} from "@ant-design/icons";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import UserAvatar from "../../../../components/UserAvatar.jsx";
import { getProfileImage } from "../../../../utils/getProfileImage.js";

const COPIED_RESET_MS = 2000;

const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/* Keyframes can't live in inline styles, so one small tag covers them all */
const AI_KEYFRAMES = `
@keyframes azFadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
@keyframes azBlink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
@keyframes azBounce { 0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; } 40% { transform: scale(1); opacity: 1; } }
`;

/* ── Clipboard helper (works on http:// LAN pages too) ─────────────────── */
async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/* ── Hook: copy + temporary "copied" state ─────────────────────────────── */
function useCopy(successText) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const copy = async (text) => {
    const ok = await copyToClipboard(text);
    if (!ok) {
      antMsg.error("Copy failed");
      return;
    }
    antMsg.success(successText);
    setCopied(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), COPIED_RESET_MS);
  };

  return { copied, copy };
}

/* ── Code block (syntax highlighted) ───────────────────────────────────── */
function CodeBlock({ lang, code }) {
  const { copied, copy } = useCopy("Code copied");

  return (
    <div
      style={{
        background: "#0b0b1a",
        border: "1px solid #2a2a4a",
        borderRadius: 12,
        overflow: "hidden",
        boxShadow: "0 6px 20px rgba(0, 0, 0, 0.35)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 14px",
          background: "#141428",
          borderBottom: "1px solid #2a2a4a",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", gap: 6 }}>
            {["#ff5f57", "#febc2e", "#28c840"].map((color) => (
              <span
                key={color}
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  background: color,
                  opacity: 0.85,
                }}
              />
            ))}
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: 0.8,
              textTransform: "uppercase",
              color: "var(--text-muted)",
            }}
          >
            {lang}
          </span>
        </div>

        <Button
          type="text"
          size="small"
          icon={
            copied ? (
              <CheckOutlined style={{ color: "var(--online-status)" }} />
            ) : (
              <CopyOutlined />
            )
          }
          onClick={() => copy(code)}
          style={{
            color: copied ? "var(--online-status)" : "var(--text-highlight)",
            fontSize: 12,
            borderRadius: 6,
            background: "rgba(255, 255, 255, 0.05)",
          }}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>

      <SyntaxHighlighter
        language={lang}
        style={oneDark}
        customStyle={{
          margin: 0,
          padding: "14px 16px",
          background: "transparent",
          fontSize: 13,
          lineHeight: 1.6,
        }}
        codeTagProps={{
          style: { fontFamily: "'Fira Code', 'JetBrains Mono', monospace" },
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

/* ── Markdown element styles ───────────────────────────────────────────── */
const gradientText = {
  background: "var(--brand-gradient)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
  backgroundClip: "text",
};

const headingBase = { margin: "8px 0 0", fontWeight: 700, lineHeight: 1.3 };

const markdownComponents = {
  h1: ({ children }) => (
    <h1 style={{ ...headingBase, fontSize: 22, ...gradientText }}>
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2
      style={{
        ...headingBase,
        fontSize: 19,
        paddingBottom: 6,
        borderBottom: "1px solid rgba(102, 126, 234, 0.25)",
        ...gradientText,
      }}
    >
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3
      style={{
        ...headingBase,
        fontSize: 16,
        color: "var(--accent-light)",
        paddingLeft: 10,
        borderLeft: "3px solid var(--primary-color)",
      }}
    >
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4
      style={{ ...headingBase, fontSize: 14, color: "var(--text-highlight)" }}
    >
      {children}
    </h4>
  ),
  p: ({ children }) => <p style={{ margin: 0 }}>{children}</p>,
  strong: ({ children }) => (
    <strong style={{ color: "#fff", fontWeight: 700 }}>{children}</strong>
  ),
  em: ({ children }) => (
    <em style={{ color: "var(--text-highlight)" }}>{children}</em>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        color: "var(--accent-light)",
        textDecoration: "underline",
        textUnderlineOffset: 3,
      }}
    >
      {children}
    </a>
  ),
  ul: ({ children }) => (
    <ul
      style={{
        margin: 0,
        paddingLeft: 22,
        display: "flex",
        flexDirection: "column",
        gap: 4,
      }}
    >
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol
      style={{
        margin: 0,
        paddingLeft: 24,
        display: "flex",
        flexDirection: "column",
        gap: 4,
      }}
    >
      {children}
    </ol>
  ),
  li: ({ children }) => <li style={{ paddingLeft: 2 }}>{children}</li>,
  blockquote: ({ children }) => (
    <blockquote
      style={{
        margin: 0,
        padding: "8px 14px",
        borderLeft: "3px solid var(--primary-color)",
        background: "rgba(102, 126, 234, 0.08)",
        borderRadius: "0 8px 8px 0",
        color: "var(--text-highlight)",
      }}
    >
      {children}
    </blockquote>
  ),
  hr: () => (
    <hr
      style={{
        border: "none",
        height: 1,
        background: "rgba(102, 126, 234, 0.25)",
        margin: "6px 0",
      }}
    />
  ),
  table: ({ children }) => (
    <div
      style={{
        overflowX: "auto",
        border: "1px solid #2a2a4a",
        borderRadius: 10,
      }}
    >
      <table
        style={{ borderCollapse: "collapse", width: "100%", fontSize: 13 }}
      >
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead style={{ background: "rgba(102, 126, 234, 0.14)" }}>
      {children}
    </thead>
  ),
  th: ({ children }) => (
    <th
      style={{
        padding: "8px 12px",
        textAlign: "left",
        fontWeight: 600,
        color: "var(--accent-light)",
        borderBottom: "1px solid #2a2a4a",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td style={{ padding: "8px 12px", borderBottom: "1px solid #1e1e3a" }}>
      {children}
    </td>
  ),
  // Inline code only. Block code is handled by `pre` below.
  code: ({ children }) => (
    <code
      style={{
        background: "rgba(102, 126, 234, 0.16)",
        border: "1px solid rgba(102, 126, 234, 0.25)",
        color: "#c4b5fd",
        padding: "1px 6px",
        borderRadius: 6,
        fontSize: "0.88em",
        fontFamily: "'Fira Code', 'JetBrains Mono', monospace",
      }}
    >
      {children}
    </code>
  ),
  // Block code: react-markdown wraps it as <pre><code className="language-x">
  pre: ({ children }) => {
    const codeEl = React.Children.toArray(children)[0];
    if (!React.isValidElement(codeEl)) return <pre>{children}</pre>;

    const match = /language-(\S+)/.exec(codeEl.props.className || "");
    const code = String(codeEl.props.children ?? "").replace(/\n$/, "");

    return <CodeBlock lang={match ? match[1] : "text"} code={code} />;
  },
};

/* ── Markdown renderer (memoized so old messages don't re-render) ──────── */
const MarkdownContent = memo(function MarkdownContent({ content }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
        fontSize: 14,
        lineHeight: 1.7,
        color: "var(--text-white)",
        wordBreak: "break-word",
      }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});

/* ── Thinking indicator + streaming cursor ─────────────────────────────── */
function ThinkingDots() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ display: "flex", gap: 5 }}>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "var(--primary-color)",
              animation: "azBounce 1.2s infinite ease-in-out",
              animationDelay: `${i * 0.16}s`,
            }}
          />
        ))}
      </div>
      <span style={{ color: "var(--text-muted)", fontSize: 13 }}>
        Thinking locally...
      </span>
    </div>
  );
}

function StreamingCursor() {
  return (
    <span
      style={{
        display: "inline-block",
        width: 8,
        height: 16,
        marginTop: 6,
        borderRadius: 2,
        background: "var(--primary-color)",
        animation: "azBlink 1s infinite",
      }}
    />
  );
}

/* ── Copy whole response button ────────────────────────────────────────── */
function CopyMessageButton({ text, visible }) {
  const { copied, copy } = useCopy("Response copied");

  return (
    <Button
      type="text"
      size="small"
      icon={
        copied ? (
          <CheckOutlined style={{ color: "var(--online-status)" }} />
        ) : (
          <CopyOutlined />
        )
      }
      onClick={() => copy(text)}
      style={{
        color: "var(--text-dim)",
        fontSize: 11,
        height: 22,
        padding: "0 6px",
        opacity: visible || copied ? 1 : 0,
        transition: "opacity 0.15s",
      }}
    >
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

/* ── Avatar ────────────────────────────────────────────────────────────── */
function MessageAvatar({ isUser, user }) {
  if (isUser) {
    return (
      <UserAvatar
        name={user?.username}
        size={34}
        image={getProfileImage(user)}
      />
    );
  }

  return (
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
        boxShadow: "0 0 14px rgba(102, 126, 234, 0.45)",
      }}
    >
      <RobotOutlined />
    </div>
  );
}

/* ── Single message ────────────────────────────────────────────────────── */
function MessageItem({ msg, user, isStreamingLast }) {
  const [hovered, setHovered] = useState(false);
  const isUser = msg.role === "user";
  const canCopy = Boolean(msg.content) && !isStreamingLast;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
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
        boxShadow: isUser ? "none" : "0 4px 24px rgba(0, 0, 0, 0.25)",
        animation: "azFadeIn 0.25s ease",
      }}
    >
      <MessageAvatar isUser={isUser} user={user} />

      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Header: name + copy + time */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <span
            style={{
              fontWeight: 600,
              fontSize: 13,
              color: isUser ? "var(--text-highlight)" : "var(--accent-light)",
            }}
          >
            {isUser ? user?.username : "AZ AI"}
          </span>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {canCopy && (
              <CopyMessageButton text={msg.content} visible={hovered} />
            )}
            <span style={{ fontSize: 11, color: "var(--text-dim)" }}>
              {new Date(msg.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        </div>

        {/* Body (Attachments + Text) */}
        {Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: msg.content ? 10 : 0,
            }}
          >
            {msg.attachments.map((att, idx) => {
              const isImage =
                att.type?.startsWith("image/") && (att.previewUrl || att.url);
              const isPdf =
                att.type === "application/pdf" || att.name?.endsWith(".pdf");

              if (isImage) {
                return (
                  <div
                    key={`${att.name}-${idx}`}
                    style={{
                      borderRadius: 8,
                      overflow: "hidden",
                      border: "1px solid rgba(255,255,255,0.18)",
                      maxWidth: 180,
                    }}
                  >
                    <Image
                      src={att.previewUrl || att.url}
                      alt={att.name}
                      style={{
                        maxHeight: 140,
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                    <div
                      style={{
                        padding: "3px 8px",
                        fontSize: 11,
                        background: "rgba(0,0,0,0.45)",
                        color: "#e6e6fa",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {att.name}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={`${att.name}-${idx}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "6px 10px",
                    borderRadius: 8,
                    background: "rgba(0, 0, 0, 0.28)",
                    border: "1px solid rgba(255, 255, 255, 0.16)",
                    maxWidth: 220,
                  }}
                >
                  {isPdf ? (
                    <FilePdfOutlined
                      style={{ fontSize: 18, color: "#ff7875" }}
                    />
                  ) : (
                    <FileTextOutlined
                      style={{ fontSize: 18, color: "#91caff" }}
                    />
                  )}
                  <div style={{ overflow: "hidden" }}>
                    <div
                      title={att.name}
                      style={{
                        fontSize: 12,
                        fontWeight: 500,
                        color: "#fff",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {att.name}
                    </div>
                    {att.size !== null && (
                      <div
                        style={{
                          fontSize: 10,
                          color: "rgba(255,255,255,0.65)",
                        }}
                      >
                        {formatBytes(att.size)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {msg.content ? (
          <>
            <MarkdownContent content={msg.content} />
            {isStreamingLast && <StreamingCursor />}
          </>
        ) : (
          isStreamingLast && <ThinkingDots />
        )}
      </div>
    </div>
  );
}

/* ── List ──────────────────────────────────────────────────────────────── */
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
      <style>{AI_KEYFRAMES}</style>

      {messages.map((msg, index) => (
        <MessageItem
          key={msg.id}
          msg={msg}
          user={user}
          isStreamingLast={
            msg.role !== "user" && sending && index === messages.length - 1
          }
        />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
