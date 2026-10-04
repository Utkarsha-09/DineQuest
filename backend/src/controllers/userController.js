const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Follow = require("../models/Follow");
const LeaderboardSnapshot = require("../models/LeaderboardSnapshot");
const QuestCompletion = require("../models/QuestCompletion");
const {
  generatePublicId,
  normalizeUsername,
  sanitizeForUsername,
  isValidUsername,
} = require("../utils/identityUtils");

// ======================================================
// CREATE USER / REGISTER
// ======================================================

const createUser = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      city,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message:
          "Name, email and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message:
          "Password must be at least 6 characters",
      });
    }

    const normalizedEmail =
      email.toLowerCase().trim();

    const existingUser =
      await User.findOne({
        email: normalizedEmail,
      });

    if (existingUser) {
      return res.status(409).json({
        message: "User already exists",
      });
    }

    // Process and validate username
    let finalUsername = "";
    if (req.body.username) {
      finalUsername = normalizeUsername(req.body.username);
      if (!isValidUsername(finalUsername)) {
        return res.status(400).json({
          message:
            "Username must be 3-24 characters alphanumeric or underscore",
        });
      }
      const usernameExists = await User.findOne({ username: finalUsername });
      if (usernameExists) {
        return res.status(409).json({
          message: "Username is already taken",
        });
      }
    } else {
      // Auto-generate clean username candidate from name or email
      let base = sanitizeForUsername(name);
      if (!base || base.length < 3) {
        base = sanitizeForUsername(normalizedEmail.split("@")[0]);
      }
      if (!base || base.length < 3) {
        base = "explorer";
      }
      base = base.slice(0, 18);
      let candidate = base;
      let counter = 1;
      while (await User.findOne({ username: candidate })) {
        candidate = `${base}_${counter++}`;
      }
      finalUsername = candidate;
    }

    // Generate guaranteed unique publicId
    let publicId = generatePublicId();
    while (await User.findOne({ publicId })) {
      publicId = generatePublicId();
    }

    const hashedPassword =
      await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      username: finalUsername,
      publicId,
      password: hashedPassword,
      city: city ? city.trim() : "",
      role: "USER",
    });

    res.status(201).json({
      message:
        "Explorer created successfully 🎉",

      user: {
        id: user._id,
        publicId: user.publicId,
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.role,
        city: user.city,
        xp: user.xp,
        level: user.level,
        adventureScore:
          user.adventureScore,
        currentStreak: user.currentStreak || 0,
        bestStreak: user.bestStreak || 0,
        lastActiveDate: user.lastActiveDate || null,
        followersCount: user.followersCount || 0,
        followingCount: user.followingCount || 0,
        friendsCount: user.friendsCount || 0,
        badges: user.badges,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || "credential";
      return res.status(409).json({
        message:
          field === "username"
            ? "Username is already taken"
            : "A user with this email already exists",
      });
    }

    next(error);
  }
};

// ======================================================
// USER LOGIN
// ======================================================

const loginUser = async (req, res, next) => {
  try {
    const {
      email,
      password,
    } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message:
          "Email and password are required",
      });
    }

    const normalizedEmail =
      email.toLowerCase().trim();

    const user =
      await User.findOne({
        email: normalizedEmail,
      });

    if (!user || !user.password) {
      return res.status(401).json({
        message:
          "Invalid email or password",
      });
    }

    const passwordMatches =
      await bcrypt.compare(
        password,
        user.password
      );

    if (!passwordMatches) {
      return res.status(401).json({
        message:
          "Invalid email or password",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message:
          "JWT_SECRET is missing from .env",
      });
    }

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        role: user.role || "USER",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    res.status(200).json({
      message:
        "Login successful 👋",

      token,

      user: {
        id: user._id,
        publicId: user.publicId,
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.role || "USER",
        city: user.city,
        bio: user.bio || "",
        avatar: user.avatar || "",
        followersCount: user.followersCount || 0,
        followingCount: user.followingCount || 0,
        friendsCount: user.friendsCount || 0,
        xp: user.xp,
        level: user.level,
        adventureScore:
          user.adventureScore,
        currentStreak: user.currentStreak || 0,
        bestStreak: user.bestStreak || 0,
        lastActiveDate: user.lastActiveDate || null,
        badges: user.badges,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// LEADERBOARD
// ======================================================

const getLeaderboard = async (
  req,
  res,
  next
) => {
  try {
    const { city } = req.query;

    const filter = {
      isTestUser: { $ne: true },
    };

    if (city) {
      filter.city = city;
    }

    const scope = city
      ? "city"
      : "global";

    const users =
      await User.find(filter)
        .select(
          "name username publicId avatar city xp level adventureScore badges createdAt"
        )
        .populate("badges")
        .sort({
          adventureScore: -1,
          xp: -1,
          createdAt: 1,
        })
        .limit(100);

    // Batch fetch previous snapshots in a single query (solves N+1 problem)
    const userIds = users.map((u) => u._id);
    const previousSnapshots = await LeaderboardSnapshot.find({
      user: { $in: userIds },
      scope,
      city: city || null,
    });

    const snapshotMap = new Map(
      previousSnapshots.map((s) => [s.user.toString(), s.rank])
    );

    const leaderboard = [];
    const bulkOps = [];

    for (
      let index = 0;
      index < users.length;
      index++
    ) {
      const user = users[index];
      const currentRank = index + 1;
      const prevRank = snapshotMap.get(user._id.toString());

      let rankChange = 0;
      let rankStatus = "new";

      if (prevRank !== undefined) {
        rankChange = prevRank - currentRank;

        if (rankChange > 0) {
          rankStatus = "up";
        } else if (rankChange < 0) {
          rankStatus = "down";
        } else {
          rankStatus = "same";
        }
      }

      leaderboard.push({
        rank: currentRank,
        name: user.name,
        username: user.username,
        publicId: user.publicId,
        avatar: user.avatar || "",
        city: user.city,
        xp: user.xp,
        level: user.level,
        adventureScore:
          user.adventureScore,
        badges: user.badges,
        rankChange,
        rankStatus,
      });

      bulkOps.push({
        updateOne: {
          filter: {
            user: user._id,
            scope,
            city: city || null,
          },
          update: {
            $set: {
              user: user._id,
              scope,
              city: city || null,
              rank: currentRank,
              adventureScore:
                user.adventureScore,
              recordedAt: new Date(),
            },
          },
          upsert: true,
        },
      });
    }

    // Execute snapshot writes in a single batch operation
    if (bulkOps.length > 0) {
      await LeaderboardSnapshot.bulkWrite(bulkOps, { ordered: false });
    }

    res.status(200).json({
      scope,
      city: city || "All Cities",
      count: leaderboard.length,
      leaderboard,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// USER PROFILE
// ======================================================

const getUserProfile = async (
  req,
  res,
  next
) => {
  try {
    const { userId } =
      req.params;

    // RBAC: Verify profile access permissions
    if (!req.auth) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (req.auth.type === "PARTNER") {
      return res.status(403).json({
        message: "Partners cannot access arbitrary user profiles. Use partner participant endpoints.",
      });
    }

    if (req.auth.role === "USER" && req.auth.id.toString() !== userId) {
      return res.status(403).json({
        message: "Forbidden: You may only access your own profile",
      });
    }

    const user =
      await User.findById(userId)
        .select("-password -__v")
        .populate("badges");

    if (!user) {
      return res.status(404).json({
        message:
          "Explorer not found",
      });
    }

    const completedQuestCount =
      await QuestCompletion.countDocuments({
        user: userId,
      });

    // Compute rank using indexed count queries (prevents OOM heap exhaustion)
    const higherGlobal = await User.countDocuments({
      adventureScore: { $gt: user.adventureScore },
      isTestUser: { $ne: true },
    });

    const tieGlobal = await User.countDocuments({
      adventureScore: user.adventureScore,
      $or: [
        { xp: { $gt: user.xp } },
        { xp: user.xp, createdAt: { $lt: user.createdAt } },
      ],
      isTestUser: { $ne: true },
    });

    const globalRank = higherGlobal + tieGlobal + 1;

    let cityRank = null;

    if (user.city) {
      const higherCity = await User.countDocuments({
        city: user.city,
        adventureScore: { $gt: user.adventureScore },
        isTestUser: { $ne: true },
      });

      const tieCity = await User.countDocuments({
        city: user.city,
        adventureScore: user.adventureScore,
        $or: [
          { xp: { $gt: user.xp } },
          { xp: user.xp, createdAt: { $lt: user.createdAt } },
        ],
        isTestUser: { $ne: true },
      });

      cityRank = higherCity + tieCity + 1;
    }

    res.status(200).json({
      profile: {
        id: user._id,
        publicId: user.publicId,
        username: user.username,
        name: user.name,
        email: user.email,
        bio: user.bio || "",
        avatar: user.avatar || "",
        followersCount: user.followersCount || 0,
        followingCount: user.followingCount || 0,
        friendsCount: user.friendsCount || 0,
        city: user.city,
        xp: user.xp,
        level: user.level,
        adventureScore:
          user.adventureScore,
        currentStreak: user.currentStreak || 0,
        bestStreak: user.bestStreak || 0,
        lastActiveDate: user.lastActiveDate || null,
        completedQuests:
          completedQuestCount,
        badges: user.badges,
        ranking: {
          global: globalRank,
          city: cityRank,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// PUBLIC EXPLORER PROFILE (LOOKUP BY publicId OR @username)
// Strictly sanitized: NEVER exposes MongoDB _id, email, password, role, isTestUser
// ======================================================

const getPublicProfile = async (req, res, next) => {
  try {
    const { identifier } = req.params;

    if (!identifier) {
      return res.status(400).json({
        message: "Identifier parameter is required",
      });
    }

    const cleanId = identifier.trim().toLowerCase();
    let query = {};

    if (cleanId.startsWith("dq_")) {
      query = { publicId: cleanId };
    } else {
      const uname = cleanId.startsWith("@") ? cleanId.slice(1) : cleanId;
      query = { $or: [{ publicId: cleanId }, { username: uname }] };
    }

    const targetUser = await User.findOne(query)
      .select("-password -email -role -isTestUser -__v")
      .populate("badges");

    if (!targetUser) {
      return res.status(404).json({
        message: "Explorer not found",
      });
    }

    // Determine relationship with authenticated requester (if provided)
    let isSelf = false;
    let isFollowing = false;
    let isFollowedBy = false;
    let isFriend = false;

    if (req.auth && req.auth.id) {
      const requesterId = req.auth.id.toString();
      const targetId = targetUser._id.toString();

      if (requesterId === targetId) {
        isSelf = true;
      } else {
        const [outboundFollow, inboundFollow] = await Promise.all([
          Follow.findOne({ follower: req.auth.id, following: targetUser._id }),
          Follow.findOne({ follower: targetUser._id, following: req.auth.id }),
        ]);

        isFollowing = !!outboundFollow;
        isFollowedBy = !!inboundFollow;
        isFriend = isFollowing && isFollowedBy;
      }
    }

    const relationship = {
      isSelf,
      isFollowing,
      isFollowedBy,
      isFriend,
    };

    // Privacy settings check
    const privacy = targetUser.privacy || {};
    const profileVisibility = privacy.profileVisibility || "PUBLIC";

    if (profileVisibility === "PRIVATE" && !isSelf) {
      return res.status(200).json({
        publicProfile: {
          publicId: targetUser.publicId,
          username: targetUser.username,
          name: targetUser.name,
          avatar: targetUser.avatar || "",
          isPrivate: true,
          relationship,
        },
      });
    }

    // Compute leaderboard ranking
    const higherGlobal = await User.countDocuments({
      adventureScore: { $gt: targetUser.adventureScore },
      isTestUser: { $ne: true },
    });

    const tieGlobal = await User.countDocuments({
      adventureScore: targetUser.adventureScore,
      $or: [
        { xp: { $gt: targetUser.xp } },
        { xp: targetUser.xp, createdAt: { $lt: targetUser.createdAt } },
      ],
      isTestUser: { $ne: true },
    });

    const globalRank = higherGlobal + tieGlobal + 1;

    let cityRank = null;
    if (targetUser.city) {
      const higherCity = await User.countDocuments({
        city: targetUser.city,
        adventureScore: { $gt: targetUser.adventureScore },
        isTestUser: { $ne: true },
      });

      const tieCity = await User.countDocuments({
        city: targetUser.city,
        adventureScore: targetUser.adventureScore,
        $or: [
          { xp: { $gt: targetUser.xp } },
          { xp: targetUser.xp, createdAt: { $lt: targetUser.createdAt } },
        ],
        isTestUser: { $ne: true },
      });

      cityRank = higherCity + tieCity + 1;
    }

    // Completed quest count check against activity privacy
    const activityVisibility = privacy.activityVisibility || "PUBLIC";
    let completedQuestCount = null;

    const canViewActivity =
      isSelf ||
      activityVisibility === "PUBLIC" ||
      (activityVisibility === "FRIENDS_ONLY" && isFriend);

    if (canViewActivity) {
      completedQuestCount = await QuestCompletion.countDocuments({
        user: targetUser._id,
      });
    }

    res.status(200).json({
      publicProfile: {
        publicId: targetUser.publicId,
        username: targetUser.username,
        name: targetUser.name,
        bio: targetUser.bio || "",
        avatar: targetUser.avatar || "",
        city: targetUser.city || "",
        xp: targetUser.xp,
        level: targetUser.level,
        adventureScore: targetUser.adventureScore,
        currentStreak: targetUser.currentStreak || 0,
        bestStreak: targetUser.bestStreak || 0,
        followersCount: targetUser.followersCount || 0,
        followingCount: targetUser.followingCount || 0,
        friendsCount: targetUser.friendsCount || 0,
        badges: targetUser.badges || [],
        ranking: {
          global: globalRank,
          city: cityRank,
        },
        completedQuests: completedQuestCount,
        relationship,
        createdAt: targetUser.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// GET USER QUEST COMPLETION HISTORY (TRAVEL JOURNAL)
// ======================================================

const getUserQuestHistory = async (req, res, next) => {
  try {
    const userId = req.auth?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const [completions, total] = await Promise.all([
      QuestCompletion.find({ user: userId })
        .sort({ completedAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("quest", "title category icon description xpReward verificationType")
        .populate("experience", "name category location imageUrl")
        .lean(),
      QuestCompletion.countDocuments({ user: userId }),
    ]);

    const history = completions.map((record) => {
      const quest = record.quest || {};
      const experience = record.experience || {};

      return {
        id: record._id.toString(),
        questId: quest._id ? quest._id.toString() : (record.quest ? record.quest.toString() : ""),
        title: quest.title || "Adventure Quest",
        category: quest.category || experience.category || "OUTDOORS",
        experienceName: experience.name || "Outdoor Location",
        experienceCity: experience.location?.city || "",
        xpEarned: typeof record.xpEarned === "number" ? record.xpEarned : (quest.xpReward || 0),
        verificationMethod: record.verificationMethod || "PARTNER_DYNAMIC_QR",
        icon: quest.icon || "⭐",
        completedAt: record.completedAt,
      };
    });

    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      history,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// GET USER COMPLETED QUEST IDS
// ======================================================

const getUserCompletedQuestIds = async (req, res, next) => {
  try {
    const userId = req.auth?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const completedQuestIds = await QuestCompletion.distinct("quest", {
      user: userId,
    });

    res.status(200).json({
      completedQuestIds: completedQuestIds.map((id) => id.toString()),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createUser,
  loginUser,
  getLeaderboard,
  getUserProfile,
  getPublicProfile,
  getUserQuestHistory,
  getUserCompletedQuestIds,
};