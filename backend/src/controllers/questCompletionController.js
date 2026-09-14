const Quest = require("../models/Quest");
const User = require("../models/User");
const QuestSession = require("../models/QuestSession");
const Experience = require("../models/Experience");
const {
  completeQuest: completeQuestService,
  QuestAlreadyCompletedError,
} = require("../services/questCompletionService");

// ======================================================
// COMPLETE QUEST — EXPLORER QR FLOW
// ======================================================

const completeQuest = async (req, res) => {
  try {
    const userId = req.user._id;
    const { qrCode } = req.body;
    const { questId } = req.params;

    if (!qrCode) {
      return res.status(400).json({
        message: "QR code is required",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "Explorer not found",
      });
    }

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

    const session = await QuestSession.findOne({
      user: userId,
      quest: questId,
      status: "ACTIVE",
    });

    if (!session) {
      return res.status(400).json({
        message:
          "No active quest session found. Start the quest first.",
      });
    }

    if (
      session.experience.toString() !==
      quest.experience._id.toString()
    ) {
      return res.status(400).json({
        message: "Quest session does not match this experience",
      });
    }

    if (quest.experience.qrCode !== qrCode) {
      return res.status(400).json({
        message: "Invalid QR code for this experience",
      });
    }

    const result = await completeQuestService({
      user,
      quest,
      session,
      experience: quest.experience,
      io: req.io,
    });

    res.status(200).json({
      message: "Quest completed successfully 🎉",
      session: {
        id: result.session._id,
        status: result.session.status,
        completedAt: result.session.completedAt,
        qrVerifiedAt: result.session.qrVerifiedAt,
      },
      quest: {
        id: result.quest._id,
        title: result.quest.title,
        experience: result.experience.name,
      },
      reward: result.reward,
      achievements: {
        completedQuestCount: result.completedQuestCount,
        badgesAwarded: result.awardedBadges,
      },
      completion: result.completion,
    });
  } catch (error) {
    if (error instanceof QuestAlreadyCompletedError) {
      return res.status(409).json({
        message: "You have already completed this quest",
      });
    }

    console.error(
      "Complete explorer quest error:",
      error
    );

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// COMPLETE QUEST — PARTNER VERIFICATION
// ======================================================

const verifyQuestByPartner = async (req, res) => {
  try {
    const partnerId = req.partner._id;
    const { sessionId, qrCode } = req.body;

    if (!sessionId || !qrCode) {
      return res.status(400).json({
        message: "sessionId and qrCode are required",
      });
    }

    const session = await QuestSession.findOne({
      _id: sessionId,
      status: "ACTIVE",
    })
      .populate("user")
      .populate("quest")
      .populate("experience");

    if (!session) {
      return res.status(404).json({
        message: "Active quest session not found",
      });
    }

    if (!session.user) {
      return res.status(404).json({
        message:
          "Explorer associated with this session was not found",
      });
    }

    if (!session.quest) {
      return res.status(404).json({
        message:
          "Quest associated with this session was not found",
      });
    }

    if (!session.experience) {
      return res.status(404).json({
        message:
          "Experience associated with this session was not found",
      });
    }

    const experience = await Experience.findOne({
      _id: session.experience._id,
      partner: partnerId,
      isActive: true,
    });

    if (!experience) {
      return res.status(403).json({
        message:
          "You are not authorized to verify this quest",
      });
    }

    if (experience.qrCode !== qrCode) {
      return res.status(400).json({
        message: "Invalid QR code for this experience",
      });
    }

    const user = await User.findById(session.user._id);

    if (!user) {
      return res.status(404).json({
        message: "Explorer not found",
      });
    }

    const result = await completeQuestService({
      user,
      quest: session.quest,
      session,
      experience,
      io: req.io,
      reconcileDuplicateSession: true,
    });

    res.status(200).json({
      message:
        "Quest verified and completed successfully 🎉",
      session: {
        id: result.session._id,
        status: result.session.status,
        completedAt: result.session.completedAt,
        qrVerifiedAt: result.session.qrVerifiedAt,
      },
      quest: {
        id: result.quest._id,
        title: result.quest.title,
        experience: result.experience.name,
      },
      participant: {
        id: result.user._id,
        name: result.user.name,
        email: result.user.email,
        city: result.user.city,
      },
      reward: result.reward,
      achievements: {
        completedQuestCount: result.completedQuestCount,
        badgesAwarded: result.awardedBadges,
      },
      completion: result.completion,
    });
  } catch (error) {
    if (error instanceof QuestAlreadyCompletedError) {
      return res.status(409).json({
        message: "This quest has already been completed",
      });
    }

    console.error(
      "Partner quest verification error:",
      error
    );

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  completeQuest,
  verifyQuestByPartner,
};
