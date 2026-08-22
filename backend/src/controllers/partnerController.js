const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Partner = require("../models/Partner");

// ======================================================
// REGISTER PARTNER
// ======================================================

const registerPartner = async (req, res) => {
  try {
    const {
      businessName,
      ownerName,
      email,
      phone,
      category,
      description,
      address,
      city,
      latitude,
      longitude,
      password,
    } = req.body;

    if (
      !businessName ||
      !ownerName ||
      !email ||
      !category ||
      !address ||
      !city ||
      latitude === undefined ||
      longitude === undefined ||
      !password
    ) {
      return res.status(400).json({
        message:
          "Business name, owner name, email, category, address, city, location and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingPartner = await Partner.findOne({
      email: normalizedEmail,
    });

    if (existingPartner) {
      return res.status(409).json({
        message: "Partner account already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const partner = await Partner.create({
      businessName: businessName.trim(),
      ownerName: ownerName.trim(),
      email: normalizedEmail,
      phone: phone ? phone.trim() : "",
      category,
      description: description ? description.trim() : "",
      address: address.trim(),
      city: city.trim(),
      latitude: Number(latitude),
      longitude: Number(longitude),
      password: hashedPassword,
    });

    res.status(201).json({
      message: "Partner registered successfully 🤝",
      partner: {
        id: partner._id,
        businessName: partner.businessName,
        ownerName: partner.ownerName,
        email: partner.email,
        phone: partner.phone,
        category: partner.category,
        city: partner.city,
        isVerified: partner.isVerified,
        isActive: partner.isActive,
      },
    });
  } catch (error) {
    console.error("Register partner error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// LOGIN PARTNER
// ======================================================

const loginPartner = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const partner = await Partner.findOne({
      email: normalizedEmail,
    });

    if (!partner) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (!partner.isActive) {
      return res.status(403).json({
        message: "Partner account is inactive",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      partner.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing from .env");

      return res.status(500).json({
        message: "Authentication configuration error",
      });
    }

    const token = jwt.sign(
      {
        partnerId: partner._id.toString(),
        role: "PARTNER",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    res.status(200).json({
      message: "Partner login successful 👋",
      token,
      partner: {
        id: partner._id,
        businessName: partner.businessName,
        ownerName: partner.ownerName,
        email: partner.email,
        phone: partner.phone,
        category: partner.category,
        city: partner.city,
        isVerified: partner.isVerified,
        isActive: partner.isActive,
      },
    });
  } catch (error) {
    console.error("Partner login error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// GET PARTNER PROFILE
// ======================================================

const getPartnerProfile = async (req, res) => {
  try {
    const partner = await Partner.findById(req.partner._id).select(
      "-password -__v"
    );

    if (!partner) {
      return res.status(404).json({
        message: "Partner not found",
      });
    }

    res.status(200).json({
      partner,
    });
  } catch (error) {
    console.error("Get partner profile error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  registerPartner,
  loginPartner,
  getPartnerProfile,
};