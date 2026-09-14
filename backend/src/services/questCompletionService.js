const QuestCompletion = require("../models/QuestCompletion");
const Badge = require("../models/Badge");

class QuestAlreadyCompletedError extends Error {
  constructor() {
    super("Quest has already been completed");
    this.name = "QuestAlreadyCompletedError";
    this.code = "QUEST_ALREADY_COMPLETED";
  }
}

const reconcileDuplicateSession = async (session) => {
  if (session.status !== "ACTIVE") {
    return;
  }

  session.status = "COMPLETED";
  session.completedAt = new Date();
  session.qrVerifiedAt = new Date();

  await session.save();
};

const completeQuest = async ({
  user,
  quest,
  session,
  experience,
  io,
  reconcileDuplicateSession: shouldReconcileDuplicateSession = false,
}) => {
  if (!Array.isArray(user.badges)) {
    user.badges = [];
  }

  const existingCompletion = await QuestCompletion.findOne({
    user: user._id,
    quest: quest._id,
  });

  if (existingCompletion) {
    if (shouldReconcileDuplicateSession) {
      await reconcileDuplicateSession(session);
    }

    throw new QuestAlreadyCompletedError();
  }

  let completion;

  try {
    completion = await QuestCompletion.create({
      user: user._id,
      quest: quest._id,
      experience: experience._id,
      xpEarned: quest.xpReward,
    });
  } catch (error) {
    if (error.code === 11000) {
      if (shouldReconcileDuplicateSession) {
        await reconcileDuplicateSession(session);
      }

      throw new QuestAlreadyCompletedError();
    }

    throw error;
  }

  const completedQuestCount =
    await QuestCompletion.countDocuments({
      user: user._id,
    });

  let totalRewardXP = quest.xpReward;
  const awardedBadges = [];

  const eligibleBadges = await Badge.find({
    isActive: true,
    requirementType: "QUEST_COUNT",
    requirementValue: {
      $lte: completedQuestCount,
    },
  });

  for (const badge of eligibleBadges) {
    const alreadyHasBadge = user.badges.some(
      (userBadge) =>
        userBadge.toString() === badge._id.toString()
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

  const newXP = user.xp + totalRewardXP;
  const newLevel = Math.floor(newXP / 500) + 1;

  user.xp = newXP;
  user.level = newLevel;
  user.adventureScore += quest.xpReward;

  await user.save();

  session.status = "COMPLETED";
  session.completedAt = new Date();
  session.qrVerifiedAt = new Date();

  await session.save();

  if (io && experience.partner) {
    const roomName = `partner:${experience.partner}`;

    io.to(roomName).emit("quest:completed", {
      message: "Participant completed the quest 🎉",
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
        id: experience._id,
        name: experience.name,
      },
      completedAt: session.completedAt,
      reward: {
        questXP: quest.xpReward,
        badgeXP: totalRewardXP - quest.xpReward,
        totalXPEarned: totalRewardXP,
        totalXP: user.xp,
        level: user.level,
        adventureScore: user.adventureScore,
      },
    });

    console.log(
      `quest:completed emitted to ${roomName} ⚡`
    );
  }

  return {
    completion,
    session,
    quest,
    experience,
    user,
    completedQuestCount,
    awardedBadges,
    reward: {
      questXP: quest.xpReward,
      badgeXP: totalRewardXP - quest.xpReward,
      totalXPEarned: totalRewardXP,
      totalXP: user.xp,
      level: user.level,
      adventureScore: user.adventureScore,
    },
  };
};

module.exports = {
  completeQuest,
  QuestAlreadyCompletedError,
};
