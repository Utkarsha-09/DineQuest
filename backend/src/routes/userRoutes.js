const express = require("express");

const router = express.Router();

const {
  createUser,
  loginUser,
  getLeaderboard,
  getUserProfile,
} = require("../controllers/userController");

// Register
router.post("/", createUser);

// Login
router.post("/login", loginUser);

// Leaderboard
router.get("/leaderboard", getLeaderboard);

// Profile
router.get("/:userId", getUserProfile);

module.exports = router;