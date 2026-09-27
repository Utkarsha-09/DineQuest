const crypto = require("crypto");
const mongoose = require("mongoose");
const Quest = require("../models/Quest");
const Experience = require("../models/Experience");
const Partner = require("../models/Partner");
const AuditLog = require("../models/AuditLog");

// Helper to calculate computed status for a sponsored event
const computeEventStatus = (quest) => {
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
// 1. GET ALL SPONSORED EVENTS (ADMIN, FILTERABLE, PAGINATED)
// ======================================================
const getSponsoredEvents = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    const baseFilter = {
      $or: [{ isSponsored: true }, { questType: "Sponsored" }],
    };

    if (req.query.search) {
      const searchRegex = new RegExp(
        req.query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      baseFilter.$and = [
        {
          $or: [
            { title: searchRegex },
            { sponsorName: searchRegex },
            { description: searchRegex },
          ],
        },
      ];
    }

    // Fetch matching quests
    const total = await Quest.countDocuments(baseFilter);
    const quests = await Quest.find(baseFilter)
      .populate({
        path: "experience",
        populate: {
          path: "partner",
          select: "businessName ownerName email phone category city status isActive",
        },
      })
      .populate("createdByAdmin", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Compute status and collect stats
    const now = new Date();
    let liveCount = 0;
    let scheduledCount = 0;
    let expiredCount = 0;
    let pausedCount = 0;
    let totalSponsoredXp = 0;

    const allSponsored = await Quest.find(baseFilter).select(
      "isActive startDate endDate xpReward"
    );

    allSponsored.forEach((q) => {
      const status = computeEventStatus(q);
      if (status === "LIVE") liveCount++;
      else if (status === "SCHEDULED") scheduledCount++;
      else if (status === "EXPIRED") expiredCount++;
      else if (status === "PAUSED") pausedCount++;
      totalSponsoredXp += q.xpReward || 0;
    });

    // Format response items with computed status
    let formattedQuests = quests.map((q) => {
      const computedStatus = computeEventStatus(q);
      const isStandalone = !q.partner && q.experience?.isTemporary;
      return {
        _id: q._id,
        id: q._id,
        title: q.title,
        description: q.description,
        sponsorName: q.sponsorName,
        imageUrl: q.imageUrl,
        difficulty: q.difficulty,
        questType: q.questType,
        isSponsored: q.isSponsored,
        verificationType: q.verificationType,
        checkInRadiusMeters: q.checkInRadiusMeters,
        hasEventCodeConfigured: q.verificationType === "EVENT_CODE",
        xpReward: q.xpReward,
        badgeName: q.badgeName,
        startDate: q.startDate,
        endDate: q.endDate,
        isActive: q.isActive,
        computedStatus,
        hostingType: isStandalone ? "STANDALONE" : "PARTNER_HOSTED",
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
              partner: q.experience.partner
                ? {
                    id: q.experience.partner._id,
                    businessName: q.experience.partner.businessName,
                    city: q.experience.partner.city,
                  }
                : null,
            }
          : null,
        createdByAdmin: q.createdByAdmin
          ? {
              id: q.createdByAdmin._id,
              name: q.createdByAdmin.name,
              email: q.createdByAdmin.email,
            }
          : null,
        createdAt: q.createdAt,
        updatedAt: q.updatedAt,
      };
    });

    // Apply client status filter if provided
    if (req.query.status && req.query.status !== "ALL") {
      const targetStatus = req.query.status.toUpperCase();
      formattedQuests = formattedQuests.filter(
        (q) => q.computedStatus === targetStatus
      );
    }

    res.status(200).json({
      success: true,
      count: formattedQuests.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      stats: {
        total: allSponsored.length,
        live: liveCount,
        scheduled: scheduledCount,
        expired: expiredCount,
        paused: pausedCount,
        totalXp: totalSponsoredXp,
      },
      events: formattedQuests,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 2. GET SINGLE SPONSORED EVENT BY ID (ADMIN)
// ======================================================
const getSponsoredEvent = async (req, res, next) => {
  try {
    const quest = await Quest.findOne({
      _id: req.params.id,
      $or: [{ isSponsored: true }, { questType: "Sponsored" }],
    })
      .populate({
        path: "experience",
        populate: {
          path: "partner",
          select: "businessName ownerName email phone category city status isActive",
        },
      })
      .populate("createdByAdmin", "name email role");

    if (!quest) {
      return res.status(404).json({
        success: false,
        message: "Sponsored event not found",
      });
    }

    const computedStatus = computeEventStatus(quest);
    const isStandalone = !quest.partner && quest.experience?.isTemporary;

    // Fetch recent audit logs for this event
    const auditLogs = await AuditLog.find({
      targetType: "SPONSORED_EVENT",
      targetId: quest._id,
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    res.status(200).json({
      success: true,
      event: {
        _id: quest._id,
        id: quest._id,
        title: quest.title,
        description: quest.description,
        sponsorName: quest.sponsorName,
        imageUrl: quest.imageUrl,
        difficulty: quest.difficulty,
        questType: quest.questType,
        isSponsored: quest.isSponsored,
        verificationType: quest.verificationType,
        checkInRadiusMeters: quest.checkInRadiusMeters,
        hasEventCodeConfigured: quest.verificationType === "EVENT_CODE",
        xpReward: quest.xpReward,
        badgeName: quest.badgeName,
        startDate: quest.startDate,
        endDate: quest.endDate,
        isActive: quest.isActive,
        computedStatus,
        hostingType: isStandalone ? "STANDALONE" : "PARTNER_HOSTED",
        experience: quest.experience,
        createdByAdmin: quest.createdByAdmin,
        auditLogs: auditLogs.map((log) => ({
          id: log._id,
          action: log.action,
          adminEmail: log.adminEmail,
          timestamp: log.timestamp,
          reason: log.reason,
          metadata: log.metadata,
        })),
        createdAt: quest.createdAt,
        updatedAt: quest.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 3. CREATE SPONSORED EVENT (ADMIN ONLY)
// ======================================================
const createSponsoredEvent = async (req, res, next) => {
  try {
    const adminUser = req.user;
    const {
      title,
      description,
      sponsorName,
      imageUrl,
      category,
      hostingType: rawHostingType,
      hostingMode: rawHostingMode,
      experienceId, // required if PARTNER_HOSTED
      address, // required if STANDALONE
      city, // required if STANDALONE
      latitude, // required if STANDALONE
      longitude, // required if STANDALONE
      startDate,
      endDate,
      xpReward,
      difficulty,
      badgeName,
      verificationType, // "PARTNER_DYNAMIC" | "LOCATION" | "EVENT_CODE"
      checkInRadiusMeters,
      eventCode: rawEventCode,
      eventPasscode: rawEventPasscode,
      publish,
    } = req.body;

    const hostingType = rawHostingType || rawHostingMode || "STANDALONE";
    const eventCode = rawEventCode || rawEventPasscode || "";

    // 1. Validate required fields
    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title is required (3-100 characters)",
      });
    }
    if (title.trim().length < 3 || title.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Title must be between 3 and 100 characters",
      });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: "Description is required (10-1000 characters)",
      });
    }
    if (description.trim().length < 10 || description.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Description must be between 10 and 1000 characters",
      });
    }

    if (!sponsorName || !sponsorName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Sponsor name is required",
      });
    }

    // 2. Validate dates
    const parsedStart = startDate ? new Date(startDate) : new Date();
    let parsedEnd = null;
    if (endDate) {
      parsedEnd = new Date(endDate);
      if (isNaN(parsedEnd.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid end date format",
        });
      }
      if (parsedEnd <= parsedStart) {
        return res.status(400).json({
          success: false,
          message: "End date must be chronologically after start date",
        });
      }
    }

    // 3. Resolve Experience and Hosting Type
    let targetExperienceId = null;
    let boundPartnerId = null;
    let createdTemporaryExperience = null;

    if (hostingType === "PARTNER_HOSTED") {
      if (!experienceId) {
        return res.status(400).json({
          success: false,
          message: "Partner venue (experienceId) is required for partner-hosted events",
        });
      }

      const existingExp = await Experience.findById(experienceId).populate("partner");
      if (!existingExp) {
        return res.status(404).json({
          success: false,
          message: "Partner venue not found",
        });
      }

      if (!existingExp.partner) {
        return res.status(400).json({
          success: false,
          message: "The selected venue has no associated partner. Use Standalone mode.",
        });
      }

      if (
        existingExp.partner.status !== "APPROVED" ||
        !existingExp.partner.isActive
      ) {
        return res.status(400).json({
          success: false,
          message: "Selected partner is not approved or is inactive",
        });
      }

      targetExperienceId = existingExp._id;
      boundPartnerId = existingExp.partner._id;
    } else {
      // STANDALONE / POP-UP MODE
      if (!address || !city || latitude === undefined || longitude === undefined) {
        return res.status(400).json({
          success: false,
          message:
            "Address, city, latitude, and longitude are required for standalone events",
        });
      }

      const numLat = Number(latitude);
      const numLng = Number(longitude);
      if (isNaN(numLat) || numLat < -90 || numLat > 90) {
        return res.status(400).json({
          success: false,
          message: "Latitude must be a valid number between -90 and 90",
        });
      }
      if (isNaN(numLng) || numLng < -180 || numLng > 180) {
        return res.status(400).json({
          success: false,
          message: "Longitude must be a valid number between -180 and 180",
        });
      }

      const validCategories = [
        "Restaurant",
        "Cafe",
        "Event",
        "Outdoors",
        "Sports",
        "Culture",
        "Pop-up",
      ];
      const selectedCategory = validCategories.includes(category)
        ? category
        : "Event";

      createdTemporaryExperience = await Experience.create({
        name: `${title.trim()} (${sponsorName.trim()} Event)`,
        partner: null,
        category: selectedCategory,
        description: description.trim(),
        address: address.trim(),
        city: city.trim(),
        latitude: numLat,
        longitude: numLng,
        location: {
          type: "Point",
          coordinates: [numLng, numLat],
        },
        imageUrl: imageUrl ? imageUrl.trim() : "",
        isSponsored: true,
        isTemporary: true,
        expiresAt: parsedEnd,
        isActive: publish !== false,
      });

      targetExperienceId = createdTemporaryExperience._id;
      boundPartnerId = null;
    }

    // 4. Resolve Verification Type & Security Hashing
    const resolvedVerificationType = [
      "PARTNER_DYNAMIC",
      "LOCATION",
      "EVENT_CODE",
    ].includes(verificationType)
      ? verificationType
      : hostingType === "PARTNER_HOSTED"
      ? "PARTNER_DYNAMIC"
      : "LOCATION";

    let eventCodeHash = null;
    let plaintextCodeForOneTimeReturn = null;

    if (resolvedVerificationType === "EVENT_CODE") {
      let codeToUse = (eventCode || "").trim().toUpperCase();
      if (!codeToUse) {
        // Auto-generate strong alphanumeric 8-char code
        codeToUse = crypto.randomBytes(4).toString("hex").toUpperCase();
      } else if (codeToUse.length < 4 || codeToUse.length > 30) {
        return res.status(400).json({
          success: false,
          message: "Event passcode must be between 4 and 30 characters",
        });
      }

      eventCodeHash = crypto
        .createHash("sha256")
        .update(codeToUse)
        .digest("hex");
      plaintextCodeForOneTimeReturn = codeToUse;
    }

    const radius =
      typeof checkInRadiusMeters === "number" && checkInRadiusMeters >= 10
        ? Math.min(1000, checkInRadiusMeters)
        : 100;

    const reward =
      typeof xpReward === "number" && xpReward > 0
        ? Math.min(1000, xpReward)
        : 200;

    const validDiffs = ["Easy", "Medium", "Hard"];
    const resolvedDiff = validDiffs.includes(difficulty) ? difficulty : "Medium";

    // 5. Create the Sponsored Quest
    const quest = await Quest.create({
      title: title.trim(),
      description: description.trim(),
      experience: targetExperienceId,
      partner: boundPartnerId,
      xpReward: reward,
      difficulty: resolvedDiff,
      questType: "Sponsored",
      isSponsored: true,
      sponsorName: sponsorName.trim(),
      verificationType: resolvedVerificationType,
      checkInRadiusMeters: radius,
      eventCodeHash,
      createdByAdmin: adminUser._id,
      imageUrl: imageUrl ? imageUrl.trim() : "",
      badgeName: badgeName ? badgeName.trim() : "",
      startDate: parsedStart,
      endDate: parsedEnd,
      isActive: publish !== false,
    });

    // 6. Record AuditLog (NEVER store passcodes/secrets in audit logs)
    await AuditLog.create({
      adminId: adminUser._id,
      adminEmail: adminUser.email,
      targetType: "SPONSORED_EVENT",
      targetId: quest._id,
      targetTitle: quest.title,
      action: "SPONSORED_CREATE",
      reason: `Created sponsored event '${quest.title}' sponsored by '${quest.sponsorName}'`,
      metadata: {
        sponsorName: quest.sponsorName,
        hostingMode: hostingType === "PARTNER_HOSTED" ? "PARTNER_HOSTED" : "STANDALONE",
        hostingType: hostingType === "PARTNER_HOSTED" ? "PARTNER_HOSTED" : "STANDALONE",
        verificationType: resolvedVerificationType,
        xpReward: reward,
        startDate: parsedStart,
        endDate: parsedEnd,
        isPublished: quest.isActive,
      },
      ip: req.ip || "",
    });

    const populatedQuest = await Quest.findById(quest._id)
      .populate("experience")
      .populate("createdByAdmin", "name email");

    const responsePayload = {
      success: true,
      message: `Sponsored event '${quest.title}' created successfully 🎯`,
      quest: populatedQuest,
      experience: createdTemporaryExperience || populatedQuest.experience,
      event: {
        id: populatedQuest._id,
        title: populatedQuest.title,
        description: populatedQuest.description,
        sponsorName: populatedQuest.sponsorName,
        verificationType: populatedQuest.verificationType,
        xpReward: populatedQuest.xpReward,
        startDate: populatedQuest.startDate,
        endDate: populatedQuest.endDate,
        isActive: populatedQuest.isActive,
        experience: populatedQuest.experience,
      },
    };

    // Return the plaintext code ONLY in this one-time create response
    if (plaintextCodeForOneTimeReturn) {
      responsePayload.oneTimePasscodeNotice =
        "SECURITY NOTICE: This passcode will NEVER be shown again or accessible via GET. Please record it securely now.";
      responsePayload.eventPasscode = plaintextCodeForOneTimeReturn;
    }

    res.status(201).json(responsePayload);
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 4. UPDATE SPONSORED EVENT (ADMIN ONLY)
// ======================================================
const updateSponsoredEvent = async (req, res, next) => {
  try {
    const adminUser = req.user;
    const quest = await Quest.findOne({
      _id: req.params.id,
      $or: [{ isSponsored: true }, { questType: "Sponsored" }],
    }).populate("experience");

    if (!quest) {
      return res.status(404).json({
        success: false,
        message: "Sponsored event not found",
      });
    }

    const {
      title,
      description,
      sponsorName,
      imageUrl,
      startDate,
      endDate,
      xpReward,
      difficulty,
      badgeName,
      verificationType,
      checkInRadiusMeters,
      newEventCode: rawNewEventCode, // rotate passcode
      eventPasscode: rawEventPasscode,
      newEventPasscode: rawNewEventPasscode,
      latitude,
      longitude,
      address,
      city,
    } = req.body;

    const newEventCode =
      rawNewEventCode ||
      rawEventPasscode ||
      rawNewEventPasscode ||
      req.body.eventCode ||
      null;

    const modifiedFields = [];

    if (title && title.trim()) {
      quest.title = title.trim();
      modifiedFields.push("title");
    }
    if (description && description.trim()) {
      quest.description = description.trim();
      modifiedFields.push("description");
    }
    if (sponsorName && sponsorName.trim()) {
      quest.sponsorName = sponsorName.trim();
      modifiedFields.push("sponsorName");
    }
    if (imageUrl !== undefined) {
      quest.imageUrl = imageUrl ? imageUrl.trim() : "";
      modifiedFields.push("imageUrl");
    }
    if (badgeName !== undefined) {
      quest.badgeName = badgeName ? badgeName.trim() : "";
      modifiedFields.push("badgeName");
    }
    if (typeof xpReward === "number" && xpReward > 0) {
      quest.xpReward = Math.min(1000, xpReward);
      modifiedFields.push("xpReward");
    }
    if (["Easy", "Medium", "Hard"].includes(difficulty)) {
      quest.difficulty = difficulty;
      modifiedFields.push("difficulty");
    }
    if (startDate) {
      quest.startDate = new Date(startDate);
      modifiedFields.push("startDate");
    }
    if (endDate !== undefined) {
      quest.endDate = endDate ? new Date(endDate) : null;
      modifiedFields.push("endDate");
    }

    if (["PARTNER_DYNAMIC", "LOCATION", "EVENT_CODE"].includes(verificationType)) {
      quest.verificationType = verificationType;
      modifiedFields.push("verificationType");
    }
    if (typeof checkInRadiusMeters === "number" && checkInRadiusMeters >= 10) {
      quest.checkInRadiusMeters = Math.min(1000, checkInRadiusMeters);
      modifiedFields.push("checkInRadiusMeters");
    }

    let rotatedPasscodeOneTime = null;
    if (newEventCode) {
      const codeToUse = newEventCode.trim().toUpperCase();
      if (codeToUse.length < 4 || codeToUse.length > 30) {
        return res.status(400).json({
          success: false,
          message: "New event passcode must be between 4 and 30 characters",
        });
      }
      quest.eventCodeHash = crypto
        .createHash("sha256")
        .update(codeToUse)
        .digest("hex");
      rotatedPasscodeOneTime = codeToUse;
      modifiedFields.push("eventCodeHash");
    }

    await quest.save();

    // If standalone Experience, synchronize dates and coordinates
    if (quest.experience && quest.experience.isTemporary) {
      const expUpdates = {};
      if (quest.endDate) expUpdates.expiresAt = quest.endDate;
      if (address) expUpdates.address = address.trim();
      if (city) expUpdates.city = city.trim();
      if (latitude !== undefined && longitude !== undefined) {
        expUpdates.latitude = Number(latitude);
        expUpdates.longitude = Number(longitude);
        expUpdates.location = {
          type: "Point",
          coordinates: [Number(longitude), Number(latitude)],
        };
      }
      if (Object.keys(expUpdates).length > 0) {
        await Experience.findByIdAndUpdate(quest.experience._id, expUpdates);
      }
    }

    // Record AuditLog
    await AuditLog.create({
      adminId: adminUser._id,
      adminEmail: adminUser.email,
      targetType: "SPONSORED_EVENT",
      targetId: quest._id,
      targetTitle: quest.title,
      action: "SPONSORED_UPDATE",
      reason: `Updated sponsored event '${quest.title}'`,
      metadata: {
        modifiedFields,
        passcodeRotated: Boolean(rotatedPasscodeOneTime),
      },
      ip: req.ip || "",
    });

    const populated = await Quest.findById(quest._id).populate("experience");

    const response = {
      success: true,
      message: `Sponsored event '${quest.title}' updated successfully 🎯`,
      quest: populated,
      event: populated,
    };

    if (rotatedPasscodeOneTime) {
      response.oneTimePasscodeNotice =
        "SECURITY NOTICE: This rotated passcode will NEVER be shown again or accessible via GET. Please record it securely now.";
      response.rotatedEventPasscode = rotatedPasscodeOneTime;
      response.eventPasscode = rotatedPasscodeOneTime;
    }

    res.status(200).json(response);
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 5. TOGGLE SPONSORED EVENT STATUS (PUBLISH / PAUSE)
// ======================================================
const toggleSponsoredEventStatus = async (req, res, next) => {
  try {
    const adminUser = req.user;
    const quest = await Quest.findOne({
      _id: req.params.id,
      $or: [{ isSponsored: true }, { questType: "Sponsored" }],
    }).populate("experience");

    if (!quest) {
      return res.status(404).json({
        success: false,
        message: "Sponsored event not found",
      });
    }

    const newStatus =
      req.body.isActive !== undefined ? Boolean(req.body.isActive) : !quest.isActive;

    quest.isActive = newStatus;
    await quest.save();

    // If standalone Experience, mirror status
    if (quest.experience && quest.experience.isTemporary) {
      await Experience.findByIdAndUpdate(quest.experience._id, {
        isActive: newStatus,
      });
    }

    const action = newStatus ? "SPONSORED_PUBLISH" : "SPONSORED_PAUSE";

    await AuditLog.create({
      adminId: adminUser._id,
      adminEmail: adminUser.email,
      targetType: "SPONSORED_EVENT",
      targetId: quest._id,
      targetTitle: quest.title,
      action,
      reason: `${newStatus ? "Published" : "Paused"} sponsored event '${quest.title}'`,
      metadata: {
        newStatus,
        sponsorName: quest.sponsorName,
      },
      ip: req.ip || "",
    });

    res.status(200).json({
      success: true,
      message: `Sponsored event is now ${newStatus ? "published live 🚀" : "paused ⏸️"}`,
      quest: quest,
      event: {
        id: quest._id,
        title: quest.title,
        isActive: quest.isActive,
        computedStatus: computeEventStatus(quest),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 6. DELETE / DEACTIVATE SPONSORED EVENT (ADMIN ONLY)
// ======================================================
const deleteSponsoredEvent = async (req, res, next) => {
  try {
    const adminUser = req.user;
    const quest = await Quest.findOne({
      _id: req.params.id,
      $or: [{ isSponsored: true }, { questType: "Sponsored" }],
    }).populate("experience");

    if (!quest) {
      return res.status(404).json({
        success: false,
        message: "Sponsored event not found",
      });
    }

    // Soft delete: deactivate quest and any temporary standalone experience
    quest.isActive = false;
    await quest.save();

    if (quest.experience && quest.experience.isTemporary) {
      await Experience.findByIdAndUpdate(quest.experience._id, {
        isActive: false,
      });
    }

    await AuditLog.create({
      adminId: adminUser._id,
      adminEmail: adminUser.email,
      targetType: "SPONSORED_EVENT",
      targetId: quest._id,
      targetTitle: quest.title,
      action: "SPONSORED_DELETE",
      reason: `Deactivated/deleted sponsored event '${quest.title}'`,
      metadata: {
        sponsorName: quest.sponsorName,
      },
      ip: req.ip || "",
    });

    res.status(200).json({
      success: true,
      message: "Sponsored event deactivated successfully",
      quest: quest,
      event: {
        id: quest._id,
        isActive: false,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// 7. BACKGROUND EXPIRY SWEEPER HELPER
// ======================================================
const sweepExpiredSponsoredEvents = async (req, res, next) => {
  try {
    const now = new Date();

    // Find active sponsored quests that have expired
    const expiredQuests = await Quest.find({
      isSponsored: true,
      isActive: true,
      endDate: { $ne: null, $lte: now },
    });

    for (const q of expiredQuests) {
      q.isActive = false;
      await q.save();

      // Deactivate associated temporary experience if standalone
      await Experience.findOneAndUpdate(
        {
          _id: q.experience,
          isTemporary: true,
          isActive: true,
        },
        { isActive: false }
      );

      // Record system expiration audit
      await AuditLog.create({
        adminId: q.createdByAdmin || new mongoose.Types.ObjectId(),
        adminEmail: "system@dinequest.internal",
        targetType: "SPONSORED_EVENT",
        targetId: q._id,
        targetTitle: q.title,
        action: "SPONSORED_EXPIRE",
        reason: `Auto-expired sponsored event '${q.title}' (endDate: ${q.endDate.toISOString()})`,
        metadata: {
          endDate: q.endDate,
          sponsorName: q.sponsorName,
        },
      });
    }

    // Also sweep any temporary experiences with expiresAt <= now
    await Experience.updateMany(
      {
        isTemporary: true,
        isActive: true,
        expiresAt: { $ne: null, $lte: now },
      },
      { isActive: false }
    );

    if (res && typeof res.status === "function") {
      return res.status(200).json({ success: true, sweptCount: expiredQuests.length });
    }

    return expiredQuests.length;
  } catch (err) {
    console.error("Error in sweepExpiredSponsoredEvents:", err);
    if (res && typeof res.status === "function") {
      return res.status(500).json({ success: false, error: err.message });
    }
    return 0;
  }
};

module.exports = {
  getSponsoredEvents,
  getSponsoredEvent,
  createSponsoredEvent,
  updateSponsoredEvent,
  toggleSponsoredEventStatus,
  deleteSponsoredEvent,
  sweepExpiredSponsoredEvents,
};
