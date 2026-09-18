const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const LeaderboardSnapshot = require("../models/LeaderboardSnapshot");
const QuestCompletion = require("../models/QuestCompletion");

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

    const hashedPassword =
      await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      city: city ? city.trim() : "",
      role: "USER",
    });

    res.status(201).json({
      message:
        "Explorer created successfully 🎉",

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        city: user.city,
        xp: user.xp,
        level: user.level,
        adventureScore:
          user.adventureScore,
        badges: user.badges,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A user with this email already exists",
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

    if (!user) {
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
        name: user.name,
        email: user.email,
        role: user.role || "USER",
        city: user.city,
        xp: user.xp,
        level: user.level,
        adventureScore:
          user.adventureScore,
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
          "name city xp level adventureScore badges createdAt"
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
        name: user.name,
        email: user.email,
        city: user.city,
        xp: user.xp,
        level: user.level,
        adventureScore:
          user.adventureScore,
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

module.exports = {
  createUser,
  loginUser,
  getLeaderboard,
  getUserProfile,
};