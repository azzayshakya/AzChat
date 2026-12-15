import React, { useState } from "react";
import { Modal, Input, Button, Tag, Tooltip, message as antMsg } from "antd";
import {
  TeamOutlined,
  GlobalOutlined,
  LockOutlined,
  CrownOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
  CheckCircleFilled,
  InfoCircleOutlined,
} from "@ant-design/icons";
import { api } from "../../../../api.js";
import { USER_ROLES } from "../../../../utils/Enum.js";

export default function CreateGroupModal({
  open,
  currentUser,
  onClose,
  onCreated,
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [groupType, setGroupType] = useState("general");
  const [loading, setLoading] = useState(false);

  const canCreatePublic =
    currentUser?.role === USER_ROLES.ADMIN ||
    currentUser?.role === USER_ROLES.DEVELOPER;

  const handleClose = () => {
    setName("");
    setDescription("");
    setGroupType("general");
    onClose();
  };

  const handleCreate = async () => {
    if (!name.trim()) return antMsg.error("Group name is required");
    if (name.trim().length < 2) {
      return antMsg.error("Group name must be at least 2 characters");
    }

    setLoading(true);
    try {
      const { data } = await api.post("/groups", {
        name: name.trim(),
        description: description.trim(),
        type: canCreatePublic ? groupType : "general",
      });
      antMsg.success(
        `${groupType === "public" ? "Public" : "General"} group created`
      );
      onCreated(data.data);
      handleClose();
    } catch (err) {
      antMsg.error(err?.response?.data?.error || "Failed to create group");
    } finally {
      setLoading(false);
    }
  };

  const typeOptions = [
    {
      key: "general",
      title: "General Group",
      subtitle: "Invite-only • Visible strictly to added members",
      icon: <LockOutlined />,
      accent: "#7c3aed",
      glow: "rgba(124, 58, 237, 0.18)",
      disabled: false,
      badge: "Default",
    },
    {
      key: "public",
      title: "Public Channel",
      subtitle: "Open on LAN • Visible & accessible to everyone",
      icon: <GlobalOutlined />,
      accent: "#10b981",
      glow: "rgba(16, 185, 129, 0.16)",
      disabled: !canCreatePublic,
      badge: canCreatePublic ? "Admin / Dev" : "Restricted",
    },
  ];

  const groupRoles = [
    {
      role: "Owner (You)",
      desc: "Full control, promote/demote admins, change type & delete",
      icon: <CrownOutlined style={{ color: "#f59e0b" }} />,
      color: "gold",
    },
    {
      role: "Admin",
      desc: "Edit group details, add/remove members & switch visibility",
      icon: <SafetyCertificateOutlined style={{ color: "#818cf8" }} />,
      color: "purple",
    },
    {
      role: "Member",
      desc: "Send messages, reply in threads & share LAN files",
      icon: <UserOutlined style={{ color: "#34d399" }} />,
      color: "cyan",
    },
  ];

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      footer={null}
      width={480}
      centered
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background:
                groupType === "public"
                  ? "linear-gradient(135deg, #10b981, #059669)"
                  : "linear-gradient(135deg, #667eea, #764ba2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              color: "#fff",
              boxShadow: "0 4px 14px rgba(102, 126, 234, 0.35)",
              transition: "all 0.25s ease",
            }}
          >
            {groupType === "public" ? <GlobalOutlined /> : <TeamOutlined />}
          </div>
          <div>
            <div
              style={{
                color: "#f8fafc",
                fontSize: 16,
                fontWeight: 600,
                lineHeight: 1.2,
              }}
            >
              Create New Group
            </div>
            <div style={{ color: "#64748b", fontSize: 12, fontWeight: 400 }}>
              Configure visibility, workspace info & member roles
            </div>
          </div>
        </div>
      }
      styles={{
        content: {
          background: "#0d0d1a",
          border: "1px solid #1e1e38",
          borderRadius: 16,
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.65)",
          padding: "20px 24px",
        },
        header: {
          background: "transparent",
          borderBottom: "1px solid #1b1b32",
          paddingBottom: 14,
          marginBottom: 16,
        },
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* ─── Group Visibility Selector ─────────────────────────────────── */}
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                color: "#cbd5e1",
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: "0.03em",
                textTransform: "uppercase",
              }}
            >
              Group Visibility
            </span>
            {!canCreatePublic && (
              <Tooltip title="Only system Admins or Developers can create Public groups">
                <span
                  style={{
                    color: "#64748b",
                    fontSize: 11,
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <InfoCircleOutlined /> Public requires Admin/Dev role
                </span>
              </Tooltip>
            )}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 10,
            }}
          >
            {typeOptions.map((opt) => {
              const active = groupType === opt.key;
              return (
                <div
                  key={opt.key}
                  onClick={() => {
                    if (!opt.disabled) setGroupType(opt.key);
                  }}
                  style={{
                    position: "relative",
                    padding: "12px 14px",
                    borderRadius: 12,
                    background: active ? opt.glow : "#141428",
                    border: active
                      ? `1.5px solid ${opt.accent}`
                      : "1.5px solid #22223e",
                    cursor: opt.disabled ? "not-allowed" : "pointer",
                    opacity: opt.disabled ? 0.45 : 1,
                    transition: "all 0.18s ease",
                    userSelect: "none",
                  }}
                >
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
                        color: active ? opt.accent : "#94a3b8",
                        fontSize: 16,
                      }}
                    >
                      {opt.icon}
                    </span>
                    {active ? (
                      <CheckCircleFilled
                        style={{ color: opt.accent, fontSize: 15 }}
                      />
                    ) : (
                      <span
                        style={{
                          fontSize: 10,
                          color: "#64748b",
                          background: "rgba(255,255,255,0.04)",
                          padding: "1px 6px",
                          borderRadius: 6,
                        }}
                      >
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      color: "#f1f5f9",
                      fontWeight: 600,
                      fontSize: 13,
                      marginBottom: 2,
                    }}
                  >
                    {opt.title}
                  </div>
                  <div
                    style={{
                      color: "#64748b",
                      fontSize: 11,
                      lineHeight: 1.35,
                    }}
                  >
                    {opt.subtitle}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ─── Group Name Input ──────────────────────────────────────────── */}
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 6,
            }}
          >
            <span style={{ color: "#cbd5e1", fontSize: 12, fontWeight: 500 }}>
              Group Name <span style={{ color: "#f43f5e" }}>*</span>
            </span>
            <span style={{ color: "#64748b", fontSize: 11 }}>
              {name.length}/50
            </span>
          </div>
          <Input
            placeholder={
              groupType === "public"
                ? "e.g. #announcements, #engineering-lan"
                : "e.g. Backend Squad, Project Alpha"
            }
            value={name}
            onChange={(e) => setName(e.target.value)}
            onPressEnter={handleCreate}
            maxLength={50}
            style={{
              background: "#141428",
              border: "1px solid #262646",
              color: "#fff",
              borderRadius: 10,
              height: 40,
              fontSize: 13,
            }}
          />
        </div>

        {/* ─── Description Input ─────────────────────────────────────────── */}
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 6,
            }}
          >
            <span style={{ color: "#cbd5e1", fontSize: 12, fontWeight: 500 }}>
              Description{" "}
              <span style={{ color: "#64748b", fontWeight: 400 }}>
                (optional)
              </span>
            </span>
            <span style={{ color: "#64748b", fontSize: 11 }}>
              {description.length}/200
            </span>
          </div>
          <Input.TextArea
            placeholder="What is this group about?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={200}
            rows={2}
            style={{
              background: "#141428",
              border: "1px solid #262646",
              color: "#fff",
              borderRadius: 10,
              fontSize: 13,
              resize: "none",
            }}
          />
        </div>

        {/* ─── Group Roles & Permissions Card ────────────────────────────── */}
        <div
          style={{
            background: "#121224",
            border: "1px solid #1e1e3a",
            borderRadius: 12,
            padding: "10px 12px",
          }}
        >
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
                color: "#94a3b8",
                fontSize: 11,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Group Role Hierarchy
            </span>
            <Tag
              color={groupType === "public" ? "green" : "purple"}
              style={{ margin: 0, fontSize: 10, borderRadius: 6 }}
            >
              {groupType === "public"
                ? "Auto-join on message"
                : "Admin invite required"}
            </Tag>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {groupRoles.map((item) => (
              <div
                key={item.role}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "6px 8px",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.02)",
                }}
              >
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 7,
                    background: "rgba(255,255,255,0.04)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      color: "#e2e8f0",
                      fontSize: 12,
                      fontWeight: 600,
                      lineHeight: 1.2,
                    }}
                  >
                    {item.role}
                  </div>
                  <div
                    style={{
                      color: "#64748b",
                      fontSize: 11,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ─── Footer Actions ────────────────────────────────────────────── */}
        <div
          style={{
            display: "flex",
            gap: 10,
            marginTop: 2,
          }}
        >
          <Button
            onClick={handleClose}
            style={{
              flex: 1,
              height: 40,
              borderRadius: 10,
              background: "#16162c",
              border: "1px solid #262646",
              color: "#94a3b8",
              fontWeight: 500,
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            loading={loading}
            disabled={!name.trim()}
            style={{
              flex: 2,
              height: 40,
              borderRadius: 10,
              background:
                groupType === "public"
                  ? "linear-gradient(135deg, #10b981, #059669)"
                  : "linear-gradient(135deg, #667eea, #764ba2)",
              border: "none",
              color: "#fff",
              fontWeight: 600,
              boxShadow: "0 4px 14px rgba(102, 126, 234, 0.3)",
            }}
          >
            {groupType === "public"
              ? "Create Public Group"
              : "Create General Group"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
