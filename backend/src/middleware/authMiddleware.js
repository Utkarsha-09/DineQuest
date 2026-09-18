const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const Partner = require("../models/Partner");

// ======================================================
// UNIFIED AUTHENTICATE MIDDLEWARE
// Resolves identity from JWT for either User or Partner
// Populates req.auth = { id, role, type }, and req.user or req.partner
// ======================================================
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Authentication token missing",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing from .env");
      return res.status(500).json({
        message: "Authentication configuration error",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Explorer / Admin identity
    if (decoded.userId) {
      const user = await User.findById(decoded.userId).select("-password");

      if (!user) {
        return res.status(401).json({
          message: "User no longer exists",
        });
      }

      req.user = user;
      req.auth = {
        id: user._id,
        role: user.role || "USER",
        type: "USER",
      };

      return next();
    }

    // Partner identity
    if (decoded.partnerId) {
      const partner = await Partner.findById(decoded.partnerId).select("-password");

      if (!partner) {
        return res.status(401).json({
          message: "Partner no longer exists",
        });
      }

      if (!partner.isActive) {
        return res.status(403).json({
          message: "Partner account is inactive",
        });
      }

      req.partner = partner;
      req.auth = {
        id: partner._id,
        role: "PARTNER",
        type: "PARTNER",
      };

      return next();
    }

    return res.status(401).json({
      message: "Invalid token payload structure",
    });
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

// ======================================================
// ROLE ENFORCEMENT MIDDLEWARE
// ======================================================
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.auth || !allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({
        message: "Forbidden: insufficient permissions",
      });
    }
    next();
  };
};

// ======================================================
// EXPLORER USER-ONLY GUARD
// ======================================================
const protect = async (req, res, next) => {
  await authenticate(req, res, () => {
    if (!req.auth || req.auth.type !== "USER") {
      return res.status(403).json({
        message: "Explorer authentication required",
      });
    }
    next();
  });
};

// ======================================================
// PARTNER-ONLY GUARD
// ======================================================
const protectPartner = async (req, res, next) => {
  await authenticate(req, res, () => {
    if (!req.auth || req.auth.type !== "PARTNER") {
      return res.status(403).json({
        message: "Partner authentication required",
      });
    }
    next();
  });
};

// ======================================================
// OBJECT ID VALIDATION MIDDLEWARE
// ======================================================
const validateObjectId = (...paramNames) => {
  return (req, res, next) => {
    for (const name of paramNames) {
      const value = req.params[name];
      if (value && !mongoose.Types.ObjectId.isValid(value)) {
        return res.status(400).json({
          message: `Invalid ID format for parameter: ${name}`,
        });
      }
    }
    next();
  };
};

// ======================================================
// OPTIONAL AUTHENTICATE MIDDLEWARE
// Attaches req.auth and req.user if valid token present, but does not reject if unauthenticated
// ======================================================
const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      if (token && process.env.JWT_SECRET) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.userId) {
          const user = await User.findById(decoded.userId).select("-password");
          if (user) {
            req.user = user;
            req.auth = {
              id: user._id,
              role: user.role || "USER",
              type: "USER",
            };
          }
        }
      }
    }
  } catch {
    // Optional auth: silently proceed as anonymous visitor
  }
  return next();
};

module.exports = {
  authenticate,
  optionalAuthenticate,
  requireRole,
  protect,
  protectPartner,
  validateObjectId,
};