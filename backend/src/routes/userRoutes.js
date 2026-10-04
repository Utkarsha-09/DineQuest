const express = require("express");

const router = express.Router();

const {
  createUser,
  loginUser,
  getLeaderboard,
  getUserProfile,
  getPublicProfile,
  getUserQuestHistory,
  getUserCompletedQuestIds,
} = require("../controllers/userController");

const {
  authenticate,
  optionalAuthenticate,
  protect,
  validateObjectId,
} = require("../middleware/authMiddleware");

const {
  authLimiter,
} = require("../middleware/rateLimiter");

// Register (rate-limited)
router.post("/", authLimiter, createUser);

// Login (rate-limited)
router.post("/login", authLimiter, loginUser);

// Leaderboard (public read)
router.get("/leaderboard", getLeaderboard);

// Travel Journal & Completion History (Authenticated Explorer)
router.get("/me/history", protect, getUserQuestHistory);

// Completed Quest IDs (Authenticated Explorer)
router.get("/me/completed-ids", protect, getUserCompletedQuestIds);

// Public Explorer Profile (by publicId or @username, optional auth for relationship state)
router.get("/public/:identifier", optionalAuthenticate, getPublicProfile);

// Profile (authenticated, owner/admin only, validated ObjectId)
router.get(
  "/:userId",
  validateObjectId("userId"),
  authenticate,
  getUserProfile
);

module.exports = router;