const mongoose = require("mongoose");
const crypto = require("crypto");
const BookingParticipant = require("../models/BookingParticipant");
const Booking = require("../models/Booking");
const BookableActivity = require("../models/BookableActivity");
const Quest = require("../models/Quest");
const QuestCompletion = require("../models/QuestCompletion");
const Badge = require("../models/Badge");
const User = require("../models/User");

/**
 * Reusable atomic quest XP & badge award logic for registered participants
 */
const awardQuestCompletionInternal = async ({
  userId,
  quest,
  experienceId,
  partnerId,
  verificationMethod,
  dbSession,
  now = new Date(),
}) => {
  // 1. Idempotency check: Ensure user hasn't already completed this quest
  const existingCompletion = await QuestCompletion.findOne(
    { user: userId, quest: quest._id },
    null,
    { session: dbSession }
  );

  if (existingCompletion) {
    return {
      alreadyCompleted: true,
      xpEarned: 0,
      totalRewardXP: 0,
      awardedBadges: [],
    };
  }

  // 2. Create QuestCompletion record inside transaction
  await QuestCompletion.create(
    [
      {
        user: userId,
        quest: quest._id,
        experience: experienceId,
        session: null,
        verifiedBy: partnerId,
        verificationMethod,
        xpEarned: quest.xpReward,
        completedAt: now,
      },
    ],
    { session: dbSession }
  );

  // 3. Count completed quests and evaluate Badges inside transaction
  const completedQuestCount = await QuestCompletion.countDocuments(
    { user: userId },
    { session: dbSession }
  );

  let totalRewardXP = quest.xpReward;
  const eligibleBadges = await Badge.find(
    {
      isActive: true,
      requirementType: "QUEST_COUNT",
      requirementValue: { $lte: completedQuestCount },
    },
    null,
    { session: dbSession }
  );

  const userDoc = await User.findById(userId).session(dbSession);
  const existingBadgeIds = (userDoc?.badges || []).map((b) => b.toString());
  const newBadgeIds = [];
  const awardedBadges = [];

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

  // 4. Atomically update User XP and AdventureScore
  const updateOps = {
    $inc: {
      xp: totalRewardXP,
      adventureScore: quest.xpReward,
    },
  };

  if (newBadgeIds.length > 0) {
    updateOps.$addToSet = {
      badges: { $each: newBadgeIds },
    };
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    updateOps,
    { session: dbSession, returnDocument: "after" }
  );

  // 5. Calculate & update level deterministically
  const calculatedLevel = Math.floor(updatedUser.xp / 500) + 1;
  if (updatedUser.level !== calculatedLevel) {
    await User.findByIdAndUpdate(
      userId,
      { $set: { level: calculatedLevel } },
      { session: dbSession }
    );
    updatedUser.level = calculatedLevel;
  }

  return {
    alreadyCompleted: false,
    xpEarned: quest.xpReward,
    totalRewardXP,
    awardedBadges,
  };
};

/**
 * Atomic partner verification of a single booking participant via QR or Fallback PIN
 */
const verifyParticipantPass = async ({ partner, qrSecret, code, io }) => {
  // 1. Credential presence
  const cleanQr = qrSecret ? String(qrSecret).trim() : "";
  const cleanCode = code ? String(code).trim() : "";

  if (!cleanQr && !cleanCode) {
    const error = new Error(
      "Credential is required. Provide qrSecret or fallback code."
    );
    error.statusCode = 400;
    throw error;
  }

  // 2. Resolve tokenHash or pinHash
  let participant = null;
  const isPinEntry = !cleanQr && !!cleanCode;

  if (cleanQr) {
    const tokenHash = crypto
      .createHash("sha256")
      .update(cleanQr)
      .digest("hex");
    participant = await BookingParticipant.findOne({ tokenHash })
      .populate("activity")
      .populate("partner");
  } else {
    const pinHash = crypto
      .createHash("sha256")
      .update(cleanCode)
      .digest("hex");
    // Priority: query matching this partner
    participant = await BookingParticipant.findOne({
      pinHash,
      partner: partner._id,
    })
      .populate("activity")
      .populate("partner");

    if (!participant) {
      // Check if it belongs to another partner
      participant = await BookingParticipant.findOne({ pinHash })
        .populate("activity")
        .populate("partner");
    }
  }

  // 3. Participant must exist
  if (!participant) {
    const error = new Error("Invalid member pass.");
    error.statusCode = 404;
    throw error;
  }

  // 4. Partner ownership check
  const participantPartnerId = participant.partner?._id || participant.partner;
  if (
    !participantPartnerId ||
    participantPartnerId.toString() !== partner._id.toString()
  ) {
    const error = new Error("This member pass is not valid for this venue.");
    error.statusCode = 403;
    throw error;
  }

  // 5. Participant state checks (prioritize VERIFIED -> 409)
  if (participant.status === "VERIFIED") {
    const error = new Error("Member already verified.");
    error.statusCode = 409;
    throw error;
  }

  if (participant.status === "CANCELLED") {
    const error = new Error("Member pass has been cancelled.");
    error.statusCode = 400;
    throw error;
  }

  // 6. Booking must exist
  const booking = await Booking.findById(participant.booking);
  if (!booking) {
    const error = new Error("Associated booking not found.");
    error.statusCode = 404;
    throw error;
  }

  // 7. Booking status must be CONFIRMED or PARTIAL_CHECKIN
  if (!["CONFIRMED", "PARTIAL_CHECKIN"].includes(booking.status)) {
    const error = new Error(
      `Booking is ${booking.status.toLowerCase()}. Cannot verify attendance.`
    );
    error.statusCode = 400;
    throw error;
  }

  const now = new Date();

  if (
    participant.status === "EXPIRED" ||
    (participant.expiresAt && new Date(participant.expiresAt) <= now)
  ) {
    if (participant.status !== "EXPIRED") {
      await BookingParticipant.findByIdAndUpdate(participant._id, {
        $set: { status: "EXPIRED" },
      });
    }
    const error = new Error("Member pass has expired.");
    error.statusCode = 400;
    throw error;
  }

  // 8. Attendance window check
  if (booking.endDateTime && new Date(booking.endDateTime) <= now) {
    const error = new Error("Booking slot has already ended.");
    error.statusCode = 400;
    throw error;
  }

  if (
    new Date(booking.startDateTime).getTime() - now.getTime() >
    24 * 60 * 60 * 1000
  ) {
    const error = new Error(
      "Attendance check-in is only allowed on the scheduled booking date."
    );
    error.statusCode = 400;
    throw error;
  }

  // 9. Activity must remain active
  const activity = participant.activity;
  if (!activity || !activity.isActive) {
    const error = new Error("Associated activity is no longer active.");
    error.statusCode = 400;
    throw error;
  }

  // 10. Partner must remain active and approved
  if (partner.status !== "APPROVED" || !partner.isActive) {
    const error = new Error("Partner account is inactive or not approved.");
    error.statusCode = 403;
    throw error;
  }

  // 11. Atomic ACID Transaction
  const dbSession = await mongoose.startSession();
  dbSession.startTransaction();

  try {
    const verificationMethod = isPinEntry ? "PIN_ENTRY" : "QR_SCAN";

    const updatedParticipant = await BookingParticipant.findOneAndUpdate(
      {
        _id: participant._id,
        status: "PENDING",
      },
      {
        $set: {
          status: "VERIFIED",
          verifiedAt: now,
          verifiedBy: partner._id,
          verificationMethod,
        },
      },
      { session: dbSession, returnDocument: "after" }
    );

    if (!updatedParticipant) {
      await dbSession.abortTransaction();
      const error = new Error("Member already verified.");
      error.statusCode = 409;
      throw error;
    }

    const isFirst = booking.verifiedCount === 0;
    const newVerifiedCount = booking.verifiedCount + 1;
    const isCompleted = newVerifiedCount >= booking.numberOfMembers;
    const newStatus = isCompleted ? "COMPLETED" : "PARTIAL_CHECKIN";

    const updatedBooking = await Booking.findByIdAndUpdate(
      booking._id,
      {
        $inc: { verifiedCount: 1 },
        $set: {
          status: newStatus,
          ...(isFirst ? { firstVerifiedAt: now } : {}),
          ...(isCompleted ? { completedAt: now } : {}),
        },
      },
      { session: dbSession, returnDocument: "after" }
    );

    let questReward = null;
    if (activity.associatedQuest && updatedParticipant.registeredUser) {
      const questDoc = await Quest.findById(activity.associatedQuest).session(
        dbSession
      );
      if (questDoc && questDoc.isActive) {
        questReward = await awardQuestCompletionInternal({
          userId: updatedParticipant.registeredUser,
          quest: questDoc,
          experienceId: booking.experience,
          partnerId: partner._id,
          verificationMethod: isPinEntry
            ? "PARTNER_PIN"
            : "PARTNER_DYNAMIC_QR",
          dbSession,
          now,
        });

        if (questReward && questReward.xpEarned > 0) {
          await BookingParticipant.findByIdAndUpdate(
            updatedParticipant._id,
            { $set: { xpAwarded: true } },
            { session: dbSession }
          );
          updatedParticipant.xpAwarded = true;
        }
      }
    }

    await dbSession.commitTransaction();

    // 12. Socket.IO Real-time Notifications
    if (io) {
      const partnerRoom = `partner:${partner._id}`;
      const userRoom = `user:${booking.user}`;
      const payload = {
        message: "Participant attendance verified",
        bookingId: booking._id,
        bookingReference: updatedBooking.bookingReference,
        verifiedCount: updatedBooking.verifiedCount,
        numberOfMembers: updatedBooking.numberOfMembers,
        status: updatedBooking.status,
        participant: {
          participantNumber: updatedParticipant.participantNumber,
          displayName: updatedParticipant.displayName,
          status: updatedParticipant.status,
          verificationMethod: updatedParticipant.verificationMethod,
          verifiedAt: updatedParticipant.verifiedAt,
        },
      };

      io.to(partnerRoom).emit("booking:participant_verified", payload);
      io.to(userRoom).emit("booking:participant_verified", payload);
      if (
        updatedParticipant.registeredUser &&
        updatedParticipant.registeredUser.toString() !== booking.user.toString()
      ) {
        io.to(`user:${updatedParticipant.registeredUser}`).emit(
          "booking:participant_verified",
          payload
        );
      }

      if (updatedBooking.status === "COMPLETED") {
        const completedPayload = {
          message: "Booking fully checked in and completed 🎉",
          bookingId: booking._id,
          bookingReference: updatedBooking.bookingReference,
          status: "COMPLETED",
          completedAt: updatedBooking.completedAt,
        };
        io.to(partnerRoom).emit("booking:completed", completedPayload);
        io.to(userRoom).emit("booking:completed", completedPayload);
      }
    }

    // 13. Audit Log (No raw credentials, no hashes)
    console.log(
      JSON.stringify({
        timestamp: now.toISOString(),
        level: "INFO",
        event: "BOOKING_PARTICIPANT_VERIFIED",
        partnerId: partner._id.toString(),
        bookingReference: updatedBooking.bookingReference,
        participantNumber: updatedParticipant.participantNumber,
        verificationMethod: updatedParticipant.verificationMethod,
        status: updatedBooking.status,
        verifiedCount: updatedBooking.verifiedCount,
        numberOfMembers: updatedBooking.numberOfMembers,
        xpAwarded: updatedParticipant.xpAwarded,
      })
    );

    return {
      success: true,
      message: "Member verified",
      booking: {
        id: updatedBooking._id,
        bookingReference: updatedBooking.bookingReference,
        status: updatedBooking.status,
        numberOfMembers: updatedBooking.numberOfMembers,
        verifiedCount: updatedBooking.verifiedCount,
        firstVerifiedAt: updatedBooking.firstVerifiedAt,
        completedAt: updatedBooking.completedAt,
      },
      participant: {
        participantNumber: updatedParticipant.participantNumber,
        displayName: updatedParticipant.displayName,
        status: updatedParticipant.status,
        verificationMethod: updatedParticipant.verificationMethod,
        verifiedAt: updatedParticipant.verifiedAt,
        xpAwarded: updatedParticipant.xpAwarded,
      },
      ...(questReward && questReward.xpEarned > 0 ? { questReward } : {}),
    };
  } catch (txError) {
    await dbSession.abortTransaction();
    if (
      txError.code === 112 ||
      (typeof txError.hasErrorLabel === "function" &&
        txError.hasErrorLabel("TransientTransactionError")) ||
      (txError.message &&
        (txError.message.includes("WriteConflict") ||
          txError.message.includes("write conflict") ||
          txError.message.includes("Write conflict")))
    ) {
      const error = new Error("Member already verified.");
      error.statusCode = 409;
      throw error;
    }
    throw txError;
  } finally {
    dbSession.endSession();
  }
};

module.exports = {
  verifyParticipantPass,
  awardQuestCompletionInternal,
};
