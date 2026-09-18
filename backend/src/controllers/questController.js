const Quest = require("../models/Quest");
const Experience = require("../models/Experience");

// ======================================================
// CREATE QUEST (ADMIN or OWNER PARTNER)
// ======================================================

const createQuest = async (req, res) => {
  try {
    const {
      title,
      description,
      experience,
      xpReward,
      badgeName,
      difficulty,
      questType,
      startDate,
      endDate,
    } = req.body;

    if (!title || !description || !experience) {
      return res.status(400).json({
        message: "Title, description and experience are required",
      });
    }

    const existingExperience = await Experience.findById(experience);

    if (!existingExperience) {
      return res.status(404).json({
        message: "Experience not found",
      });
    }

    // RBAC: Verify venue ownership if caller is a Partner
    if (req.auth.role === "PARTNER") {
      if (
        !existingExperience.partner ||
        !existingExperience.partner.equals(req.partner._id)
      ) {
        return res.status(403).json({
          message:
            "Forbidden: You can only create quests for your own experiences",
        });
      }
    } else if (req.auth.role !== "ADMIN") {
      return res.status(403).json({
        message: "Forbidden: insufficient permissions",
      });
    }

    const quest = await Quest.create({
      title: title.trim(),
      description: description.trim(),
      experience,
      xpReward: typeof xpReward === "number" ? xpReward : 100,
      badgeName: badgeName ? badgeName.trim() : "",
      difficulty: difficulty || "Easy",
      questType: questType || "Daily",
      startDate: startDate || Date.now(),
      endDate: endDate || null,
    });

    const populatedQuest = await Quest.findById(quest._id).populate(
      "experience"
    );

    res.status(201).json({
      message: "Quest created successfully 🎯",
      quest: populatedQuest,
    });
  } catch (error) {
    console.error("Create quest error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// GET ALL ACTIVE QUESTS (PUBLIC)
// ======================================================

const getQuests = async (req, res) => {
  try {
    const quests = await Quest.find({
      isActive: true,
    })
      .populate("experience")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: quests.length,
      quests,
    });
  } catch (error) {
    console.error("Get quests error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// GET QUEST BY ID (PUBLIC)
// ======================================================

const getQuestById = async (req, res) => {
  try {
    const quest = await Quest.findOne({
      _id: req.params.id,
      isActive: true,
    }).populate("experience");

    if (!quest) {
      return res.status(404).json({
        message: "Quest not found",
      });
    }

    res.status(200).json({
      quest,
    });
  } catch (error) {
    console.error("Get quest error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// UPDATE QUEST (ADMIN or OWNER PARTNER)
// ======================================================

const updateQuest = async (req, res) => {
  try {
    const existingQuest = await Quest.findById(req.params.id).populate(
      "experience"
    );

    if (!existingQuest) {
      return res.status(404).json({
        message: "Quest not found",
      });
    }

    // RBAC: Verify venue ownership
    if (req.auth.role === "PARTNER") {
      if (
        !existingQuest.experience ||
        !existingQuest.experience.partner ||
        !existingQuest.experience.partner.equals(req.partner._id)
      ) {
        return res.status(403).json({
          message:
            "Forbidden: You can only update quests for your own experiences",
        });
      }

      // If partner is trying to reassign to another experience, verify ownership of that experience too
      if (
        req.body.experience &&
        req.body.experience !== existingQuest.experience._id.toString()
      ) {
        const targetExperience = await Experience.findById(
          req.body.experience
        );
        if (
          !targetExperience ||
          !targetExperience.partner ||
          !targetExperience.partner.equals(req.partner._id)
        ) {
          return res.status(403).json({
            message:
              "Forbidden: Cannot assign quest to an experience you do not own",
          });
        }
      }
    } else if (req.auth.role !== "ADMIN") {
      return res.status(403).json({
        message: "Forbidden: insufficient permissions",
      });
    }

    const updatedQuest = await Quest.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    ).populate("experience");

    res.status(200).json({
      message: "Quest updated successfully 🎯",
      quest: updatedQuest,
    });
  } catch (error) {
    console.error("Update quest error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// ======================================================
// DELETE / DEACTIVATE QUEST (ADMIN or OWNER PARTNER)
// ======================================================

const deleteQuest = async (req, res) => {
  try {
    const existingQuest = await Quest.findById(req.params.id).populate(
      "experience"
    );

    if (!existingQuest) {
      return res.status(404).json({
        message: "Quest not found",
      });
    }

    // RBAC: Verify venue ownership
    if (req.auth.role === "PARTNER") {
      if (
        !existingQuest.experience ||
        !existingQuest.experience.partner ||
        !existingQuest.experience.partner.equals(req.partner._id)
      ) {
        return res.status(403).json({
          message:
            "Forbidden: You can only deactivate quests for your own experiences",
        });
      }
    } else if (req.auth.role !== "ADMIN") {
      return res.status(403).json({
        message: "Forbidden: insufficient permissions",
      });
    }

    const deactivatedQuest = await Quest.findByIdAndUpdate(
      req.params.id,
      {
        isActive: false,
      },
      {
        new: true,
      }
    );

    res.status(200).json({
      message: "Quest deactivated successfully",
      quest: deactivatedQuest,
    });
  } catch (error) {
    console.error("Delete quest error:", error);

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  createQuest,
  getQuests,
  getQuestById,
  updateQuest,
  deleteQuest,
};