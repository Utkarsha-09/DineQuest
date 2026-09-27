const mongoose = require("mongoose");
const Quest = require("../models/Quest");
const Experience = require("../models/Experience");
const AuditLog = require("../models/AuditLog");

// Helper to compute live status for an outdoor/platform quest
const computeQuestStatus = (quest) => {
  const now = new Date();
  if (!quest.isActive) {
    return "PAUSED";
  }
  if (quest.endDate && new Date(quest.endDate) <= now) {
    return "EXPIRED";
  }
  if (quest.startDate && new Date(quest.startDate) > now) {
    return "SCHEDULED";
  }
  return "LIVE";
};

// ======================================================
// 1. CREATE OUTDOOR / PLATFORM QUEST (ADMIN ONLY)
// ======================================================
const createOutdoorQuest = async (req, res, next) => {
  try {
    if (req.partner && !req.user) {
      return res.status(403).json({ message: "Forbidden: Admin access required" });
    }
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin access required" });
    }
    const adminId = req.user._id;
    const {
      title,
      description,
      category,
      address,
      city,
      latitude,
      longitude,
      checkInRadiusMeters,
      xpReward,
      difficulty,
      badgeName,
      imageUrl,
      startDate,
      endDate,
      isTemporary,
      expiresAt,
      publish = true,
    } = req.body;

    // Required fields
    if (!title || !description || !address || !city) {
      return res.status(400).json({
        message: "title, description, address, and city are required",
      });
    }

    if (title.trim().length < 3) {
      return res.status(400).json({ message: "Title must be at least 3 characters" });
    }
    if (description.trim().length < 10) {
      return res.status(400).json({ message: "Description must be at least 10 characters" });
    }

    // Category validation
    const validCategories = ["Outdoors", "Culture", "Sports"];
    const targetCategory = category || "Outdoors";
    if (!validCategories.includes(targetCategory)) {
      return res.status(400).json({
        message: `Invalid category. Must be one of: ${validCategories.join(", ")}`,
      });
    }

    // Coordinate validation
    const numLat = Number(latitude);
    const numLng = Number(longitude);
    if (
      latitude == null ||
      longitude == null ||
      !Number.isFinite(numLat) ||
      !Number.isFinite(numLng) ||
      numLat < -90 ||
      numLat > 90 ||
      numLng < -180 ||
      numLng > 180
    ) {
      return res.status(400).json({
        message: "Invalid coordinates. Latitude must be between -90 and 90, longitude between -180 and 180",
      });
    }

    // Radius clamping (10m to 2000m)
    const rawRadius = checkInRadiusMeters != null ? Number(checkInRadiusMeters) : 100;
    const radius = Math.max(10, Math.min(2000, Number.isFinite(rawRadius) ? rawRadius : 100));

    // XP Reward validation
    const xp = Number(xpReward) || 150;
    if (xp < 10 || xp > 1000) {
      return res.status(400).json({
        message: "xpReward must be between 10 and 1000 XP",
      });
    }

    // Date validation
    const parsedStart = startDate ? new Date(startDate) : new Date();
    let parsedEnd = endDate ? new Date(endDate) : null;
    if (parsedEnd && parsedEnd <= parsedStart) {
      return res.status(400).json({
        message: "endDate must be strictly after startDate",
      });
    }

    const isTemp = Boolean(isTemporary || parsedEnd);
    const finalExpiresAt = parsedEnd || (expiresAt ? new Date(expiresAt) : null);

    // Create Standalone Experience (partner = null)
    const experience = await Experience.create({
      name: title.trim(),
      partner: null,
      category: targetCategory,
      description: description.trim(),
      address: address.trim(),
      city: city.trim(),
      latitude: numLat,
      longitude: numLng,
      imageUrl: imageUrl?.trim() || "",
      xpReward: xp,
      badgeName: badgeName?.trim() || "",
      isActive: publish !== false,
      isSponsored: false,
      isTemporary: isTemp,
      expiresAt: finalExpiresAt,
    });

    // Create Quest
    const quest = await Quest.create({
      title: title.trim(),
      description: description.trim(),
      experience: experience._id,
      xpReward: xp,
      badgeName: badgeName?.trim() || "",
      imageUrl: imageUrl?.trim() || "",
      difficulty: difficulty || "Medium",
      questType: "Special",
      isSponsored: false,
      sponsorName: "",
      verificationType: "LOCATION",
      eventCodeHash: null,
      checkInRadiusMeters: radius,
      createdByAdmin: adminId,
      partner: null,
      isActive: publish !== false,
      startDate: parsedStart,
      endDate: parsedEnd,
    });

    // Audit Log
    await AuditLog.create({
      adminId,
      adminEmail: req.user?.email || "admin@dinequest.internal",
      action: "OUTDOOR_QUEST_CREATE",
      targetType: "QUEST",
      targetId: quest._id,
      targetTitle: quest.title,
      reason: `Admin created outdoor GPS quest: ${quest.title}`,
      metadata: {
        questId: quest._id,
        experienceId: experience._id,
        title: quest.title,
        category: targetCategory,
        city: city.trim(),
        latitude: numLat,
        longitude: numLng,
        checkInRadiusMeters: radius,
        xpReward: xp,
      },
    });

    const populatedQuest = await Quest.findById(quest._id).populate("experience");

    return res.status(201).json({
      success: true,
      message: "Outdoor quest created successfully 🏔️",
      quest: populatedQuest,
      experience,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 2. GET ALL ADMIN QUESTS (PLATFORM & OUTDOOR, FILTERABLE)
// ======================================================
const getAdminQuests = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    // Platform quests have partner: null
    const baseFilter = {
      partner: null,
      isSponsored: { $ne: true },
    };

    if (req.query.search) {
      const searchRegex = new RegExp(
        req.query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      baseFilter.$or = [
        { title: searchRegex },
        { description: searchRegex },
      ];
    }

    if (req.query.verificationType) {
      baseFilter.verificationType = req.query.verificationType;
    }

    const total = await Quest.countDocuments(baseFilter);
    const quests = await Quest.find(baseFilter)
      .populate("experience")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const now = new Date();
    const mapped = quests.map((q) => {
      const computedStatus = computeQuestStatus(q);
      return {
        _id: q._id,
        id: q._id,
        title: q.title,
        description: q.description,
        difficulty: q.difficulty,
        xpReward: q.xpReward,
        badgeName: q.badgeName,
        imageUrl: q.imageUrl,
        verificationType: q.verificationType,
        checkInRadiusMeters: q.checkInRadiusMeters,
        isActive: q.isActive,
        startDate: q.startDate,
        endDate: q.endDate,
        computedStatus,
        experience: q.experience
          ? {
              id: q.experience._id,
              name: q.experience.name,
              category: q.experience.category,
              address: q.experience.address,
              city: q.experience.city,
              latitude: q.experience.latitude,
              longitude: q.experience.longitude,
              isTemporary: q.experience.isTemporary,
              expiresAt: q.experience.expiresAt,
            }
          : null,
        createdAt: q.createdAt,
      };
    });

    // Optional status filter
    const statusFilter = req.query.status;
    const filtered = statusFilter && statusFilter !== "ALL"
      ? mapped.filter((item) => item.computedStatus === statusFilter)
      : mapped;

    return res.status(200).json({
      success: true,
      total,
      page,
      limit,
      quests: filtered,
      stats: {
        total,
        live: mapped.filter((i) => i.computedStatus === "LIVE").length,
        scheduled: mapped.filter((i) => i.computedStatus === "SCHEDULED").length,
        paused: mapped.filter((i) => i.computedStatus === "PAUSED").length,
        expired: mapped.filter((i) => i.computedStatus === "EXPIRED").length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 3. GET SINGLE ADMIN QUEST DETAIL
// ======================================================
const getAdminQuestById = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { id } = req.params;
    const quest = await Quest.findById(id).populate("experience");
    if (!quest) {
      return res.status(404).json({ message: "Quest not found" });
    }

    const auditLogs = await AuditLog.find({ targetId: quest._id })
      .populate("adminId", "name email")
      .sort({ createdAt: -1 })
      .limit(20);

    return res.status(200).json({
      success: true,
      quest: {
        _id: quest._id,
        id: quest._id,
        title: quest.title,
        description: quest.description,
        difficulty: quest.difficulty,
        xpReward: quest.xpReward,
        badgeName: quest.badgeName,
        imageUrl: quest.imageUrl,
        verificationType: quest.verificationType,
        checkInRadiusMeters: quest.checkInRadiusMeters,
        isActive: quest.isActive,
        startDate: quest.startDate,
        endDate: quest.endDate,
        computedStatus: computeQuestStatus(quest),
        partner: quest.partner,
        experience: quest.experience,
        createdAt: quest.createdAt,
        updatedAt: quest.updatedAt,
      },
      auditLogs: auditLogs.map((log) => ({
        id: log._id,
        action: log.action,
        reason: log.reason,
        timestamp: log.createdAt,
        adminEmail: log.adminEmail || log.adminId?.email || "system",
      })),
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 4. UPDATE ADMIN QUEST
// ======================================================
const updateAdminQuest = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { id } = req.params;
    const adminId = req.user._id;
    const {
      title,
      description,
      category,
      address,
      city,
      latitude,
      longitude,
      checkInRadiusMeters,
      xpReward,
      difficulty,
      badgeName,
      imageUrl,
      startDate,
      endDate,
    } = req.body;

    const quest = await Quest.findById(id).populate("experience");
    if (!quest) {
      return res.status(404).json({ message: "Quest not found" });
    }

    // Protection: Cannot modify partner-owned quests through this admin endpoint
    if (quest.partner) {
      return res.status(403).json({
        message: "Forbidden: Cannot modify partner-owned quests through this endpoint",
      });
    }

    // Coordinate validation if provided
    if (latitude != null || longitude != null) {
      const numLat = Number(latitude);
      const numLng = Number(longitude);
      if (
        !Number.isFinite(numLat) ||
        !Number.isFinite(numLng) ||
        numLat < -90 ||
        numLat > 90 ||
        numLng < -180 ||
        numLng > 180
      ) {
        return res.status(400).json({
          message: "Invalid coordinates. Latitude must be between -90 and 90, longitude between -180 and 180",
        });
      }
      if (quest.experience) {
        quest.experience.latitude = numLat;
        quest.experience.longitude = numLng;
        quest.experience.location = {
          type: "Point",
          coordinates: [numLng, numLat],
        };
      }
    }

    // Radius clamping if provided (10m to 2000m)
    if (checkInRadiusMeters != null) {
      const rawRadius = Number(checkInRadiusMeters);
      quest.checkInRadiusMeters = Math.max(
        10,
        Math.min(2000, Number.isFinite(rawRadius) ? rawRadius : 100)
      );
    }

    // XP validation if provided
    if (xpReward != null) {
      const xp = Number(xpReward);
      if (xp < 10 || xp > 1000) {
        return res.status(400).json({
          message: "xpReward must be between 10 and 1000 XP",
        });
      }
      quest.xpReward = xp;
    }

    if (title) quest.title = title.trim();
    if (description) quest.description = description.trim();
    if (difficulty) quest.difficulty = difficulty;
    if (badgeName !== undefined) quest.badgeName = badgeName.trim();
    if (imageUrl !== undefined) quest.imageUrl = imageUrl.trim();
    if (startDate) quest.startDate = new Date(startDate);
    if (endDate !== undefined) quest.endDate = endDate ? new Date(endDate) : null;

    if (quest.experience) {
      if (title) quest.experience.name = title.trim();
      if (description) quest.experience.description = description.trim();
      if (category) quest.experience.category = category;
      if (address) quest.experience.address = address.trim();
      if (city) quest.experience.city = city.trim();
      if (imageUrl !== undefined) quest.experience.imageUrl = imageUrl.trim();
      if (endDate !== undefined) {
        quest.experience.expiresAt = endDate ? new Date(endDate) : null;
      }
      await quest.experience.save();
    }

    await quest.save();

    await AuditLog.create({
      adminId,
      adminEmail: req.user?.email || "admin@dinequest.internal",
      action: "OUTDOOR_QUEST_UPDATE",
      targetType: "QUEST",
      targetId: quest._id,
      targetTitle: quest.title,
      reason: `Admin updated outdoor quest: ${quest.title}`,
      metadata: { questId: quest._id, title: quest.title },
    });

    const updated = await Quest.findById(quest._id).populate("experience");
    return res.status(200).json({
      success: true,
      message: "Quest updated successfully",
      quest: updated,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 5. TOGGLE STATUS (PUBLISH / PAUSE)
// ======================================================
const toggleAdminQuestStatus = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { id } = req.params;
    const adminId = req.user._id;

    const quest = await Quest.findById(id).populate("experience");
    if (!quest) {
      return res.status(404).json({ message: "Quest not found" });
    }

    if (quest.partner) {
      return res.status(403).json({
        message: "Forbidden: Cannot modify partner-owned quests through this endpoint",
      });
    }

    const nextStatus = !quest.isActive;
    quest.isActive = nextStatus;
    await quest.save();

    if (quest.experience) {
      quest.experience.isActive = nextStatus;
      await quest.experience.save();
    }

    const action = nextStatus ? "OUTDOOR_QUEST_PUBLISH" : "OUTDOOR_QUEST_PAUSE";
    await AuditLog.create({
      adminId,
      adminEmail: req.user?.email || "admin@dinequest.internal",
      action,
      targetType: "QUEST",
      targetId: quest._id,
      targetTitle: quest.title,
      reason: `Admin set status to ${nextStatus ? "PUBLISHED" : "PAUSED"} for: ${quest.title}`,
      metadata: { questId: quest._id, isActive: nextStatus },
    });

    return res.status(200).json({
      success: true,
      message: `Quest is now ${nextStatus ? "published" : "paused"}`,
      isActive: nextStatus,
      quest,
      computedStatus: computeQuestStatus(quest),
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 6. SOFT DELETE ADMIN QUEST
// ======================================================
const deleteAdminQuest = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { id } = req.params;
    const adminId = req.user._id;

    const quest = await Quest.findById(id).populate("experience");
    if (!quest) {
      return res.status(404).json({ message: "Quest not found" });
    }

    if (quest.partner) {
      return res.status(403).json({
        message: "Forbidden: Cannot delete partner-owned quests through this endpoint",
      });
    }

    quest.isActive = false;
    await quest.save();

    if (quest.experience) {
      quest.experience.isActive = false;
      await quest.experience.save();
    }

    await AuditLog.create({
      adminId,
      adminEmail: req.user?.email || "admin@dinequest.internal",
      action: "OUTDOOR_QUEST_DELETE",
      targetType: "QUEST",
      targetId: quest._id,
      targetTitle: quest.title,
      reason: `Admin soft-deleted outdoor quest: ${quest.title}`,
      metadata: { questId: quest._id, title: quest.title },
    });

    return res.status(200).json({
      success: true,
      message: "Quest soft-deleted successfully",
      isActive: false,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOutdoorQuest,
  getAdminQuests,
  getAdminQuestById,
  updateAdminQuest,
  toggleAdminQuestStatus,
  deleteAdminQuest,
};
