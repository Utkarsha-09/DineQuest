const express = require("express");

const router = express.Router();

const {
  createExperience,
  getExperiences,
  getExperienceById,
  getExperienceActivities,
  updateExperience,
  deleteExperience,
} = require("../controllers/experienceController");

const {
  authenticate,
  requireRole,
  validateObjectId,
} = require("../middleware/authMiddleware");

// ======================================================
// PUBLIC ROUTES
// ======================================================

// Get all active experiences
router.get("/", getExperiences);

// Get one experience
router.get("/:id", validateObjectId("id"), getExperienceById);

// Get bookable activities for an experience
router.get("/:id/activities", validateObjectId("id"), getExperienceActivities);

// ======================================================
// PROTECTED MUTATION ROUTES (ADMIN or PARTNER)
// ======================================================

// Create experience
router.post(
  "/",
  authenticate,
  requireRole("ADMIN", "PARTNER"),
  createExperience
);

// Update experience
router.put(
  "/:id",
  validateObjectId("id"),
  authenticate,
  requireRole("ADMIN", "PARTNER"),
  updateExperience
);

// Deactivate experience
router.delete(
  "/:id",
  validateObjectId("id"),
  authenticate,
  requireRole("ADMIN", "PARTNER"),
  deleteExperience
);

module.exports = router;