const express = require("express");
const router = express.Router();

const { getSlots } = require("../controllers/bookingController");
const { validateObjectId } = require("../middleware/authMiddleware");

// ======================================================
// BOOKABLE ACTIVITY ROUTES
// ======================================================

// Query slot availability for an activity on a given date (YYYY-MM-DD)
router.get("/:id/slots", validateObjectId("id"), getSlots);

module.exports = router;
