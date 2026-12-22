import React, { useState } from "react";
import { Avatar, Button, Tag } from "antd";
import { TeamOutlined, EyeInvisibleOutlined } from "@ant-design/icons";
import GroupMembersModal from "../../ChatSection/components/Groupmembersmodal";

export default function GroupHeader({ group, currentUserId, onGroupUpdated }) {
  const [showMembers, setShowMembers] = useState(false);

  if (!group) return null;

  const isAnonymous = Boolean(group.isAnonymous);
  const onlineCount = group.members?.filter((m) => m.isOnline).length || 0;

  return (
    <>
      <div
        style={{
          padding: "14px 20px",
          borderBottom: isAnonymous ? "1px solid #14532d" : "1px solid #1e1e3a",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: isAnonymous
            ? "linear-gradient(90deg, #0b1120 0%, #0f172a 100%)"
            : "var(--theme-bg-light)",
          margin: "12px 15px 3px",
          borderRadius: "11px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Avatar
            style={{
              background: isAnonymous ? "#020617" : "#764ba2",
              border: isAnonymous ? "1.5px solid #22c55e" : "none",
              color: isAnonymous ? "#22c55e" : "#fff",
              boxShadow: isAnonymous
                ? "0 0 12px rgba(34, 197, 94, 0.25)"
                : "none",
            }}
            icon={isAnonymous ? <EyeInvisibleOutlined /> : <TeamOutlined />}
          />
          <div>
            <div
              style={{
                color: "#fff",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              {group.name}
              {isAnonymous && (
                <Tag
                  color="green"
                  style={{
                    fontSize: 10,
                    margin: 0,
                    background: "rgba(34, 197, 94, 0.12)",
                    border: "1px solid rgba(34, 197, 94, 0.35)",
                    color: "#4ade80",
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                >
                  ANON MODE
                </Tag>
              )}
            </div>
            <div style={{ color: "#666", fontSize: 11 }}>
              {isAnonymous
                ? `${group.members?.length || 0} hidden members · identities masked`
                : `${group.members?.length || 0} members · ${onlineCount} online`}
            </div>
          </div>
        </div>

        <Button
          icon={isAnonymous ? <EyeInvisibleOutlined /> : <TeamOutlined />}
          onClick={() => setShowMembers(true)}
          style={{
            background: isAnonymous ? "#020617" : "#1a1a2e",
            border: isAnonymous ? "1px solid #166534" : "1px solid #2a2a4a",
            color: isAnonymous ? "#4ade80" : "#a78bfa",
            borderRadius: 8,
          }}
        >
          {isAnonymous ? "Aliases" : "Members"}
        </Button>
      </div>

      <GroupMembersModal
        open={showMembers}
        onClose={() => setShowMembers(false)}
        group={group}
        currentUserId={currentUserId}
        onGroupUpdated={onGroupUpdated}
      />
    </>
  );
}
