const QuestSession = require("../models/QuestSession");
const Quest = require("../models/Quest");
const Experience = require("../models/Experience");

// ======================================================
// START QUEST SESSION — USER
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

    // Find active quest and its experience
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

    // Prevent multiple active sessions
    const existingSession = await QuestSession.findOne({
      user: userId,
      quest: questId,
      status: "ACTIVE",
    })
      .populate("user", "name email city")
      .populate("quest")
      .populate("experience");

    if (existingSession) {
      return res.status(200).json({
        message: "Quest is already active",
        session: existingSession,
      });
    }

    // Create new session
    const session = await QuestSession.create({
      user: userId,
      quest: quest._id,
      experience: quest.experience._id,
      status: "ACTIVE",
      verificationMethod: "QR",
    });

    // Get complete session information
    const populatedSession = await QuestSession.findById(
      session._id
    )
      .populate("user", "name email city xp level adventureScore")
      .populate(
        "quest",
        "title description xpReward badgeName difficulty questType"
      )
      .populate(
        "experience",
        "name category description address city latitude longitude partner"
      );

    // ==================================================
    // REAL-TIME PARTNER NOTIFICATION
    // ==================================================

    if (
      req.io &&
      populatedSession &&
      populatedSession.experience &&
      populatedSession.experience.partner
    ) {
      const partnerId =
        populatedSession.experience.partner.toString();

      const roomName = `partner:${partnerId}`;

      req.io.to(roomName).emit("quest:started", {
        message: "A new participant started a quest 🚀",

        session: {
          sessionId: populatedSession._id,

          participant: populatedSession.user
            ? {
                id: populatedSession.user._id,
                name: populatedSession.user.name,
                email: populatedSession.user.email,
                city: populatedSession.user.city,
                xp: populatedSession.user.xp,
                level: populatedSession.user.level,
                adventureScore:
                  populatedSession.user.adventureScore,
              }
            : null,

          quest: populatedSession.quest
            ? {
                id: populatedSession.quest._id,
                title: populatedSession.quest.title,
                description:
                  populatedSession.quest.description,
                xpReward:
                  populatedSession.quest.xpReward,
                badgeName:
                  populatedSession.quest.badgeName,
                difficulty:
                  populatedSession.quest.difficulty,
                questType:
                  populatedSession.quest.questType,
              }
            : null,

          experience: populatedSession.experience
            ? {
                id: populatedSession.experience._id,
                name: populatedSession.experience.name,
                category:
                  populatedSession.experience.category,
              }
            : null,

          status: populatedSession.status,
          verificationMethod:
            populatedSession.verificationMethod,
          startedAt: populatedSession.startedAt,
        },
      });

      console.log(
        `quest:started emitted to ${roomName} ⚡`
      );
    }

    res.status(201).json({
      message: "Quest started successfully 🚀",
      session: populatedSession,
    });
  } catch (error) {
    console.error(
      "Start quest session error:",
      error
    );

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// GET ACTIVE QUEST SESSIONS — USER
// ======================================================

const getActiveQuestSessions = async (req, res) => {
  try {
    const sessions = await QuestSession.find({
      user: req.user._id,
      status: "ACTIVE",
    })
      .populate("quest")
      .populate("experience")
      .sort({
        startedAt: -1,
      });

    res.status(200).json({
      count: sessions.length,
      sessions,
    });
  } catch (error) {
    console.error(
      "Get active sessions error:",
      error
    );

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// GET ACTIVE PARTICIPANTS — PARTNER
// ======================================================

const getPartnerActiveParticipants = async (
  req,
  res
) => {
  try {
    const partnerId = req.partner._id;

    // Find experiences owned by this partner
    const experiences = await Experience.find({
      partner: partnerId,
      isActive: true,
    }).select(
      "_id name category city address"
    );

    if (experiences.length === 0) {
      return res.status(200).json({
        count: 0,
        participants: [],
      });
    }

    const experienceIds = experiences.map(
      (experience) => experience._id
    );

    // Find active sessions for these experiences
    const sessions = await QuestSession.find({
      experience: {
        $in: experienceIds,
      },
      status: "ACTIVE",
    })
      .populate(
        "user",
        "name email city xp level adventureScore"
      )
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

    const participants = sessions.map(
      (session) => ({
        sessionId: session._id,

        participant: session.user
          ? {
              id: session.user._id,
              name: session.user.name,
              email: session.user.email,
              city: session.user.city,
              xp: session.user.xp,
              level: session.user.level,
              adventureScore:
                session.user.adventureScore,
            }
          : null,

        quest: session.quest
          ? {
              id: session.quest._id,
              title: session.quest.title,
              description:
                session.quest.description,
              xpReward:
                session.quest.xpReward,
              badgeName:
                session.quest.badgeName,
              difficulty:
                session.quest.difficulty,
              questType:
                session.quest.questType,
            }
          : null,

        experience: session.experience
          ? {
              id: session.experience._id,
              name: session.experience.name,
              category:
                session.experience.category,
              description:
                session.experience.description,
              address:
                session.experience.address,
              city: session.experience.city,
              latitude:
                session.experience.latitude,
              longitude:
                session.experience.longitude,
            }
          : null,

        status: session.status,

        verificationMethod:
          session.verificationMethod,

        startedAt: session.startedAt,

        lastKnownLatitude:
          session.lastKnownLatitude,

        lastKnownLongitude:
          session.lastKnownLongitude,
      })
    );

    res.status(200).json({
      count: participants.length,
      participants,
    });
  } catch (error) {
    console.error(
      "Get partner active participants error:",
      error
    );

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  startQuestSession,
  getActiveQuestSessions,
  getPartnerActiveParticipants,
};