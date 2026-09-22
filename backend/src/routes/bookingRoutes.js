const express = require("express");
const router = express.Router();

const {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
} = require("../controllers/bookingController");

const {
  protect,
  validateObjectId,
} = require("../middleware/authMiddleware");

const { bookingLimiter } = require("../middleware/rateLimiter");

// ======================================================
// BOOKING ROUTES (EXPLORER AUTHENTICATED)
// ======================================================

// Create a new booking
router.post("/", protect, bookingLimiter, createBooking);

// Get current authenticated user's bookings
router.get("/my-bookings", protect, getMyBookings);

// Get single booking details and participants (ownership verified)
router.get("/:id", validateObjectId("id"), protect, getBookingById);

// Cancel a booking (releases slot capacity)
router.post("/:id/cancel", validateObjectId("id"), protect, bookingLimiter, cancelBooking);

module.exports = router;
