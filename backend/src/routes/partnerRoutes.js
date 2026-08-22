const express = require("express");

const router = express.Router();

const {
  registerPartner,
  loginPartner,
  getPartnerProfile,
} = require("../controllers/partnerController");

const {
  protectPartner,
} = require("../middleware/partnerAuthMiddleware");

const {
  getPartnerActiveParticipants,
} = require("../controllers/questSessionController");

// ======================================================
// PUBLIC PARTNER AUTH
// ======================================================

router.post("/register", registerPartner);

router.post("/login", loginPartner);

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