import React, { useState, useEffect } from "react";
import { Spin } from "antd";
import { api } from "../../../api";
import { theme } from "../../../theme";

export default function UserDetailModal({
  userId,
  isOnline,
  onClose,
  onUserUpdated,
  onRequestDelete,
  showToast,
}) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);

    api
      .get(`/admin/users/${userId}`)
      .then(({ data }) => {
        if (!cancelled) setUser(data);
      })
      .catch(() => {
        if (!cancelled) showToast("Failed to load user details", "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, showToast]);

  if (!userId) return null;

  const handleToggleBlock = async () => {
    if (!user || saving) return;
    setSaving(true);
    try {
      const nextState = !user.isBlocked;
      await api.patch(`/admin/users/${user.id}/block`, {
        isBlocked: nextState,
      });
      setUser((prev) => ({ ...prev, isBlocked: nextState }));
      showToast(nextState ? "User blocked" : "User unblocked");
      onUserUpdated?.();
    } catch {
      showToast("Failed to update block status", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (newRole) => {
    if (!user || saving || newRole === user.role) return;
    setSaving(true);
    try {
      await api.patch(`/admin/users/${user.id}/role`, { role: newRole });
      setUser((prev) => ({ ...prev, role: newRole }));
      showToast(`Role updated to ${newRole}`);
      onUserUpdated?.();
    } catch {
      showToast("Failed to update user role", "error");
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (iso) =>
    iso
      ? new Date(iso).toLocaleString([], {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "Never";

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
          maxWidth: 560,
          maxHeight: "88vh",
          overflowY: "auto",
          padding: 24,
          boxShadow: theme.shadowLg,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {loading || !user ? (
          <div
            style={{ display: "flex", justifyContent: "center", padding: 50 }}
          >
            <Spin size="large" />
          </div>
        ) : (
          <>
            {/* Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: `1px solid ${theme.border}`,
                paddingBottom: 16,
                marginBottom: 18,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: "50%",
                    background: theme.gradientPrimary,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 18,
                  }}
                >
                  {user.username?.[0]?.toUpperCase() || "?"}
                </div>
                <div>
                  <div
                    style={{
                      color: theme.textPrimary,
                      fontWeight: 700,
                      fontSize: 16,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    {user.username}
                    <span
                      style={{
                        fontSize: 11,
                        padding: "2px 8px",
                        borderRadius: 6,
                        background: isOnline
                          ? `${theme.online}22`
                          : theme.bgHover,
                        color: isOnline ? theme.online : theme.textMuted,
                        border: `1px solid ${
                          isOnline ? `${theme.online}55` : theme.border
                        }`,
                      }}
                    >
                      {isOnline ? "Online" : "Offline"}
                    </span>
                    {user.isBlocked && (
                      <span
                        style={{
                          fontSize: 11,
                          padding: "2px 8px",
                          borderRadius: 6,
                          background: theme.dangerBg,
                          color: theme.danger,
                          border: `1px solid ${theme.dangerBorder}`,
                        }}
                      >
                        Blocked
                      </span>
                    )}
                  </div>
                  <div style={{ color: theme.textMuted, fontSize: 12 }}>
                    {user.email} · ID: {user.id}
                  </div>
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

            {/* Activity & Account Info Grid (No Password) */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: 10,
                marginBottom: 18,
              }}
            >
              <InfoBox label="Joined Chat" value={formatDate(user.createdAt)} />
              <InfoBox
                label="Last Active"
                value={formatDate(user.lastActive)}
              />
              <InfoBox
                label="Groups Created"
                value={user.createdGroups?.length ?? 0}
              />
              <InfoBox
                label="Groups Joined"
                value={user.joinedGroups?.length ?? 0}
              />
            </div>

            {/* Role & Block Controls */}
            <div
              style={{
                background: theme.bgCard,
                border: `1px solid ${theme.border}`,
                borderRadius: theme.radius,
                padding: 14,
                marginBottom: 18,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <div
                  style={{
                    color: theme.textMuted,
                    fontSize: 11,
                    marginBottom: 4,
                  }}
                >
                  Account Role
                </div>
                <select
                  value={user.role || "user"}
                  disabled={saving}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  style={{
                    background: theme.bgPanel,
                    color: theme.textPrimary,
                    border: `1px solid ${theme.borderLight}`,
                    borderRadius: theme.radiusSm,
                    padding: "6px 12px",
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  <option value="user">User</option>
                  <option value="moderator">Moderator</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  disabled={saving}
                  onClick={handleToggleBlock}
                  style={{
                    background: user.isBlocked
                      ? `${theme.online}22`
                      : theme.dangerBg,
                    border: `1px solid ${
                      user.isBlocked ? theme.online : theme.dangerBorder
                    }`,
                    color: user.isBlocked ? theme.online : theme.danger,
                    borderRadius: theme.radiusSm,
                    padding: "7px 14px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {user.isBlocked ? "Unblock User" : "Block User"}
                </button>

                <button
                  disabled={saving}
                  onClick={() => {
                    onClose();
                    onRequestDelete(user);
                  }}
                  style={{
                    background: "transparent",
                    border: `1px solid ${theme.dangerBorder}`,
                    color: theme.danger,
                    borderRadius: theme.radiusSm,
                    padding: "7px 14px",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Delete
                </button>
              </div>
            </div>

            {/* Groups List with Role */}
            <div>
              <div
                style={{
                  color: theme.textPrimary,
                  fontWeight: 700,
                  fontSize: 13,
                  marginBottom: 8,
                }}
              >
                Groups & Membership Roles ({user.joinedGroups?.length || 0})
              </div>

              {!user.joinedGroups || user.joinedGroups.length === 0 ? (
                <div
                  style={{
                    color: theme.textDim,
                    fontSize: 12,
                    padding: 14,
                    background: theme.bgCard,
                    borderRadius: theme.radius,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  This user has not created or joined any groups.
                </div>
              ) : (
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  {user.joinedGroups.map((g) => (
                    <div
                      key={g.id}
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
                      <div>
                        <span
                          style={{
                            color: theme.textPrimary,
                            fontSize: 13,
                            fontWeight: 600,
                          }}
                        >
                          {g.name}
                        </span>
                        <span
                          style={{
                            color: theme.textDim,
                            fontSize: 11,
                            marginLeft: 8,
                          }}
                        >
                          ({g.type} · {g.status})
                        </span>
                      </div>

                      <span
                        style={{
                          background: `${theme.primary}22`,
                          color: theme.primaryLighter,
                          border: `1px solid ${theme.primary}55`,
                          borderRadius: 6,
                          padding: "2px 8px",
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: "capitalize",
                        }}
                      >
                        {g.role}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function InfoBox({ label, value }) {
  return (
    <div
      style={{
        background: theme.bgCard,
        border: `1px solid ${theme.border}`,
        borderRadius: theme.radius,
        padding: "10px 14px",
      }}
    >
      <div style={{ color: theme.textDim, fontSize: 11 }}>{label}</div>
      <div
        style={{
          color: theme.textPrimary,
          fontSize: 13,
          fontWeight: 600,
          marginTop: 2,
        }}
      >
        {value}
      </div>
    </div>
  );
}
