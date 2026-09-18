const express = require("express");

const router = express.Router();

const {
  createBadge,
  getBadges,
  updateBadge,
  deleteBadge,
} = require("../controllers/badgeController");

const {
  authenticate,
  requireRole,
  validateObjectId,
} = require("../middleware/authMiddleware");

// ======================================================
// PUBLIC READ ROUTES
// ======================================================

router.get("/", getBadges);

// ======================================================
// PROTECTED MUTATION ROUTES (ADMIN ONLY)
// ======================================================

router.post(
  "/",
  authenticate,
  requireRole("ADMIN"),
  createBadge
);

router.put(
  "/:id",
  validateObjectId("id"),
  authenticate,
  requireRole("ADMIN"),
  updateBadge
);

router.delete(
  "/:id",
  validateObjectId("id"),
  authenticate,
  requireRole("ADMIN"),
  deleteBadge
);

module.exports = router;