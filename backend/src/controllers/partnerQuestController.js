const mongoose = require("mongoose");
const Quest = require("../models/Quest");
const Experience = require("../models/Experience");
const BookableActivity = require("../models/BookableActivity");
const QuestSession = require("../models/QuestSession");

// Deterministic XP award by difficulty tier
const XP_BY_DIFFICULTY = {
  Easy: 100,
  Medium: 150,
  Hard: 200,
};

const ALLOWED_DIFFICULTIES = ["Easy", "Medium", "Hard"];
const ALLOWED_QUEST_TYPES = ["Daily", "Weekend", "Special"];

/**
 * Helper: Verify partner account is active and approved
 */
const verifyPartnerAccountActive = (partner) => {
  if (!partner) {
    const error = new Error("Partner authentication required");
    error.statusCode = 401;
    throw error;
  }
  if (partner.status !== "APPROVED" || !partner.isActive) {
    const error = new Error("Partner account must be approved and active to manage quests");
    error.statusCode = 403;
    throw error;
  }
};

/**
 * 1. GET /api/partners/venue
 * Returns the authenticated partner's owned venue (Experience) and configured bookable activities
 */
const getPartnerVenue = async (req, res, next) => {
  try {
    verifyPartnerAccountActive(req.partner);

    const partnerId = req.partner._id;

    const experiences = await Experience.find({
      partner: partnerId,
      isActive: true,
    }).sort({ createdAt: -1 });

    const activities = await BookableActivity.find({
      partner: partnerId,
      isActive: true,
    }).select("_id title category pricingType price durationMinutes");

    const primaryVenue = experiences[0] || null;

    return res.status(200).json({
      success: true,
      venue: primaryVenue,
      experiences,
      activities,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    next(error);
  }
};

/**
 * 2. GET /api/partners/quests
 * Returns all quests owned by the authenticated partner (both Live and Drafts)
 */
const getPartnerQuests = async (req, res, next) => {
  try {
    verifyPartnerAccountActive(req.partner);

    const partnerId = req.partner._id;

    // Resolve all partner experiences
    const partnerExperiences = await Experience.find({ partner: partnerId }).select("_id");
    const expIds = partnerExperiences.map((e) => e._id);

    // Backward-compatible query: matches direct partner field OR linked experience
    const quests = await Quest.find({
      $or: [{ partner: partnerId }, { experience: { $in: expIds } }],
    })
      .populate("experience", "name category address city")
      .populate("bookingActivity", "title category pricingType price")
      .sort({ createdAt: -1 });

    // Aggregate active participant sessions for each quest
    const questIds = quests.map((q) => q._id);
    const activeSessions = await QuestSession.find({
      quest: { $in: questIds },
      status: "ACTIVE",
    }).select("quest");

    const activeCounts = {};
    activeSessions.forEach((s) => {
      const qId = s.quest.toString();
      activeCounts[qId] = (activeCounts[qId] || 0) + 1;
    });

    const questsWithMetrics = quests.map((q) => {
      const obj = q.toObject();
      obj.activeExplorers = activeCounts[q._id.toString()] || 0;
      return obj;
    });

    return res.status(200).json({
      success: true,
      count: questsWithMetrics.length,
      quests: questsWithMetrics,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    next(error);
  }
};

/**
 * 3. POST /api/partners/quests
 * Creates a new quest for the partner's verified venue
 */
const createPartnerQuest = async (req, res, next) => {
  try {
    verifyPartnerAccountActive(req.partner);

    const partnerId = req.partner._id;
    const {
      title,
      description,
      difficulty = "Easy",
      questType = "Daily",
      badgeName,
      imageUrl,
      bookingActivity,
      experienceId,
      startDate,
      endDate,
      publish,
      isActive,
    } = req.body;

    // --- Validation Rules ---
    if (!title || typeof title !== "string" || title.trim().length < 3) {
      return res.status(400).json({
        message: "Title is required and must be at least 3 characters long",
      });
    }

    if (title.trim().length > 80) {
      return res.status(400).json({
        message: "Title cannot exceed 80 characters",
      });
    }

    if (!description || typeof description !== "string" || description.trim().length < 10) {
      return res.status(400).json({
        message: "Description is required and must be at least 10 characters long",
      });
    }

    if (description.trim().length > 500) {
      return res.status(400).json({
        message: "Description cannot exceed 500 characters",
      });
    }

    if (!ALLOWED_DIFFICULTIES.includes(difficulty)) {
      return res.status(400).json({
        message: `Invalid difficulty. Allowed values: ${ALLOWED_DIFFICULTIES.join(", ")}`,
      });
    }

    if (questType === "Sponsored") {
      return res.status(400).json({
        message: "Partners cannot create Sponsored quests. Sponsored quests are administrative campaigns only.",
      });
    }

    if (!ALLOWED_QUEST_TYPES.includes(questType)) {
      return res.status(400).json({
        message: `Invalid questType. Allowed values: ${ALLOWED_QUEST_TYPES.join(", ")}`,
      });
    }

    // Resolve & Validate target Experience
    let targetExperience = null;
    if (experienceId) {
      if (!mongoose.Types.ObjectId.isValid(experienceId)) {
        return res.status(400).json({ message: "Invalid experienceId format" });
      }
      targetExperience = await Experience.findById(experienceId);
      if (!targetExperience || !targetExperience.partner || !targetExperience.partner.equals(partnerId)) {
        return res.status(403).json({
          message: "Forbidden: You can only create quests for your own verified venue",
        });
      }
      if (!targetExperience.isActive) {
        return res.status(400).json({ message: "Target venue experience is inactive" });
      }
    } else {
      targetExperience = await Experience.findOne({
        partner: partnerId,
        isActive: true,
      });
      if (!targetExperience) {
        return res.status(400).json({
          message: "No active venue found for this partner account. Please contact support.",
        });
      }
    }

    // Resolve & Validate optional BookableActivity
    let resolvedActivityId = null;
    if (bookingActivity) {
      if (!mongoose.Types.ObjectId.isValid(bookingActivity)) {
        return res.status(400).json({ message: "Invalid bookingActivity format" });
      }
      const activity = await BookableActivity.findById(bookingActivity);
      if (!activity || !activity.partner || !activity.partner.equals(partnerId)) {
        return res.status(403).json({
          message: "Forbidden: Booking activity does not belong to your venue",
        });
      }
      if (!activity.isActive) {
        return res.status(400).json({ message: "Booking activity is inactive" });
      }
      resolvedActivityId = activity._id;
    }

    // Date validations
    const parsedStartDate = startDate ? new Date(startDate) : new Date();
    if (isNaN(parsedStartDate.getTime())) {
      return res.status(400).json({ message: "Invalid startDate format" });
    }

    let parsedEndDate = null;
    if (endDate) {
      parsedEndDate = new Date(endDate);
      if (isNaN(parsedEndDate.getTime())) {
        return res.status(400).json({ message: "Invalid endDate format" });
      }
      if (parsedEndDate <= parsedStartDate) {
        return res.status(400).json({
          message: "End date must be strictly after start date",
        });
      }
    }

    // Determine publish status (isActive = true is live, false is draft)
    const isLive = publish !== undefined ? Boolean(publish) : (isActive !== undefined ? Boolean(isActive) : true);

    // Calculate deterministic XP reward strictly from difficulty tier
    const xpReward = XP_BY_DIFFICULTY[difficulty] || 100;

    // Create the quest with strict server-side control
    const quest = await Quest.create({
      title: title.trim(),
      description: description.trim(),
      experience: targetExperience._id,
      partner: partnerId,
      xpReward,
      badgeName: badgeName ? String(badgeName).trim() : "",
      imageUrl: imageUrl ? String(imageUrl).trim() : "",
      difficulty,
      questType,
      isSponsored: false,
      sponsorName: "",
      verificationType: "PARTNER_DYNAMIC",
      eventCodeHash: null,
      createdByAdmin: null,
      bookingActivity: resolvedActivityId,
      isActive: isLive,
      startDate: parsedStartDate,
      endDate: parsedEndDate,
    });

    const populated = await Quest.findById(quest._id)
      .populate("experience", "name category address city")
      .populate("bookingActivity", "title category pricingType price");

    return res.status(201).json({
      success: true,
      message: isLive ? "Quest created and published successfully 🎯" : "Quest saved as draft 📝",
      quest: populated,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    next(error);
  }
};

/**
 * 4. PUT /api/partners/quests/:id
 * Updates an existing partner-owned quest with strict sanitization
 */
const updatePartnerQuest = async (req, res, next) => {
  try {
    verifyPartnerAccountActive(req.partner);

    const partnerId = req.partner._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid quest ID format" });
    }

    const quest = await Quest.findById(id).populate("experience");
    if (!quest) {
      return res.status(404).json({ message: "Quest not found" });
    }

    // Verify ownership
    const isOwner =
      (quest.partner && quest.partner.equals(partnerId)) ||
      (quest.experience && quest.experience.partner && quest.experience.partner.equals(partnerId));

    if (!isOwner) {
      return res.status(403).json({
        message: "Forbidden: You are not authorized to update this quest",
      });
    }

    const {
      title,
      description,
      difficulty,
      questType,
      badgeName,
      imageUrl,
      bookingActivity,
      startDate,
      endDate,
      isActive,
    } = req.body;

    // Field-by-field updates with validation
    if (title !== undefined) {
      if (typeof title !== "string" || title.trim().length < 3) {
        return res.status(400).json({ message: "Title must be at least 3 characters long" });
      }
      if (title.trim().length > 80) {
        return res.status(400).json({ message: "Title cannot exceed 80 characters" });
      }
      quest.title = title.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || description.trim().length < 10) {
        return res.status(400).json({ message: "Description must be at least 10 characters long" });
      }
      if (description.trim().length > 500) {
        return res.status(400).json({ message: "Description cannot exceed 500 characters" });
      }
      quest.description = description.trim();
    }

    if (difficulty !== undefined) {
      if (!ALLOWED_DIFFICULTIES.includes(difficulty)) {
        return res.status(400).json({
          message: `Invalid difficulty. Allowed values: ${ALLOWED_DIFFICULTIES.join(", ")}`,
        });
      }
      quest.difficulty = difficulty;
      // Re-synchronize deterministic XP reward
      quest.xpReward = XP_BY_DIFFICULTY[difficulty] || 100;
    }

    if (questType !== undefined) {
      if (questType === "Sponsored") {
        return res.status(400).json({
          message: "Partners cannot convert quests into Sponsored campaigns",
        });
      }
      if (!ALLOWED_QUEST_TYPES.includes(questType)) {
        return res.status(400).json({
          message: `Invalid questType. Allowed values: ${ALLOWED_QUEST_TYPES.join(", ")}`,
        });
      }
      quest.questType = questType;
    }

    if (badgeName !== undefined) {
      quest.badgeName = String(badgeName).trim();
    }

    if (imageUrl !== undefined) {
      quest.imageUrl = String(imageUrl).trim();
    }

    if (bookingActivity !== undefined) {
      if (bookingActivity === null || bookingActivity === "") {
        quest.bookingActivity = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(bookingActivity)) {
          return res.status(400).json({ message: "Invalid bookingActivity format" });
        }
        const activity = await BookableActivity.findById(bookingActivity);
        if (!activity || !activity.partner || !activity.partner.equals(partnerId)) {
          return res.status(403).json({
            message: "Forbidden: Booking activity does not belong to your venue",
          });
        }
        quest.bookingActivity = activity._id;
      }
    }

    if (startDate !== undefined) {
      const sDate = new Date(startDate);
      if (isNaN(sDate.getTime())) {
        return res.status(400).json({ message: "Invalid startDate format" });
      }
      quest.startDate = sDate;
    }

    if (endDate !== undefined) {
      if (endDate === null || endDate === "") {
        quest.endDate = null;
      } else {
        const eDate = new Date(endDate);
        if (isNaN(eDate.getTime())) {
          return res.status(400).json({ message: "Invalid endDate format" });
        }
        if (eDate <= quest.startDate) {
          return res.status(400).json({
            message: "End date must be strictly after start date",
          });
        }
        quest.endDate = eDate;
      }
    }

    if (isActive !== undefined) {
      quest.isActive = Boolean(isActive);
    }

    // Always enforce server control over sensitive economy & campaign fields
    quest.partner = partnerId;
    quest.isSponsored = false;
    quest.sponsorName = "";
    quest.verificationType = "PARTNER_DYNAMIC";
    quest.eventCodeHash = null;
    quest.createdByAdmin = null;

    await quest.save();

    const populated = await Quest.findById(quest._id)
      .populate("experience", "name category address city")
      .populate("bookingActivity", "title category pricingType price");

    return res.status(200).json({
      success: true,
      message: "Quest updated successfully 🎯",
      quest: populated,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    next(error);
  }
};

/**
 * 5. PATCH /api/partners/quests/:id/status
 * Toggles or sets quest active/live state (publish vs pause/draft)
 */
const toggleQuestStatus = async (req, res, next) => {
  try {
    verifyPartnerAccountActive(req.partner);

    const partnerId = req.partner._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid quest ID format" });
    }

    const quest = await Quest.findById(id).populate("experience");
    if (!quest) {
      return res.status(404).json({ message: "Quest not found" });
    }

    // Verify ownership
    const isOwner =
      (quest.partner && quest.partner.equals(partnerId)) ||
      (quest.experience && quest.experience.partner && quest.experience.partner.equals(partnerId));

    if (!isOwner) {
      return res.status(403).json({
        message: "Forbidden: You are not authorized to update this quest",
      });
    }

    // Toggle if not explicitly specified
    if (req.body && req.body.isActive !== undefined) {
      quest.isActive = Boolean(req.body.isActive);
    } else {
      quest.isActive = !quest.isActive;
    }

    await quest.save();

    return res.status(200).json({
      success: true,
      message: quest.isActive ? "Quest published live 🚀" : "Quest paused / saved as draft ⏸️",
      quest: {
        id: quest._id,
        title: quest.title,
        isActive: quest.isActive,
      },
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    next(error);
  }
};

module.exports = {
  getPartnerVenue,
  getPartnerQuests,
  createPartnerQuest,
  updatePartnerQuest,
  toggleQuestStatus,
};
