const crypto = require("crypto");
let _io = null;
function setIo(io) {
  _io = io;
}
const { readDB, writeDB } = require("../models/db");
const {
  validateFile,
  saveFileToDisk,
  deleteFileFromDisk,
  getFileCategory,
} = require("../utils/fileUtils");
const {
  isGroupMember,
  canAccessGroup,
  getOrCreateAnonymousAlias,
  sanitizeGroupMessage,
} = require("../utils/groupUtils");

// ─── Get direct messages ──────────────────────────────────────────────────────
function getMessages(req, res) {
  const currentUserId = req.user.userId;
  const { otherUserId } = req.params;
  const db = readDB();

  const chatId = [currentUserId, otherUserId].sort().join("_");

  const msgs = db.messages
    .filter(
      (m) =>
        m.chatId === chatId &&
        m.chatType === "direct" &&
        !(m.deletedForUsers && m.deletedForUsers.includes(currentUserId)),
    )
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  return res.json({ data: msgs });
}

// ─── Get group messages ───────────────────────────────────────────────────────
function getGroupMessages(req, res) {
  const currentUserId = req.user.userId;
  const { groupId } = req.params;
  const db = readDB();

  if (!canAccessGroup(groupId, currentUserId)) {
    return res
      .status(403)
      .json({ error: "You are not a member of this group" });
  }

  const group = db.groups.find((g) => g.id === groupId);
  if (!group || group.status === "blocked") {
    return res.status(403).json({ error: "This group is blocked by admin" });
  }

  const msgs = db.messages
    .filter(
      (m) =>
        m.chatId === groupId &&
        m.chatType === "group" &&
        !(m.deletedForUsers && m.deletedForUsers.includes(currentUserId)),
    )
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map((m) => sanitizeGroupMessage(m, currentUserId, group));

  return res.json({ data: msgs });
}

// ─── Mark messages as seen ────────────────────────────────────────────────────
function markRead(req, res) {
  const currentUserId = req.user.userId;
  const { fromUserId } = req.body;
  const db = readDB();

  db.messages = db.messages.map((m) => {
    if (
      m.senderId === fromUserId &&
      m.receiverId === currentUserId &&
      m.status !== "seen"
    ) {
      return {
        ...m,
        status: "seen",
        isRead: true,
        seenAt: new Date().toISOString(),
      };
    }
    return m;
  });

  writeDB(db);
  return res.json({ ok: true });
}

// ─── Delete own message ───────────────────────────────────────────────────────
function deleteMessage(req, res) {
  const currentUserId = req.user.userId;
  const { messageId } = req.params;
  const { deleteFor } = req.body;
  const db = readDB();

  const msgIndex = db.messages.findIndex((m) => m.id === messageId);
  if (msgIndex === -1)
    return res.status(404).json({ error: "Message not found" });

  const msg = db.messages[msgIndex];
  if (msg.senderId !== currentUserId) {
    return res
      .status(403)
      .json({ error: "You can only delete your own messages" });
  }

  if (deleteFor === "everyone") {
    if (msg.file?.url) deleteFileFromDisk(msg.file.url);

    db.messages[msgIndex] = {
      ...msg,
      text: null,
      file: null,
      deletedAt: new Date().toISOString(),
      deletedFor: "everyone",
    };
  } else {
    const deletedForUsers = msg.deletedForUsers || [];
    if (!deletedForUsers.includes(currentUserId))
      deletedForUsers.push(currentUserId);
    db.messages[msgIndex] = { ...msg, deletedForUsers };
  }

  writeDB(db);
  return res.json({ ok: true, messageId });
}

// ─── Upload file message ──────────────────────────────────────────────────────
async function uploadFileMessage(req, res) {
  try {
    const currentUserId = req.user.userId;
    const { receiverId, groupId, caption } = req.body;
    const file = req.file;

    const fileError = validateFile(file);
    if (fileError) return res.status(400).json({ error: fileError });

    if (!receiverId && !groupId) {
      return res
        .status(400)
        .json({ error: "receiverId or groupId is required" });
    }

    if (groupId && !canAccessGroup(groupId, currentUserId)) {
      return res
        .status(403)
        .json({ error: "You are not a member of this group" });
    }

    const isGroup = !!groupId;
    const chatId = isGroup
      ? groupId
      : [currentUserId, receiverId].sort().join("_");

    const db = readDB();
    const group = isGroup ? db.groups.find((g) => g.id === groupId) : null;

    if (isGroup && (!group || group.status === "blocked")) {
      return res.status(403).json({ error: "This group is blocked by admin" });
    }
    if (isGroup && group.status === "restricted") {
      return res.status(403).json({
        error:
          "This group is currently restricted by an admin. You cannot send messages.",
      });
    }

    const saved = await saveFileToDisk(file);
    const category = getFileCategory(saved.mimetype);

    let anonymousAlias = null;
    if (isGroup && group?.isAnonymous) {
      anonymousAlias = getOrCreateAnonymousAlias(groupId, currentUserId, db);
    } else if (isGroup && !isGroupMember(groupId, currentUserId)) {
      db.groupMembers.push({
        id: crypto.randomUUID(),
        groupId,
        userId: currentUserId,
        role: "member",
        joinedAt: new Date().toISOString(),
      });
    }

    const msg = {
      id: crypto.randomUUID(),
      chatId,
      chatType: isGroup ? "group" : "direct",
      senderId: currentUserId,
      receiverId: isGroup ? null : receiverId,
      groupId: isGroup ? groupId : null,
      anonymousAlias,
      text: caption?.trim() || null,
      file: {
        name: file.originalname,
        mimetype: saved.mimetype,
        category,
        size: saved.size,
        url: saved.url,
      },
      status: "sent",
      isRead: false,
      editedAt: null,
      deletedAt: null,
      deletedFor: null,
      deletedForUsers: [],
      seenAt: null,
      createdAt: new Date().toISOString(),
    };

    db.messages.push(msg);
    writeDB(db);

    if (_io) {
      if (isGroup && group?.isAnonymous) {
        const senderPayload = sanitizeGroupMessage(msg, currentUserId, group);
        const othersPayload = sanitizeGroupMessage(msg, "__other__", group);
        _io.to(currentUserId).emit("new_group_message", senderPayload);
        _io
          .to(`group:${groupId}`)
          .except(currentUserId)
          .emit("new_group_message", othersPayload);
        return res.status(201).json({ data: senderPayload });
      } else if (isGroup) {
        _io.to(`group:${groupId}`).emit("new_group_message", msg);
      } else {
        _io.to(receiverId).emit("new_message", msg);
      }
    }

    return res.status(201).json({
      data:
        isGroup && group?.isAnonymous
          ? sanitizeGroupMessage(msg, currentUserId, group)
          : msg,
    });
  } catch (error) {
    console.error("[uploadFileMessage]", error);
    return res.status(500).json({ error: "Failed to process file" });
  }
}

module.exports = {
  setIo,
  getMessages,
  getGroupMessages,
  markRead,
  deleteMessage,
  uploadFileMessage,
};
