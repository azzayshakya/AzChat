import React, { useState } from "react";
import { Button, Input, Empty } from "antd";
import {
  PlusOutlined,
  RobotOutlined,
  CodeOutlined,
  HistoryOutlined,
  SearchOutlined,
  WifiOutlined,
} from "@ant-design/icons";
import UserAvatar from "../../../components/UserAvatar.jsx";
import { getProfileImage } from "../../../utils/getProfileImage.js";
import { USER_ROLES } from "../../../utils/Enum.js";
import SessionItem from "./components/SessionItem.jsx";

export function AISideBar({
  currentUser,
  sessions,
  activeSessionId,
  mode,
  selectedModel,
  ollamaOnline,
  onSelectSession,
  onNewChat,
  onSelectMode,
  onDeleteSession,
}) {
  const [searchQ, setSearchQ] = useState("");

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(searchQ.toLowerCase())
  );

  const modeBtnStyle = (active) => ({
    display: "flex",
    alignItems: "center",
    gap: 10,
    margin: "6px 15px",
    padding: "10px 14px",
    borderRadius: 11,
    cursor: "pointer",
    fontSize: 13,
    fontWeight: active ? 600 : 500,
    color: active ? "#fff" : "var(--text-highlight)",
    background: active ? "var(--theme-bg-light)" : "transparent",
    outline: active ? "1px solid rgba(102, 126, 234, 0.5)" : "none",
    transition: "all 0.15s",
  });

  return (
    <div
      style={{
        width: 300,
        borderRight: "1px solid #1e1e3a",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        minWidth: 0,
        background: "var(--dark-bg)",
      }}
    >
      {/* Top User Profile Card (Matches AZChat SideBar) */}
      <div
        style={{
          padding: "16px 16px 12px",
          borderBottom: "1px solid #1e1e3a",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
          background: "var(--theme-bg-light)",
          margin: "12px 15px 8px",
          borderRadius: 11,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <UserAvatar
            name={currentUser?.username}
            size={40}
            image={getProfileImage(currentUser)}
          />
          <div>
            <div
              className={
                currentUser?.role === USER_ROLES.ADMIN
                  ? "admin_text_color_main"
                  : currentUser?.role === USER_ROLES.DEVELOPER
                    ? "developer_text_color_main"
                    : ""
              }
              style={{ color: "#fff", fontWeight: 600, fontSize: "1rem" }}
            >
              {currentUser?.username}
            </div>
            <div
              style={{
                color: "#667eea",
                fontSize: 11,
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <WifiOutlined /> LAN • AI Mode
            </div>
          </div>
        </div>
      </div>

      {/* New AI Chat Primary CTA */}
      <div style={{ padding: "6px 15px 10px", flexShrink: 0 }}>
        <Button
          block
          icon={<PlusOutlined />}
          onClick={() => onNewChat(mode)}
          style={{
            background: "var(--brand-gradient)",
            border: "none",
            color: "#fff",
            borderRadius: 10,
            height: 40,
            fontWeight: 600,
            boxShadow: "0 4px 14px rgba(102, 126, 234, 0.3)",
          }}
        >
          New AI Chat
        </Button>
      </div>

      {/* Persona / Mode Switcher */}
      <div style={{ flexShrink: 0, marginBottom: 8 }}>
        <div
          onClick={() => onSelectMode("assistant")}
          style={modeBtnStyle(mode === "assistant")}
        >
          <RobotOutlined
            style={{ color: "var(--accent-light)", fontSize: 16 }}
          />
          <span>AI Assistant</span>
        </div>

        <div
          onClick={() => onSelectMode("coder")}
          style={modeBtnStyle(mode === "coder")}
        >
          <CodeOutlined
            style={{ color: "var(--primary-color)", fontSize: 16 }}
          />
          <span>Coding Partner</span>
        </div>
      </div>

      {/* History Header & Search */}
      <div
        style={{
          padding: "8px 15px 6px",
          borderTop: "1px solid #1e1e3a",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            color: "var(--text-muted)",
            fontSize: 12,
            fontWeight: 600,
            marginBottom: 8,
          }}
        >
          <HistoryOutlined />
          <span>History</span>
        </div>

        <Input
          prefix={<SearchOutlined style={{ color: "var(--text-highlight)" }} />}
          placeholder="Search AI chats..."
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          style={{
            background: "#1a1a2e",
            border: "1px solid #2a2a4a",
            color: "#fff",
            borderRadius: 8,
          }}
          allowClear
        />
      </div>

      {/* Saved AI Conversations List */}
      <div style={{ flex: 1, overflowY: "auto", paddingTop: 4 }}>
        {filteredSessions.length === 0 ? (
          <Empty
            description={
              <span style={{ color: "var(--text-dim)", fontSize: 12 }}>
                {searchQ ? "No matching chats" : "No AI history yet"}
              </span>
            }
            style={{ paddingTop: 32 }}
          />
        ) : (
          filteredSessions.map((session) => (
            <SessionItem
              key={session.id}
              session={session}
              isSelected={session.id === activeSessionId}
              onSelect={onSelectSession}
              onDelete={onDeleteSession}
            />
          ))
        )}
      </div>

      {/* Bottom Local Ollama Status Footer */}
      <div
        style={{
          padding: "12px 16px",
          borderTop: "1px solid #1e1e3a",
          background: "var(--dark-bg-light)",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: "var(--text-highlight)",
            marginBottom: 4,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          Ollama: {selectedModel}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 11,
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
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
            {ollamaOnline ? "Connected (Local)" : "Disconnected"}
          </span>
          <span style={{ color: "var(--text-dim)" }}>127.0.0.1:11434</span>
        </div>
      </div>
    </div>
  );
}
