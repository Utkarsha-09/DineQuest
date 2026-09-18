const rateLimit = require("express-rate-limit");

// ======================================================
// AUTHENTICATION RATE LIMITER
// Strict: 15 requests per 15 minutes for auth/sensitive endpoints
// ======================================================
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many authentication attempts from this IP, please try again after 15 minutes.",
  },
});

// ======================================================
// GENERAL API RATE LIMITER
// Relaxed: 600 requests per 15 minutes to allow map/quest/profile exploration
// ======================================================
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many requests from this IP, please slow down.",
  },
});

module.exports = {
  authLimiter,
  apiLimiter,
};

