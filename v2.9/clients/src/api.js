import axios from "axios";
import { io } from "socket.io-client";
import { clearAuth, getToken } from "./utils/auth-storage";
import { message } from "antd";

const BASE = import.meta.env.VITE_API_URL;

export const api = axios.create({
  baseURL: `${BASE}/api`,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const status = error?.response?.status;

    switch (status) {
      case 400:
        console.error("Bad Request");
        message.error("Bad Request");
        break;

      case 401:
        console.error("Session expired");
        message.error("Session expired");

        clearAuth();
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
        break;
      case 403:
        console.error("Forbidden");
        message.error("Forbidden");
        break;

      case 404:
        console.error("Resource not found");
        message.error("Resource not found");
        break;

      case 500:
        console.error("Server error");
        message.error("Server error");
        break;

      default:
        if (!error.response) {
          console.error("Network Error");
          message.error("Network Error");
        }
    }

    return Promise.reject(error);
  }
);
let socket = null;

export function getSocket() {
  const token = getToken();

  if (!token) {
    return null;
  }

  if (socket?.connected) {
    return socket;
  }

  if (socket) {
    socket.disconnect();
  }

  socket = io(BASE || window.location.origin, {
    transports: ["websocket"],
    autoConnect: true,
    auth: {
      token,
    },
  });

  return socket;
}
