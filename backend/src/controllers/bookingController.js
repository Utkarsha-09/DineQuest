const mongoose = require("mongoose");
const crypto = require("crypto");
const BookableActivity = require("../models/BookableActivity");
const Booking = require("../models/Booking");
const BookingParticipant = require("../models/BookingParticipant");
const { calculateSlotsForDate } = require("../services/slotService");

// ======================================================
// 1. QUERY AVAILABLE SLOTS FOR AN ACTIVITY
// GET /api/activities/:id/slots?date=YYYY-MM-DD
// ======================================================
const getSlots = async (req, res, next) => {
  try {
    const activityId = req.params.id;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        message: "Date query parameter is required in YYYY-MM-DD format",
      });
    }

    const result = await calculateSlotsForDate({
      activityId,
      dateString: date,
      now: new Date(),
    });

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }
    next(error);
  }
};

// ======================================================
// 2. CREATE A NEW BOOKING (EXPLORER AUTHENTICATED)
// POST /api/bookings
// ======================================================
const createBooking = async (req, res, next) => {
  try {
    const {
      activityId,
      date,
      startTime,
      numberOfMembers,
      participants,
      notes,
    } = req.body;

    // Validate required inputs
    if (!activityId || !date || !startTime || numberOfMembers === undefined) {
      return res.status(400).json({
        message:
          "activityId, date, startTime, and numberOfMembers are required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(activityId)) {
      return res.status(400).json({
        message: "Invalid activity ID format",
      });
    }

    if (
      typeof numberOfMembers !== "number" ||
      !Number.isInteger(numberOfMembers) ||
      numberOfMembers < 1
    ) {
      return res.status(400).json({
        message: "numberOfMembers must be a positive integer",
      });
    }

    // 1. Validate activity exists, is active, with active experience and approved partner
    const activity = await BookableActivity.findById(activityId)
      .populate("experience")
      .populate("partner");

    if (!activity || !activity.isActive) {
      return res.status(404).json({
        message: "Bookable activity not found or inactive",
      });
    }

    if (!activity.experience || !activity.experience.isActive) {
      return res.status(400).json({
        message: "Associated venue/experience is inactive",
      });
    }

    if (
      !activity.partner ||
      activity.partner.status !== "APPROVED" ||
      !activity.partner.isActive
    ) {
      return res.status(400).json({
        message: "Associated partner is not active or approved",
      });
    }

    // 2. Validate member count boundaries
    if (numberOfMembers < activity.minMembers) {
      return res.status(400).json({
        message: `Booking requires at least ${activity.minMembers} member(s)`,
      });
    }

    if (numberOfMembers > activity.maxMembers) {
      return res.status(400).json({
        message: `Booking cannot exceed ${activity.maxMembers} member(s)`,
      });
    }

    // 3. Query discrete slots for date and locate matching slot
    const slotsResult = await calculateSlotsForDate({
      activityId,
      dateString: date,
      now: new Date(),
    });

    const matchingSlot = (slotsResult.slots || []).find(
      (s) => s.startTime === startTime
    );

    if (!matchingSlot) {
      return res.status(400).json({
        message: `Invalid time slot: "${startTime}" is not available on ${date}`,
      });
    }

    const now = new Date();
    if (new Date(matchingSlot.startDateTime).getTime() <= now.getTime()) {
      return res.status(400).json({
        message: "Cannot book a time slot in the past",
      });
    }

    if (matchingSlot.remaining <= 0) {
      return res.status(409).json({
        message: "This slot is already fully booked",
      });
    }

    // 4. Calculate total price server-side
    let totalPrice = 0;
    const pricingType = activity.pricing?.pricingType || "PER_SLOT";
    const basePrice = activity.pricing?.basePrice || 0;

    if (pricingType === "PER_PERSON") {
      totalPrice = basePrice * numberOfMembers;
    } else if (pricingType === "PER_HOUR") {
      const durationMinutes = activity.slotDurationMinutes || 60;
      totalPrice = Math.round(basePrice * (durationMinutes / 60));
    } else {
      totalPrice = basePrice;
    }

    // 5. ACID Transaction: Atomic concurrency protection & creation
    const session = await mongoose.startSession();
    session.startTransaction();

    let booking;
    const returnedCredentials = [];

    try {
      // Intent write lock on the activity to serialize concurrent booking checks
      await BookableActivity.findByIdAndUpdate(
        activityId,
        { $set: { updatedAt: new Date() } },
        { session }
      );

      // Re-check slot capacity inside transaction
      const activeCount = await Booking.countDocuments({
        activity: activityId,
        startDateTime: matchingSlot.startDateTime,
        status: { $in: ["CONFIRMED", "PARTIAL_CHECKIN"] },
      }).session(session);

      if (activeCount >= activity.slotCapacity) {
        await session.abortTransaction();
        session.endSession();
        return res.status(409).json({
          message:
            "This slot is no longer available. Please select another time.",
        });
      }

      // Generate collision-safe booking reference
      const categoryMap = {
        Turf: "TRF",
        Resort: "RST",
        Trampoline: "TRM",
        Adventure: "ADV",
        Sports: "SPT",
      };
      const catPrefix = categoryMap[activity.category] || "EXP";

      let bookingReference = "";
      for (let attempt = 0; attempt < 5; attempt++) {
        const hex = crypto.randomBytes(3).toString("hex").toUpperCase();
        const candidate = `DQ-${catPrefix}-${hex}`;
        const existing = await Booking.findOne({
          bookingReference: candidate,
        }).session(session);

        if (!existing) {
          bookingReference = candidate;
          break;
        }
      }

      if (!bookingReference) {
        bookingReference = `DQ-${catPrefix}-${Date.now()
          .toString(36)
          .toUpperCase()}`;
      }

      // Create Booking record
      const [newBooking] = await Booking.create(
        [
          {
            bookingReference,
            user: req.user._id,
            activity: activity._id,
            experience: activity.experience._id,
            partner: activity.partner._id,
            bookingDate: matchingSlot.startDateTime,
            startTime: matchingSlot.startTime,
            endTime: matchingSlot.endTime,
            startDateTime: matchingSlot.startDateTime,
            endDateTime: matchingSlot.endDateTime,
            numberOfMembers,
            totalPrice,
            paymentStatus: "PAY_AT_VENUE",
            status: "CONFIRMED",
            notes: notes ? String(notes).trim() : "",
          },
        ],
        { session }
      );
      booking = newBooking;

      // Generate individual participant credentials
      const participantDocs = [];

      for (let i = 1; i <= numberOfMembers; i++) {
        const inputParticipant =
          (Array.isArray(participants) && participants[i - 1]) || {};

        let displayName = inputParticipant.displayName
          ? String(inputParticipant.displayName).trim()
          : "";
        if (!displayName) {
          displayName =
            i === 1 && req.user && req.user.name
              ? req.user.name
              : `Guest Member ${i}`;
        }

        let registeredUserId = null;
        if (i === 1) {
          registeredUserId = req.user._id;
        } else if (
          inputParticipant.registeredUser &&
          mongoose.Types.ObjectId.isValid(inputParticipant.registeredUser)
        ) {
          registeredUserId = inputParticipant.registeredUser;
        }

        const rawQrSecret = crypto.randomBytes(32).toString("hex");
        const rawPin = String(crypto.randomInt(100000, 1000000));
        const tokenHash = crypto
          .createHash("sha256")
          .update(rawQrSecret)
          .digest("hex");
        const pinHash = crypto
          .createHash("sha256")
          .update(rawPin)
          .digest("hex");

        participantDocs.push({
          booking: booking._id,
          activity: activity._id,
          partner: activity.partner._id,
          participantNumber: i,
          registeredUser: registeredUserId,
          displayName,
          tokenHash,
          pinHash,
          expiresAt: matchingSlot.endDateTime,
          status: "PENDING",
        });

        // Returned plaintext credentials for client rendering only
        returnedCredentials.push({
          participantNumber: i,
          displayName,
          qrSecret: rawQrSecret,
          pin: rawPin,
          expiresAt: matchingSlot.endDateTime,
          status: "PENDING",
        });
      }

      await BookingParticipant.insertMany(participantDocs, { session });
      await session.commitTransaction();
    } catch (txError) {
      await session.abortTransaction();
      // Handle MongoDB transaction write conflicts under concurrent booking attempts
      if (
        txError.code === 112 ||
        (typeof txError.hasErrorLabel === "function" &&
          txError.hasErrorLabel("TransientTransactionError")) ||
        (txError.message &&
          (txError.message.includes("WriteConflict") ||
            txError.message.includes("write conflict") ||
            txError.message.includes("Write conflict")))
      ) {
        return res.status(409).json({
          message:
            "This slot is no longer available. Please select another time.",
        });
      }
      throw txError;
    } finally {
      session.endSession();
    }

    return res.status(201).json({
      message: "Booking confirmed successfully 🎉",
      booking: {
        _id: booking._id,
        bookingReference: booking.bookingReference,
        activity: {
          _id: activity._id,
          title: activity.title,
          category: activity.category,
          imageUrl: activity.imageUrl,
        },
        experience: {
          _id: activity.experience._id,
          name: activity.experience.name,
          address: activity.experience.address,
          city: activity.experience.city,
        },
        partner: {
          _id: activity.partner._id,
          businessName: activity.partner.businessName,
          phone: activity.partner.phone,
        },
        bookingDate: booking.bookingDate,
        startTime: booking.startTime,
        endTime: booking.endTime,
        startDateTime: booking.startDateTime,
        endDateTime: booking.endDateTime,
        numberOfMembers: booking.numberOfMembers,
        totalPrice: booking.totalPrice,
        paymentStatus: booking.paymentStatus,
        status: booking.status,
        notes: booking.notes,
        createdAt: booking.createdAt,
      },
      participants: returnedCredentials,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }
    next(error);
  }
};

// ======================================================
// 3. GET CURRENT USER'S BOOKINGS (EXPLORER AUTHENTICATED)
// GET /api/bookings/my-bookings
// ======================================================
const getMyBookings = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { status, page = 1, limit = 10 } = req.query;

    const query = { user: userId };
    if (status) {
      query.status = status;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [bookings, totalCount] = await Promise.all([
      Booking.find(query)
        .sort({ startDateTime: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate("activity", "title category imageUrl slotDurationMinutes pricing")
        .populate("experience", "name address city latitude longitude")
        .populate("partner", "businessName phone"),
      Booking.countDocuments(query),
    ]);

    return res.json({
      bookings,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.ceil(totalCount / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 4. GET BOOKING BY ID (EXPLORER AUTHENTICATED)
// GET /api/bookings/:id
// ======================================================
const getBookingById = async (req, res, next) => {
  try {
    const bookingId = req.params.id;

    const booking = await Booking.findById(bookingId)
      .populate("activity")
      .populate("experience")
      .populate("partner", "businessName phone email category");

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    // Ownership check (or Admin access)
    const isOwner =
      req.user && booking.user.toString() === req.user._id.toString();
    const isAdmin = req.auth && req.auth.role === "ADMIN";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "Forbidden: Not authorized to view this booking",
      });
    }

    // Fetch participants without secret tokenHash/pinHash
    const participants = await BookingParticipant.find({
      booking: booking._id,
    })
      .sort({ participantNumber: 1 })
      .populate("registeredUser", "name city");

    return res.json({
      booking,
      participants,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 5. CANCEL BOOKING (EXPLORER AUTHENTICATED)
// POST /api/bookings/:id/cancel
// ======================================================
const cancelBooking = async (req, res, next) => {
  try {
    const bookingId = req.params.id;
    const { reason } = req.body;

    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    // Ownership check (or Admin access)
    const isOwner =
      req.user && booking.user.toString() === req.user._id.toString();
    const isAdmin = req.auth && req.auth.role === "ADMIN";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "Forbidden: Not authorized to cancel this booking",
      });
    }

    if (booking.status === "CANCELLED") {
      return res.status(400).json({
        message: "Booking is already cancelled",
      });
    }

    if (
      booking.status === "COMPLETED" ||
      booking.status === "PARTIAL_CHECKIN"
    ) {
      return res.status(400).json({
        message:
          "Cannot cancel a booking that has already started check-in or is completed",
      });
    }

    const now = new Date();
    if (new Date(booking.startDateTime).getTime() <= now.getTime()) {
      return res.status(400).json({
        message: "Cannot cancel a booking that has already started or passed",
      });
    }

    // ACID Transaction for cancellation
    const session = await mongoose.startSession();
    session.startTransaction();

    let updatedBooking;
    try {
      const cancellationReason = reason
        ? String(reason).trim()
        : "Cancelled by user";

      updatedBooking = await Booking.findByIdAndUpdate(
        booking._id,
        {
          $set: {
            status: "CANCELLED",
            cancelledAt: now,
            cancellationReason,
          },
        },
        { session, returnDocument: "after" }
      );

      await BookingParticipant.updateMany(
        { booking: booking._id, status: "PENDING" },
        { $set: { status: "CANCELLED" } },
        { session }
      );

      await session.commitTransaction();
    } catch (txError) {
      await session.abortTransaction();
      throw txError;
    } finally {
      session.endSession();
    }

    return res.json({
      message: "Booking cancelled successfully",
      booking: updatedBooking,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSlots,
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
};
