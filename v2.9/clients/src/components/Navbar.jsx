import React, { useState, useEffect } from "react";
import { Button, Popover } from "antd";
import { useNavigate } from "react-router-dom";
import { UserOutlined } from "@ant-design/icons";
import { useAuth } from "../AuthContext";
import { api } from "../api";
import UserProfile from "./UserProfile";

const API_BASE_URL = (
  import.meta.env?.VITE_API_URL ||
  process.env.REACT_APP_API_URL ||
  ""
).replace(/\/api\/?$/, "");

export const resolveAvatarUrl = (avatar, role) => {
  if (avatar) {
    if (avatar.startsWith("http") || avatar.startsWith("blob:")) return avatar;
    return `${API_BASE_URL}${avatar.startsWith("/") ? "" : "/"}${avatar}`;
  }
  return role === "admin" ? "/developer_profile.jpg" : null;
};

const NAV_LINK_STYLE = {
  listStyle: "none",
  cursor: "pointer",
  color: "#FFF",
  fontSize: "14px",
  fontWeight: "500",
  transition: "all 0.3s ease",
};

const GUEST_LINKS = [
  { label: "Home", path: "/home" },
  { label: "About", path: "/about" },
  { label: "Features", path: "/features" },
];

const AUTH_LINKS = [
  { label: "Home", path: "/home" },
  { label: "About", path: "/about" },
  { label: "Features", path: "/feature" },
  { label: "Chat", path: "/chat" },
  { label: "Attendence", path: "/attendence" },
  { label: "AiZ", path: "/Zai" },
];

export default function Navbar() {
  const nav = useNavigate();
  const auth = useAuth();
  const { user: authUser, logout } = auth;

  const [currentUser, setCurrentUser] = useState(authUser);

  useEffect(() => {
    setCurrentUser(authUser);
  }, [authUser]);

  const handleUpdateProfile = async ({ name, avatarFile }) => {
    const formData = new FormData();
    if (name !== undefined) formData.append("name", name);
    if (avatarFile) formData.append("avatar", avatarFile);

    const res = await api.patch("/profile", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    const serverUser = res?.data?.data?.user || res?.data?.user || {};
    const mergedUser = { ...currentUser, ...serverUser };

    localStorage.setItem("chat_user", JSON.stringify(mergedUser));
    setCurrentUser(mergedUser);

    if (typeof auth.updateUser === "function") {
      auth.updateUser(mergedUser);
    } else if (typeof auth.setUser === "function") {
      auth.setUser(mergedUser);
    }

    return mergedUser;
  };

  const navbarAvatar = resolveAvatarUrl(currentUser?.avatar, currentUser?.role);
  const visibleAuthLinks =
    currentUser?.role === "admin"
      ? [...AUTH_LINKS, { label: "Admin", path: "/admin" }]
      : AUTH_LINKS;

  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: "var(--secondary-color)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom: "1px solid #1e1e3a",
        padding: "0 32px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: 64,
      }}
    >
      {/* Logo */}
      <div
        onClick={() => nav("/home")}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          cursor: "pointer",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: "linear-gradient(135deg, #667eea, #764ba2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 18,
          }}
        >
          <img
            src="/AzChatLogo.png"
            alt="AZChat"
            height={36}
            width={36}
            style={{ borderRadius: 10 }}
          />
        </div>
        <span
          style={{
            fontWeight: 800,
            fontSize: 18,
            color: "#fff",
            letterSpacing: 0.5,
          }}
        >
          AZ<span style={{ color: "#667eea" }}>Chat</span>
        </span>
      </div>

      {/* Guest Nav Links */}
      {!currentUser && (
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {GUEST_LINKS.map((item) => (
            <li
              key={item.path}
              onClick={() => nav(item.path)}
              style={NAV_LINK_STYLE}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#667eea")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#FFF")}
            >
              {item.label}
            </li>
          ))}
        </div>
      )}

      {/* Auth Buttons / Logged-in Menu */}
      {!currentUser ? (
        <div style={{ display: "flex", gap: 10 }}>
          <Button
            onClick={() => nav("/login")}
            style={{
              height: 36,
              borderRadius: 10,
              border: "1.5px solid #667eea",
              color: "#667eea",
              background: "transparent",
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            Login
          </Button>
          <Button
            type="primary"
            onClick={() => nav("/register")}
            style={{
              height: 36,
              borderRadius: 10,
              background: "linear-gradient(135deg, #667eea, #764ba2)",
              border: "none",
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            Register
          </Button>
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {visibleAuthLinks.map((item) => (
            <li
              key={item.path}
              onClick={() => nav(item.path)}
              style={NAV_LINK_STYLE}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#667eea")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#FFF")}
            >
              {item.label}
            </li>
          ))}

          <li style={{ listStyle: "none" }}>
            <Popover
              content={
                <UserProfile
                  user={currentUser}
                  logout={logout}
                  onUpdateProfile={handleUpdateProfile}
                />
              }
              trigger="click"
              placement="bottomRight"
              overlayInnerStyle={{
                padding: 0,
                background: "transparent",
              }}
            >
              <div
                style={{
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "8px 16px",
                  borderRadius: "14px",
                  background:
                    "linear-gradient(135deg, rgba(102,126,234,0.18), rgba(118,75,162,0.18))",
                  border: "1px solid rgba(167,139,250,0.25)",
                  color: "var(--text-white)",
                  fontSize: "14px",
                  fontWeight: "600",
                  backdropFilter: "blur(12px)",
                  boxShadow: "0 4px 20px rgba(102,126,234,0.15)",
                  transition: "all 0.25s ease",
                  position: "relative",
                  overflow: "hidden",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow =
                    "0 8px 28px rgba(102,126,234,0.35)";
                  e.currentTarget.style.border =
                    "1px solid rgba(167,139,250,0.45)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow =
                    "0 4px 20px rgba(102,126,234,0.15)";
                  e.currentTarget.style.border =
                    "1px solid rgba(167,139,250,0.25)";
                }}
              >
                {/* Glow Effect */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)",
                    transform: "translateX(-100%)",
                    animation: "profileShine 3s infinite",
                    overflow: "hidden",
                  }}
                />
                {navbarAvatar ? (
                  <img
                    src={navbarAvatar}
                    alt={currentUser?.name || "Profile"}
                    height="24px"
                    width="24px"
                    style={{
                      borderRadius: "50%",
                      objectFit: "cover",
                      zIndex: 1,
                    }}
                  />
                ) : (
                  <UserOutlined
                    style={{
                      fontSize: "18px",
                      color: "var(--accent-light)",
                      zIndex: 1,
                    }}
                  />
                )}

                <span style={{ zIndex: 1 }}>
                  {currentUser?.name || "Profile"}
                </span>
              </div>
            </Popover>
          </li>
        </div>
      )}
    </nav>
  );
}
