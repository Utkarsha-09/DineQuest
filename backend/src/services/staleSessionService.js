// ======================================================
// STALE QUEST SESSION EXPIRATION SERVICE & WORKER
// ======================================================

const QuestSession = require("../models/QuestSession");

let workerTimer = null;

/**
 * Sweeps and atomically marks all expired active quest sessions as EXPIRED.
 * Uses index: { status: 1, expiresAt: 1 }
 * @returns {Promise<number>} Count of sessions transitioned to EXPIRED
 */
const expireStaleSessions = async () => {
  try {
    const now = new Date();

    const result = await QuestSession.updateMany(
      {
        status: "ACTIVE",
        expiresAt: { $lte: now },
      },
      {
        $set: { status: "EXPIRED" },
      }
    );

    if (result.modifiedCount > 0) {
      console.log(
        JSON.stringify({
          timestamp: now.toISOString(),
          level: "INFO",
          event: "STALE_SESSIONS_EXPIRED",
          modifiedCount: result.modifiedCount,
        })
      );
    }

    return result.modifiedCount;
  } catch (error) {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "ERROR",
        event: "STALE_SESSION_SWEEP_FAILED",
        errorMessage: error.message,
      })
    );
    return 0;
  }
};

/**
 * Initializes startup recovery sweep and periodic background worker.
 * @param {number} intervalMs Milliseconds between sweeps (default: 10 minutes)
 */
const startStaleSessionWorker = (intervalMs = 10 * 60 * 1000) => {
  // 1. Startup Recovery: Sweep expired sessions immediately upon server start
  expireStaleSessions().catch((err) => {
    console.error("[StaleSessionWorker] Startup recovery failed:", err.message);
  });

  // 2. Scheduled Background Interval
  if (!workerTimer) {
    workerTimer = setInterval(() => {
      expireStaleSessions().catch((err) => {
        console.error("[StaleSessionWorker] Periodic sweep failed:", err.message);
      });
    }, intervalMs);

    // Unref timer so it does not block graceful Node.js shutdown
    if (workerTimer.unref) {
      workerTimer.unref();
    }

    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "INFO",
        event: "STALE_SESSION_WORKER_STARTED",
        intervalSeconds: Math.round(intervalMs / 1000),
      })
    );
  }
};

/**
 * Stops the periodic background worker during server shutdown.
 */
const stopStaleSessionWorker = () => {
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = null;
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "INFO",
        event: "STALE_SESSION_WORKER_STOPPED",
      })
    );
  }
};

module.exports = {
  expireStaleSessions,
  startStaleSessionWorker,
  stopStaleSessionWorker,
};
