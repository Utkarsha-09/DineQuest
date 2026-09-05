const Quest = require("../models/Quest");
const User = require("../models/User");
const QuestCompletion = require("../models/QuestCompletion");
const Badge = require("../models/Badge");
const QuestSession = require("../models/QuestSession");
const Experience = require("../models/Experience");

// ======================================================
// COMPLETE QUEST — EXPLORER QR FLOW
// ======================================================

const completeQuest = async (req, res) => {
  try {
    // --------------------------------------------------
    // Get authenticated explorer from JWT
    // --------------------------------------------------

    const userId = req.user._id;
    const { qrCode } = req.body;
    const { questId } = req.params;

    if (!qrCode) {
      return res.status(400).json({
        message: "QR code is required",
      });
    }

    // --------------------------------------------------
    // Find explorer
    // --------------------------------------------------

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "Explorer not found",
      });
    }

    if (!Array.isArray(user.badges)) {
      user.badges = [];
    }

    // --------------------------------------------------
    // Find active quest
    // --------------------------------------------------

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

    // --------------------------------------------------
    // Find active quest session
    // --------------------------------------------------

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

    // --------------------------------------------------
    // Make sure session belongs to this experience
    // --------------------------------------------------

    if (
      session.experience.toString() !==
      quest.experience._id.toString()
    ) {
      return res.status(400).json({
        message: "Quest session does not match this experience",
      });
    }

    // --------------------------------------------------
    // Verify QR code
    // --------------------------------------------------

    if (quest.experience.qrCode !== qrCode) {
      return res.status(400).json({
        message: "Invalid QR code for this experience",
      });
    }

    // --------------------------------------------------
    // Prevent duplicate completion
    // --------------------------------------------------

    const existingCompletion =
      await QuestCompletion.findOne({
        user: userId,
        quest: questId,
      });

    if (existingCompletion) {
      return res.status(409).json({
        message: "You have already completed this quest",
      });
    }

    // --------------------------------------------------
    // Create quest completion
    // --------------------------------------------------

    const completion =
      await QuestCompletion.create({
        user: userId,
        quest: questId,
        experience: quest.experience._id,
        xpEarned: quest.xpReward,
      });

    // --------------------------------------------------
    // Count completed quests
    // --------------------------------------------------

    const completedQuestCount =
      await QuestCompletion.countDocuments({
        user: userId,
      });

    // --------------------------------------------------
    // Quest XP
    // --------------------------------------------------

    let totalRewardXP = quest.xpReward;

    const awardedBadges = [];

    // --------------------------------------------------
    // Find eligible badges
    // --------------------------------------------------

    const eligibleBadges = await Badge.find({
      isActive: true,
      requirementType: "QUEST_COUNT",
      requirementValue: {
        $lte: completedQuestCount,
      },
    });

    for (const badge of eligibleBadges) {
      const alreadyHasBadge =
        user.badges.some(
          (userBadge) =>
            userBadge.toString() ===
            badge._id.toString()
        );

      if (!alreadyHasBadge) {
        user.badges.push(badge._id);

        totalRewardXP += badge.xpReward;

        awardedBadges.push({
          id: badge._id,
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          xpReward: badge.xpReward,
        });
      }
    }

    // --------------------------------------------------
    // Calculate XP + Level
    // --------------------------------------------------

    const newXP = user.xp + totalRewardXP;

    const newLevel =
      Math.floor(newXP / 500) + 1;

    user.xp = newXP;
    user.level = newLevel;

    // Adventure Score only receives quest XP
    user.adventureScore += quest.xpReward;

    await user.save();

    // --------------------------------------------------
    // Complete QuestSession
    // --------------------------------------------------

    session.status = "COMPLETED";
    session.completedAt = new Date();
    session.qrVerifiedAt = new Date();

    await session.save();

    // --------------------------------------------------
    // Notify Partner in real time
    // --------------------------------------------------

    if (
      req.io &&
      quest.experience.partner
    ) {
      const roomName =
        `partner:${quest.experience.partner}`;

      req.io.to(roomName).emit(
        "quest:completed",
        {
          message:
            "Participant completed the quest 🎉",

          sessionId: session._id,

          participant: {
            id: user._id,
            name: user.name,
            email: user.email,
            city: user.city,
          },

          quest: {
            id: quest._id,
            title: quest.title,
          },

          experience: {
            id: quest.experience._id,
            name: quest.experience.name,
          },

          completedAt:
            session.completedAt,

          reward: {
            questXP: quest.xpReward,

            badgeXP:
              totalRewardXP -
              quest.xpReward,

            totalXPEarned:
              totalRewardXP,

            totalXP: user.xp,

            level: user.level,

            adventureScore:
              user.adventureScore,
          },
        }
      );

      console.log(
        `quest:completed emitted to ${roomName} ⚡`
      );
    }

    // --------------------------------------------------
    // Response
    // --------------------------------------------------

    res.status(200).json({
      message:
        "Quest completed successfully 🎉",

      session: {
        id: session._id,
        status: session.status,
        completedAt:
          session.completedAt,
        qrVerifiedAt:
          session.qrVerifiedAt,
      },

      quest: {
        id: quest._id,
        title: quest.title,
        experience:
          quest.experience.name,
      },

      reward: {
        questXP: quest.xpReward,

        badgeXP:
          totalRewardXP -
          quest.xpReward,

        totalXPEarned:
          totalRewardXP,

        totalXP: user.xp,

        level: user.level,

        adventureScore:
          user.adventureScore,
      },

      achievements: {
        completedQuestCount,

        badgesAwarded:
          awardedBadges,
      },

      completion,
    });
  } catch (error) {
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

const verifyQuestByPartner = async (
  req,
  res
) => {
  try {
    const partnerId = req.partner._id;

    const { sessionId, qrCode } = req.body;

    if (!sessionId || !qrCode) {
      return res.status(400).json({
        message:
          "sessionId and qrCode are required",
      });
    }

    // --------------------------------------------------
    // Find active session
    // --------------------------------------------------

    const session =
      await QuestSession.findOne({
        _id: sessionId,
        status: "ACTIVE",
      })
        .populate("user")
        .populate("quest")
        .populate("experience");

    if (!session) {
      return res.status(404).json({
        message:
          "Active quest session not found",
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

    // --------------------------------------------------
    // Verify partner owns this experience
    // --------------------------------------------------

    const experience =
      await Experience.findOne({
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

    // --------------------------------------------------
    // Verify QR code
    // --------------------------------------------------

    if (experience.qrCode !== qrCode) {
      return res.status(400).json({
        message:
          "Invalid QR code for this experience",
      });
    }

    // --------------------------------------------------
    // Prevent duplicate completion
    // --------------------------------------------------

    const existingCompletion =
      await QuestCompletion.findOne({
        user: session.user._id,
        quest: session.quest._id,
      });

    if (existingCompletion) {
      await QuestSession.findByIdAndUpdate(
        session._id,
        {
          status: "COMPLETED",
          completedAt: new Date(),
          qrVerifiedAt: new Date(),
        }
      );

      return res.status(409).json({
        message:
          "This quest has already been completed",
      });
    }

    // --------------------------------------------------
    // Make sure badges array exists
    // --------------------------------------------------

    const user = await User.findById(
      session.user._id
    );

    if (!user) {
      return res.status(404).json({
        message: "Explorer not found",
      });
    }

    if (!Array.isArray(user.badges)) {
      user.badges = [];
    }

    // --------------------------------------------------
    // Create quest completion
    // --------------------------------------------------

    const completion =
      await QuestCompletion.create({
        user: user._id,
        quest: session.quest._id,
        experience: experience._id,
        xpEarned: session.quest.xpReward,
      });

    // --------------------------------------------------
    // Count completed quests
    // --------------------------------------------------

    const completedQuestCount =
      await QuestCompletion.countDocuments({
        user: user._id,
      });

    // --------------------------------------------------
    // Quest XP
    // --------------------------------------------------

    let totalRewardXP =
      session.quest.xpReward;

    const awardedBadges = [];

    // --------------------------------------------------
    // Find eligible badges
    // --------------------------------------------------

    const eligibleBadges =
      await Badge.find({
        isActive: true,
        requirementType: "QUEST_COUNT",
        requirementValue: {
          $lte: completedQuestCount,
        },
      });

    for (const badge of eligibleBadges) {
      const alreadyHasBadge =
        user.badges.some(
          (userBadge) =>
            userBadge.toString() ===
            badge._id.toString()
        );

      if (!alreadyHasBadge) {
        user.badges.push(badge._id);

        totalRewardXP +=
          badge.xpReward;

        awardedBadges.push({
          id: badge._id,
          name: badge.name,
          description:
            badge.description,
          icon: badge.icon,
          xpReward: badge.xpReward,
        });
      }
    }

    // --------------------------------------------------
    // Calculate XP + Level
    // --------------------------------------------------

    const newXP =
      user.xp + totalRewardXP;

    const newLevel =
      Math.floor(newXP / 500) + 1;

    user.xp = newXP;
    user.level = newLevel;

    user.adventureScore +=
      session.quest.xpReward;

    await user.save();

    // --------------------------------------------------
    // Complete QuestSession
    // --------------------------------------------------

    session.status = "COMPLETED";

    session.completedAt =
      new Date();

    session.qrVerifiedAt =
      new Date();

    await session.save();

    // --------------------------------------------------
    // Real-time partner notification
    // --------------------------------------------------

    if (req.io && experience.partner) {
      const roomName =
        `partner:${experience.partner}`;

      req.io
        .to(roomName)
        .emit(
          "quest:completed",
          {
            message:
              "Participant completed the quest 🎉",

            sessionId:
              session._id,

            participant: {
              id: user._id,
              name: user.name,
              email: user.email,
              city: user.city,
            },

            quest: {
              id:
                session.quest._id,
              title:
                session.quest.title,
            },

            experience: {
              id:
                experience._id,
              name:
                experience.name,
            },

            completedAt:
              session.completedAt,

            reward: {
              questXP:
                session.quest
                  .xpReward,

              badgeXP:
                totalRewardXP -
                session.quest
                  .xpReward,

              totalXPEarned:
                totalRewardXP,

              totalXP:
                user.xp,

              level:
                user.level,

              adventureScore:
                user.adventureScore,
            },
          }
        );
    }

    // --------------------------------------------------
    // Response
    // --------------------------------------------------

    res.status(200).json({
      message:
        "Quest verified and completed successfully 🎉",

      session: {
        id: session._id,
        status: session.status,
        completedAt:
          session.completedAt,
        qrVerifiedAt:
          session.qrVerifiedAt,
      },

      quest: {
        id: session.quest._id,
        title:
          session.quest.title,
        experience:
          experience.name,
      },

      participant: {
        id: user._id,
        name: user.name,
        email: user.email,
        city: user.city,
      },

      reward: {
        questXP:
          session.quest.xpReward,

        badgeXP:
          totalRewardXP -
          session.quest.xpReward,

        totalXPEarned:
          totalRewardXP,

        totalXP:
          user.xp,

        level:
          user.level,

        adventureScore:
          user.adventureScore,
      },

      achievements: {
        completedQuestCount,
        badgesAwarded:
          awardedBadges,
      },

      completion,
    });
  } catch (error) {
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