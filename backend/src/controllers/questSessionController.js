const crypto = require("crypto");
const QuestSession = require("../models/QuestSession");
const Quest = require("../models/Quest");
const Experience = require("../models/Experience");
const QuestCompletion = require("../models/QuestCompletion");
const { completeQuestAtomic } = require("../services/questCompletionService");

// ======================================================
// START QUEST SESSION — EXPLORER
// ======================================================

const startQuestSession = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { questId } = req.body;

    if (!questId) {
      return res.status(400).json({
        message: "Quest ID is required",
      });
    }

    // 1. Pre-check: Reject if quest was already completed
    const existingCompletion = await QuestCompletion.findOne({
      user: userId,
      quest: questId,
    });

    if (existingCompletion) {
      return res.status(409).json({
        message: "You have already completed this quest",
      });
    }

    // 2. Find active quest and its experience
    const quest = await Quest.findOne({
      _id: questId,
      isActive: true,
    }).populate("experience");

    if (!quest) {
      return res.status(404).json({
        message: "Quest not found or inactive",
      });
    }

    if (!quest.experience) {
      return res.status(400).json({
        message: "Quest experience is missing",
      });
    }

    // Expiration guards
    const now = new Date();
    if (quest.startDate && new Date(quest.startDate) > now) {
      return res.status(400).json({
        message: "This event has not started yet",
      });
    }

    if (quest.endDate && new Date(quest.endDate) <= now) {
      return res.status(400).json({
        message: "This sponsored event has expired",
      });
    }

    if (quest.experience.expiresAt && new Date(quest.experience.expiresAt) <= now) {
      return res.status(400).json({
        message: "This event venue/experience has expired",
      });
    }

    // 3. Prevent multiple active sessions (check and expire stale ones)
    const existingSession = await QuestSession.findOne({
      user: userId,
      quest: questId,
      status: "ACTIVE",
    })
      .populate("user", "name city xp level adventureScore")
      .populate("quest")
      .populate("experience");

    if (existingSession) {
      // Check if stale/expired
      if (existingSession.expiresAt && new Date(existingSession.expiresAt) <= new Date()) {
        existingSession.status = "EXPIRED";
        await existingSession.save();
      } else {
        return res.status(200).json({
          message: "Quest is already active",
          session: existingSession,
        });
      }
    }

    // 4. Create new session with 24-hour expiration
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Derive session verificationMethod from quest.verificationType
    let verificationMethod = "PARTNER_DYNAMIC_QR";
    if (quest.verificationType === "LOCATION") verificationMethod = "LOCATION";
    else if (quest.verificationType === "EVENT_CODE") verificationMethod = "EVENT_PASSCODE";

    let session;
    try {
      session = await QuestSession.create({
        user: userId,
        quest: quest._id,
        experience: quest.experience._id,
        status: "ACTIVE",
        verificationMethod,
        expiresAt,
      });
    } catch (createError) {
      // Handle race condition on partial unique index
      if (createError.code === 11000) {
        const activeRaceSession = await QuestSession.findOne({
          user: userId,
          quest: questId,
          status: "ACTIVE",
        })
          .populate("user", "name city xp level adventureScore")
          .populate("quest")
          .populate("experience");

        return res.status(200).json({
          message: "Quest is already active",
          session: activeRaceSession,
        });
      }
      throw createError;
    }

    // 5. Populate session information
    const populatedSession = await QuestSession.findById(session._id)
      .populate("user", "name city xp level adventureScore")
      .populate(
        "quest",
        "title description xpReward badgeName difficulty questType"
      )
      .populate(
        "experience",
        "name category description address city latitude longitude partner"
      );

    // ==================================================
    // REAL-TIME PARTNER NOTIFICATION (PRIVACY SANITIZED - NO EMAIL)
    // ==================================================

    if (
      req.io &&
      populatedSession &&
      populatedSession.experience &&
      populatedSession.experience.partner
    ) {
      const partnerId = populatedSession.experience.partner.toString();
      const roomName = `partner:${partnerId}`;

      req.io.to(roomName).emit("quest:started", {
        message: "A new participant started a quest 🚀",
        session: {
          sessionId: populatedSession._id,
          participant: populatedSession.user
            ? {
                id: populatedSession.user._id,
                name: populatedSession.user.name,
                city: populatedSession.user.city,
                xp: populatedSession.user.xp,
                level: populatedSession.user.level,
                adventureScore: populatedSession.user.adventureScore,
              }
            : null,
          quest: populatedSession.quest
            ? {
                id: populatedSession.quest._id,
                title: populatedSession.quest.title,
                description: populatedSession.quest.description,
                xpReward: populatedSession.quest.xpReward,
                badgeName: populatedSession.quest.badgeName,
                difficulty: populatedSession.quest.difficulty,
                questType: populatedSession.quest.questType,
              }
            : null,
          experience: populatedSession.experience
            ? {
                id: populatedSession.experience._id,
                name: populatedSession.experience.name,
                category: populatedSession.experience.category,
              }
            : null,
          status: populatedSession.status,
          verificationMethod: populatedSession.verificationMethod,
          startedAt: populatedSession.startedAt,
          expiresAt: populatedSession.expiresAt,
        },
      });

      console.log(`quest:started emitted to ${roomName} (sanitized, zero email PII) ⚡`);
    }

    res.status(201).json({
      message: "Quest started successfully 🚀",
      session: populatedSession,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// GENERATE DYNAMIC VERIFICATION TOKEN & PIN — EXPLORER
// ======================================================

const generateVerificationToken = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { sessionId } = req.params;

    const session = await QuestSession.findById(sessionId);

    if (!session) {
      return res.status(404).json({
        message: "Quest session not found",
      });
    }

    // Ensure Explorer owns this session
    if (session.user.toString() !== userId.toString()) {
      return res.status(403).json({
        message: "Forbidden: You can only generate verification codes for your own quest session",
      });
    }

    // Ensure session is ACTIVE
    if (session.status !== "ACTIVE") {
      return res.status(400).json({
        message: `Cannot generate code for session with status: ${session.status}`,
      });
    }

    // Check session expiration (24h)
    if (session.expiresAt && new Date(session.expiresAt) <= new Date()) {
      session.status = "EXPIRED";
      await session.save();

      return res.status(410).json({
        message: "This quest session has expired. Please start a new quest.",
      });
    }

    // Cooldown / flood protection: If a code was generated < 5 seconds ago and still valid, prevent rapid spam
    if (
      session.dynamicVerification &&
      session.dynamicVerification.expiresAt &&
      !session.dynamicVerification.isUsed &&
      session.dynamicVerification.expiresAt > new Date()
    ) {
      const remainingMs = session.dynamicVerification.expiresAt.getTime() - Date.now();
      if (remainingMs > 85000) {
        // Less than 5s since last generation
        return res.status(429).json({
          message: "Please wait a few seconds before requesting a new verification code.",
        });
      }
    }

    // Generate cryptographically secure random token (64-character hex) and 6-digit PIN
    const rawToken = crypto.randomBytes(32).toString("hex");
    const pin = crypto.randomInt(100000, 999999).toString();

    // Compute SHA-256 hashes (store only hashes in database)
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const pinHash = crypto.createHash("sha256").update(pin).digest("hex");

    // Dynamic verification expires in 90 seconds
    const expiresAt = new Date(Date.now() + 90 * 1000);

    session.dynamicVerification = {
      tokenHash,
      pinHash,
      expiresAt,
      isUsed: false,
      usedAt: null,
    };

    await session.save();

    // Return plaintext token and PIN ONLY to the authenticated explorer once
    res.status(200).json({
      message: "Dynamic verification code generated ⚡",
      sessionId: session._id,
      token: rawToken,
      pin,
      expiresInSeconds: 90,
      expiresAt,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// CANCEL ACTIVE QUEST SESSION — EXPLORER
// ======================================================

const cancelQuestSession = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { sessionId } = req.params;

    const session = await QuestSession.findById(sessionId);

    if (!session) {
      return res.status(404).json({
        message: "Quest session not found",
      });
    }

    if (session.user.toString() !== userId.toString()) {
      return res.status(403).json({
        message: "Forbidden: You can only cancel your own quest session",
      });
    }

    if (session.status !== "ACTIVE") {
      return res.status(400).json({
        message: `Only ACTIVE sessions can be cancelled. Current status: ${session.status}`,
      });
    }

    session.status = "CANCELLED";
    await session.save();

    res.status(200).json({
      message: "Quest session cancelled successfully",
      session: {
        id: session._id,
        status: session.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// GET ACTIVE QUEST SESSIONS — EXPLORER
// ======================================================

const getActiveQuestSessions = async (req, res, next) => {
  try {
    const now = new Date();

    // Auto-mark expired sessions atomically for this user
    await QuestSession.updateMany(
      {
        user: req.user._id,
        status: "ACTIVE",
        expiresAt: { $lte: now },
      },
      {
        $set: { status: "EXPIRED" },
      }
    );

    const activeSessions = await QuestSession.find({
      user: req.user._id,
      status: "ACTIVE",
    })
      .populate("quest")
      .populate("experience")
      .sort({
        startedAt: -1,
      });

    res.status(200).json({
      count: activeSessions.length,
      sessions: activeSessions,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// GET ACTIVE PARTICIPANTS — PARTNER (PRIVACY SANITIZED)
// ======================================================

const getPartnerActiveParticipants = async (req, res, next) => {
  try {
    const partnerId = req.partner._id;
    const now = new Date();

    const experiences = await Experience.find({
      partner: partnerId,
      isActive: true,
    }).select("_id name category city address");

    if (experiences.length === 0) {
      return res.status(200).json({
        count: 0,
        participants: [],
      });
    }

    const experienceIds = experiences.map((exp) => exp._id);

    const sessions = await QuestSession.find({
      experience: { $in: experienceIds },
      status: "ACTIVE",
      expiresAt: { $gt: now }, // Only unexpired active sessions
    })
      .populate("user", "name city xp level adventureScore")
      .populate(
        "quest",
        "title description xpReward badgeName difficulty questType"
      )
      .populate(
        "experience",
        "name category description address city latitude longitude"
      )
      .sort({
        startedAt: -1,
      });

    const participants = sessions.map((session) => ({
      sessionId: session._id,
      participant: session.user
        ? {
            id: session.user._id,
            name: session.user.name,
            city: session.user.city,
            xp: session.user.xp,
            level: session.user.level,
            adventureScore: session.user.adventureScore,
          }
        : null,
      quest: session.quest
        ? {
            id: session.quest._id,
            title: session.quest.title,
            description: session.quest.description,
            xpReward: session.quest.xpReward,
            badgeName: session.quest.badgeName,
            difficulty: session.quest.difficulty,
            questType: session.quest.questType,
          }
        : null,
      experience: session.experience
        ? {
            id: session.experience._id,
            name: session.experience.name,
            category: session.experience.category,
            address: session.experience.address,
            city: session.experience.city,
          }
        : null,
      status: session.status,
      verificationMethod: session.verificationMethod,
      startedAt: session.startedAt,
      expiresAt: session.expiresAt,
    }));

    res.status(200).json({
      count: participants.length,
      participants,
    });
  } catch (error) {
    next(error);
  }
};


// ======================================================
// HAVERSINE DISTANCE HELPER (metres)
// ======================================================

const haversineDistanceMeters = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// ======================================================
// VERIFY SESSION — GPS LOCATION CHECK-IN
// ======================================================

const verifySessionLocation = async (req, res, next) => {
  try {
    const sessionId = req.params.sessionId || req.params.id;
    const userId = req.user._id;
    const { latitude, longitude, clientTimestamp } = req.body;

    if (latitude == null || longitude == null) {
      return res.status(400).json({ message: "latitude and longitude are required" });
    }

    const numLat = Number(latitude);
    const numLng = Number(longitude);
    if (
      !Number.isFinite(numLat) ||
      !Number.isFinite(numLng) ||
      numLat < -90 ||
      numLat > 90 ||
      numLng < -180 ||
      numLng > 180
    ) {
      return res.status(400).json({
        message: "Invalid coordinates. Latitude must be between -90 and 90, longitude between -180 and 180",
      });
    }

    // Optional client timestamp freshness validation
    if (clientTimestamp != null) {
      const clientTime = new Date(clientTimestamp).getTime();
      if (Number.isNaN(clientTime)) {
        return res.status(400).json({ message: "Invalid clientTimestamp" });
      }
      const nowMs = Date.now();
      if (nowMs - clientTime > 120 * 1000) {
        return res.status(400).json({
          message: "Location timestamp is too old. Please provide a fresh location reading.",
        });
      }
      if (clientTime - nowMs > 60 * 1000) {
        return res.status(400).json({
          message: "Location timestamp cannot be in the future.",
        });
      }
    }

    const session = await QuestSession.findOne({ _id: sessionId, user: userId, status: "ACTIVE" });
    if (!session) {
      return res.status(400).json({ message: "Active session not found or already completed" });
    }

    if (session.expiresAt && new Date(session.expiresAt) <= new Date()) {
      session.status = "EXPIRED";
      await session.save();
      return res.status(400).json({ message: "Quest session has expired" });
    }

    const quest = await Quest.findById(session.quest).populate("experience");
    if (!quest) return res.status(404).json({ message: "Quest not found" });

    if (quest.verificationType !== "LOCATION") {
      return res.status(400).json({ message: "This quest does not use location verification" });
    }
    if (quest.startDate && new Date(quest.startDate) > new Date()) {
      return res.status(400).json({ message: "This quest has not started yet" });
    }
    if (quest.endDate && new Date(quest.endDate) <= new Date()) {
      return res.status(400).json({ message: "This quest has expired" });
    }

    const exp = quest.experience;
    if (!exp || exp.latitude == null || exp.longitude == null) {
      return res.status(400).json({ message: "Experience location not configured" });
    }
    if (exp.expiresAt && new Date(exp.expiresAt) <= new Date()) {
      return res.status(400).json({ message: "This quest location/experience has expired" });
    }

    const radiusMeters = Math.max(10, Math.min(2000, Number(quest.checkInRadiusMeters) || 100));
    const distanceMeters = haversineDistanceMeters(numLat, numLng, exp.latitude, exp.longitude);

    if (distanceMeters > radiusMeters) {
      return res.status(400).json({
        message: "You are too far from the venue. Distance: " + Math.round(distanceMeters) + "m, required: within " + radiusMeters + "m",
        distanceMeters: Math.round(distanceMeters),
        radiusMeters,
      });
    }

    // Atomic completion pipeline
    const completionResult = await completeQuestAtomic({
      sessionId: session._id,
      verificationMethod: "LOCATION",
      io: req.io,
    });

    return res.status(200).json({
      message: "Location verified! Quest completed 🎉",
      distanceMeters: Math.round(distanceMeters),
      radiusMeters,
      xpEarned: completionResult.reward.questXP,
      completion: completionResult.completion._id,
      session: completionResult.session,
      reward: completionResult.reward,
      achievements: completionResult.achievements,
      streak: completionResult.streak,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    if (error.name === "QuestAlreadyCompletedError" || error.name === "SessionExpiredError") {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

// ======================================================
// VERIFY SESSION — EVENT PASSCODE CHECK
// ======================================================

const verifySessionEventCode = async (req, res, next) => {
  try {
    const sessionId = req.params.sessionId || req.params.id;
    const userId = req.user._id;
    const { eventCode } = req.body;

    if (!eventCode) return res.status(400).json({ message: "eventCode is required" });

    const session = await QuestSession.findOne({ _id: sessionId, user: userId, status: "ACTIVE" });
    if (!session) {
      return res.status(400).json({ message: "Active session not found or already completed" });
    }

    if (session.expiresAt && new Date(session.expiresAt) <= new Date()) {
      session.status = "EXPIRED";
      await session.save();
      return res.status(400).json({ message: "Quest session has expired" });
    }

    const quest = await Quest.findById(session.quest).select("+eventCodeHash").populate("experience");
    if (!quest) return res.status(404).json({ message: "Quest not found" });

    if (quest.verificationType !== "EVENT_CODE") {
      return res.status(400).json({ message: "This quest does not use event passcode verification" });
    }
    if (quest.startDate && new Date(quest.startDate) > new Date()) {
      return res.status(400).json({ message: "This event has not started yet" });
    }
    if (quest.endDate && new Date(quest.endDate) <= new Date()) {
      return res.status(400).json({ message: "This sponsored event has expired" });
    }
    if (quest.experience?.expiresAt && new Date(quest.experience.expiresAt) <= new Date()) {
      return res.status(400).json({ message: "This event venue/experience has expired" });
    }
    if (!quest.eventCodeHash) {
      return res.status(400).json({ message: "Event passcode not configured" });
    }

    const normalizedInput = eventCode.trim().toUpperCase();
    const inputHash = crypto.createHash("sha256").update(normalizedInput).digest("hex");
    const storedBuf = Buffer.from(quest.eventCodeHash, "hex");
    const inputBuf = Buffer.from(inputHash, "hex");

    if (storedBuf.length !== inputBuf.length || !crypto.timingSafeEqual(storedBuf, inputBuf)) {
      return res.status(400).json({ message: "Incorrect event passcode" });
    }

    // Atomic completion pipeline
    const completionResult = await completeQuestAtomic({
      sessionId: session._id,
      verificationMethod: "EVENT_PASSCODE",
      io: req.io,
    });

    return res.status(200).json({
      message: "Passcode verified! Quest completed 🎉",
      xpEarned: completionResult.reward.questXP,
      completion: completionResult.completion._id,
      session: completionResult.session,
      reward: completionResult.reward,
      achievements: completionResult.achievements,
      streak: completionResult.streak,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    if (error.name === "QuestAlreadyCompletedError" || error.name === "SessionExpiredError") {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

module.exports = {
  startQuestSession,
  generateVerificationToken,
  cancelQuestSession,
  getActiveQuestSessions,
  getPartnerActiveParticipants,
  verifySessionLocation,
  verifySessionEventCode,
};
