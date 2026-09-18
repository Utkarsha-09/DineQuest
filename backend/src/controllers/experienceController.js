const Experience = require("../models/Experience");
const Partner = require("../models/Partner");

// ======================================================
// CREATE EXPERIENCE (ADMIN or PARTNER)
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

    // RBAC: Resolve partner assignment based on caller role
    let resolvedPartnerId = null;

    if (req.auth.role === "ADMIN") {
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

        resolvedPartnerId = existingPartner._id;
      }
    } else if (req.auth.role === "PARTNER") {
      // Partner can ONLY create experiences for their own account
      resolvedPartnerId = req.partner._id;
    } else {
      return res.status(403).json({
        message: "Forbidden: insufficient permissions",
      });
    }

    const experience = await Experience.create({
      name: name.trim(),
      partner: resolvedPartnerId,
      category,
      description: description ? description.trim() : "",
      address: address.trim(),
      city: city.trim(),
      latitude: Number(latitude),
      longitude: Number(longitude),
      xpReward: typeof xpReward === "number" ? xpReward : 100,
      badgeName: badgeName ? badgeName.trim() : "",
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
// GET ALL EXPERIENCES (PUBLIC)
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
// GET EXPERIENCE BY ID (PUBLIC)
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
// UPDATE EXPERIENCE (ADMIN or OWNER PARTNER)
// ======================================================

const updateExperience = async (req, res) => {
  try {
    const existingExperience = await Experience.findById(req.params.id);

    if (!existingExperience) {
      return res.status(404).json({
        message: "Experience not found",
      });
    }

    // RBAC: Verify ownership
    if (req.auth.role === "PARTNER") {
      if (
        !existingExperience.partner ||
        !existingExperience.partner.equals(req.partner._id)
      ) {
        return res.status(403).json({
          message: "Forbidden: You can only update your own experience",
        });
      }

      // Partner cannot reassign ownership
      if (req.body.partner && req.body.partner !== req.partner._id.toString()) {
        return res.status(403).json({
          message: "Forbidden: You cannot transfer ownership of this experience",
        });
      }
    } else if (req.auth.role !== "ADMIN") {
      return res.status(403).json({
        message: "Forbidden: insufficient permissions",
      });
    }

    // If admin is updating partner reference, validate it
    let partnerToSet = existingExperience.partner;
    if (req.auth.role === "ADMIN" && req.body.partner !== undefined) {
      if (req.body.partner) {
        const validPartner = await Partner.findById(req.body.partner);
        if (!validPartner) {
          return res.status(404).json({
            message: "Target partner not found",
          });
        }
        partnerToSet = validPartner._id;
      } else {
        partnerToSet = null;
      }
    }

    const updatePayload = {
      ...req.body,
      partner: partnerToSet,
    };

    const experience = await Experience.findByIdAndUpdate(
      req.params.id,
      updatePayload,
      {
        new: true,
        runValidators: true,
      }
    ).populate(
      "partner",
      "businessName ownerName email phone category city isVerified isActive"
    );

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
// DELETE / DEACTIVATE EXPERIENCE (ADMIN or OWNER PARTNER)
// ======================================================

const deleteExperience = async (req, res) => {
  try {
    const existingExperience = await Experience.findById(req.params.id);

    if (!existingExperience) {
      return res.status(404).json({
        message: "Experience not found",
      });
    }

    // RBAC: Verify ownership
    if (req.auth.role === "PARTNER") {
      if (
        !existingExperience.partner ||
        !existingExperience.partner.equals(req.partner._id)
      ) {
        return res.status(403).json({
          message: "Forbidden: You can only deactivate your own experience",
        });
      }
    } else if (req.auth.role !== "ADMIN") {
      return res.status(403).json({
        message: "Forbidden: insufficient permissions",
      });
    }

    const experience = await Experience.findByIdAndUpdate(
      req.params.id,
      {
        isActive: false,
      },
      {
        new: true,
      }
    );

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