const jwt = require("jsonwebtoken");
const Partner = require("../models/Partner");

const protectPartner = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Partner authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Partner token is missing",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing from .env");

      return res.status(500).json({
        message: "Authentication configuration error",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (
      !decoded.partnerId ||
      decoded.role !== "PARTNER"
    ) {
      return res.status(403).json({
        message: "Invalid partner token",
      });
    }

    const partner = await Partner.findById(
      decoded.partnerId
    ).select("-password");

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

    next();
  } catch (error) {
    console.error(
      "Partner authentication error:",
      error.message
    );

    return res.status(401).json({
      message: "Invalid or expired partner token",
    });
  }
};

module.exports = {
  protectPartner,
};