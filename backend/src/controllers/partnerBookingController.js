const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const BookingParticipant = require("../models/BookingParticipant");
const {
  verifyParticipantPass,
} = require("../services/bookingVerificationService");
const { parseDateString } = require("../services/slotService");

/**
 * 1. Verify a booking participant pass via QR secret or Fallback PIN
 * POST /api/partner/bookings/verify-participant
 */
const verifyParticipant = async (req, res, next) => {
  try {
    const { qrSecret, code } = req.body;

    const result = await verifyParticipantPass({
      partner: req.partner,
      qrSecret,
      code,
      io: req.io,
    });

    return res.status(200).json(result);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }
    next(error);
  }
};

/**
 * 2. Get list of bookings belonging to the authenticated partner
 * GET /api/partner/bookings?date=YYYY-MM-DD&status=...&activityId=...
 */
const getPartnerBookings = async (req, res, next) => {
  try {
    const partnerId = req.partner._id;
    const { date, status, activityId, page = 1, limit = 20 } = req.query;

    const query = { partner: partnerId };

    // Date filtering (YYYY-MM-DD)
    if (date) {
      const parsed = parseDateString(date);
      if (parsed) {
        const { year, month, day } = parsed;
        const startOfDay = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
        const endOfDay = new Date(
          Date.UTC(year, month - 1, day, 23, 59, 59, 999)
        );
        query.$or = [
          { startDateTime: { $gte: startOfDay, $lte: endOfDay } },
          { bookingDate: { $gte: startOfDay, $lte: endOfDay } },
        ];
      }
    }

    // Status filtering
    if (status) {
      query.status = status;
    }

    // Activity filtering
    if (activityId && mongoose.Types.ObjectId.isValid(activityId)) {
      query.activity = activityId;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [bookings, totalCount] = await Promise.all([
      Booking.find(query)
        .sort({ startDateTime: 1 }) // Chronological order
        .skip(skip)
        .limit(limitNum)
        .populate(
          "activity",
          "title category imageUrl slotDurationMinutes pricing"
        )
        .populate("experience", "name address city")
        .populate("user", "name email city"),
      Booking.countDocuments(query),
    ]);

    return res.json({
      success: true,
      date: date || null,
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

/**
 * 3. Get single booking details & participant roster
 * GET /api/partner/bookings/:id
 */
const getPartnerBookingById = async (req, res, next) => {
  try {
    const bookingId = req.params.id;
    const partnerId = req.partner._id;

    const booking = await Booking.findById(bookingId)
      .populate(
        "activity",
        "title category imageUrl slotDurationMinutes pricing minMembers maxMembers"
      )
      .populate("experience", "name address city latitude longitude")
      .populate("user", "name email city phone");

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    // Ownership check: Booking must belong strictly to this partner
    if (booking.partner.toString() !== partnerId.toString()) {
      return res.status(403).json({
        message: "Forbidden: Not authorized to view bookings for another venue",
      });
    }

    // Fetch participant roster (excluding tokenHash and pinHash)
    const participants = await BookingParticipant.find({
      booking: booking._id,
    })
      .sort({ participantNumber: 1 })
      .populate("registeredUser", "name city xp level");

    return res.json({
      success: true,
      booking,
      participants,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  verifyParticipant,
  getPartnerBookings,
  getPartnerBookingById,
};
