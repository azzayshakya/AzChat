const crypto = require("crypto");
const { readDB, writeDB } = require("../models/db");

/**
 * Generate the next unique sequential alias for a group (e.g., ann_01, ann_02...)
 */
function getNextAnonymousAlias(db, groupId) {
  const existing = db.groupMembers
    .filter((gm) => gm.groupId === groupId && gm.anonymousAlias)
    .map((gm) => {
      const match = gm.anonymousAlias.match(/^ann_(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    });

  const nextNum = existing.length > 0 ? Math.max(...existing) + 1 : 1;
  return `ann_${String(nextNum).padStart(2, "0")}`;
}

/**
 * Get existing alias for user in group, or create & save one (ann_01, ann_02...)
 */
function getOrCreateAnonymousAlias(groupId, userId, dbInstance = null) {
  const db = dbInstance || readDB();
  let member = db.groupMembers.find(
    (gm) => gm.groupId === groupId && gm.userId === userId,
  );

  if (!member) {
    const alias = getNextAnonymousAlias(db, groupId);
    member = {
      id: crypto.randomUUID(),
      groupId,
      userId,
      role: "member",
      anonymousAlias: alias,
      joinedAt: new Date().toISOString(),
    };
    db.groupMembers.push(member);
    if (!dbInstance) writeDB(db);
    return alias;
  }

  if (!member.anonymousAlias) {
    member.anonymousAlias = getNextAnonymousAlias(db, groupId);
    if (!dbInstance) writeDB(db);
  }

  return member.anonymousAlias;
}

/**
 * Strip real senderId for anonymous groups and compute isMine per viewer
 */
function sanitizeGroupMessage(msg, viewerUserId, group) {
  if (!msg) return msg;
  const isMine = msg.senderId === viewerUserId;

  if (!group?.isAnonymous) {
    return { ...msg, isMine };
  }

  return {
    ...msg,
    isMine,
    senderId: null, // Never leak real senderId in anonymous groups
    anonymousAlias: msg.anonymousAlias || "ann_??",
  };
}

/**
 * Get a group with its members populated
 */
function getGroupWithMembers(groupId) {
  const db = readDB();
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) return null;

  const memberRecords = db.groupMembers.filter((gm) => gm.groupId === groupId);
  const memberIds = memberRecords.map((gm) => gm.userId);
  const members = group.isAnonymous
    ? memberRecords.map((gm) => ({
        id: gm.anonymousAlias || "ann_??",
        username: gm.anonymousAlias || "ann_??",
        name: gm.anonymousAlias || "ann_??",
        isOnline: false,
        lastSeen: null,
        role: gm.role || "member",
      }))
    : db.users
        .filter((u) => memberIds.includes(u.id))
        .map((u) => ({
          id: u.id,
          username: u.username,
          name: u.name,
          isOnline: u.isOnline,
          lastSeen: u.lastSeen,
          role:
            memberRecords.find((gm) => gm.userId === u.id)?.role || "member",
        }));

  return {
    ...group,
    type: group.type || "general",
    isAnonymous: Boolean(group.isAnonymous),
    members,
  };
}

/**
 * Check if user is in a group
 */
function isGroupMember(groupId, userId) {
  const db = readDB();
  return db.groupMembers.some(
    (gm) => gm.groupId === groupId && gm.userId === userId,
  );
}

/**
 * Check if user can view/access a group (member OR public group)
 */
function canAccessGroup(groupId, userId) {
  const db = readDB();
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) return false;
  if ((group.type || "general") === "public") return true;
  return isGroupMember(groupId, userId);
}

/**
 * Check if user is admin/owner of a group
 */
function isGroupAdmin(groupId, userId) {
  const db = readDB();
  const member = db.groupMembers.find(
    (gm) => gm.groupId === groupId && gm.userId === userId,
  );
  return member && (member.role === "admin" || member.role === "owner");
}

module.exports = {
  getGroupWithMembers,
  isGroupMember,
  canAccessGroup,
  isGroupAdmin,
  getNextAnonymousAlias,
  getOrCreateAnonymousAlias,
  sanitizeGroupMessage,
};
