const Experience = require("../models/Experience");
const Partner = require("../models/Partner");
const BookableActivity = require("../models/BookableActivity");

// ======================================================
// CREATE EXPERIENCE (ADMIN or PARTNER)
// ======================================================

const createExperience = async (req, res, next) => {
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
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An experience with this QR code already exists",
      });
    }

    next(error);
  }
};

// ======================================================
// GET ALL EXPERIENCES (PUBLIC, PAGINATED)
// ======================================================

const getExperiences = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    const now = new Date();
    const filter = {
      isActive: true,
      $or: [
        { expiresAt: null },
        { expiresAt: { $exists: false } },
        { expiresAt: { $gt: now } },
      ],
    };
    if (req.query.city) {
      filter.city = req.query.city;
    }
    if (req.query.category) {
      filter.category = req.query.category;
    }

    const total = await Experience.countDocuments(filter);
    const experiences = await Experience.find(filter)
      .populate(
        "partner",
        "businessName ownerName email phone category city isVerified isActive"
      )
      .sort({
        createdAt: -1,
      })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      count: experiences.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      experiences,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// GET EXPERIENCE BY ID (PUBLIC)
// ======================================================

const getExperienceById = async (req, res, next) => {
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

    const now = new Date();
    if (
      experience.isTemporary &&
      experience.expiresAt &&
      new Date(experience.expiresAt) <= now
    ) {
      return res.status(404).json({
        message: "Experience has expired",
      });
    }

    res.status(200).json({
      experience,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// UPDATE EXPERIENCE (ADMIN or OWNER PARTNER)
// ======================================================

const updateExperience = async (req, res, next) => {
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
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An experience with this QR code already exists",
      });
    }

    next(error);
  }
};

// ======================================================
// DELETE / DEACTIVATE EXPERIENCE (ADMIN or OWNER PARTNER)
// ======================================================

const deleteExperience = async (req, res, next) => {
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
    next(error);
  }
};

// ======================================================
// GET BOOKABLE ACTIVITIES FOR AN EXPERIENCE (PUBLIC)
// GET /api/experiences/:id/activities
// ======================================================
const getExperienceActivities = async (req, res, next) => {
  try {
    const experienceId = req.params.id;

    const experience = await Experience.findById(experienceId);
    if (!experience || !experience.isActive) {
      return res.status(404).json({
        message: "Experience not found or inactive",
      });
    }

    const activities = await BookableActivity.find({
      experience: experienceId,
      isActive: true,
    })
      .sort({ createdAt: -1 })
      .populate("associatedQuest", "title xpReward");

    return res.json({
      success: true,
      experience: {
        _id: experience._id,
        name: experience.name,
        category: experience.category,
        address: experience.address,
        city: experience.city,
        hasBookableActivities: experience.hasBookableActivities,
        bookingNotice: experience.bookingNotice,
      },
      activities,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createExperience,
  getExperiences,
  getExperienceById,
  getExperienceActivities,
  updateExperience,
  deleteExperience,
};