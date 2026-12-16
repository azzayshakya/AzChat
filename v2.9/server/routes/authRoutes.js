const router = require("express").Router();

const {
  register,
  login,
  logout,
  updateProfile,
  checkUsername,
  checkEmail,
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const {
  authRateLimiter,
  uploadRateLimiter,
} = require("../middleware/rateLimitMiddleware");

// Auth routes
router.post("/register", register);

router.post("/login", login);

router.post("/logout", authMiddleware, logout);

// Profile update (name & avatar image only)
router.patch(
  "/profile",
  authMiddleware,
  uploadRateLimiter,
  upload.single("avatar"),
  updateProfile,
);

router.get("/check-username/:username", checkUsername);

router.get("/check-email/:email", checkEmail);

module.exports = router;
