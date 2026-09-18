const crypto = require("crypto");
const QuestSession = require("../models/QuestSession");
const Quest = require("../models/Quest");
const Experience = require("../models/Experience");
const QuestCompletion = require("../models/QuestCompletion");

// ======================================================
// START QUEST SESSION — EXPLORER
// ======================================================

const startQuestSession = async (req, res) => {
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

    let session;
    try {
      session = await QuestSession.create({
        user: userId,
        quest: quest._id,
        experience: quest.experience._id,
        status: "ACTIVE",
        verificationMethod: "PARTNER_DYNAMIC_QR",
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
    console.error("Start quest session error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// GENERATE DYNAMIC VERIFICATION TOKEN & PIN — EXPLORER
// ======================================================

const generateVerificationToken = async (req, res) => {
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

    // 90-second TTL
    const expiresAt = new Date(Date.now() + 90 * 1000);

    session.dynamicVerification = {
      tokenHash,
      pinHash,
      expiresAt,
      isUsed: false,
      usedAt: null,
    };

    await session.save();

    res.status(200).json({
      message: "Verification code generated successfully",
      sessionId: session._id,
      token: rawToken,
      pin,
      expiresInSeconds: 90,
      expiresAt,
    });
  } catch (error) {
    console.error("Generate verification token error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// CANCEL ACTIVE QUEST SESSION — EXPLORER
// ======================================================

const cancelQuestSession = async (req, res) => {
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
    console.error("Cancel quest session error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// GET ACTIVE QUEST SESSIONS — EXPLORER
// ======================================================

const getActiveQuestSessions = async (req, res) => {
  try {
    const now = new Date();

    const rawSessions = await QuestSession.find({
      user: req.user._id,
      status: "ACTIVE",
    })
      .populate("quest")
      .populate("experience")
      .sort({
        startedAt: -1,
      });

    // Auto-mark expired sessions
    const activeSessions = [];
    for (const session of rawSessions) {
      if (session.expiresAt && session.expiresAt <= now) {
        session.status = "EXPIRED";
        await session.save();
      } else {
        activeSessions.push(session);
      }
    }

    res.status(200).json({
      count: activeSessions.length,
      sessions: activeSessions,
    });
  } catch (error) {
    console.error("Get active sessions error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// GET ACTIVE PARTICIPANTS — PARTNER (PRIVACY SANITIZED)
// ======================================================

const getPartnerActiveParticipants = async (req, res) => {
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
    console.error("Get partner active participants error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  startQuestSession,
  generateVerificationToken,
  cancelQuestSession,
  getActiveQuestSessions,
  getPartnerActiveParticipants,
};