import {
  Input,
  Spin,
  Empty,
  Avatar,
  Dropdown,
  Button,
  Tag,
  message as antMsg,
} from "antd";
import {
  SearchOutlined,
  WifiOutlined,
  DeleteOutlined,
  EllipsisOutlined,
  TeamOutlined,
  PlusOutlined,
  MessageOutlined,
  BulbOutlined,
  UnlockOutlined,
  EyeInvisibleOutlined,
} from "@ant-design/icons";
import { features } from "../../../utils/features.js";
import { api } from "../../../api.js";
import { useState } from "react";
import UserAvatar from "../../../components/UserAvatar.jsx";
import CreateGroupModal from "./components/Creategroupmodal.jsx";
import { getProfileImage } from "../../../utils/getProfileImage.js";
import ContactItem from "./components/ContactItem.jsx";
import StatusBar from "../StatusBar/index.jsx";
import { useStatus } from "../StatusBar/hooks/useStatus.js";
import FeaturesModal from "../components/AzChatFeaturesModal.jsx";
import { USER_ROLES } from "../../../utils/Enum.js";
import { resolveAvatarUrl } from "../../../components/Navbar.jsx";

export function SideBar({
  currentUser,
  contacts,
  setContacts,
  groups,
  setGroups,
  searchResults,
  searchQ,
  onSearch,
  searching,
  loadingContacts,
  loadingGroups,
  selectedId,
  selectedType,
  onlineUsers,
  onSelectContact,
  onSelectGroup,
}) {
  const [tab, setTab] = useState("all");
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showFeatures, setShowFeatures] = useState(false);
  const {
    statuses,
    myStatuses,
    loading: statusLoading,
    posting,
    deleting,
    replying,
    handlePost,
    handleDelete,
    handleReply,
    handleView,
  } = useStatus(currentUser);

  const isOnline = (id) => onlineUsers.includes(id);
  const sortedContacts = searchQ
    ? searchResults
    : [...contacts].sort((a, b) => {
        const tA = a.lastMessage
          ? new Date(a.lastMessage.createdAt).getTime()
          : 0;
        const tB = b.lastMessage
          ? new Date(b.lastMessage.createdAt).getTime()
          : 0;
        return tB - tA;
      });

  const filteredGroups = searchQ
    ? groups.filter((g) =>
        g.name?.toLowerCase().includes(searchQ.toLowerCase())
      )
    : groups;

  const allItems = [
    ...sortedContacts.map((contact) => ({
      ...contact,
      itemType: "direct",
      lastActivityAt: contact.lastMessage?.createdAt || "",
    })),

    ...filteredGroups.map((group) => ({
      ...group,
      itemType: "group",
      lastActivityAt:
        group.lastMessage?.createdAt || group.lastActivityAt || group.createdAt,
    })),
  ].sort(
    (a, b) =>
      new Date(b.lastActivityAt || 0).getTime() -
      new Date(a.lastActivityAt || 0).getTime()
  );

  const handleDeleteContact = async (contactId) => {
    try {
      await api.delete(`/contacts/${contactId}`);
      setContacts((prev) => prev.filter((c) => c.id !== contactId));
      antMsg.success("Chat cleared");
    } catch {
      antMsg.error("Failed to clear chat");
    }
  };

  const handleDeleteGroup = async (groupId) => {
    try {
      await api.delete(`/groups/${groupId}`);
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      antMsg.success("Group deleted");
    } catch (err) {
      antMsg.error(err?.response?.data?.error || "Failed to delete group");
    }
  };

  const getContactMenuItems = (contactId) =>
    features.deleteContact && !searchQ
      ? [
          {
            key: "delete",
            label: "Clear chat",
            icon: <DeleteOutlined />,
            danger: true,
            onClick: () => handleDeleteContact(contactId),
          },
        ]
      : [];

  const renderGroupRow = (group, keyPrefix = "group") => {
    const isSelected = selectedType === "group" && selectedId === group.id;
    const myRole = group.members?.find((m) => m.id === currentUser.id)?.role;
    const canDelete =
      myRole === "owner" || currentUser.role === USER_ROLES.ADMIN;
    const isPublic = (group.type || "general") === "public";
    const isAnonymous = Boolean(group.isAnonymous);

    const menuItems = canDelete
      ? [
          {
            key: "delete",
            label: "Delete group",
            icon: <DeleteOutlined />,
            danger: true,
            onClick: () => handleDeleteGroup(group.id),
          },
        ]
      : [];

    const avatarBg = isAnonymous ? "#050b08" : isPublic ? "#0ea5e9" : "#764ba2";
    const avatarIcon = isAnonymous ? (
      <EyeInvisibleOutlined style={{ color: "#39ff6a" }} />
    ) : isPublic ? (
      <UnlockOutlined />
    ) : (
      <TeamOutlined />
    );

    return (
      <div
        key={`${keyPrefix}-${group.id}`}
        style={{
          display: "flex",
          alignItems: "center",
          margin: "10px 15px",
          borderRadius: 11,
          cursor: "pointer",
          transition: "all 0.15s",
          background: isAnonymous
            ? "linear-gradient(135deg, #070d14 0%, #0b1610 100%)"
            : isSelected
              ? "transparent"
              : "var(--theme-bg-light)",
          border: isAnonymous
            ? "1px solid rgba(57, 255, 106, 0.25)"
            : "1px solid transparent",
          outline: isSelected
            ? isAnonymous
              ? "2px solid rgba(57, 255, 106, 0.7)"
              : "rgb(102 126 234 / 90%) solid 2px"
            : "none",
          boxShadow: isAnonymous ? "0 0 10px rgba(57, 255, 106, 0.08)" : "none",
        }}
      >
        <div
          onClick={() => onSelectGroup(group)}
          style={{
            flex: 1,
            padding: "12px 16px",
            display: "flex",
            alignItems: "center",
            gap: 12,
            minWidth: 0,
          }}
        >
          <Avatar
            style={{
              background: avatarBg,
              border: isAnonymous
                ? "1px solid rgba(57, 255, 106, 0.5)"
                : "none",
              flexShrink: 0,
            }}
            icon={avatarIcon}
          />
          <div style={{ overflow: "hidden", flex: 1 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                color: isAnonymous ? "#d1fae5" : "#fff",
                fontWeight: 500,
                fontSize: 13,
                fontFamily: isAnonymous
                  ? "'JetBrains Mono', monospace"
                  : undefined,
              }}
            >
              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {group.name}
              </span>
              {isAnonymous ? (
                <Tag
                  style={{
                    margin: 0,
                    fontSize: 9,
                    lineHeight: "15px",
                    padding: "0 5px",
                    borderRadius: 4,
                    background: "rgba(57, 255, 106, 0.12)",
                    border: "1px solid rgba(57, 255, 106, 0.35)",
                    color: "#39ff6a",
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                >
                  Anon
                </Tag>
              ) : (
                isPublic && (
                  <Tag
                    color="green"
                    style={{
                      margin: 0,
                      fontSize: 10,
                      lineHeight: "16px",
                      padding: "0 5px",
                      borderRadius: 4,
                    }}
                  >
                    Public
                  </Tag>
                )
              )}
            </div>
            <div
              style={{
                color: isAnonymous ? "rgba(57, 255, 106, 0.6)" : "#666",
                fontSize: 11,
              }}
            >
              {isAnonymous
                ? `${group.members?.length || 0} hidden`
                : `${group.members?.length || 0} members`}
            </div>
          </div>
        </div>
        {menuItems.length > 0 && (
          <Dropdown menu={{ items: menuItems }} trigger={["click"]}>
            <EllipsisOutlined
              onClick={(e) => e.stopPropagation()}
              style={{
                color: isAnonymous ? "rgba(57, 255, 106, 0.5)" : "#555",
                padding: "0 10px",
                cursor: "pointer",
                fontSize: 16,
              }}
            />
          </Dropdown>
        )}
      </div>
    );
  };

  return (
    <div
      style={{
        width: 300,
        borderRight: "1px solid #1e1e3a",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        minWidth: 0,
      }}
    >
      <div
        style={{
          padding: "16px 16px 12px",
          borderBottom: "1px solid #1e1e3a",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
          background: "var(--theme-bg-light)",
          margin: "12px 15px 3px",
          borderRadius: 11,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <UserAvatar
            name={currentUser.username}
            size={40}
            image={
              (currentUser?.avatar &&
                resolveAvatarUrl(currentUser.avatar, currentUser.role)) ||
              getProfileImage(currentUser)
            }
          />
          <div>
            <div
              className={
                currentUser.role === USER_ROLES.ADMIN
                  ? "admin_text_color_main"
                  : currentUser.role === USER_ROLES.DEVELOPER
                    ? "developer_text_color_main"
                    : ""
              }
              style={{ color: "#fff", fontWeight: 600, fontSize: "1rem" }}
            >
              {currentUser.username}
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
              <WifiOutlined /> LAN
            </div>
          </div>
        </div>
        <BulbOutlined
          onClick={() => setShowFeatures(true)}
          style={{
            fontSize: 14,
            color: "var(--text-dim)",
            cursor: "pointer",
          }}
        />
      </div>
      {/* ── Status bar (above search) ───────────────────────────────────── */}
      <div style={{ flexShrink: 0 }}>
        <StatusBar
          statuses={statuses}
          myStatuses={myStatuses}
          loading={statusLoading}
          currentUser={currentUser}
          deleting={deleting}
          replying={replying}
          posting={posting}
          onView={handleView}
          onDelete={handleDelete}
          onReply={handleReply}
          onPost={handlePost}
        />
      </div>
      {features.groupChat && (
        <div
          style={{
            display: "flex",
            margin: "10px 12px 8px",
            background: "rgba(255,255,255,0.04)",
            borderRadius: 10,
            padding: 3,
            gap: 3,
            border: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          {[
            { key: "all", icon: <MessageOutlined />, label: "All" },
            { key: "chats", icon: <MessageOutlined />, label: "Chats" },
            { key: "groups", icon: <TeamOutlined />, label: "Groups" },
          ].map(({ key, icon, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 5,
                padding: "6px 0",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: tab === key ? 600 : 400,
                cursor: "pointer",
                border: "none",
                fontFamily: "inherit",
                transition: "all 0.15s",
                background:
                  tab === key ? "var(--primary-color)" : "transparent",
                color: tab === key ? "white" : "var(--text-muted)",
                boxShadow: tab === key ? "0 1px 4px rgba(0,0,0,0.3)" : "none",
              }}
            >
              {icon} {label}
            </button>
          ))}
        </div>
      )}
      {(tab === "chats" || tab === "all") && (
        <div style={{ padding: "12px 12px 8px", flexShrink: 0 }}>
          <Input
            className="search-input"
            prefix={
              searching ? (
                <Spin size="small" />
              ) : (
                <SearchOutlined style={{ color: "var(--text-highlight)" }} />
              )
            }
            placeholder={
              tab === "all" ? "Search users or groups..." : "Search users..."
            }
            value={searchQ}
            onChange={(e) => onSearch(e.target.value)}
            style={{
              background: "#1a1a2e",
              border: "1px solid #2a2a4a",
              color: "#fff",
              borderRadius: 8,
            }}
            allowClear
          />
        </div>
      )}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {tab === "all" ? (
          (loadingContacts || loadingGroups) && !searchQ ? (
            <div style={{ textAlign: "center", paddingTop: 40 }}>
              <Spin />
            </div>
          ) : allItems.length === 0 ? (
            <Empty
              description={
                <span style={{ color: "var(--text-highlight)" }}>
                  {searchQ ? "No users or groups found" : "No chat history yet"}
                </span>
              }
              style={{ paddingTop: 40 }}
            />
          ) : (
            allItems.map((item) => {
              if (item.itemType === "direct") {
                const selectedContact =
                  selectedType === "direct" && selectedId === item.id;

                return (
                  <div
                    key={`direct-${item.id}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      cursor: "pointer",
                      background: selectedContact
                        ? "transparent"
                        : "var(--theme-bg-light)",
                      outline: selectedContact
                        ? "rgb(102 126 234 / 90%) solid 2px"
                        : "none",
                      margin: "10px 15px",
                      borderRadius: 11,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <ContactItem
                        contact={item}
                        isSelected={selectedContact}
                        isOnline={isOnline(item.id)}
                        menuItems={getContactMenuItems(item.id)}
                        onClick={() => onSelectContact(item)}
                      />
                    </div>
                  </div>
                );
              }

              return renderGroupRow(item, "all-group");
            })
          )
        ) : tab === "chats" ? (
          loadingContacts && !searchQ ? (
            <div style={{ textAlign: "center", paddingTop: 40 }}>
              <Spin />
            </div>
          ) : sortedContacts.length === 0 ? (
            <Empty
              description={
                <span style={{ color: "var(--text-highlight)" }}>
                  {searchQ ? "No users found" : "No chats yet"}
                </span>
              }
              style={{ paddingTop: 40 }}
            />
          ) : (
            sortedContacts.map((contact) => {
              const selectedContact =
                selectedType === "direct" && selectedId === contact.id;

              return (
                <div
                  key={contact.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    background: selectedContact
                      ? "transparent"
                      : "var(--theme-bg-light)",
                    outline: selectedContact
                      ? "rgb(102 126 234 / 90%) solid 2px"
                      : "none",
                    margin: "10px 15px",
                    borderRadius: 11,
                    cursor: "pointer",
                    transition: "background 0.12s",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <ContactItem
                      contact={contact}
                      isSelected={selectedContact}
                      isOnline={isOnline(contact.id)}
                      menuItems={getContactMenuItems(contact.id)}
                      onClick={() => onSelectContact(contact)}
                    />
                  </div>
                </div>
              );
            })
          )
        ) : loadingGroups ? (
          <div style={{ textAlign: "center", paddingTop: 40 }}>
            <Spin />
          </div>
        ) : groups.length === 0 ? (
          <Empty
            description={<span style={{ color: "#555" }}>No groups yet</span>}
            style={{ paddingTop: 40 }}
          >
            <Button
              onClick={() => setShowCreateGroup(true)}
              style={{
                background: "#667eea",
                border: "none",
                color: "#fff",
                borderRadius: 8,
              }}
            >
              Create your first group
            </Button>
          </Empty>
        ) : (
          <>
            <div style={{ padding: "10px 15px 0" }}>
              <Button
                block
                icon={<PlusOutlined />}
                onClick={() => setShowCreateGroup(true)}
                style={{
                  background: "var(--primary-color)",
                  border: "none",
                  color: "#fff",
                  borderRadius: 10,
                  height: 40,
                  fontWeight: 500,
                }}
              >
                Create Group
              </Button>
            </div>
            {groups.map((group) => renderGroupRow(group, "group"))}
          </>
        )}
      </div>

      <FeaturesModal
        open={showFeatures}
        onClose={() => setShowFeatures(false)}
      />
      <CreateGroupModal
        open={showCreateGroup}
        currentUser={currentUser}
        onClose={() => setShowCreateGroup(false)}
        onCreated={(g) => setGroups((prev) => [...prev, g])}
      />
    </div>
  );
}
