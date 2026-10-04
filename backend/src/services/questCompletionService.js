const mongoose = require("mongoose");
const crypto = require("crypto");
const QuestCompletion = require("../models/QuestCompletion");
const QuestSession = require("../models/QuestSession");
const User = require("../models/User");
const Badge = require("../models/Badge");

class QuestAlreadyCompletedError extends Error {
  constructor(message = "Quest has already been completed") {
    super(message);
    this.name = "QuestAlreadyCompletedError";
    this.code = "QUEST_ALREADY_COMPLETED";
  }
}

class InvalidVerificationCodeError extends Error {
  constructor(message = "Invalid or expired verification code") {
    super(message);
    this.name = "InvalidVerificationCodeError";
    this.code = "INVALID_VERIFICATION_CODE";
  }
}

class SessionExpiredError extends Error {
  constructor(message = "Quest session has expired") {
    super(message);
    this.name = "SessionExpiredError";
    this.code = "SESSION_EXPIRED";
  }
}

// ======================================================
// ATOMIC PARTNER VERIFICATION & COMPLETION (ACID TRANSACTION)
// ======================================================

const completeQuestAtomic = async ({
  sessionId,
  verificationCode,
  partnerId,
  io,
  verificationMethod,
}) => {
  const dbSession = await mongoose.startSession();
  dbSession.startTransaction();

  try {
    const now = new Date();

    // 1. Fetch Session inside transaction
    const sessionDoc = await QuestSession.findById(sessionId)
      .populate("quest")
      .populate("experience")
      .populate("user", "name city xp level adventureScore badges currentStreak bestStreak lastActiveDate")
      .session(dbSession);

    if (!sessionDoc) {
      const err = new Error("Quest session not found");
      err.statusCode = 404;
      throw err;
    }

    const isDirectVerification =
      verificationMethod === "LOCATION" || verificationMethod === "EVENT_PASSCODE";

    // 2. Validate Partner ownership of the experience (for partner verifications)
    if (!isDirectVerification) {
      if (
        !sessionDoc.experience ||
        !sessionDoc.experience.partner ||
        sessionDoc.experience.partner.toString() !== partnerId?.toString()
      ) {
        const err = new Error("You are not authorized to verify quests for this venue");
        err.statusCode = 403;
        throw err;
      }
    }

    // 3. Validate Session status
    if (sessionDoc.status !== "ACTIVE") {
      const err = new Error(`Quest session is not active. Current status: ${sessionDoc.status}`);
      err.statusCode = 400;
      throw err;
    }

    // 4. Validate Session expiry (24h)
    if (sessionDoc.expiresAt && new Date(sessionDoc.expiresAt) <= now) {
      await QuestSession.findByIdAndUpdate(
        sessionId,
        { $set: { status: "EXPIRED" } },
        { session: dbSession }
      );
      throw new SessionExpiredError("Quest session has expired. Explorer must start a new quest.");
    }

    // Validate Quest and Experience expiration guards
    if (sessionDoc.quest?.endDate && new Date(sessionDoc.quest.endDate) <= now) {
      const err = new Error("This sponsored event has expired");
      err.statusCode = 400;
      throw err;
    }
    if (sessionDoc.experience?.expiresAt && new Date(sessionDoc.experience.expiresAt) <= now) {
      const err = new Error("This sponsored event has expired");
      err.statusCode = 400;
      throw err;
    }

    let finalVerificationMethod = verificationMethod;

    // 5. Validate Dynamic Verification Token / PIN (only for partner QR/PIN flow)
    if (!isDirectVerification) {
      const dv = sessionDoc.dynamicVerification;
      if (!dv || !dv.expiresAt || (!dv.tokenHash && !dv.pinHash)) {
        throw new InvalidVerificationCodeError(
          "No active verification code found for this session. Explorer must tap Verify Visit."
        );
      }

      if (dv.isUsed) {
        throw new InvalidVerificationCodeError("This verification code has already been used.");
      }

      if (new Date(dv.expiresAt) <= now) {
        throw new InvalidVerificationCodeError("Verification code has expired. Explorer must generate a new code.");
      }

      // Validate hash against supplied verificationCode (token or PIN)
      const suppliedClean = String(verificationCode).trim();
      const suppliedHash = crypto.createHash("sha256").update(suppliedClean).digest("hex");

      const matchesToken = dv.tokenHash && suppliedHash === dv.tokenHash;
      const matchesPin = dv.pinHash && suppliedHash === dv.pinHash;

      if (!matchesToken && !matchesPin) {
        throw new InvalidVerificationCodeError("Invalid verification code or PIN.");
      }

      finalVerificationMethod = matchesPin ? "PARTNER_PIN" : "PARTNER_DYNAMIC_QR";
    }

    // 6. Check for duplicate QuestCompletion (idempotency guard)
    const existingCompletion = await QuestCompletion.findOne(
      {
        user: sessionDoc.user._id,
        quest: sessionDoc.quest._id,
      },
      null,
      { session: dbSession }
    );

    if (existingCompletion) {
      await QuestSession.findByIdAndUpdate(
        sessionId,
        { $set: { status: "COMPLETED", completedAt: now } },
        { session: dbSession }
      );
      throw new QuestAlreadyCompletedError();
    }

    // 7. Atomically lock session & burn verification code if applicable
    const lockFilter = {
      _id: sessionId,
      status: "ACTIVE",
    };
    if (!isDirectVerification) {
      lockFilter["dynamicVerification.isUsed"] = false;
    }

    const sessionUpdate = {
      status: "COMPLETED",
      completedAt: now,
      qrVerifiedAt: now,
      verifiedBy: partnerId || null,
      verificationMethod: finalVerificationMethod,
    };

    if (sessionDoc.dynamicVerification?.expiresAt) {
      sessionUpdate["dynamicVerification.isUsed"] = true;
      sessionUpdate["dynamicVerification.usedAt"] = now;
    }

    const lockedSession = await QuestSession.findOneAndUpdate(
      lockFilter,
      { $set: sessionUpdate },
      { session: dbSession, returnDocument: "after" }
    );

    if (!lockedSession) {
      throw new Error("Concurrent verification detected or code already used.");
    }

    // 8. Create QuestCompletion record inside transaction
    const [completion] = await QuestCompletion.create(
      [
        {
          user: sessionDoc.user._id,
          quest: sessionDoc.quest._id,
          experience: sessionDoc.experience._id,
          session: sessionDoc._id,
          verifiedBy: partnerId || null,
          verificationMethod: finalVerificationMethod,
          xpEarned: sessionDoc.quest.xpReward,
          completedAt: now,
        },
      ],
      { session: dbSession }
    );

    // 9. Count completed quests and evaluate Badges inside transaction
    const completedQuestCount = await QuestCompletion.countDocuments(
      { user: sessionDoc.user._id },
      { session: dbSession }
    );

    let totalRewardXP = sessionDoc.quest.xpReward;
    const awardedBadges = [];
    const newBadgeIds = [];

    const eligibleBadges = await Badge.find(
      {
        isActive: true,
        requirementType: "QUEST_COUNT",
        requirementValue: { $lte: completedQuestCount },
      },
      null,
      { session: dbSession }
    );

    const existingBadgeIds = (sessionDoc.user.badges || []).map((b) => b.toString());

    for (const badge of eligibleBadges) {
      if (!existingBadgeIds.includes(badge._id.toString())) {
        newBadgeIds.push(badge._id);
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

    // 10. Calculate server-authoritative daily streak (deterministic UTC calendar date)
    const todayUTC = now.toISOString().slice(0, 10);
    const userDoc = sessionDoc.user;

    let newStreak = 1;
    let streakIncremented = true;

    if (
      userDoc.lastActiveDate &&
      typeof userDoc.currentStreak === "number" &&
      userDoc.currentStreak > 0
    ) {
      const lastDate = new Date(userDoc.lastActiveDate + "T00:00:00.000Z");
      const currentDate = new Date(todayUTC + "T00:00:00.000Z");
      const diffMs = currentDate.getTime() - lastDate.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays === 0) {
        // Same UTC calendar day: maintain existing streak
        newStreak = userDoc.currentStreak;
        streakIncremented = false;
      } else if (diffDays === 1) {
        // Consecutive UTC calendar day: increment streak
        newStreak = userDoc.currentStreak + 1;
        streakIncremented = true;
      } else {
        // Gap > 1 day or clock skew: streak resets to 1
        newStreak = 1;
        streakIncremented = true;
      }
    }

    const previousBest = typeof userDoc.bestStreak === "number" ? userDoc.bestStreak : 0;
    const newBestStreak = Math.max(previousBest, newStreak);

    // 11. Atomically update User XP, AdventureScore, badges, and streaks
    const updateOps = {
      $inc: {
        xp: totalRewardXP,
        adventureScore: sessionDoc.quest.xpReward,
      },
      $set: {
        currentStreak: newStreak,
        bestStreak: newBestStreak,
        lastActiveDate: todayUTC,
      },
    };

    if (newBadgeIds.length > 0) {
      updateOps.$addToSet = {
        badges: { $each: newBadgeIds },
      };
    }

    const updatedUser = await User.findByIdAndUpdate(
      sessionDoc.user._id,
      updateOps,
      { session: dbSession, returnDocument: "after" }
    );

    // 12. Calculate & update level deterministically
    const calculatedLevel = Math.floor(updatedUser.xp / 500) + 1;
    if (updatedUser.level !== calculatedLevel) {
      await User.findByIdAndUpdate(
        sessionDoc.user._id,
        { $set: { level: calculatedLevel } },
        { session: dbSession }
      );
      updatedUser.level = calculatedLevel;
    }

    // 13. Commit ACID Transaction
    await dbSession.commitTransaction();

    const streakData = {
      currentStreak: updatedUser.currentStreak,
      bestStreak: updatedUser.bestStreak,
      lastActiveDate: updatedUser.lastActiveDate,
      streakIncremented,
    };

    // ==================================================
    // 14. REAL-TIME PRIVACY SANITIZED SOCKET BROADCASTS
    // ==================================================

    if (io) {
      // Broadcast to Partner room (NO EMAIL PII) if partner verification
      if (partnerId) {
        const partnerRoom = `partner:${partnerId}`;
        io.to(partnerRoom).emit("quest:completed", {
          message: "Participant completed the quest 🎉",
          sessionId: lockedSession._id,
          participant: {
            id: updatedUser._id,
            name: updatedUser.name,
            city: updatedUser.city,
          },
          quest: {
            id: sessionDoc.quest._id,
            title: sessionDoc.quest.title,
          },
          experience: {
            id: sessionDoc.experience._id,
            name: sessionDoc.experience.name,
          },
          completedAt: lockedSession.completedAt,
          reward: {
            questXP: sessionDoc.quest.xpReward,
            badgeXP: totalRewardXP - sessionDoc.quest.xpReward,
            totalXPEarned: totalRewardXP,
            totalXP: updatedUser.xp,
            level: updatedUser.level,
            adventureScore: updatedUser.adventureScore,
          },
          streak: streakData,
        });
        console.log(`quest:completed emitted to ${partnerRoom} (sanitized, zero email PII) ⚡`);
      }

      // Broadcast to Explorer private room to trigger celebration screen
      const explorerRoom = `user:${updatedUser._id}`;
      io.to(explorerRoom).emit("quest:verified", {
        message: "Your quest visit has been verified by the partner! 🎉",
        sessionId: lockedSession._id,
        quest: {
          id: sessionDoc.quest._id,
          title: sessionDoc.quest.title,
          category: sessionDoc.experience.category,
        },
        venue: {
          id: sessionDoc.experience._id,
          name: sessionDoc.experience.name,
        },
        reward: {
          questXP: sessionDoc.quest.xpReward,
          badgeXP: totalRewardXP - sessionDoc.quest.xpReward,
          totalXPEarned: totalRewardXP,
          totalXP: updatedUser.xp,
          level: updatedUser.level,
          adventureScore: updatedUser.adventureScore,
        },
        streak: streakData,
        achievements: {
          completedQuestCount,
          badgesAwarded: awardedBadges,
        },
      });

      console.log(`quest:verified emitted to ${explorerRoom} ⚡`);
    }

    return {
      completion,
      session: lockedSession,
      quest: sessionDoc.quest,
      experience: sessionDoc.experience,
      participant: {
        id: updatedUser._id,
        name: updatedUser.name,
        city: updatedUser.city,
      },
      reward: {
        questXP: sessionDoc.quest.xpReward,
        badgeXP: totalRewardXP - sessionDoc.quest.xpReward,
        totalXPEarned: totalRewardXP,
        totalXP: updatedUser.xp,
        level: updatedUser.level,
        adventureScore: updatedUser.adventureScore,
      },
      streak: streakData,
      achievements: {
        completedQuestCount,
        badgesAwarded: awardedBadges,
      },
    };
  } catch (error) {
    await dbSession.abortTransaction();
    throw error;
  } finally {
    dbSession.endSession();
  }
};

module.exports = {
  completeQuestAtomic,
  QuestAlreadyCompletedError,
  InvalidVerificationCodeError,
  SessionExpiredError,
};
