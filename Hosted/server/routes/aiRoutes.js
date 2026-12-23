const router = require("express").Router();
const {
  getAIModels,
  checkModelAvailability,
  getAISessions,
  getAISessionMessages,
  deleteAISession,
  streamAIChat,
} = require("../controllers/aiController");
const authMiddleware = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const { uploadRateLimiter } = require("../middleware/rateLimitMiddleware");

router.use(authMiddleware);

router.get("/ai/models", getAIModels); // GET /api/ai/models
router.post("/ai/models/check", checkModelAvailability); // POST /api/ai/models/check
router.get("/ai/sessions", getAISessions); // GET /api/ai/sessions
router.get("/ai/sessions/:sessionId/messages", getAISessionMessages); // GET /api/ai/sessions/:sessionId/messages
router.delete("/ai/sessions/:sessionId", deleteAISession); // DELETE /api/ai/sessions/:sessionId
router.post(
  "/ai/chat",
  uploadRateLimiter,
  upload.array("files", 10),
  streamAIChat,
); // POST /api/ai/chat

module.exports = router;
