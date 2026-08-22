const Badge = require("../models/Badge");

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
      name,
      description,
      icon,
      requirementType,
      requirementValue,
      xpReward,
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

module.exports = {
  createBadge,
  getBadges,
};