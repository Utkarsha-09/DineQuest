const express = require("express");

const router = express.Router();

const {
  startQuestSession,
  getActiveQuestSessions,
} = require("../controllers/questSessionController");

const { protect } = require("../middleware/authMiddleware");

// ======================================================
// USER QUEST SESSION ROUTES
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

module.exports = router;