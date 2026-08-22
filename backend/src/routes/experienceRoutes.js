const express = require("express");

const router = express.Router();

const {
  createExperience,
  getExperiences,
  getExperienceById,
  updateExperience,
  deleteExperience,
} = require("../controllers/experienceController");

// Create experience
router.post("/", createExperience);

// Get all active experiences
router.get("/", getExperiences);

// Get one experience
router.get("/:id", getExperienceById);

// Update experience
router.put("/:id", updateExperience);

// Deactivate experience
router.delete("/:id", deleteExperience);

module.exports = router;