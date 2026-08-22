const express = require("express");

const router = express.Router();

const {
  completeQuest,
  verifyQuestByPartner,
} = require("../controllers/questCompletionController");

const {
  protectPartner,
} = require("../middleware/partnerAuthMiddleware");

// ======================================================
// EXISTING USER COMPLETION
// ======================================================

router.post(
  "/:questId/complete",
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