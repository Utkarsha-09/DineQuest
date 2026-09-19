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

module.exports = router;
