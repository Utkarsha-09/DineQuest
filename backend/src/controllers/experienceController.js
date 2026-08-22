const Experience = require("../models/Experience");
const Partner = require("../models/Partner");

// ======================================================
// CREATE EXPERIENCE
// ======================================================

const createExperience = async (req, res) => {
  try {
    const {
      name,
      partner,
      category,
      description,
      address,
      city,
      latitude,
      longitude,
      xpReward,
      badgeName,
      qrCode,
    } = req.body;

    if (
      !name ||
      !category ||
      !address ||
      !city ||
      latitude === undefined ||
      longitude === undefined
    ) {
      return res.status(400).json({
        message:
          "Name, category, address, city, latitude and longitude are required",
      });
    }

    // Validate partner if supplied
    if (partner) {
      const existingPartner = await Partner.findById(partner);

      if (!existingPartner) {
        return res.status(404).json({
          message: "Partner not found",
        });
      }

      if (!existingPartner.isActive) {
        return res.status(400).json({
          message: "Partner is inactive",
        });
      }
    }

    const experience = await Experience.create({
      name,
      partner: partner || null,
      category,
      description,
      address,
      city,
      latitude,
      longitude,
      xpReward,
      badgeName,
      qrCode: qrCode || null,
    });

    const populatedExperience = await Experience.findById(
      experience._id
    ).populate(
      "partner",
      "businessName ownerName email phone category city isVerified isActive"
    );

    res.status(201).json({
      message: "Experience created successfully 🎯",
      experience: populatedExperience,
    });
  } catch (error) {
    console.error("Create experience error:", error);

    // Handle duplicate QR code
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An experience with this QR code already exists",
      });
    }

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// GET ALL EXPERIENCES
// ======================================================

const getExperiences = async (req, res) => {
  try {
    const experiences = await Experience.find({
      isActive: true,
    })
      .populate(
        "partner",
        "businessName ownerName email phone category city isVerified isActive"
      )
      .sort({
        createdAt: -1,
      });

    res.status(200).json({
      count: experiences.length,
      experiences,
    });
  } catch (error) {
    console.error("Get experiences error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// GET EXPERIENCE BY ID
// ======================================================

const getExperienceById = async (req, res) => {
  try {
    const experience = await Experience.findOne({
      _id: req.params.id,
      isActive: true,
    }).populate(
      "partner",
      "businessName ownerName email phone category city isVerified isActive"
    );

    if (!experience) {
      return res.status(404).json({
        message: "Experience not found",
      });
    }

    res.status(200).json({
      experience,
    });
  } catch (error) {
    console.error("Get experience error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// UPDATE EXPERIENCE
// ======================================================

const updateExperience = async (req, res) => {
  try {
    const { partner } = req.body;

    // Validate new partner if supplied
    if (partner) {
      const existingPartner = await Partner.findById(partner);

      if (!existingPartner) {
        return res.status(404).json({
          message: "Partner not found",
        });
      }

      if (!existingPartner.isActive) {
        return res.status(400).json({
          message: "Partner is inactive",
        });
      }
    }

    const experience = await Experience.findByIdAndUpdate(
      req.params.id,
      {
        ...req.body,
        partner: partner || null,
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate(
      "partner",
      "businessName ownerName email phone category city isVerified isActive"
    );

    if (!experience) {
      return res.status(404).json({
        message: "Experience not found",
      });
    }

    res.status(200).json({
      message: "Experience updated successfully",
      experience,
    });
  } catch (error) {
    console.error("Update experience error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "An experience with this QR code already exists",
      });
    }

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// DELETE / DEACTIVATE EXPERIENCE
// ======================================================

const deleteExperience = async (req, res) => {
  try {
    const experience = await Experience.findByIdAndUpdate(
      req.params.id,
      {
        isActive: false,
      },
      {
        new: true,
      }
    );

    if (!experience) {
      return res.status(404).json({
        message: "Experience not found",
      });
    }

    res.status(200).json({
      message: "Experience deactivated successfully",
      experience,
    });
  } catch (error) {
    console.error("Delete experience error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  createExperience,
  getExperiences,
  getExperienceById,
  updateExperience,
  deleteExperience,
};