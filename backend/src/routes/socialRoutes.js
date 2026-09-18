const express = require("express");

const router = express.Router();

const {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  getFriends,
} = require("../controllers/socialController");

const { protect } = require("../middleware/authMiddleware");

// Follow and Unfollow (Authenticated Explorer)
router.post("/follow/:publicId", protect, followUser);
router.post("/unfollow/:publicId", protect, unfollowUser);

// Follower, Following, and Friends lists (Sanitized Public)
router.get("/followers/:publicId", getFollowers);
router.get("/following/:publicId", getFollowing);
router.get("/friends/:publicId", getFriends);

module.exports = router;

