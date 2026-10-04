const Quest = require("../models/Quest");
const User = require("../models/User");
const QuestSession = require("../models/QuestSession");
const Experience = require("../models/Experience");
const {
  completeQuestAtomic,
  QuestAlreadyCompletedError,
  InvalidVerificationCodeError,
  SessionExpiredError,
} = require("../services/questCompletionService");

// ======================================================
// COMPLETE QUEST — EXPLORER (STATIC QR DEPRECATED)
// ======================================================

const completeQuest = async (req, res) => {
  return res.status(410).json({
    message:
      "Static venue QR codes are deprecated for security. Please tap 'Verify Visit' on your active quest screen and present your 90-second dynamic code or 6-digit PIN to the venue staff.",
    deprecated: true,
  });
};

// ======================================================
// COMPLETE QUEST — PARTNER VERIFICATION (DYNAMIC QR / PIN)
// ======================================================

const verifyQuestByPartner = async (req, res, next) => {
  try {
    const partnerId = req.partner._id;
    const { sessionId, verificationToken, pin, qrCode, verificationCode } = req.body;

    const codeToVerify = verificationToken || pin || verificationCode || qrCode;

    if (!sessionId || !codeToVerify) {
      return res.status(400).json({
        message: "sessionId and verificationCode (token or 6-digit PIN) are required",
      });
    }

    const result = await completeQuestAtomic({
      sessionId: sessionId.trim(),
      verificationCode: codeToVerify,
      partnerId,
      io: req.io,
    });

    res.status(200).json({
      message: "Quest verified and completed successfully 🎉",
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
        id: result.participant.id,
        name: result.participant.name,
        city: result.participant.city,
      },
      reward: result.reward,
      achievements: result.achievements,
      completion: result.completion,
      streak: result.streak,
    });
  } catch (error) {
    if (error instanceof InvalidVerificationCodeError) {
      return res.status(400).json({
        message: error.message,
      });
    }

    if (error instanceof SessionExpiredError) {
      return res.status(410).json({
        message: error.message,
      });
    }

    if (error instanceof QuestAlreadyCompletedError) {
      return res.status(409).json({
        message: "This explorer has already completed this quest",
      });
    }

    if (error.statusCode && error.statusCode < 500) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    next(error);
  }
};

module.exports = {
  completeQuest,
  verifyQuestByPartner,
};
