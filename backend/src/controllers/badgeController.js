const Badge = require("../models/Badge");

// ======================================================
// CREATE BADGE (ADMIN ONLY)
// ======================================================

const createBadge = async (req, res) => {
  try {
    const {
      name,
      description,
      icon,
      requirementType,
      requirementValue,
      xpReward,
    } = req.body;

    if (
      !name ||
      !description ||
      !requirementType ||
      !requirementValue
    ) {
      return res.status(400).json({
        message:
          "Name, description, requirementType and requirementValue are required",
      });
    }

    const existingBadge = await Badge.findOne({ name });

    if (existingBadge) {
      return res.status(409).json({
        message: "Badge already exists",
      });
    }

    const badge = await Badge.create({
      name: name.trim(),
      description: description.trim(),
      icon: icon ? icon.trim() : "🏅",
      requirementType,
      requirementValue: Number(requirementValue),
      xpReward: typeof xpReward === "number" ? xpReward : 50,
    });

    res.status(201).json({
      message: "Badge created successfully 🏅",
      badge,
    });
  } catch (error) {
    console.error("Create badge error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// GET ALL ACTIVE BADGES (PUBLIC)
// ======================================================

const getBadges = async (req, res) => {
  try {
    const badges = await Badge.find({
      isActive: true,
    }).sort({
      requirementValue: 1,
    });

    res.status(200).json({
      count: badges.length,
      badges,
    });
  } catch (error) {
    console.error("Get badges error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// UPDATE BADGE (ADMIN ONLY)
// ======================================================

const updateBadge = async (req, res) => {
  try {
    const existingBadge = await Badge.findById(req.params.id);

    if (!existingBadge) {
      return res.status(404).json({
        message: "Badge not found",
      });
    }

    const badge = await Badge.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      message: "Badge updated successfully 🏅",
      badge,
    });
  } catch (error) {
    console.error("Update badge error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// DELETE / DEACTIVATE BADGE (ADMIN ONLY)
// ======================================================

const deleteBadge = async (req, res) => {
  try {
    const existingBadge = await Badge.findById(req.params.id);

    if (!existingBadge) {
      return res.status(404).json({
        message: "Badge not found",
      });
    }

    const badge = await Badge.findByIdAndUpdate(
      req.params.id,
      {
        isActive: false,
      },
      {
        new: true,
      }
    );

    res.status(200).json({
      message: "Badge deactivated successfully",
      badge,
    });
  } catch (error) {
    console.error("Delete badge error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  createBadge,
  getBadges,
  updateBadge,
  deleteBadge,
};