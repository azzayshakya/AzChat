import React from "react";
import { Dropdown } from "antd";
import { EllipsisOutlined } from "@ant-design/icons";
import { formatMessageTime } from "../../../../utils/TimeFormater";
import { getMessagePreview } from "../utils/messagePreview";
import { getProfileImage } from "../../../../utils/getProfileImage";
import UserAvatar from "../../../../components/UserAvatar";
import { USER_ROLES } from "../../../../utils/Enum";
import { resolveAvatarUrl } from "../../../../components/Navbar";

const getRoleClass = (role) => {
  if (role === USER_ROLES.ADMIN) return "admin_text_color_main";
  if (role === USER_ROLES.DEVELOPER) return "developer_text_color_main";
  return "";
};

export default function ContactItem({
  contact,
  isSelected,
  isOnline,
  menuItems = [],
  onClick,
}) {
  const hasUnread = contact.unreadCount > 0;
  const preview = getMessagePreview(contact.lastMessage);
  const avatarSrc =
    (contact?.avatar && resolveAvatarUrl(contact.avatar, contact.role)) ||
    getProfileImage(contact);

  return (
    <div
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "8px 10px",
      }}
    >
      <div style={{ position: "relative", flexShrink: 0 }}>
        <UserAvatar
          name={contact.username}
          size={36}
          isOnline={isOnline}
          showOnlineStatus={true}
          image={avatarSrc}
        />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Row 1: name + 3 dots menu */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
          }}
        >
          <span
            className={getRoleClass(contact.role)}
            style={{
              fontSize: 13,
              fontWeight: hasUnread ? 600 : 500,
              color: hasUnread ? "var(--text-white)" : "var(--text-highlight)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              flex: 1,
              minWidth: 0,
            }}
          >
            {contact.username}
          </span>

          {menuItems.length > 0 && (
            <Dropdown menu={{ items: menuItems }} trigger={["click"]}>
              <EllipsisOutlined
                onClick={(e) => e.stopPropagation()}
                style={{
                  color: "#555",
                  cursor: "pointer",
                  fontSize: 16,
                  flexShrink: 0,
                }}
              />
            </Dropdown>
          )}
        </div>

        {/* Row 2: preview + unread badge + time (bottom right) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
            marginTop: 2,
          }}
        >
          <span
            style={{
              fontSize: 11.5,
              color: hasUnread ? "var(--text-muted)" : "var(--text-dim)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              flex: 1,
              fontWeight: hasUnread ? 500 : 400,
            }}
          >
            {preview ?? (
              <span style={{ fontStyle: "italic", opacity: 0.4 }}>
                Click to contact the user.
              </span>
            )}
          </span>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              flexShrink: 0,
            }}
          >
            {hasUnread && (
              <span
                style={{
                  background: "var(--primary-color)",
                  color: "#fff",
                  borderRadius: 10,
                  minWidth: 18,
                  height: 18,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 10,
                  fontWeight: 700,
                  padding: "0 5px",
                  lineHeight: 1,
                }}
              >
                {contact.unreadCount > 99 ? "99+" : contact.unreadCount}
              </span>
            )}

            {contact.lastMessage && (
              <span
                style={{
                  fontSize: 10.5,
                  color: hasUnread ? "var(--accent-light)" : "var(--text-dim)",
                  fontWeight: hasUnread ? 600 : 400,
                }}
              >
                {formatMessageTime(contact.lastMessage.createdAt)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
