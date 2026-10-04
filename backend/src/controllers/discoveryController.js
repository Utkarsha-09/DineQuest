const Experience = require("../models/Experience");
const Quest = require("../models/Quest");
const BookableActivity = require("../models/BookableActivity");
const QuestCompletion = require("../models/QuestCompletion");

/**
 * Returns a Set of completed quest IDs for the authenticated user, or empty Set for anonymous visitors.
 */
async function getCompletedQuestIdSet(req) {
  const userId = req.auth?.id || req.user?._id;
  if (!userId) return new Set();
  try {
    const ids = await QuestCompletion.distinct("quest", { user: userId });
    return new Set(ids.map((id) => id.toString()));
  } catch {
    return new Set();
  }
}

// ======================================================
// CANONICAL CATEGORY TAXONOMY & NORMALIZER
// ======================================================

const CANONICAL_CATEGORIES = [
  "FOOD",
  "CAFE",
  "OUTDOORS",
  "CULTURE",
  "SPORTS",
  "EVENTS",
];

const CATEGORY_MAP_TO_CANONICAL = {
  restaurant: "FOOD",
  food: "FOOD",
  dining: "FOOD",
  cafe: "CAFE",
  café: "CAFE",
  coffee: "CAFE",
  outdoors: "OUTDOORS",
  outdoor: "OUTDOORS",
  adventure: "OUTDOORS",
  nature: "OUTDOORS",
  culture: "CULTURE",
  heritage: "CULTURE",
  monument: "CULTURE",
  sports: "SPORTS",
  sport: "SPORTS",
  turf: "SPORTS",
  trampoline: "SPORTS",
  event: "EVENTS",
  events: "EVENTS",
  "pop-up": "EVENTS",
  popup: "EVENTS",
  special: "EVENTS",
};

const CANONICAL_TO_DB_CATEGORIES = {
  FOOD: ["Restaurant"],
  CAFE: ["Cafe"],
  OUTDOORS: ["Outdoors"],
  CULTURE: ["Culture"],
  SPORTS: ["Sports"],
  EVENTS: ["Event", "Pop-up"],
};

/**
 * Normalizes raw category string into canonical uppercase category enum.
 */
function normalizeCategory(raw) {
  if (!raw || typeof raw !== "string") return "OUTDOORS";
  const normalized = raw.trim().toLowerCase();
  return CATEGORY_MAP_TO_CANONICAL[normalized] || "OUTDOORS";
}

/**
 * Resolves database category values for a canonical category filter.
 */
function getDbCategoriesForCanonical(canonical) {
  if (!canonical || typeof canonical !== "string") return null;
  const upper = canonical.trim().toUpperCase();
  return CANONICAL_TO_DB_CATEGORIES[upper] || null;
}

// ======================================================
// HAVERSINE DISTANCE HELPER (IN KILOMETERS)
// ======================================================

function calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  if (
    typeof lat1 !== "number" ||
    typeof lon1 !== "number" ||
    typeof lat2 !== "number" ||
    typeof lon2 !== "number" ||
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2)
  ) {
    return null;
  }

  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistance(distanceKm) {
  if (distanceKm === null || distanceKm === undefined) return null;
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

// ======================================================
// CENTRALIZED PUBLIC DISCOVERY PROJECTION
// ======================================================

/**
 * Transforms an Experience / Quest record into a safe, public Discovery item.
 * Strictly guarantees sensitive fields (ownerName, email, phone, eventCodeHash,
 * tokenHash, pinHash, passwords, admin IDs) are NEVER exposed.
 */
function projectDiscoveryItem({ quest, experience, userCoords, bookableActivity, isCompleted = false }) {
  if (!experience) return null;

  const lat = typeof experience.latitude === "number" ? experience.latitude : null;
  const lng = typeof experience.longitude === "number" ? experience.longitude : null;

  let distanceKm = null;
  if (
    userCoords &&
    typeof userCoords.latitude === "number" &&
    typeof userCoords.longitude === "number" &&
    lat !== null &&
    lng !== null
  ) {
    distanceKm = calculateHaversineDistanceKm(
      userCoords.latitude,
      userCoords.longitude,
      lat,
      lng
    );
  }

  const category = normalizeCategory(experience.category);
  const isSponsored = Boolean(quest?.isSponsored || experience.isSponsored);
  const sponsorName = quest?.sponsorName || "";
  const isLocationQuest = quest?.verificationType === "LOCATION";
  const hasBookable = Boolean(experience.hasBookableActivities || quest?.bookingActivity || bookableActivity);

  // Content type for reels feed
  let contentType = "EXPERIENCE";
  if (isSponsored) {
    contentType = "EVENT";
  } else if (category === "CAFE") {
    contentType = "EXPERIENCE";
  } else if (category === "OUTDOORS" || isLocationQuest) {
    contentType = "OUTDOOR";
  } else if (hasBookable) {
    contentType = "PROMO";
  }

  // Type label badge
  let typeLabel = "FEATURED QUEST";
  if (isSponsored) {
    typeLabel = sponsorName ? `SPONSORED · ${sponsorName.toUpperCase()}` : "SPONSORED EVENT";
  } else if (isLocationQuest) {
    typeLabel = `GPS ADVENTURE · ${quest?.checkInRadiusMeters || 100}M RADIUS`;
  } else if (hasBookable) {
    typeLabel = "BOOKABLE VENUE";
  }

  // Action type & CTA
  let actionType = "START_QUEST";
  let ctaLabel = "START QUEST →";

  if (hasBookable && !quest) {
    actionType = "BOOK_ACTIVITY";
    ctaLabel = "BOOK AN ACTIVITY →";
  } else if (isLocationQuest) {
    actionType = "START_QUEST";
    ctaLabel = "START GPS QUEST →";
  } else if (hasBookable) {
    actionType = "START_QUEST";
    ctaLabel = "EXPLORE QUEST →";
  }

  // Safe venue handle
  const partnerObj = experience.partner && typeof experience.partner === "object" ? experience.partner : null;
  const venueHandle = partnerObj?.businessName
    ? partnerObj.businessName.toLowerCase().replace(/[^a-z0-9]/g, "")
    : "dinequest";

  const itemId = quest ? String(quest._id) : `exp-${String(experience._id)}`;

  return {
    id: itemId,
    type: quest ? "QUEST" : "EXPERIENCE",
    contentType,
    typeLabel,
    title: quest?.title || experience.name,
    description: quest?.description || experience.description || "",
    image: quest?.imageUrl || experience.imageUrl || "",
    category,
    venueName: experience.name,
    venueHandle,
    location: `${experience.address ? experience.address + ", " : ""}${experience.city || ""}`,
    address: experience.address || "",
    city: experience.city || "",
    coordinates: lat !== null && lng !== null ? { latitude: lat, longitude: lng } : null,
    distance: formatDistance(distanceKm),
    distanceKm: distanceKm !== null ? Number(distanceKm.toFixed(2)) : null,
    xpReward: typeof quest?.xpReward === "number" ? quest.xpReward : experience.xpReward || 100,
    badgeName: quest?.badgeName || experience.badgeName || "",
    difficulty: quest?.difficulty || "Easy",
    questType: quest?.questType || "Daily",
    isSponsored,
    sponsorName,
    isBookable: hasBookable,
    isCompleted: Boolean(isCompleted),
    bookingActivityId: quest?.bookingActivity
      ? String(quest.bookingActivity._id || quest.bookingActivity)
      : bookableActivity
      ? String(bookableActivity._id)
      : null,
    questId: quest ? String(quest._id) : null,
    experienceId: String(experience._id),
    verificationType: quest?.verificationType || (isLocationQuest ? "LOCATION" : "PARTNER_DYNAMIC"),
    checkInRadiusMeters: quest?.checkInRadiusMeters || 100,
    bookingNotice: experience.bookingNotice || "",
    pricing: bookableActivity?.pricing || null,
    startDate: quest?.startDate || null,
    endDate: quest?.endDate || null,
    expiresAt: experience.expiresAt || null,
    actionType,
    ctaLabel,
  };
}

// ======================================================
// CONTROLLER: GET /api/discovery/feed
// ======================================================

const getDiscoveryFeed = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const userCoords =
      req.query.lat && req.query.lng
        ? {
            latitude: parseFloat(req.query.lat),
            longitude: parseFloat(req.query.lng),
          }
        : null;

    const now = new Date();

    // 1. Build quest filter: active, unexpired
    const questFilter = {
      isActive: true,
      $or: [
        { endDate: null },
        { endDate: { $exists: false } },
        { endDate: { $gt: now } },
      ],
    };

    if (req.query.type === "SPONSORED") {
      questFilter.isSponsored = true;
    }

    // 2. Fetch quests populated with experience
    const quests = await Quest.find(questFilter)
      .populate({
        path: "experience",
        match: {
          isActive: true,
          $or: [
            { expiresAt: null },
            { expiresAt: { $exists: false } },
            { expiresAt: { $gt: now } },
          ],
        },
        populate: {
          path: "partner",
          select: "businessName category city isActive",
        },
      })
      .populate("bookingActivity", "title pricing slotDurationMinutes isActive")
      .sort({ createdAt: -1 });

    // Filter out quests whose experience is null (due to match condition or missing)
    let validQuests = quests.filter((q) => Boolean(q.experience));

    // Category filter if requested
    if (req.query.category && req.query.category.toUpperCase() !== "ALL") {
      const canonicalReq = req.query.category.toUpperCase();
      validQuests = validQuests.filter((q) => {
        return normalizeCategory(q.experience.category) === canonicalReq;
      });
    }

    // City filter if requested
    if (req.query.city) {
      const cityFilter = req.query.city.trim().toLowerCase();
      validQuests = validQuests.filter(
        (q) => q.experience.city && q.experience.city.toLowerCase() === cityFilter
      );
    }

    // Also fetch standalone bookable experiences if "ALL" or "BOOKABLE" is requested
    let standaloneItems = [];
    if (!req.query.type || req.query.type === "ALL" || req.query.type === "BOOKABLE") {
      const expFilter = {
        isActive: true,
        hasBookableActivities: true,
        $or: [
          { expiresAt: null },
          { expiresAt: { $exists: false } },
          { expiresAt: { $gt: now } },
        ],
      };

      if (req.query.city) {
        expFilter.city = new RegExp(req.query.city.trim(), "i");
      }

      if (req.query.category && req.query.category.toUpperCase() !== "ALL") {
        const dbCats = getDbCategoriesForCanonical(req.query.category);
        if (dbCats) {
          expFilter.category = { $in: dbCats };
        }
      }

      const standaloneExperiences = await Experience.find(expFilter)
        .populate("partner", "businessName category city isActive")
        .sort({ createdAt: -1 })
        .limit(20);

      // Find experiences not already covered in validQuests
      const coveredExpIds = new Set(validQuests.map((q) => String(q.experience._id)));
      for (const exp of standaloneExperiences) {
        if (!coveredExpIds.has(String(exp._id))) {
          const act = await BookableActivity.findOne({
            experience: exp._id,
            isActive: true,
          }).select("title pricing slotDurationMinutes");

          standaloneItems.push({
            quest: null,
            experience: exp,
            bookableActivity: act,
          });
        }
      }
    }

    const completedQuestIdSet = await getCompletedQuestIdSet(req);

    // 3. Project all candidate items
    const projectedQuests = validQuests.map((q) =>
      projectDiscoveryItem({
        quest: q,
        experience: q.experience,
        userCoords,
        bookableActivity: q.bookingActivity,
        isCompleted: completedQuestIdSet.has(q._id.toString()),
      })
    );

    const projectedStandalone = standaloneItems.map((s) =>
      projectDiscoveryItem({
        quest: null,
        experience: s.experience,
        userCoords,
        bookableActivity: s.bookableActivity,
        isCompleted: false,
      })
    );

    const allProjected = [...projectedQuests, ...projectedStandalone];

    // 4. Deterministic Prioritization Strategy:
    // Priority Tier 1: Active Sponsored Drops
    // Priority Tier 2: Weekend / High XP Quests (XP >= 150)
    // Priority Tier 3: Bookable Venues
    // Priority Tier 4: Other Quests / Experiences
    allProjected.sort((a, b) => {
      const getPriority = (item) => {
        if (item.isSponsored) return 100;
        if (item.xpReward >= 150) return 80;
        if (item.isBookable) return 60;
        return 40;
      };

      const diff = getPriority(b) - getPriority(a);
      if (diff !== 0) return diff;

      // If userCoords provided, sub-sort by proximity
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }

      return 0;
    });

    const total = allProjected.length;
    const paginatedItems = allProjected.slice(skip, skip + limit);

    return res.status(200).json({
      success: true,
      count: paginatedItems.length,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      hasMore: skip + limit < total,
      items: paginatedItems,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// CONTROLLER: GET /api/discovery/map
// ======================================================

const getDiscoveryMap = async (req, res, next) => {
  try {
    const hasLat = req.query.lat !== undefined && req.query.lat !== "";
    const hasLng = req.query.lng !== undefined && req.query.lng !== "";

    let userCoords = null;
    let radiusMeters = 15000; // Default 15km

    if (hasLat || hasLng) {
      if (!hasLat || !hasLng) {
        return res.status(400).json({
          message: "Both latitude and longitude must be provided for location discovery.",
        });
      }

      const lat = parseFloat(req.query.lat);
      const lng = parseFloat(req.query.lng);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        return res.status(400).json({
          message: "Invalid latitude or longitude coordinates.",
        });
      }

      userCoords = { latitude: lat, longitude: lng };

      if (req.query.radius) {
        const rawRadius = parseFloat(req.query.radius);
        if (Number.isFinite(rawRadius)) {
          // Clamp radius between 500m and 50,000m (50km)
          radiusMeters = Math.max(500, Math.min(50000, rawRadius));
        }
      }
    }

    const now = new Date();

    // 1. Build base Experience filter
    const expFilter = {
      isActive: true,
      $or: [
        { expiresAt: null },
        { expiresAt: { $exists: false } },
        { expiresAt: { $gt: now } },
      ],
    };

    // Category filter
    if (req.query.category && req.query.category.toUpperCase() !== "ALL") {
      const dbCats = getDbCategoriesForCanonical(req.query.category);
      if (dbCats) {
        expFilter.category = { $in: dbCats };
      }
    }

    // City filter
    if (req.query.city) {
      expFilter.city = new RegExp(req.query.city.trim(), "i");
    }

    // 2. Geospatial constraint if real coordinates provided
    if (userCoords) {
      expFilter.location = {
        $nearSphere: {
          $geometry: {
            type: "Point",
            coordinates: [userCoords.longitude, userCoords.latitude],
          },
          $maxDistance: radiusMeters,
        },
      };
    }

    const experiences = await Experience.find(expFilter)
      .populate("partner", "businessName category city isActive")
      .limit(60);

    const expIds = experiences.map((e) => e._id);

    // 3. Find active quests associated with these experiences
    const quests = await Quest.find({
      experience: { $in: expIds },
      isActive: true,
      $or: [
        { endDate: null },
        { endDate: { $exists: false } },
        { endDate: { $gt: now } },
      ],
    }).populate("bookingActivity", "title pricing slotDurationMinutes isActive");

    // Group quests by experience ID
    const questMap = new Map();
    for (const q of quests) {
      const eid = String(q.experience);
      if (!questMap.has(eid)) {
        questMap.set(eid, []);
      }
      questMap.get(eid).push(q);
    }

    const completedQuestIdSet = await getCompletedQuestIdSet(req);

    // 4. Map into discovery items
    const items = [];
    for (const exp of experiences) {
      const eid = String(exp._id);
      const expQuests = questMap.get(eid) || [];

      if (expQuests.length > 0) {
        for (const q of expQuests) {
          items.push(
            projectDiscoveryItem({
              quest: q,
              experience: exp,
              userCoords,
              bookableActivity: q.bookingActivity,
              isCompleted: completedQuestIdSet.has(q._id.toString()),
            })
          );
        }
      } else {
        // Standalone experience on map
        items.push(
          projectDiscoveryItem({
            quest: null,
            experience: exp,
            userCoords,
            bookableActivity: null,
            isCompleted: false,
          })
        );
      }
    }

    // Sort by proximity if coordinates provided
    if (userCoords) {
      items.sort((a, b) => {
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      });
    }

    return res.status(200).json({
      success: true,
      count: items.length,
      hasCoordinates: Boolean(userCoords),
      center: userCoords || null,
      radiusMeters: userCoords ? radiusMeters : null,
      items,
    });
  } catch (error) {
    next(error);
  }
};

// ======================================================
// CONTROLLER: GET /api/discovery/search
// ======================================================

const searchDiscovery = async (req, res, next) => {
  try {
    const rawQuery = (req.query.q || req.query.query || "").trim();
    const category = req.query.category ? req.query.category.trim().toUpperCase() : null;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const userCoords =
      req.query.lat && req.query.lng
        ? {
            latitude: parseFloat(req.query.lat),
            longitude: parseFloat(req.query.lng),
          }
        : null;

    const now = new Date();

    // Text search filter
    const searchRegex = rawQuery ? new RegExp(rawQuery, "i") : null;

    let matchingExpIds = [];
    let matchedExp = [];

    if (searchRegex) {
      const expFilter = {
        isActive: true,
        $or: [
          { name: searchRegex },
          { description: searchRegex },
          { address: searchRegex },
          { city: searchRegex },
        ],
        $and: [
          {
            $or: [
              { expiresAt: null },
              { expiresAt: { $exists: false } },
              { expiresAt: { $gt: now } },
            ],
          },
        ],
      };

      matchedExp = await Experience.find(expFilter)
        .populate("partner", "businessName category city isActive")
        .limit(30);

      matchingExpIds = matchedExp.map((e) => e._id);
    }

    const questFilter = {
      isActive: true,
      $or: [
        { endDate: null },
        { endDate: { $exists: false } },
        { endDate: { $gt: now } },
      ],
    };

    if (searchRegex) {
      questFilter.$and = [
        {
          $or: [
            { title: searchRegex },
            { description: searchRegex },
            { badgeName: searchRegex },
            { sponsorName: searchRegex },
            { experience: { $in: matchingExpIds } },
          ],
        },
      ];
    }

    const quests = await Quest.find(questFilter)
      .populate({
        path: "experience",
        match: {
          isActive: true,
          $or: [
            { expiresAt: null },
            { expiresAt: { $exists: false } },
            { expiresAt: { $gt: now } },
          ],
        },
        populate: {
          path: "partner",
          select: "businessName category city isActive",
        },
      })
      .populate("bookingActivity", "title pricing slotDurationMinutes isActive")
      .sort({ createdAt: -1 });

    let validQuests = quests.filter((q) => Boolean(q.experience));

    // Also include standalone experiences not covered by quests
    let directExperiences = [];
    if (searchRegex && matchedExp.length > 0) {
      const coveredExpIds = new Set(validQuests.map((q) => String(q.experience._id)));
      directExperiences = matchedExp.filter((e) => !coveredExpIds.has(String(e._id)));
    }

    // Apply category filter if specified
    if (category && category !== "ALL") {
      validQuests = validQuests.filter(
        (q) => normalizeCategory(q.experience.category) === category
      );
      directExperiences = directExperiences.filter(
        (e) => normalizeCategory(e.category) === category
      );
    }

    const completedQuestIdSet = await getCompletedQuestIdSet(req);

    const questItems = validQuests.map((q) =>
      projectDiscoveryItem({
        quest: q,
        experience: q.experience,
        userCoords,
        bookableActivity: q.bookingActivity,
        isCompleted: completedQuestIdSet.has(q._id.toString()),
      })
    );

    const expItems = directExperiences.map((e) =>
      projectDiscoveryItem({
        quest: null,
        experience: e,
        userCoords,
        bookableActivity: null,
        isCompleted: false,
      })
    );

    const allItems = [...questItems, ...expItems];

    // Proximity sorting if coordinates provided
    if (userCoords) {
      allItems.sort((a, b) => {
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      });
    }

    const total = allItems.length;
    const paginated = allItems.slice(skip, skip + limit);

    return res.status(200).json({
      success: true,
      query: rawQuery,
      category: category || "ALL",
      count: paginated.length,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      items: paginated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  CANONICAL_CATEGORIES,
  normalizeCategory,
  getDbCategoriesForCanonical,
  calculateHaversineDistanceKm,
  projectDiscoveryItem,
  getDiscoveryFeed,
  getDiscoveryMap,
  searchDiscovery,
};
