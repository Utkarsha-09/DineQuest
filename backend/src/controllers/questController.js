const Quest = require("../models/Quest");
const Experience = require("../models/Experience");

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

    const quest = await Quest.create({
      title,
      description,
      experience,
      xpReward,
      badgeName,
      difficulty,
      questType,
      startDate,
      endDate,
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

module.exports = {
  createQuest,
  getQuests,
  getQuestById,
};