import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Spin } from "antd";

import { api } from "../../api";
import { theme } from "../../theme";
import Tabs from "./components/Tabs";
import Navbar from "../../components/Navbar";
import StatCard from "./components/StatCard";
import RangeFilter from "./components/RangeFilter";
import ConfirmModal from "./components/ConfirmModel";
import UserDetailModal from "./components/UserDetailModal";
import GroupDetailModal from "./components/GroupDetailModal";

function Tag({ children, color }) {
  return (
    <span
      style={{
        background: color ? `${color}22` : theme.bgHover,
        border: `1px solid ${color ? `${color}66` : theme.border}`,
        borderRadius: 6,
        padding: "2px 8px",
        fontSize: 11,
        color: color || theme.textMuted,
        fontWeight: 600,
        textTransform: "capitalize",
      }}
    >
      {children}
    </span>
  );
}

function SectionHeader({ title, right }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 16,
      }}
    >
      <div style={{ color: theme.textPrimary, fontWeight: 700, fontSize: 15 }}>
        {title}
      </div>
      {right}
    </div>
  );
}

const TABS = [
  { key: "overview", label: "Overview & Users", icon: "📊" },
  { key: "groups", label: "Groups", icon: "👥" },
  { key: "chats", label: "Chats", icon: "💬" },
  { key: "connections", label: "Connections", icon: "🔗" },
];

export default function Admin() {
  const [allUsers, setAllUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [allGroups, setAllGroups] = useState([]);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // User search & filter
  const [userSearch, setUserSearch] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState("all"); // all | online | blocked

  // Modals
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Chats & Connections
  const [chatRange, setChatRange] = useState("all");
  const [chatStats, setChatStats] = useState(null);
  const [loadingChats, setLoadingChats] = useState(false);

  const [connRange, setConnRange] = useState("all");
  const [connections, setConnections] = useState(null);
  const [loadingConns, setLoadingConns] = useState(false);

  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const [usersRes, onlineRes, groupsRes] = await Promise.all([
        api.get("/admin/users"),
        api.get("/admin/online-users"),
        api.get("/admin/groups"),
      ]);
      setAllUsers(usersRes.data || []);
      setOnlineUsers(onlineRes.data.users || []);
      setAllGroups(groupsRes.data || []);
    } catch {
      showToast("Failed to load admin dashboard data", "error");
    } finally {
      setLoadingOverview(false);
    }
  }, [showToast]);

  const fetchChats = useCallback(async () => {
    setLoadingChats(true);
    try {
      const { data } = await api.get(`/admin/chats?range=${chatRange}`);
      setChatStats(data);
    } catch {
      showToast("Failed to load chat stats", "error");
    } finally {
      setLoadingChats(false);
    }
  }, [chatRange, showToast]);

  const fetchConnections = useCallback(async () => {
    setLoadingConns(true);
    try {
      const { data } = await api.get(`/admin/connections?range=${connRange}`);
      setConnections(data);
    } catch {
      showToast("Failed to load connections", "error");
    } finally {
      setLoadingConns(false);
    }
  }, [connRange, showToast]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  useEffect(() => {
    fetchConnections();
  }, [fetchConnections]);

  const onlineIds = useMemo(() => onlineUsers.map((u) => u.id), [onlineUsers]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return allUsers.filter((u) => {
      const matchesQuery =
        !q ||
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q);

      if (!matchesQuery) return false;
      if (userStatusFilter === "online") return onlineIds.includes(u.id);
      if (userStatusFilter === "blocked") return Boolean(u.isBlocked);
      return true;
    });
  }, [allUsers, userSearch, userStatusFilter, onlineIds]);

  const handleQuickBlock = async (e, user) => {
    e.stopPropagation();
    try {
      await api.patch(`/admin/users/${user.id}/block`, {
        isBlocked: !user.isBlocked,
      });
      showToast(user.isBlocked ? "User unblocked" : "User blocked");
      fetchOverview();
    } catch {
      showToast("Failed to update user status", "error");
    }
  };

  const handleDelete = async (userId) => {
    try {
      await api.delete(`/admin/users/${userId}`);
      setDeleteTarget(null);
      showToast("User deleted successfully");
      fetchOverview();
    } catch {
      showToast("Failed to delete user", "error");
    }
  };

  // ── OVERVIEW & USERS MANAGEMENT ────────────────────────────

  const renderOverview = () => {
    if (loadingOverview) return <CenteredSpin />;

    const blockedCount = allUsers.filter((u) => u.isBlocked).length;

    return (
      <div style={{ padding: 24 }}>
        {/* Top Stats Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
            gap: 16,
            marginBottom: 28,
          }}
        >
          <StatCard icon="👤" label="Total Users" value={allUsers.length} />
          <StatCard
            icon="🟢"
            label="Active / Online Now"
            value={onlineUsers.length}
            color="linear-gradient(135deg, #52c41a, #389e0d)"
          />
          <StatCard
            icon="👥"
            label="Total Groups"
            value={allGroups.length}
            color="linear-gradient(135deg, #722ed1, #531dab)"
          />
          <StatCard
            icon="🚫"
            label="Blocked Users"
            value={blockedCount}
            color="linear-gradient(135deg, #ff4d4f, #cf1322)"
          />
        </div>

        {/* Currently Online Strip */}
        <div
          style={{
            background: theme.bgCard,
            border: `1px solid ${theme.border}`,
            borderRadius: theme.radiusLg,
            padding: "14px 18px",
            marginBottom: 24,
          }}
        >
          <div
            style={{
              color: theme.textPrimary,
              fontSize: 13,
              fontWeight: 700,
              marginBottom: 10,
            }}
          >
            🟢 Currently Online ({onlineUsers.length})
          </div>
          {onlineUsers.length === 0 ? (
            <div style={{ color: theme.textDim, fontSize: 12 }}>
              No users online right now
            </div>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {onlineUsers.map((u) => (
                <button
                  key={u.id}
                  onClick={() => setSelectedUserId(u.id)}
                  style={{
                    background: theme.bgHover,
                    border: `1px solid ${theme.border}`,
                    borderRadius: 20,
                    padding: "5px 12px",
                    color: theme.textPrimary,
                    fontSize: 12,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: theme.online,
                    }}
                  />
                  {u.username}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Center User Management Card */}
        <div
          style={{
            background: theme.bgPanel,
            border: `1px solid ${theme.border}`,
            borderRadius: theme.radiusLg,
            padding: 20,
          }}
        >
          <SectionHeader
            title={`Manage Users (${filteredUsers.length})`}
            right={
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  type="text"
                  placeholder="Filter by name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  style={{
                    background: theme.bgCard,
                    border: `1px solid ${theme.borderLight}`,
                    borderRadius: theme.radius,
                    padding: "7px 12px",
                    color: theme.textPrimary,
                    fontSize: 13,
                    minWidth: 220,
                    outline: "none",
                  }}
                />
                {["all", "online", "blocked"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setUserStatusFilter(f)}
                    style={{
                      background:
                        userStatusFilter === f
                          ? theme.gradientPrimary
                          : theme.bgCard,
                      border: `1px solid ${theme.border}`,
                      borderRadius: theme.radius,
                      color: userStatusFilter === f ? "#fff" : theme.textMuted,
                      padding: "6px 12px",
                      fontSize: 12,
                      fontWeight: 600,
                      textTransform: "capitalize",
                      cursor: "pointer",
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            }
          />

          {filteredUsers.length === 0 ? (
            <EmptyState text="No matching users found" />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {filteredUsers.map((u) => {
                const isOnline = onlineIds.includes(u.id);
                return (
                  <div
                    key={u.id}
                    onClick={() => setSelectedUserId(u.id)}
                    style={{
                      background: theme.bgCard,
                      border: `1px solid ${theme.border}`,
                      borderRadius: theme.radius,
                      padding: "12px 16px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      cursor: "pointer",
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = theme.bgHover)
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = theme.bgCard)
                    }
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: "50%",
                          background: theme.gradientPrimary,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#fff",
                          fontWeight: 700,
                          fontSize: 15,
                          flexShrink: 0,
                        }}
                      >
                        {u.username?.[0]?.toUpperCase() || "?"}
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            color: theme.textPrimary,
                            fontWeight: 600,
                            fontSize: 13,
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          {u.username}
                          <Tag color={theme.primary}>{u.role || "user"}</Tag>
                        </div>
                        <div
                          style={{
                            color: theme.textDim,
                            fontSize: 11,
                            marginTop: 2,
                          }}
                        >
                          {u.email} · Created: {u.createdGroupsCount || 0}{" "}
                          groups · Joined: {u.joinedGroupsCount || 0} groups
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        flexShrink: 0,
                      }}
                    >
                      {isOnline ? (
                        <Tag color={theme.online}>Online</Tag>
                      ) : (
                        <Tag>Offline</Tag>
                      )}
                      {u.isBlocked && <Tag color={theme.danger}>Blocked</Tag>}

                      <button
                        onClick={(e) => handleQuickBlock(e, u)}
                        style={{
                          background: "transparent",
                          border: `1px solid ${
                            u.isBlocked ? theme.online : theme.dangerBorder
                          }`,
                          borderRadius: theme.radiusSm,
                          color: u.isBlocked ? theme.online : theme.danger,
                          cursor: "pointer",
                          padding: "5px 10px",
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {u.isBlocked ? "Unblock" : "Block"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  // ── GROUPS MANAGEMENT ──────────────────────────────────────

  const renderGroups = () => {
    if (loadingOverview) return <CenteredSpin />;

    const statusColors = {
      active: "#52c41a",
      restricted: "#faad14",
      blocked: "#ff4d4f",
    };

    return (
      <div style={{ padding: 24 }}>
        <SectionHeader title={`Running Groups (${allGroups.length})`} />

        {allGroups.length === 0 ? (
          <EmptyState text="No groups created yet" />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {allGroups.map((g) => (
              <div
                key={g.id}
                onClick={() => setSelectedGroup(g)}
                style={{
                  background: theme.bgCard,
                  border: `1px solid ${theme.border}`,
                  borderRadius: theme.radiusLg,
                  padding: "16px 20px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  flexWrap: "wrap",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = theme.bgHover)
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = theme.bgCard)
                }
              >
                <div>
                  <div
                    style={{
                      color: theme.textPrimary,
                      fontWeight: 700,
                      fontSize: 14,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    {g.name}
                    <Tag color={theme.primary}>{g.type}</Tag>
                    <Tag color={statusColors[g.status] || "#52c41a"}>
                      {g.status}
                    </Tag>
                  </div>
                  <div
                    style={{
                      color: theme.textDim,
                      fontSize: 11,
                      marginTop: 4,
                    }}
                  >
                    Owner: {g.createdBy?.username} · Members: {g.memberCount} ·
                    Created:{" "}
                    {g.createdAt
                      ? new Date(g.createdAt).toLocaleDateString()
                      : "N/A"}{" "}
                    · Last Active:{" "}
                    {g.lastActive
                      ? new Date(g.lastActive).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "N/A"}
                  </div>
                </div>

                <span
                  style={{
                    color: theme.primaryLighter,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  Manage Group →
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ── CHATS & CONNECTIONS ────────────────────────────────────

  const renderChats = () => (
    <div style={{ padding: 24 }}>
      <SectionHeader
        title="Chat Statistics"
        right={<RangeFilter value={chatRange} onChange={setChatRange} />}
      />
      {loadingChats ? (
        <CenteredSpin />
      ) : chatStats ? (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
              gap: 16,
              marginBottom: 28,
            }}
          >
            <StatCard
              icon="📨"
              label="Total Messages"
              value={chatStats.totalMessages}
            />
          </div>
          {chatStats.messages.length === 0 ? (
            <EmptyState text="No messages in this period" />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {chatStats.messages.slice(0, 50).map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    background: theme.bgCard,
                    border: `1px solid ${theme.border}`,
                    borderRadius: theme.radius,
                    padding: "10px 16px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      color: theme.primary,
                      fontSize: 11,
                      fontWeight: 600,
                      minWidth: 90,
                    }}
                  >
                    {new Date(msg.createdAt).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                  <div
                    style={{
                      color: theme.textSecondary,
                      fontSize: 13,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : null}
    </div>
  );

  const renderConnections = () => (
    <div style={{ padding: 24 }}>
      <SectionHeader
        title="User Connections"
        right={<RangeFilter value={connRange} onChange={setConnRange} />}
      />
      {loadingConns ? (
        <CenteredSpin />
      ) : connections ? (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
              gap: 16,
              marginBottom: 28,
            }}
          >
            <StatCard
              icon="🔗"
              label="Unique Pairs"
              value={connections.totalPairs}
            />
          </div>
          {connections.connections.length === 0 ? (
            <EmptyState text="No connections in this period" />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {connections.connections.map((conn, i) => (
                <div
                  key={i}
                  style={{
                    background: theme.bgCard,
                    border: `1px solid ${theme.border}`,
                    borderRadius: theme.radiusLg,
                    padding: "14px 18px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      color: theme.textPrimary,
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {conn.userA.username} ⇄ {conn.userB.username}
                  </div>
                  <Tag color={theme.primary}>{conn.totalMessages} msgs</Tag>
                </div>
              ))}
            </div>
          )}
        </>
      ) : null}
    </div>
  );

  return (
    <>
      <Navbar />
      <div
        style={{
          minHeight: "93vh",
          background: theme.bg,
          fontFamily: "system-ui",
        }}
      >
        <div
          style={{
            background: theme.bgPanel,
            borderBottom: `1px solid ${theme.border}`,
            padding: "18px 24px",
          }}
        >
          <div
            style={{ color: theme.textPrimary, fontWeight: 700, fontSize: 18 }}
          >
            ⚙️ Admin Dashboard
          </div>
          <div style={{ color: theme.textMuted, fontSize: 12, marginTop: 2 }}>
            AzChat · Manage users, roles, groups, and activity
          </div>
        </div>

        <Tabs tabs={TABS} defaultTab="overview">
          {(active) => (
            <div>
              {active === "overview" && renderOverview()}
              {active === "groups" && renderGroups()}
              {active === "chats" && renderChats()}
              {active === "connections" && renderConnections()}
            </div>
          )}
        </Tabs>

        <UserDetailModal
          userId={selectedUserId}
          isOnline={onlineIds.includes(selectedUserId)}
          onClose={() => setSelectedUserId(null)}
          onUserUpdated={fetchOverview}
          onRequestDelete={(u) => setDeleteTarget(u)}
          showToast={showToast}
        />

        <GroupDetailModal
          group={selectedGroup}
          onlineIds={onlineIds}
          onClose={() => setSelectedGroup(null)}
          onGroupUpdated={fetchOverview}
          showToast={showToast}
        />

        <ConfirmModal
          user={deleteTarget}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />

        {toast && (
          <div
            style={{
              position: "fixed",
              bottom: 24,
              right: 24,
              background: toast.type === "error" ? theme.danger : theme.primary,
              color: "#fff",
              borderRadius: theme.radius,
              padding: "10px 18px",
              fontSize: 13,
              fontWeight: 600,
              boxShadow: theme.shadowLg,
              zIndex: 9999,
            }}
          >
            {toast.msg}
          </div>
        )}
      </div>
    </>
  );
}

function CenteredSpin() {
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: 60 }}>
      <Spin size="large" />
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div
      style={{
        textAlign: "center",
        color: theme.textDim,
        padding: 48,
        fontSize: 14,
      }}
    >
      <div style={{ fontSize: 32, marginBottom: 10 }}>📭</div>
      {text}
    </div>
  );
}
