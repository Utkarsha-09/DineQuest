const express = require("express");
const router = express.Router();

const {
  getDiscoveryFeed,
  getDiscoveryMap,
  searchDiscovery,
} = require("../controllers/discoveryController");

// ======================================================
// UNIFIED PUBLIC DISCOVERY ROUTES
// (Rate-limited via apiLimiter mounted at /api)
// ======================================================

// GET /api/discovery/feed - Discover Reels, Home Hero, Priority Feed
router.get("/feed", getDiscoveryFeed);

// GET /api/discovery/map - Geospatial Map-First Discovery (Nearby Pins)
router.get("/map", getDiscoveryMap);

// GET /api/discovery/search - Keyword & Category Unified Discovery
router.get("/search", searchDiscovery);

module.exports = router;
