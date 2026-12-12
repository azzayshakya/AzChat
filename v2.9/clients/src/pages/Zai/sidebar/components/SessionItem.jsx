import React from "react";
import { Dropdown } from "antd";
import {
  MessageOutlined,
  CodeOutlined,
  DeleteOutlined,
  EllipsisOutlined,
} from "@ant-design/icons";

export default function SessionItem({
  session,
  isSelected,
  onSelect,
  onDelete,
}) {
  const menuItems = [
    {
      key: "delete",
      label: "Delete chat",
      icon: <DeleteOutlined />,
      danger: true,
      onClick: () => onDelete(session.id),
    },
  ];

  return (
    <div
      onClick={() => onSelect(session)}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        margin: "8px 15px",
        padding: "10px 12px",
        borderRadius: 11,
        cursor: "pointer",
        background: isSelected ? "transparent" : "var(--theme-bg-light)",
        outline: isSelected ? "rgb(102 126 234 / 90%) solid 2px" : "none",
        transition: "all 0.15s",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          overflow: "hidden",
          flex: 1,
        }}
      >
        {session.mode === "coder" ? (
          <CodeOutlined
            style={{ color: "var(--accent-light)", fontSize: 14 }}
          />
        ) : (
          <MessageOutlined
            style={{ color: "var(--primary-color)", fontSize: 14 }}
          />
        )}
        <span
          style={{
            color: "var(--text-white)",
            fontSize: 13,
            fontWeight: isSelected ? 600 : 400,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {session.title}
        </span>
      </div>

      <Dropdown menu={{ items: menuItems }} trigger={["click"]}>
        <EllipsisOutlined
          onClick={(e) => e.stopPropagation()}
          style={{
            color: "var(--text-dim)",
            paddingLeft: 8,
            cursor: "pointer",
            fontSize: 16,
          }}
        />
      </Dropdown>
    </div>
  );
}
