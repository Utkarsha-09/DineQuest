const express = require("express");

const router = express.Router();

const {
  createQuest,
  getQuests,
  getQuestById,
  updateQuest,
  deleteQuest,
} = require("../controllers/questController");

const {
  authenticate,
  requireRole,
  validateObjectId,
} = require("../middleware/authMiddleware");

// ======================================================
// PUBLIC READ ROUTES
// ======================================================

router.get("/", getQuests);

router.get("/:id", validateObjectId("id"), getQuestById);

// ======================================================
// PROTECTED MUTATION ROUTES (ADMIN or OWNER PARTNER)
// ======================================================

// Create quest
router.post(
  "/",
  authenticate,
  requireRole("ADMIN", "PARTNER"),
  createQuest
);

// Update quest
router.put(
  "/:id",
  validateObjectId("id"),
  authenticate,
  requireRole("ADMIN", "PARTNER"),
  updateQuest
);

// Deactivate quest
router.delete(
  "/:id",
  validateObjectId("id"),
  authenticate,
  requireRole("ADMIN", "PARTNER"),
  deleteQuest
);

module.exports = router;