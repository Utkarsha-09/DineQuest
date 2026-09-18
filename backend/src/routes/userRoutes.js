const express = require("express");

const router = express.Router();

const {
  createUser,
  loginUser,
  getLeaderboard,
  getUserProfile,
} = require("../controllers/userController");

const {
  authenticate,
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

// Profile (authenticated, owner/admin only, validated ObjectId)
router.get(
  "/:userId",
  validateObjectId("userId"),
  authenticate,
  getUserProfile
);

module.exports = router;