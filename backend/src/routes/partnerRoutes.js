const express = require("express");

const router = express.Router();

const {
  registerPartner,
  loginPartner,
  getPartnerProfile,
} = require("../controllers/partnerController");

const {
  protectPartner,
  validateObjectId,
} = require("../middleware/authMiddleware");

const {
  getPartnerActiveParticipants,
} = require("../controllers/questSessionController");

const {
  verifyParticipant,
  getPartnerBookings,
  getPartnerBookingById,
} = require("../controllers/partnerBookingController");

const {
  getPartnerVenue,
  getPartnerQuests,
  createPartnerQuest,
  updatePartnerQuest,
  toggleQuestStatus,
} = require("../controllers/partnerQuestController");

const {
  authLimiter,
  verificationLimiter,
} = require("../middleware/rateLimiter");

// ======================================================
// PUBLIC PARTNER AUTH (RATE LIMITED)
// ======================================================

router.post("/register", authLimiter, registerPartner);

router.post("/login", authLimiter, loginPartner);

// ======================================================
// PROTECTED PARTNER ROUTES
// ======================================================

// Partner profile
router.get(
  "/profile",
  protectPartner,
  getPartnerProfile
);

// Venue & Experience overview for authenticated partner
router.get(
  "/venue",
  protectPartner,
  getPartnerVenue
);

// Quests management for authenticated partner
router.get(
  "/quests",
  protectPartner,
  getPartnerQuests
);

router.post(
  "/quests",
  protectPartner,
  createPartnerQuest
);

router.put(
  "/quests/:id",
  validateObjectId("id"),
  protectPartner,
  updatePartnerQuest
);

router.patch(
  "/quests/:id/status",
  validateObjectId("id"),
  protectPartner,
  toggleQuestStatus
);

// Active participants
router.get(
  "/active-participants",
  protectPartner,
  getPartnerActiveParticipants
);

// List bookings for authenticated partner (with date, status, activity filtering)
router.get(
  "/bookings",
  protectPartner,
  getPartnerBookings
);

// Get single booking details and roster
router.get(
  "/bookings/:id",
  validateObjectId("id"),
  protectPartner,
  getPartnerBookingById
);

// Verify booking participant pass via QR or fallback code
router.post(
  "/bookings/verify-participant",
  protectPartner,
  verificationLimiter,
  verifyParticipant
);

module.exports = router;