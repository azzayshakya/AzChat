const jwt = require("jsonwebtoken");
const { blacklistedTokens } = require("../controllers/authController");

function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        error: "No token provided",
      });
    }

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Invalid token format",
      });
    }

    const token = authHeader.split(" ")[1];

    // Check if token was invalidated by logout
    if (blacklistedTokens && blacklistedTokens.includes(token)) {
      return res.status(401).json({
        error: "Session has ended, please log in again",
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user payload
    req.user = decoded;

    next();
  } catch (err) {
    return res.status(401).json({
      error: "Invalid or expired token",
    });
  }
}

module.exports = authMiddleware;
