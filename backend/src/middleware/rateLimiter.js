const rateLimit = require("express-rate-limit");

// ======================================================
// RATE LIMITERS
// ======================================================
const isDev = process.env.NODE_ENV === "development" || !process.env.NODE_ENV;

// AUTHENTICATION RATE LIMITER
// Strict: 15 requests per 15 minutes for auth/sensitive endpoints in prod, higher in dev
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 1000 : 15,
  skip: () => process.env.NODE_ENV === "test",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many authentication attempts from this IP, please try again after 15 minutes.",
  },
});

// ======================================================
// GENERAL API RATE LIMITER
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 10000 : 600,
  skip: () => process.env.NODE_ENV === "test",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many requests from this IP, please slow down.",
  },
});

// ======================================================
// BOOKING RATE LIMITER
// 60 requests per 15 minutes to prevent automated slot hoovering
// ======================================================
const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  skip: () => process.env.NODE_ENV === "test",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many booking requests from this IP, please try again after 15 minutes.",
  },
});

// ======================================================
// VERIFICATION RATE LIMITER
// Strict: 60 requests per 15 minutes to prevent PIN brute forcing
// ======================================================
const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  skip: () => process.env.NODE_ENV === "test",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many verification attempts from this IP, please try again after 15 minutes.",
  },
});

module.exports = {
  authLimiter,
  apiLimiter,
  bookingLimiter,
  verificationLimiter,
};

