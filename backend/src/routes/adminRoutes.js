const express = require("express");
const router = express.Router();

const {
  getAdminProfile,
  getAdminStats,
  listPartners,
  getPartnerDetails,
  approvePartner,
  rejectPartner,
  suspendPartner,
  reactivatePartner,
} = require("../controllers/adminController");

const {
  getSponsoredEvents,
  getSponsoredEvent,
  createSponsoredEvent,
  updateSponsoredEvent,
  toggleSponsoredEventStatus,
  deleteSponsoredEvent,
  sweepExpiredSponsoredEvents,
} = require("../controllers/adminSponsoredController");

const {
  createOutdoorQuest,
  getAdminQuests,
  getAdminQuestById,
  updateAdminQuest,
  toggleAdminQuestStatus,
  deleteAdminQuest,
} = require("../controllers/adminQuestController");

const {
  authenticate,
  requireRole,
  validateObjectId,
} = require("../middleware/authMiddleware");

// ======================================================
// ENFORCE ADMIN RBAC ON ALL /api/admin/* ROUTES
// ======================================================
router.use(authenticate, requireRole("ADMIN"));

// Admin Identity Profile
router.get("/me", getAdminProfile);

// Executive Dashboard Stats
router.get("/stats", getAdminStats);

// Partner Applications Directory (Search, Filter, Pagination)
router.get("/partners", listPartners);

// Partner Application Detail Inspection
router.get(
  "/partners/:identifier",
  validateObjectId("identifier"),
  getPartnerDetails
);

// Partner Approval & Activation
router.patch(
  "/partners/:identifier/approve",
  validateObjectId("identifier"),
  approvePartner
);

// Partner Rejection
router.patch(
  "/partners/:identifier/reject",
  validateObjectId("identifier"),
  rejectPartner
);

// Partner Suspension
router.patch(
  "/partners/:identifier/suspend",
  validateObjectId("identifier"),
  suspendPartner
);

// Partner Reactivation
router.patch(
  "/partners/:identifier/reactivate",
  validateObjectId("identifier"),
  reactivatePartner
);

// ======================================================
// SPONSORED EVENTS ROUTES (ADMIN)
// ======================================================

// List sponsored events
router.get("/sponsored-events", getSponsoredEvents);

// Get single sponsored event detail
router.get(
  "/sponsored-events/:id",
  validateObjectId("id"),
  getSponsoredEvent
);

// Create sponsored event
router.post("/sponsored-events", createSponsoredEvent);

// Update sponsored event
router.put(
  "/sponsored-events/:id",
  validateObjectId("id"),
  updateSponsoredEvent
);

// Toggle publish/pause status
router.patch(
  "/sponsored-events/:id/status",
  validateObjectId("id"),
  toggleSponsoredEventStatus
);

// Soft delete sponsored event
router.delete(
  "/sponsored-events/:id",
  validateObjectId("id"),
  deleteSponsoredEvent
);

// Manual trigger for expiry sweeper
router.post("/sponsored-events/sweep-expired", sweepExpiredSponsoredEvents);

// ======================================================
// OUTDOOR & PLATFORM QUESTS ROUTES (ADMIN)
// ======================================================

// List all admin/outdoor quests
router.get("/quests", getAdminQuests);

// Create outdoor quest
router.post("/quests/outdoor", createOutdoorQuest);

// Get single admin quest detail
router.get("/quests/:id", validateObjectId("id"), getAdminQuestById);

// Update admin quest
router.put("/quests/:id", validateObjectId("id"), updateAdminQuest);

// Toggle publish/pause status
router.patch("/quests/:id/status", validateObjectId("id"), toggleAdminQuestStatus);

// Soft-delete admin quest
router.delete("/quests/:id", validateObjectId("id"), deleteAdminQuest);

module.exports = router;
