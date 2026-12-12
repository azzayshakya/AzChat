const jwt = require("jsonwebtoken");

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id, // Standard shorthand used across most handlers
      userId: user.id, // Keeps compatibility with controllers using userId
      username: user.username,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "30d",
    },
  );
}

module.exports = {
  generateToken,
};
