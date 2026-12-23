import React, { useState, useEffect } from "react";
import { api } from "../../../api";
import { theme } from "../../../theme";

const GROUP_TYPES = ["public", "private", "announcement"];

const STATUS_META = {
  active: {
    label: "Active",
    color: "#52c41a",
    desc: "Everyone in the group can view and send messages normally.",
  },
  restricted: {
    label: "Restricted",
    color: "#faad14",
    desc: "Members can read chat history, but sending new messages is disabled with a restriction notice.",
  },
  blocked: {
    label: "Blocked",
    color: "#ff4d4f",
    desc: "Group is hidden from all users' chat lists and history.",
  },
};

function formatDate(iso) {
  if (!iso) return "N/A";
  return new Date(iso).toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function GroupDetailModal({
  group,
  onlineIds = [],
  onClose,
  onGroupUpdated,
  showToast,
}) {
  const [type, setType] = useState(group?.type || "public");
  const [status, setStatus] = useState(group?.status || "active");
  const [saving, setSaving] = useState(false);

  // Sync local state whenever a different group is opened
  useEffect(() => {
    if (group) {
      setType(group.type || "public");
      setStatus(group.status || "active");
    }
  }, [group]);

  if (!group) return null;

  const handleSave = async (nextType, nextStatus) => {
    setSaving(true);
    try {
      await api.patch(`/admin/groups/${group.id}`, {
        type: nextType,
        status: nextStatus,
      });
      setType(nextType);
      setStatus(nextStatus);
      showToast("Group settings updated");
      onGroupUpdated?.();
    } catch {
      showToast("Failed to update group", "error");
    } finally {
      setSaving(false);
    }
  };

  const members = group.members || [];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.72)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: theme.bgPanel,
          border: `1px solid ${theme.border}`,
          borderRadius: theme.radiusLg,
          width: "100%",
          maxWidth: 600,
          maxHeight: "88vh",
          overflowY: "auto",
          padding: 24,
          boxShadow: theme.shadowLg,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            borderBottom: `1px solid ${theme.border}`,
            paddingBottom: 14,
            marginBottom: 18,
          }}
        >
          <div>
            <div
              style={{
                color: theme.textPrimary,
                fontSize: 17,
                fontWeight: 700,
              }}
            >
              👥 {group.name}
            </div>
            <div style={{ color: theme.textDim, fontSize: 11, marginTop: 4 }}>
              Created: {formatDate(group.createdAt)} · Last Active:{" "}
              {formatDate(group.lastActive)}
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              color: theme.textMuted,
              fontSize: 18,
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>

        {/* Group Type Selector */}
        <div style={{ marginBottom: 18 }}>
          <div
            style={{
              color: theme.textMuted,
              fontSize: 12,
              fontWeight: 600,
              marginBottom: 6,
            }}
          >
            Group Type
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {GROUP_TYPES.map((t) => {
              const active = type === t;
              return (
                <button
                  key={t}
                  disabled={saving}
                  onClick={() => handleSave(t, status)}
                  style={{
                    flex: 1,
                    padding: "8px 12px",
                    borderRadius: theme.radiusSm,
                    border: `1px solid ${active ? theme.primary : theme.border}`,
                    background: active ? `${theme.primary}22` : theme.bgCard,
                    color: active ? theme.primaryLighter : theme.textSecondary,
                    fontWeight: active ? 700 : 500,
                    fontSize: 12,
                    textTransform: "capitalize",
                    cursor: saving ? "not-allowed" : "pointer",
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        {/* Group Status Selector (Active / Restricted / Blocked) */}
        <div style={{ marginBottom: 20 }}>
          <div
            style={{
              color: theme.textMuted,
              fontSize: 12,
              fontWeight: 600,
              marginBottom: 6,
            }}
          >
            Group Access Status
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            {Object.entries(STATUS_META).map(([key, meta]) => {
              const active = status === key;
              return (
                <button
                  key={key}
                  disabled={saving}
                  onClick={() => handleSave(type, key)}
                  style={{
                    flex: 1,
                    padding: "9px 12px",
                    borderRadius: theme.radiusSm,
                    border: `1px solid ${active ? meta.color : theme.border}`,
                    background: active ? `${meta.color}22` : theme.bgCard,
                    color: active ? meta.color : theme.textSecondary,
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: saving ? "not-allowed" : "pointer",
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
          <div
            style={{
              background: theme.bgCard,
              border: `1px solid ${theme.border}`,
              borderRadius: theme.radiusSm,
              padding: "8px 12px",
              color: theme.textMuted,
              fontSize: 12,
            }}
          >
            {STATUS_META[status]?.desc}
          </div>
        </div>

        {/* Members List */}
        <div>
          <div
            style={{
              color: theme.textPrimary,
              fontSize: 13,
              fontWeight: 700,
              marginBottom: 8,
            }}
          >
            Group Members ({members.length})
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {members.map((m) => {
              const online = onlineIds.includes(m.id);
              const isOwner = m.role === "owner";

              return (
                <div
                  key={m.id}
                  style={{
                    background: theme.bgCard,
                    border: `1px solid ${theme.border}`,
                    borderRadius: theme.radiusSm,
                    padding: "8px 12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 10 }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: online ? theme.online : theme.textDim,
                      }}
                    />
                    <div>
                      <div
                        style={{
                          color: theme.textPrimary,
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        {m.username}
                      </div>
                      <div style={{ color: theme.textDim, fontSize: 11 }}>
                        {m.email || m.id}
                      </div>
                    </div>
                  </div>

                  <span
                    style={{
                      background: isOwner
                        ? `${theme.primary}22`
                        : theme.bgHover,
                      color: isOwner ? theme.primaryLighter : theme.textMuted,
                      border: `1px solid ${theme.border}`,
                      borderRadius: 6,
                      padding: "2px 8px",
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: "capitalize",
                    }}
                  >
                    {m.role}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
