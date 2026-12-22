import React, { useState } from "react";
import {
  Modal,
  Input,
  Button,
  Avatar,
  Tag,
  message as antMsg,
  Spin,
} from "antd";
import {
  UserAddOutlined,
  DeleteOutlined,
  CrownOutlined,
  SearchOutlined,
  EyeInvisibleOutlined,
} from "@ant-design/icons";
import { api } from "../../../../api";

export default function GroupMembersModal({
  open,
  onClose,
  group,
  currentUserId,
  onGroupUpdated,
}) {
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [loadingId, setLoadingId] = useState(null);
  const searchTimer = React.useRef(null);

  if (!group) return null;

  const isAnonymous = Boolean(group.isAnonymous);
  const myRole = group.members?.find((m) => m.id === currentUserId)?.role;
  const isAdmin = !isAnonymous && (myRole === "admin" || myRole === "owner");

  const handleSearch = (val) => {
    setSearchQ(val);
    clearTimeout(searchTimer.current);
    if (!val.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      try {
        const { data } = await api.get(`/users/search?q=${val}`);
        const memberIds = group.members.map((m) => m.id);
        setSearchResults(
          (data.data || []).filter((u) => !memberIds.includes(u.id))
        );
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
  };

  const addMember = async (userId) => {
    setLoadingId(userId);
    try {
      const { data } = await api.post(`/groups/${group.id}/members`, {
        userId,
      });
      antMsg.success("Member added");
      onGroupUpdated(data.data);
      setSearchQ("");
      setSearchResults([]);
    } catch (err) {
      antMsg.error(err?.response?.data?.error || "Failed to add member");
    } finally {
      setLoadingId(null);
    }
  };

  const removeMember = async (userId) => {
    setLoadingId(userId);
    try {
      const { data } = await api.delete(
        `/groups/${group.id}/members/${userId}`
      );
      antMsg.success("Member removed");
      onGroupUpdated(data.data);
    } catch (err) {
      antMsg.error(err?.response?.data?.error || "Failed to remove member");
    } finally {
      setLoadingId(null);
    }
  };

  const promote = async (userId) => {
    setLoadingId(userId);
    try {
      const { data } = await api.patch(
        `/groups/${group.id}/members/${userId}/promote`
      );
      onGroupUpdated(data.data);
    } catch (err) {
      antMsg.error(err?.response?.data?.error || "Failed to promote");
    } finally {
      setLoadingId(null);
    }
  };

  const roleBadge = (role) => {
    if (isAnonymous) return null; // Don't leak who owns/admins an anonymous group
    if (role === "owner")
      return (
        <Tag color="gold" style={{ fontSize: 10 }}>
          Owner
        </Tag>
      );
    if (role === "admin")
      return (
        <Tag color="blue" style={{ fontSize: 10 }}>
          Admin
        </Tag>
      );
    return null;
  };

  return (
    <Modal
      title={
        <span style={{ color: "#fff" }}>
          {isAnonymous ? "🕵️" : "👥"} {group.name} —{" "}
          {isAnonymous ? "Hidden Aliases" : "Members"}
        </span>
      }
      open={open}
      onCancel={onClose}
      footer={null}
      width={480}
      styles={{
        content: { background: "#10101e", border: "1px solid #1e1e3a" },
        header: { background: "#10101e", borderBottom: "1px solid #1e1e3a" },
      }}
      className="icon_color_light"
    >
      {isAdmin && (
        <div style={{ marginBottom: 16 }}>
          <Input
            prefix={
              searching ? (
                <Spin size="small" />
              ) : (
                <SearchOutlined style={{ color: "#555" }} />
              )
            }
            placeholder="Search users to add..."
            value={searchQ}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              background: "#1a1a2e",
              border: "1px solid #2a2a4a",
              color: "#fff",
              borderRadius: 8,
              marginBottom: 8,
            }}
            allowClear
          />
          {searchResults.map((u) => (
            <div
              key={u.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px 4px",
                borderBottom: "1px solid #1a1a2e",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Avatar size="small" style={{ background: "#667eea" }}>
                  {u.username[0].toUpperCase()}
                </Avatar>
                <span style={{ color: "#fff", fontSize: 13 }}>
                  {u.username}
                </span>
              </div>
              <Button
                size="small"
                icon={<UserAddOutlined />}
                loading={loadingId === u.id}
                onClick={() => addMember(u.id)}
                style={{
                  background: "#667eea",
                  border: "none",
                  color: "#fff",
                  borderRadius: 6,
                }}
              >
                Add
              </Button>
            </div>
          ))}
        </div>
      )}

      {isAnonymous && (
        <div
          style={{
            marginBottom: 12,
            padding: "8px 12px",
            borderRadius: 8,
            background: "rgba(34, 197, 94, 0.08)",
            border: "1px solid rgba(34, 197, 94, 0.25)",
            color: "#86efac",
            fontSize: 12,
          }}
        >
          All real names, roles, and online statuses are hidden in this group.
        </div>
      )}

      <div style={{ color: "#666", fontSize: 11, marginBottom: 8 }}>
        {group.members?.length || 0}{" "}
        {isAnonymous ? "anonymous aliases" : "members"}
      </div>

      {(group.members || []).map((m) => (
        <div
          key={m.id}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 4px",
            borderBottom: "1px solid #1a1a2e",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Avatar
              size="small"
              style={{
                background: isAnonymous ? "#020617" : "#667eea",
                border: isAnonymous ? "1px solid #22c55e" : "none",
                color: isAnonymous ? "#4ade80" : "#fff",
              }}
              icon={isAnonymous ? <EyeInvisibleOutlined /> : undefined}
            >
              {!isAnonymous && m.username[0].toUpperCase()}
            </Avatar>
            <span
              style={{
                color: isAnonymous
                  ? "#4ade80"
                  : m.id === currentUserId
                    ? "#a78bfa"
                    : "#fff",
                fontSize: 13,
                fontFamily: isAnonymous
                  ? "'JetBrains Mono', monospace"
                  : undefined,
              }}
            >
              {m.username} {!isAnonymous && m.id === currentUserId && "(you)"}
            </span>
            {roleBadge(m.role)}
          </div>

          {isAdmin && m.id !== currentUserId && m.role !== "owner" && (
            <div style={{ display: "flex", gap: 6 }}>
              {myRole === "owner" && m.role !== "admin" && (
                <Button
                  size="small"
                  icon={<CrownOutlined />}
                  loading={loadingId === m.id}
                  onClick={() => promote(m.id)}
                  style={{
                    background: "#1a1a2e",
                    border: "1px solid #2a2a4a",
                    color: "#a78bfa",
                    borderRadius: 6,
                  }}
                />
              )}
              <Button
                size="small"
                icon={<DeleteOutlined />}
                loading={loadingId === m.id}
                danger
                onClick={() => removeMember(m.id)}
                style={{ borderRadius: 6 }}
              />
            </div>
          )}

          {!isAnonymous && m.id === currentUserId && m.role !== "owner" && (
            <Button
              size="small"
              danger
              onClick={() => removeMember(currentUserId)}
              style={{ borderRadius: 6 }}
            >
              Leave
            </Button>
          )}
        </div>
      ))}
    </Modal>
  );
}
