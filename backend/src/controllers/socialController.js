const User = require("../models/User");
const Follow = require("../models/Follow");

// ======================================================
// FOLLOW EXPLORER
// ======================================================
const followUser = async (req, res, next) => {
  try {
    const targetPublicId = (req.params.publicId || "").toLowerCase().trim();

    if (!targetPublicId) {
      return res.status(400).json({ message: "Target publicId is required" });
    }

    const targetUser = await User.findOne({ publicId: targetPublicId });
    if (!targetUser) {
      return res.status(404).json({ message: "Explorer not found" });
    }

    const currentUserId = req.user._id;

    // Prevent self-follow
    if (targetUser._id.equals(currentUserId)) {
      return res.status(400).json({ message: "You cannot follow yourself" });
    }

    // Check duplicate follow
    const existingFollow = await Follow.findOne({
      follower: currentUserId,
      following: targetUser._id,
    });

    if (existingFollow) {
      return res.status(409).json({ message: "Already following this explorer" });
    }

    // Check if reverse follow exists (mutual follow = friendship)
    const reverseFollow = await Follow.findOne({
      follower: targetUser._id,
      following: currentUserId,
    });

    const isMutual = !!reverseFollow;

    // Create the one-way follow
    await Follow.create({
      follower: currentUserId,
      following: targetUser._id,
      isMutual,
    });

    // If reverse follow exists, mark it as mutual
    if (reverseFollow) {
      reverseFollow.isMutual = true;
      await reverseFollow.save();
    }

    // Atomically increment counts
    await Promise.all([
      User.findByIdAndUpdate(currentUserId, {
        $inc: {
          followingCount: 1,
          ...(isMutual ? { friendsCount: 1 } : {}),
        },
      }),
      User.findByIdAndUpdate(targetUser._id, {
        $inc: {
          followersCount: 1,
          ...(isMutual ? { friendsCount: 1 } : {}),
        },
      }),
    ]);

    res.status(200).json({
      message: isMutual
        ? `You and ${targetUser.name} are now mutual friends 🎉`
        : `You are now following ${targetUser.name}`,
      isMutual,
      relationship: {
        isFollowing: true,
        isMutual,
        isFriend: isMutual,
      },
      target: {
        publicId: targetUser.publicId,
        username: targetUser.username,
        name: targetUser.name,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Already following this explorer" });
    }
    next(error);
  }
};

// ======================================================
// UNFOLLOW EXPLORER
// ======================================================
const unfollowUser = async (req, res, next) => {
  try {
    const targetPublicId = (req.params.publicId || "").toLowerCase().trim();

    if (!targetPublicId) {
      return res.status(400).json({ message: "Target publicId is required" });
    }

    const targetUser = await User.findOne({ publicId: targetPublicId });
    if (!targetUser) {
      return res.status(404).json({ message: "Explorer not found" });
    }

    const currentUserId = req.user._id;

    // Delete the follow
    const deletedFollow = await Follow.findOneAndDelete({
      follower: currentUserId,
      following: targetUser._id,
    });

    if (!deletedFollow) {
      return res.status(400).json({ message: "You are not following this explorer" });
    }

    const wasMutual = deletedFollow.isMutual;

    // If it was mutual, update the reverse follow to not mutual
    if (wasMutual) {
      await Follow.findOneAndUpdate(
        { follower: targetUser._id, following: currentUserId },
        { $set: { isMutual: false } }
      );
    }

    // Atomically decrement counts (protect against negative values)
    await Promise.all([
      User.findByIdAndUpdate(currentUserId, {
        $inc: {
          followingCount: -1,
          ...(wasMutual ? { friendsCount: -1 } : {}),
        },
      }),
      User.findByIdAndUpdate(targetUser._id, {
        $inc: {
          followersCount: -1,
          ...(wasMutual ? { friendsCount: -1 } : {}),
        },
      }),
    ]);

    res.status(200).json({
      message: `Unfollowed ${targetUser.name} successfully`,
      relationship: {
        isFollowing: false,
        isMutual: false,
        isFriend: false,
      },
      target: {
        publicId: targetUser.publicId,
        username: targetUser.username,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// GET FOLLOWERS (Sanitized public list)
// ======================================================
const getFollowers = async (req, res, next) => {
  try {
    const targetPublicId = (req.params.publicId || "").toLowerCase().trim();

    const targetUser = await User.findOne({ publicId: targetPublicId });
    if (!targetUser) {
      return res.status(404).json({ message: "Explorer not found" });
    }

    const follows = await Follow.find({ following: targetUser._id })
      .populate("follower", "name username publicId avatar level adventureScore xp city")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const followers = follows
      .filter((f) => f.follower && f.follower.publicId)
      .map((f) => ({
        publicId: f.follower.publicId,
        username: f.follower.username,
        name: f.follower.name,
        avatar: f.follower.avatar || "default",
        level: f.follower.level,
        adventureScore: f.follower.adventureScore,
        xp: f.follower.xp,
        city: f.follower.city,
        isMutual: f.isMutual,
        followedAt: f.createdAt,
      }));

    res.status(200).json({
      count: followers.length,
      total: targetUser.followersCount || 0,
      followers,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// GET FOLLOWING (Sanitized public list)
// ======================================================
const getFollowing = async (req, res, next) => {
  try {
    const targetPublicId = (req.params.publicId || "").toLowerCase().trim();

    const targetUser = await User.findOne({ publicId: targetPublicId });
    if (!targetUser) {
      return res.status(404).json({ message: "Explorer not found" });
    }

    const follows = await Follow.find({ follower: targetUser._id })
      .populate("following", "name username publicId avatar level adventureScore xp city")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const following = follows
      .filter((f) => f.following && f.following.publicId)
      .map((f) => ({
        publicId: f.following.publicId,
        username: f.following.username,
        name: f.following.name,
        avatar: f.following.avatar || "default",
        level: f.following.level,
        adventureScore: f.following.adventureScore,
        xp: f.following.xp,
        city: f.following.city,
        isMutual: f.isMutual,
        followedAt: f.createdAt,
      }));

    res.status(200).json({
      count: following.length,
      total: targetUser.followingCount || 0,
      following,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// GET MUTUAL FRIENDS (Sanitized public list)
// ======================================================
const getFriends = async (req, res, next) => {
  try {
    const targetPublicId = (req.params.publicId || "").toLowerCase().trim();

    const targetUser = await User.findOne({ publicId: targetPublicId });
    if (!targetUser) {
      return res.status(404).json({ message: "Explorer not found" });
    }

    const follows = await Follow.find({ follower: targetUser._id, isMutual: true })
      .populate("following", "name username publicId avatar level adventureScore xp city")
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean();

    const friends = follows
      .filter((f) => f.following && f.following.publicId)
      .map((f) => ({
        publicId: f.following.publicId,
        username: f.following.username,
        name: f.following.name,
        avatar: f.following.avatar || "default",
        level: f.following.level,
        adventureScore: f.following.adventureScore,
        xp: f.following.xp,
        city: f.following.city,
        friendSince: f.updatedAt,
      }));

    res.status(200).json({
      count: friends.length,
      total: targetUser.friendsCount || 0,
      friends,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  getFriends,
};
