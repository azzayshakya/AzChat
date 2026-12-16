import React, { useState, useRef, useEffect } from "react";
import {
  UserOutlined,
  MailOutlined,
  LogoutOutlined,
  EditOutlined,
  CheckOutlined,
  CloseOutlined,
  CameraOutlined,
  CrownOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import { Divider, Input, Tooltip, message } from "antd";
import { resolveAvatarUrl } from "./Navbar";
import { getProfileImage } from "../utils/getProfileImage";

const getUserAvatar = (user) => {
  if (!user) return getProfileImage({});
  if (user.avatar) {
    return resolveAvatarUrl(user.avatar, user.role) || getProfileImage(user);
  }
  return getProfileImage(user);
};

const UserProfile = ({ user, logout, onUpdateProfile }) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(
    user?.name || user?.username || ""
  );
  const [avatarPreview, setAvatarPreview] = useState(() => getUserAvatar(user));
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    setNameInput(user?.name || user?.username || "");
    setAvatarPreview(getUserAvatar(user));
  }, [user]);

  const isAdmin = user?.role === "admin";
  const displayName = user?.name || user?.username || "User Name";

  const handleSaveName = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed) {
      message.warning("Display name cannot be empty");
      return;
    }
    if (trimmed === displayName) {
      setIsEditingName(false);
      return;
    }

    try {
      setSaving(true);
      if (onUpdateProfile) {
        await onUpdateProfile({ name: trimmed });
      }
      setIsEditingName(false);
      message.success("Display name updated");
    } catch {
      message.error("Failed to update name");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      message.error("Please select a valid image file");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      message.error("Image must be smaller than 3MB");
      return;
    }

    const previousAvatar = avatarPreview;
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);

    try {
      setSaving(true);
      if (onUpdateProfile) {
        await onUpdateProfile({ avatarFile: file });
      }
      message.success("Profile picture updated");
    } catch {
      setAvatarPreview(previousAvatar);
      message.error("Failed to upload profile picture");
    } finally {
      URL.revokeObjectURL(previewUrl);
      setSaving(false);
      e.target.value = "";
    }
  };

  return (
    <div
      style={{
        width: "290px",
        background: "var(--secondary-color)",
        borderRadius: "18px",
        border: "1px solid var(--card-hover-border)",
        boxShadow: "0 16px 36px rgba(0, 0, 0, 0.45)",
        overflow: "hidden",
      }}
    >
      {/* Top Gradient Banner */}
      <div
        style={{
          height: "64px",
          background: "var(--brand-gradient)",
          opacity: 0.85,
          position: "relative",
        }}
      >
        {/* Modern Role Pill Badge */}
        <div
          style={{
            position: "absolute",
            top: "10px",
            right: "12px",
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            padding: "3px 10px",
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: 700,
            letterSpacing: "0.5px",
            textTransform: "uppercase",
            background: isAdmin
              ? "rgba(0, 0, 0, 0.55)"
              : "rgba(255, 255, 255, 0.16)",
            color: isAdmin ? "#ffd666" : "var(--text-white)",
            border: `1px solid ${
              isAdmin
                ? "rgba(255, 214, 102, 0.45)"
                : "rgba(255, 255, 255, 0.25)"
            }`,
            backdropFilter: "blur(6px)",
          }}
        >
          {isAdmin ? <CrownOutlined /> : <SafetyCertificateOutlined />}
          <span>{user?.role || "member"}</span>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: "0 20px 20px" }}>
        {/* Avatar + Camera Upload Trigger + Online Dot */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginTop: "-38px",
            marginBottom: "12px",
          }}
        >
          <div style={{ position: "relative" }}>
            <Tooltip title="Change profile picture">
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  width: "78px",
                  height: "78px",
                  borderRadius: "50%",
                  background: "var(--brand-gradient)",
                  border: "3px solid var(--theme-bg-light)",
                  boxShadow: "0 0 18px rgba(0, 0, 0, 0.5)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "32px",
                  color: "var(--text-white)",
                  overflow: "hidden",
                  cursor: "pointer",
                  position: "relative",
                }}
              >
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt={displayName}
                    onError={() =>
                      setAvatarPreview(getProfileImage(user || {}))
                    }
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <span style={{ fontWeight: 700, fontSize: "28px" }}>
                    {displayName?.[0]?.toUpperCase() || <UserOutlined />}
                  </span>
                )}
              </div>
            </Tooltip>

            {/* Camera Edit Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Upload photo"
              style={{
                position: "absolute",
                bottom: 0,
                right: 0,
                width: "26px",
                height: "26px",
                borderRadius: "50%",
                background: "var(--primary-color, #39ff6a)",
                color: "#0b0f0c",
                border: "2px solid var(--theme-bg-light)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "12px",
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(0,0,0,0.4)",
              }}
            >
              <CameraOutlined />
            </button>

            {/* Online Status Dot */}
            {user?.isOnline && (
              <span
                title="Online"
                style={{
                  position: "absolute",
                  top: "4px",
                  right: "2px",
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  background: "#52c41a",
                  border: "2px solid var(--theme-bg-light)",
                }}
              />
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              style={{ display: "none" }}
            />
          </div>
        </div>

        {/* Display Name (Editable) + Username + Email */}
        <div style={{ textAlign: "center" }}>
          {isEditingName ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                marginBottom: "6px",
              }}
            >
              <Input
                size="small"
                value={nameInput}
                maxLength={32}
                autoFocus
                disabled={saving}
                onChange={(e) => setNameInput(e.target.value)}
                onPressEnter={handleSaveName}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setNameInput(displayName);
                    setIsEditingName(false);
                  }
                }}
                style={{
                  background: "rgba(255,255,255,0.06)",
                  borderColor: "var(--primary-color)",
                  color: "var(--text-white)",
                  borderRadius: "8px",
                  textAlign: "center",
                  fontWeight: 600,
                }}
              />
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveName}
                style={{
                  ...iconBtnStyle,
                  background: "rgba(82, 196, 26, 0.18)",
                  color: "#52c41a",
                }}
                title="Save"
              >
                <CheckOutlined />
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setNameInput(displayName);
                  setIsEditingName(false);
                }}
                style={{
                  ...iconBtnStyle,
                  background: "rgba(255, 77, 79, 0.18)",
                  color: "#ff4d4f",
                }}
                title="Cancel"
              >
                <CloseOutlined />
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                marginBottom: "2px",
              }}
            >
              <span
                style={{
                  color: "var(--text-white)",
                  fontWeight: 700,
                  fontSize: "17px",
                }}
              >
                {displayName}
              </span>
              <Tooltip title="Edit name">
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(displayName);
                    setIsEditingName(true);
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "var(--text-muted)",
                    cursor: "pointer",
                    padding: "2px 4px",
                    fontSize: "13px",
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  <EditOutlined />
                </button>
              </Tooltip>
            </div>
          )}

          {/* @username */}
          {user?.username && (
            <div
              style={{
                color: "var(--primary-color, #39ff6a)",
                fontSize: "12px",
                fontWeight: 500,
                opacity: 0.9,
                marginBottom: "6px",
              }}
            >
              @{user.username}
            </div>
          )}

          {/* Email */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              color: "var(--text-muted)",
              fontSize: "12px",
              background: "rgba(255, 255, 255, 0.04)",
              padding: "4px 10px",
              borderRadius: "999px",
            }}
          >
            <MailOutlined style={{ fontSize: "11px" }} />
            <span>{user?.email || "user@example.com"}</span>
          </div>
        </div>

        <Divider
          style={{
            borderColor: "var(--divider-gradient)",
            margin: "16px 0 12px",
          }}
        />

        {/* Logout Action */}
        <button
          type="button"
          onClick={() => logout()}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            padding: "9px 14px",
            borderRadius: "10px",
            background: "rgba(255, 77, 79, 0.1)",
            border: "1px solid rgba(255, 77, 79, 0.25)",
            color: "#ff4d4f",
            fontSize: "13px",
            fontWeight: 600,
            cursor: "pointer",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(255, 77, 79, 0.2)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(255, 77, 79, 0.1)";
          }}
        >
          <LogoutOutlined />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

const iconBtnStyle = {
  border: "none",
  borderRadius: "6px",
  width: "26px",
  height: "24px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  flexShrink: 0,
};

export default UserProfile;
