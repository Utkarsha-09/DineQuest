const express = require("express");

const router = express.Router();

const {
  completeQuest,
  verifyQuestByPartner,
} = require("../controllers/questCompletionController");

const {
  protect,
} = require("../middleware/authMiddleware");

const {
  protectPartner,
} = require("../middleware/partnerAuthMiddleware");

// ======================================================
// EXISTING USER COMPLETION
// ======================================================

router.post(
  "/:questId/complete",
  protect,
  completeQuest
);

// ======================================================
// PARTNER VERIFICATION
// ======================================================

router.post(
  "/partner/verify",
  protectPartner,
  verifyQuestByPartner
);

module.exports = router;