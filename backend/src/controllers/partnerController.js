const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Partner = require("../models/Partner");

// ======================================================
// REGISTER PARTNER
// ======================================================

const registerPartner = async (req, res, next) => {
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
      status: "PENDING",
      isVerified: false,
      isActive: false,
    });

    res.status(201).json({
      message:
        "Partner registration submitted successfully. Your account is pending administrator review.",
      partner: {
        id: partner._id,
        businessName: partner.businessName,
        ownerName: partner.ownerName,
        email: partner.email,
        phone: partner.phone,
        category: partner.category,
        city: partner.city,
        status: partner.status,
        isVerified: partner.isVerified,
        isActive: partner.isActive,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A partner with this email already exists",
      });
    }

    next(error);
  }
};

// ======================================================
// LOGIN PARTNER
// ======================================================

const loginPartner = async (req, res, next) => {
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

    const passwordMatches = await bcrypt.compare(
      password,
      partner.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Granular account lifecycle enforcement
    if (partner.status === "REJECTED") {
      return res.status(403).json({
        message:
          "Your partner registration application was not approved. Please contact DineQuest support.",
        status: "REJECTED",
      });
    }

    if (partner.status === "SUSPENDED") {
      return res.status(403).json({
        message:
          "Your partner account has been suspended. Please contact DineQuest support.",
        status: "SUSPENDED",
      });
    }

    if (partner.status === "PENDING" || (!partner.isActive && !partner.isVerified)) {
      return res.status(403).json({
        message:
          "Your partner registration is pending administrator review. You will receive access once approved.",
        status: "PENDING",
      });
    }

    if (!partner.isActive) {
      return res.status(403).json({
        message: "Partner account is inactive",
        status: "INACTIVE",
      });
    }

    if (!process.env.JWT_SECRET) {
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
    next(error);
  }
};

// ======================================================
// GET PARTNER PROFILE
// ======================================================

const getPartnerProfile = async (req, res, next) => {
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
    next(error);
  }
};

module.exports = {
  registerPartner,
  loginPartner,
  getPartnerProfile,
};