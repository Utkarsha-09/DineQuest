// ======================================================
// PARTNER AUTH MIDDLEWARE (UNIFIED RE-EXPORT)
// Re-exports protectPartner from authMiddleware to eliminate duplication
// ======================================================

const { protectPartner } = require("./authMiddleware");

module.exports = {
  protectPartner,
};