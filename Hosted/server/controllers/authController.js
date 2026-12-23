const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const { readDB, writeDB } = require("../models/db");
const { generateToken } = require("../utils/jwt");
const { validateRegisterData } = require("../utils/validateAuth");
const {
  saveFileToDisk,
  validateFile,
  getFileCategory,
  deleteFileFromDisk,
} = require("../utils/fileUtils");

// Store invalidated tokens in memory
const blacklistedTokens = [];

function formatUserResponse(user, overrideOnline) {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar || null,
    isOnline:
      overrideOnline !== undefined ? overrideOnline : Boolean(user.isOnline),
    lastSeen: user.lastSeen,
  };
}

// Register controller
async function register(req, res, next) {
  try {
    let { username, email, password } = req.body;

    const validationError = validateRegisterData({
      username,
      email,
      password,
    });

    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    username = username.trim().toLowerCase();
    email = email.trim().toLowerCase();

    const db = readDB();

    if (db.users.find((u) => u.username === username)) {
      return res.status(400).json({ error: "Username already taken" });
    }

    if (db.users.find((u) => u.email === email)) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const hash = await bcrypt.hash(
      password,
      Number(process.env.BCRYPT_SALT_ROUNDS) || 10,
    );

    const user = {
      id: crypto.randomUUID(),
      username,
      name: username,
      email,
      avatar: null,
      passwordHash: hash,
      role: process.env.DEFAULT_USER_ROLE || "user",
      isOnline: false,
      lastSeen: null,
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);
    writeDB(db);

    const token = generateToken(user);

    res.status(201).json({
      data: {
        token,
        user: formatUserResponse(user, true),
      },
    });
  } catch (error) {
    next(error);
  }
}

// Login controller
async function login(req, res, next) {
  try {
    let { identity, password } = req.body;

    if (!identity || !password) {
      return res.status(400).json({
        error: "Identity and password are required",
      });
    }

    identity = identity.trim().toLowerCase();

    const db = readDB();

    const user = db.users.find(
      (u) => u.username === identity || u.email === identity,
    );

    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);

    if (!ok) {
      return res.status(401).json({ error: "Wrong password" });
    }

    user.isOnline = true;
    writeDB(db);

    const token = generateToken(user);

    res.json({
      data: {
        token,
        user: formatUserResponse(user, true),
      },
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/auth/profile  (or /api/users/profile depending on how auth router is mounted)
async function updateProfile(req, res, next) {
  try {
    const userId = req.user?.id || req.user?.userId;
    const { name } = req.body || {};
    const file = req.file;

    if (name === undefined && !file) {
      return res.status(400).json({
        error: "Provide a name or profile image to update",
      });
    }

    // Validate name if provided
    let trimmedName;
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          error: "Display name cannot be empty",
        });
      }
      trimmedName = name.trim();
      if (trimmedName.length > 40) {
        return res.status(400).json({
          error: "Display name cannot exceed 40 characters",
        });
      }
    }

    const db = readDB();
    const user = db.users.find((u) => u.id === userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Validate and save new avatar image if provided
    if (file) {
      const fileError = validateFile(file);
      if (fileError) {
        return res.status(400).json({ error: fileError });
      }

      const category = getFileCategory(file.mimetype);
      if (category !== "image") {
        return res.status(400).json({
          error: "Profile picture must be an image file",
        });
      }

      const saved = await saveFileToDisk(file);

      // Clean up previous avatar file from disk if one existed
      if (user.avatar) {
        deleteFileFromDisk(user.avatar);
      }

      user.avatar = saved.url;
    }

    if (trimmedName !== undefined) {
      user.name = trimmedName;
    }

    user.updatedAt = new Date().toISOString();
    writeDB(db);

    return res.json({
      message: "Profile updated successfully",
      data: {
        user: formatUserResponse(user),
      },
    });
  } catch (error) {
    next(error);
  }
}

// Logout controller
function logout(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      blacklistedTokens.push(token);
    }

    const db = readDB();

    const userId = req.user?.id || req.user?.userId;
    const user = db.users.find((u) => u.id === userId);

    if (user) {
      user.isOnline = false;
      user.lastSeen = new Date().toISOString();
      writeDB(db);
    }

    res.json({
      message: "Logout successful",
    });
  } catch (error) {
    next(error);
  }
}

function checkUsername(req, res) {
  const db = readDB();
  const username = req.params.username.trim().toLowerCase();

  res.json({
    available: !db.users.find((u) => u.username === username),
  });
}

function checkEmail(req, res) {
  const db = readDB();
  const email = req.params.email.trim().toLowerCase();

  res.json({
    available: !db.users.find((u) => u.email === email),
  });
}

module.exports = {
  register,
  login,
  logout,
  updateProfile,
  checkUsername,
  checkEmail,
  blacklistedTokens,
};
