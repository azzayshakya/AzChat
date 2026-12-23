require("dotenv").config();

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");

const { MAX_FILE_SIZE_MB } = require("./config/uploadConfig");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const messageRoutes = require("./routes/messageRoutes");
const groupRoutes = require("./routes/groupRoutes");
const adminRoutes = require("./routes/adminRoutes");
const statusRoutes = require("./routes/statusRoutes");
const aiRoutes = require("./routes/aiRoutes");
require("./utils/dbCleanup.js");

const { socketHandler, getOnlineUsers } = require("./socket/socketHandler");
const { setIo } = require("./controllers/messageController");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN || "*" },
});
const corsOptions = {
  origin: true, // Echoes the request origin, allowing any IP/domain (even across LAN)
  credentials: true, // Needed if your frontend sends Authorization tokens/cookies
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin",
  ],
};

// 1. Enable CORS with options
app.use(cors(corsOptions));

// 2. Handle HTTP OPTIONS preflight explicitly across all routes
app.options("*", cors(corsOptions));
// ─── Middleware ───────────────────────────────────────────────────────────────
// app.use(cors());
// Increased body limit to allow large base64/payload handling if needed
app.use(express.json({ limit: `${MAX_FILE_SIZE_MB}mb` }));
app.use(express.urlencoded({ extended: true, limit: `${MAX_FILE_SIZE_MB}mb` }));

// ─── Serve uploaded files as static assets ────────────────────────────────────
app.use(
  "/uploads",
  express.static(path.join(__dirname, "..", "db", "uploads")),
);

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use("/api", authRoutes);
app.use("/api", userRoutes);
app.use("/api", messageRoutes);
app.use("/api", groupRoutes);
app.use("/api", statusRoutes);
app.use("/api", aiRoutes);
app.use("/api/admin", adminRoutes(getOnlineUsers));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    service: "Chat Backend API",
    version: process.env.npm_package_version || "1.0.0",
    status: "running",
  });
});
app.get("/health", (req, res) => res.json({ status: "ok" }));

app.use((req, res) => res.status(404).json({ error: "Route not found" }));

// ─── Error Handler ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error("[Error]", err.message);
  if (err.code === "LIMIT_FILE_SIZE") {
    return res
      .status(400)
      .json({ error: `File too large. Max size is ${MAX_FILE_SIZE_MB}MB` });
  }
  if (err.message?.startsWith("File type not allowed")) {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: "Internal server error" });
});

socketHandler(io);
setIo(io);

const PORT = process.env.PORT || 7001;
const HOST = process.env.HOST || "0.0.0.0";

server.listen(PORT, HOST, () => {
  console.log(`✅ Server running`);
  console.log(`   Local:   ${HOST}:${PORT}`);
});
