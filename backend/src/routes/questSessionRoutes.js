const express = require("express");

const router = express.Router();

const {
  startQuestSession,
  generateVerificationToken,
  cancelQuestSession,
  getActiveQuestSessions,
  verifySessionLocation,
  verifySessionEventCode,
} = require("../controllers/questSessionController");

const {
  protect,
  validateObjectId,
} = require("../middleware/authMiddleware");

const { verificationLimiter } = require("../middleware/rateLimiter");

// ======================================================
// USER QUEST SESSION ROUTES (EXPLORER AUTHENTICATED)
// ======================================================

// Start a quest
router.post(
  "/",
  protect,
  startQuestSession
);

// Get current user's active quests
router.get(
  "/active",
  protect,
  getActiveQuestSessions
);

// Generate dynamic 90-second single-use verification token & PIN
router.post(
  "/:sessionId/verification-token",
  validateObjectId("sessionId"),
  protect,
  verificationLimiter,
  generateVerificationToken
);

// Cancel an active quest session
router.post(
  "/:sessionId/cancel",
  validateObjectId("sessionId"),
  protect,
  cancelQuestSession
);

// Verify via GPS location (LOCATION verificationType)
router.post(
  "/:sessionId/verify-location",
  validateObjectId("sessionId"),
  protect,
  verificationLimiter,
  verifySessionLocation
);

// Verify via event passcode (EVENT_CODE verificationType)
router.post(
  "/:sessionId/verify-event-code",
  validateObjectId("sessionId"),
  protect,
  verificationLimiter,
  verifySessionEventCode
);

// Backward-compatibility alias
router.post(
  "/:sessionId/verify-passcode",
  validateObjectId("sessionId"),
  protect,
  verifySessionEventCode
);

module.exports = router;