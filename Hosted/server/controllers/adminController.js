const { readDB, writeDB } = require("../models/db");

function getDateFilter(range) {
  const now = new Date();
  if (range === "1d") return new Date(now - 1 * 24 * 60 * 60 * 1000);
  if (range === "7d") return new Date(now - 7 * 24 * 60 * 60 * 1000);
  return null;
}

function stripPassword(user) {
  const { passwordHash, password, ...safe } = user;
  return safe;
}

function computeLastActive(user, db) {
  const userMsgs = (db.messages || []).filter(
    (m) => m.from === user.id || m.senderId === user.id,
  );
  const latestMsgTime = userMsgs.reduce((max, m) => {
    const t = new Date(m.createdAt).getTime();
    return t > max ? t : max;
  }, 0);

  const recorded = user.lastActive ? new Date(user.lastActive).getTime() : 0;
  const latest = Math.max(latestMsgTime, recorded);
  return latest > 0 ? new Date(latest).toISOString() : user.createdAt || null;
}

function getUserGroupSummary(userId, db) {
  const groups = db.groups || [];
  const createdGroups = [];
  const joinedGroups = [];

  for (const g of groups) {
    const isCreator = g.createdBy === userId || g.ownerId === userId;
    const memberEntry = (g.members || []).find((m) =>
      typeof m === "string"
        ? m === userId
        : m.userId === userId || m.id === userId,
    );

    const role = isCreator
      ? "owner"
      : typeof memberEntry === "object"
        ? memberEntry.role || "member"
        : memberEntry
          ? "member"
          : null;

    if (isCreator) {
      createdGroups.push({
        id: g.id,
        name: g.name,
        type: g.type || "public",
        status: g.status || "active",
        role: "owner",
      });
    }
    if (memberEntry || isCreator) {
      joinedGroups.push({
        id: g.id,
        name: g.name,
        type: g.type || "public",
        status: g.status || "active",
        role,
      });
    }
  }

  return { createdGroups, joinedGroups };
}

// ── USERS ────────────────────────────────────────────────────

function getAllUsers(req, res) {
  const db = readDB();
  const users = (db.users || []).map((u) => {
    const safe = stripPassword(u);
    const { createdGroups, joinedGroups } = getUserGroupSummary(u.id, db);
    return {
      ...safe,
      role: safe.role || "user",
      isBlocked: Boolean(safe.isBlocked),
      lastActive: computeLastActive(u, db),
      createdGroupsCount: createdGroups.length,
      joinedGroupsCount: joinedGroups.length,
    };
  });
  res.json(users);
}

function getUserDetails(req, res) {
  const { userId } = req.params;
  const db = readDB();
  const user = (db.users || []).find((u) => u.id === userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  const safe = stripPassword(user);
  const { createdGroups, joinedGroups } = getUserGroupSummary(user.id, db);
  const totalMessages = (db.messages || []).filter(
    (m) => m.from === user.id || m.senderId === user.id,
  ).length;

  res.json({
    ...safe,
    role: safe.role || "user",
    isBlocked: Boolean(safe.isBlocked),
    lastActive: computeLastActive(user, db),
    totalMessages,
    createdGroups,
    joinedGroups,
  });
}

function toggleBlockUser(req, res) {
  const { userId } = req.params;
  const { isBlocked } = req.body;
  const db = readDB();

  const user = (db.users || []).find((u) => u.id === userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  user.isBlocked = typeof isBlocked === "boolean" ? isBlocked : !user.isBlocked;
  writeDB(db);

  res.json({ ok: true, user: stripPassword(user) });
}

function updateUserRole(req, res) {
  const { userId } = req.params;
  const { role } = req.body;
  const allowedRoles = ["user", "moderator", "admin"];

  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ error: "Invalid role" });
  }

  const db = readDB();
  const user = (db.users || []).find((u) => u.id === userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  user.role = role;
  writeDB(db);

  res.json({ ok: true, user: stripPassword(user) });
}

function makeGetOnlineUsers(getOnlineUsers) {
  return function (req, res) {
    const db = readDB();
    const onlineIds = Object.keys(getOnlineUsers());

    const users = onlineIds
      .map((id) => {
        const u = (db.users || []).find((u) => u.id === id);
        return u ? stripPassword(u) : null;
      })
      .filter(Boolean);

    res.json({ count: users.length, users });
  };
}

// ── GROUPS ───────────────────────────────────────────────────

function getAllGroups(req, res) {
  const db = readDB();
  const usersById = Object.fromEntries(
    (db.users || []).map((u) => [u.id, stripPassword(u)]),
  );

  const groups = (db.groups || []).map((g) => {
    const groupMsgs = (db.messages || []).filter((m) => m.groupId === g.id);
    const latestMsgTime = groupMsgs.reduce((max, m) => {
      const t = new Date(m.createdAt).getTime();
      return t > max ? t : max;
    }, 0);

    const lastActive =
      latestMsgTime > 0
        ? new Date(latestMsgTime).toISOString()
        : g.updatedAt || g.createdAt || null;

    const members = (g.members || []).map((m) => {
      const mId = typeof m === "string" ? m : m.userId || m.id;
      const u = usersById[mId];
      const role =
        g.createdBy === mId || g.ownerId === mId
          ? "owner"
          : typeof m === "object" && m.role
            ? m.role
            : "member";

      return {
        id: mId,
        username: u?.username || "Unknown User",
        email: u?.email || "",
        role,
      };
    });

    const creator = usersById[g.createdBy || g.ownerId];

    return {
      id: g.id,
      name: g.name,
      description: g.description || "",
      type: g.type || "public", // "public" | "private" | "announcement"
      status: g.status || "active", // "active" | "restricted" | "blocked"
      createdAt: g.createdAt || null,
      lastActive,
      createdBy: creator
        ? { id: creator.id, username: creator.username }
        : { id: g.createdBy || "N/A", username: "Unknown" },
      memberCount: members.length,
      members,
    };
  });

  res.json(groups);
}

function updateGroupSettings(req, res) {
  const { groupId } = req.params;
  const { type, status } = req.body;
  const db = readDB();

  const group = (db.groups || []).find((g) => g.id === groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  if (type && ["public", "private", "announcement"].includes(type)) {
    group.type = type;
  }
  if (status && ["active", "restricted", "blocked"].includes(status)) {
    group.status = status;
  }

  writeDB(db);
  res.json({ ok: true, group });
}

// ── EXISTING STATS & QUERIES ─────────────────────────────────

function checkAdmin(req, res) {
  res.json({
    ok: true,
    isAdmin: req.user.role === "admin",
    user: { id: req.user.id, role: req.user.role },
  });
}

function getChatStats(req, res) {
  const { range } = req.query;
  const since = getDateFilter(range);
  const db = readDB();

  const filtered = since
    ? (db.messages || []).filter((m) => new Date(m.createdAt) >= since)
    : db.messages || [];

  res.json({
    range: range || "all",
    totalMessages: filtered.length,
    messages: filtered,
  });
}

function getConnections(req, res) {
  const { range } = req.query;
  const since = getDateFilter(range);
  const db = readDB();

  const messages = since
    ? (db.messages || []).filter((m) => new Date(m.createdAt) >= since)
    : db.messages || [];

  const pairMap = {};

  for (const msg of messages) {
    if (!msg.from || !msg.to) continue;
    const pairKey = [msg.from, msg.to].sort().join("_");

    if (!pairMap[pairKey]) {
      pairMap[pairKey] = {
        userA: msg.from < msg.to ? msg.from : msg.to,
        userB: msg.from < msg.to ? msg.to : msg.from,
        totalMessages: 0,
        breakdown: {},
      };
    }

    pairMap[pairKey].totalMessages += 1;
    pairMap[pairKey].breakdown[msg.from] =
      (pairMap[pairKey].breakdown[msg.from] || 0) + 1;
  }

  const connections = Object.values(pairMap).map((pair) => {
    const uA = (db.users || []).find((u) => u.id === pair.userA);
    const uB = (db.users || []).find((u) => u.id === pair.userB);

    return {
      userA: { id: pair.userA, username: uA?.username || "deleted" },
      userB: { id: pair.userB, username: uB?.username || "deleted" },
      totalMessages: pair.totalMessages,
      sentByA: pair.breakdown[pair.userA] || 0,
      sentByB: pair.breakdown[pair.userB] || 0,
    };
  });

  res.json({
    range: range || "all",
    totalPairs: connections.length,
    connections,
  });
}

function deleteUser(req, res) {
  const { userId } = req.params;
  const db = readDB();

  const userIndex = (db.users || []).findIndex((u) => u.id === userId);
  if (userIndex === -1)
    return res.status(404).json({ error: "User not found" });

  const username = db.users[userIndex].username;
  db.users.splice(userIndex, 1);
  db.messages = (db.messages || []).filter(
    (m) => m.from !== userId && m.to !== userId,
  );
  writeDB(db);

  res.json({ ok: true, deleted: { id: userId, username } });
}

function postUserQuery(req, res) {
  try {
    const { name, message, location, phone, email } = req.body;
    if (!name || !message) {
      return res.status(400).json({ error: "Name and message are required" });
    }
    const db = readDB();
    if (!db.userQueries) db.userQueries = [];

    const query = {
      id: Date.now().toString(),
      name,
      message,
      location: location || "",
      phone: phone || "",
      email: email || "",
      createdAt: new Date().toISOString(),
    };

    db.userQueries.push(query);
    writeDB(db);

    res.status(201).json({
      ok: true,
      message: "User query submitted successfully",
      data: query,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to submit user query" });
  }
}

function getUserQuery(req, res) {
  try {
    const db = readDB();
    const queries = db.userQueries || [];
    res.json({ ok: true, total: queries.length, data: queries });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to fetch user queries" });
  }
}

module.exports = {
  getAllUsers,
  getUserDetails,
  toggleBlockUser,
  updateUserRole,
  makeGetOnlineUsers,
  getAllGroups,
  updateGroupSettings,
  getChatStats,
  getConnections,
  deleteUser,
  checkAdmin,
  postUserQuery,
  getUserQuery,
};
