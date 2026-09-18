const express = require("express");

const router = express.Router();

const {
  registerPartner,
  loginPartner,
  getPartnerProfile,
} = require("../controllers/partnerController");

const {
  protectPartner,
} = require("../middleware/authMiddleware");

const {
  getPartnerActiveParticipants,
} = require("../controllers/questSessionController");

const {
  authLimiter,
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

// Active participants
router.get(
  "/active-participants",
  protectPartner,
  getPartnerActiveParticipants
);

module.exports = router;