const crypto = require("crypto");
const { readDB, writeDB } = require("../models/db");
const {
  getGroupWithMembers,
  isGroupMember,
  canAccessGroup,
  isGroupAdmin,
  getNextAnonymousAlias,
  sanitizeGroupMessage,
} = require("../utils/groupUtils");

const ALLOWED_GROUP_TYPES = ["general", "public"];
const PUBLIC_CREATOR_ROLES = ["admin", "developer"];

// ─── Create group ─────────────────────────────────────────────────────────────
function createGroup(req, res) {
  const currentUserId = req.user.userId;
  const userRole = req.user.role;
  const { name, description, type, isAnonymous } = req.body;

  if (!name || name.trim().length < 2) {
    return res
      .status(400)
      .json({ error: "Group name must be at least 2 characters" });
  }
  if (name.trim().length > 50) {
    return res
      .status(400)
      .json({ error: "Group name must be at most 50 characters" });
  }

  const groupType = type ? type.toLowerCase().trim() : "general";

  if (!ALLOWED_GROUP_TYPES.includes(groupType)) {
    return res
      .status(400)
      .json({ error: "Invalid group type. Must be 'general' or 'public'" });
  }

  if (groupType === "public" && !PUBLIC_CREATOR_ROLES.includes(userRole)) {
    return res.status(403).json({
      error: "Only admins or developers can create a public group",
    });
  }

  const db = readDB();
  const anonymousFlag = Boolean(isAnonymous);

  const group = {
    id: crypto.randomUUID(),
    name: name.trim(),
    description: description?.trim() || "",
    type: groupType,
    status: "active",
    isAnonymous: anonymousFlag,
    ownerId: currentUserId,
    createdAt: new Date().toISOString(),
  };

  // Creator is automatically owner (admin-level)
  const ownerMember = {
    id: crypto.randomUUID(),
    groupId: group.id,
    userId: currentUserId,
    role: "owner",
    anonymousAlias: anonymousFlag ? "ann_01" : null,
    joinedAt: new Date().toISOString(),
  };

  db.groups.push(group);
  db.groupMembers.push(ownerMember);
  writeDB(db);

  return res.status(201).json({ data: getGroupWithMembers(group.id) });
}

// ─── Get all groups for current user (member groups + public groups) ──────────
function getMyGroups(req, res) {
  const currentUserId = req.user.userId;
  const db = readDB();

  const memberGroupIds = new Set(
    db.groupMembers
      .filter((gm) => gm.userId === currentUserId)
      .map((gm) => gm.groupId),
  );

  const visibleGroups = db.groups.filter(
    (g) =>
      g.status !== "blocked" &&
      (memberGroupIds.has(g.id) || (g.type || "general") === "public"),
  );

  const groups = visibleGroups
    .map((g) => {
      const group = getGroupWithMembers(g.id);
      if (!group) return null;

      const messages = db.messages
        .filter(
          (m) =>
            m.chatType === "group" &&
            m.chatId === g.id &&
            !(m.deletedForUsers || []).includes(currentUserId),
        )
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const lastMessage = messages[0]
        ? sanitizeGroupMessage(messages[0], currentUserId, g)
        : null;

      return {
        ...group,
        isMember: memberGroupIds.has(g.id),
        lastMessage,
        lastActivityAt: lastMessage?.createdAt || group.createdAt,
      };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt));

  return res.json({ data: groups });
}

// ─── Get single group ─────────────────────────────────────────────────────────
function getGroup(req, res) {
  const currentUserId = req.user.userId;
  const { groupId } = req.params;

  const group = getGroupWithMembers(groupId);
  if (!group || group.status === "blocked") {
    return res.status(404).json({ error: "Group not found" });
  }

  if (!canAccessGroup(groupId, currentUserId)) {
    return res
      .status(403)
      .json({ error: "You are not a member of this group" });
  }

  return res.json({
    data: {
      ...group,
      isMember: isGroupMember(groupId, currentUserId),
    },
  });
}

// ─── Join public group ────────────────────────────────────────────────────────
function joinGroup(req, res) {
  const currentUserId = req.user.userId;
  const { groupId } = req.params;

  const db = readDB();
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  if (group.status === "blocked") {
    return res
      .status(403)
      .json({ error: "This group has been blocked by admin" });
  }

  if ((group.type || "general") !== "public") {
    return res
      .status(403)
      .json({ error: "Only public groups can be joined directly" });
  }

  if (!isGroupMember(groupId, currentUserId)) {
    db.groupMembers.push({
      id: crypto.randomUUID(),
      groupId,
      userId: currentUserId,
      role: "member",
      anonymousAlias: group.isAnonymous
        ? getNextAnonymousAlias(db, groupId)
        : null,
      joinedAt: new Date().toISOString(),
    });
    writeDB(db);
  }

  return res.status(201).json({ data: getGroupWithMembers(groupId) });
}

// ─── Update group info (admin/owner only) ────────────────────────────────────
function updateGroup(req, res) {
  const currentUserId = req.user.userId;
  const userRole = req.user.role;
  const { groupId } = req.params;
  const { name, description, type, isAnonymous } = req.body;

  if (!isGroupAdmin(groupId, currentUserId) && userRole !== "admin") {
    return res
      .status(403)
      .json({ error: "Only group admins can update group info" });
  }

  const db = readDB();
  const groupIndex = db.groups.findIndex((g) => g.id === groupId);
  if (groupIndex === -1)
    return res.status(404).json({ error: "Group not found" });

  if (name) {
    if (name.trim().length < 2)
      return res.status(400).json({ error: "Group name too short" });
    db.groups[groupIndex].name = name.trim();
  }
  if (description !== undefined) {
    db.groups[groupIndex].description = description.trim();
  }
  if (type !== undefined) {
    const nextType = type.toLowerCase().trim();
    if (!ALLOWED_GROUP_TYPES.includes(nextType)) {
      return res
        .status(400)
        .json({ error: "Invalid group type. Must be 'general' or 'public'" });
    }
    db.groups[groupIndex].type = nextType;
  }
  if (isAnonymous !== undefined) {
    const nextAnon = Boolean(isAnonymous);
    db.groups[groupIndex].isAnonymous = nextAnon;

    // Assign aliases to existing members if turning anonymous mode ON
    if (nextAnon) {
      db.groupMembers
        .filter((gm) => gm.groupId === groupId && !gm.anonymousAlias)
        .forEach((gm) => {
          gm.anonymousAlias = getNextAnonymousAlias(db, groupId);
        });
    }
  }

  writeDB(db);
  return res.json({ data: getGroupWithMembers(groupId) });
}

// ─── Add member ───────────────────────────────────────────────────────────────
function addMember(req, res) {
  const currentUserId = req.user.userId;
  const { groupId } = req.params;
  const { userId } = req.body;

  if (!isGroupAdmin(groupId, currentUserId)) {
    return res.status(403).json({ error: "Only group admins can add members" });
  }

  if (!userId) return res.status(400).json({ error: "userId is required" });

  const db = readDB();
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  const userExists = db.users.find((u) => u.id === userId);
  if (!userExists) return res.status(404).json({ error: "User not found" });

  if (isGroupMember(groupId, userId)) {
    return res.status(409).json({ error: "User is already a member" });
  }

  const member = {
    id: crypto.randomUUID(),
    groupId,
    userId,
    role: "member",
    anonymousAlias: group.isAnonymous
      ? getNextAnonymousAlias(db, groupId)
      : null,
    joinedAt: new Date().toISOString(),
  };

  db.groupMembers.push(member);
  writeDB(db);

  return res.status(201).json({ data: getGroupWithMembers(groupId) });
}

// ─── Remove member ────────────────────────────────────────────────────────────
function removeMember(req, res) {
  const currentUserId = req.user.userId;
  const { groupId, userId } = req.params;

  const db = readDB();
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  const isSelf = currentUserId === userId;
  if (!isSelf && !isGroupAdmin(groupId, currentUserId)) {
    return res
      .status(403)
      .json({ error: "Only group admins can remove members" });
  }

  const targetMember = db.groupMembers.find(
    (gm) => gm.groupId === groupId && gm.userId === userId,
  );
  if (!targetMember)
    return res.status(404).json({ error: "Member not found in group" });
  if (targetMember.role === "owner" && !isSelf) {
    return res.status(403).json({ error: "Cannot remove the group owner" });
  }

  db.groupMembers = db.groupMembers.filter(
    (gm) => !(gm.groupId === groupId && gm.userId === userId),
  );

  if (isSelf && targetMember.role === "owner") {
    const remaining = db.groupMembers.filter((gm) => gm.groupId === groupId);
    if (remaining.length === 0) {
      db.groups = db.groups.filter((g) => g.id !== groupId);
      db.messages = db.messages.filter((m) => m.chatId !== groupId);
    } else {
      const newOwner = remaining.sort(
        (a, b) => new Date(a.joinedAt) - new Date(b.joinedAt),
      )[0];
      const idx = db.groupMembers.findIndex((gm) => gm.id === newOwner.id);
      db.groupMembers[idx].role = "owner";
      db.groups.find((g) => g.id === groupId).ownerId = newOwner.userId;
    }
  }

  writeDB(db);
  return res.json({
    message: "Member removed",
    data: getGroupWithMembers(groupId),
  });
}

// ─── Promote member to admin ──────────────────────────────────────────────────
function promoteMember(req, res) {
  const currentUserId = req.user.userId;
  const { groupId, userId } = req.params;

  const db = readDB();
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  const currentMember = db.groupMembers.find(
    (gm) => gm.groupId === groupId && gm.userId === currentUserId,
  );
  if (!currentMember || currentMember.role !== "owner") {
    return res
      .status(403)
      .json({ error: "Only the group owner can promote members" });
  }

  const targetIdx = db.groupMembers.findIndex(
    (gm) => gm.groupId === groupId && gm.userId === userId,
  );
  if (targetIdx === -1)
    return res.status(404).json({ error: "Member not found in group" });

  db.groupMembers[targetIdx].role = "admin";
  writeDB(db);

  return res.json({ data: getGroupWithMembers(groupId) });
}

// ─── Demote admin to member ───────────────────────────────────────────────────
function demoteMember(req, res) {
  const currentUserId = req.user.userId;
  const { groupId, userId } = req.params;

  const db = readDB();

  const currentMember = db.groupMembers.find(
    (gm) => gm.groupId === groupId && gm.userId === currentUserId,
  );
  if (!currentMember || currentMember.role !== "owner") {
    return res
      .status(403)
      .json({ error: "Only the group owner can demote admins" });
  }

  const targetIdx = db.groupMembers.findIndex(
    (gm) => gm.groupId === groupId && gm.userId === userId,
  );
  if (targetIdx === -1)
    return res.status(404).json({ error: "Member not found" });
  if (db.groupMembers[targetIdx].role === "owner") {
    return res.status(400).json({ error: "Cannot demote the owner" });
  }

  db.groupMembers[targetIdx].role = "member";
  writeDB(db);

  return res.json({ data: getGroupWithMembers(groupId) });
}

// ─── Delete group (owner only) ────────────────────────────────────────────────
function deleteGroup(req, res) {
  const currentUserId = req.user.userId;
  const { groupId } = req.params;

  const db = readDB();
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  if (group.ownerId !== currentUserId && req.user.role !== "admin") {
    return res
      .status(403)
      .json({ error: "Only the group owner can delete the group" });
  }

  db.groups = db.groups.filter((g) => g.id !== groupId);
  db.groupMembers = db.groupMembers.filter((gm) => gm.groupId !== groupId);
  db.messages = db.messages.filter((m) => m.chatId !== groupId);

  writeDB(db);
  return res.json({ message: "Group deleted" });
}

module.exports = {
  createGroup,
  getMyGroups,
  getGroup,
  joinGroup,
  updateGroup,
  addMember,
  removeMember,
  promoteMember,
  demoteMember,
  deleteGroup,
};
