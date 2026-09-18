const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

// ======================================================
// LIVENESS PROBE: GET /api/health
// ======================================================
router.get("/", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "DineQuest API",
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// ======================================================
// READINESS PROBE: GET /api/health/ready
// ======================================================
router.get("/ready", async (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;

  if (!isDbConnected) {
    console.warn(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "WARN",
        event: "HEALTH_READINESS_FAILED",
        reason: "MongoDB connection is not in ready state",
        readyState: mongoose.connection.readyState,
      })
    );

    return res.status(503).json({
      status: "unhealthy",
      database: "disconnected",
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const pingStart = Date.now();
    await mongoose.connection.db.admin().ping();
    const latencyMs = Date.now() - pingStart;

    res.status(200).json({
      status: "ready",
      database: "connected",
      latencyMs,
      uptime: Math.floor(process.uptime()),
      memory: {
        heapUsedMb: Math.round(process.memoryUsage().heapUsed / (1024 * 1024)),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    // Detailed error stays server-side only
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "ERROR",
        event: "HEALTH_PING_FAILED",
        errorName: error.name,
        errorMessage: error.message,
      })
    );

    return res.status(503).json({
      status: "unhealthy",
      database: "unavailable",
      timestamp: new Date().toISOString(),
    });
  }
});

module.exports = router;
