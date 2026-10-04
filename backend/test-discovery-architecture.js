const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

// Models
const Partner = require("./src/models/Partner");
const Experience = require("./src/models/Experience");
const Quest = require("./src/models/Quest");
const BookableActivity = require("./src/models/BookableActivity");
const User = require("./src/models/User");

// Discovery Controller
const {
  CANONICAL_CATEGORIES,
  normalizeCategory,
  getDbCategoriesForCanonical,
  calculateHaversineDistanceKm,
  projectDiscoveryItem,
  getDiscoveryFeed,
  getDiscoveryMap,
  searchDiscovery,
} = require("./src/controllers/discoveryController");

// Helper to simulate Express controller invocation
const makeRequest = async (
  handler,
  { params = {}, query = {}, body = {}, user = null, partner = null } = {}
) => {
  return new Promise((resolve) => {
    let statusCode = 200;
    const req = {
      params,
      query,
      body,
      user,
      partner,
      auth: user
        ? { id: user._id, role: user.role, type: "USER" }
        : partner
        ? { id: partner._id, role: "PARTNER", type: "PARTNER" }
        : null,
      io: {
        to: () => ({
          emit: () => {},
        }),
      },
    };

    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        resolve({ status: statusCode, body: data });
      },
      send(data) {
        resolve({ status: statusCode, body: data });
      },
    };

    const next = (err) => {
      if (err) {
        if (err.statusCode) {
          resolve({ status: err.statusCode, body: { message: err.message } });
        } else {
          resolve({ status: 500, body: { message: err.message, error: err } });
        }
      } else {
        resolve({ status: statusCode, body: null });
      }
    };

    Promise.resolve(handler(req, res, next)).catch(next);
  });
};

async function runDiscoveryTests() {
  console.log("==========================================================");
  console.log("🧪 DINEQUEST STEP 4: UNIFIED DISCOVERY ARCHITECTURE TEST SUITE");
  console.log("==========================================================\n");

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("❌ MONGODB_URI not found in environment");
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  console.log(" Connected to MongoDB for test execution\n");

  let passed = 0;
  let failed = 0;

  const assert = (condition, message) => {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  };

  // Test Fixtures
  let partnerDoc = null;
  let partnerExp = null;
  let partnerQuest = null;
  let outdoorExp = null;
  let outdoorQuest = null;
  let sponsoredExp = null;
  let sponsoredQuest = null;
  let expiredSponsoredExp = null;
  let expiredSponsoredQuest = null;
  let inactiveQuest = null;
  let bookableExp = null;
  let bookableAct = null;

  try {
    console.log("📦 Setting up test fixtures for Unified Discovery...");

    // Clean previous test fixtures if any
    await Experience.deleteMany({ name: { $regex: /^\[TEST-DISC\]/ } });
    await Partner.deleteMany({ businessName: { $regex: /^\[TEST-DISC\]/ } });

    // 1. Partner
    partnerDoc = await Partner.create({
      businessName: "[TEST-DISC] Artisan Roasters",
      ownerName: "Sensitive Owner Name",
      email: "partner-private@test-discovery.com",
      phone: "+919876543210",
      password: "hashedpassword123",
      category: "Cafe",
      address: "12 Roastery Lane",
      city: "Aurangabad",
      latitude: 19.8762,
      longitude: 75.3433,
      isActive: true,
      isVerified: true,
      status: "APPROVED",
    });

    // 2. Partner Experience & Quest
    partnerExp = await Experience.create({
      name: "[TEST-DISC] Artisan Roasters Cafe",
      partner: partnerDoc._id,
      category: "Cafe",
      description: "Specialty pourover and single origin espresso bar",
      address: "12 Roastery Lane",
      city: "Aurangabad",
      latitude: 19.8762,
      longitude: 75.3433,
      isActive: true,
      xpReward: 120,
    });

    partnerQuest = await Quest.create({
      title: "[TEST-DISC] Master of Pourover",
      description: "Taste the single origin roast and verify visit",
      experience: partnerExp._id,
      partner: partnerDoc._id,
      xpReward: 120,
      badgeName: "Roast Master",
      difficulty: "Easy",
      questType: "Daily",
      verificationType: "PARTNER_DYNAMIC",
      isActive: true,
    });

    // 3. Admin Outdoor GPS Quest (Bibi Ka Maqbara landmark)
    outdoorExp = await Experience.create({
      name: "[TEST-DISC] Bibi Ka Maqbara Heritage Landmark",
      partner: null,
      category: "Culture",
      description: "Historic Mughal architecture in the Deccan plateau",
      address: "Begumpura",
      city: "Aurangabad",
      latitude: 19.890093,
      longitude: 75.342527,
      isActive: true,
      xpReward: 150,
      badgeName: "Heritage Explorer",
    });

    outdoorQuest = await Quest.create({
      title: "[TEST-DISC] Heritage Landmark Trail",
      description: "Walk to the monument and check in with GPS",
      experience: outdoorExp._id,
      partner: null,
      xpReward: 150,
      badgeName: "Heritage Explorer",
      difficulty: "Medium",
      questType: "Special",
      verificationType: "LOCATION",
      checkInRadiusMeters: 500,
      isActive: true,
    });

    // 4. Live Sponsored Event (Active, Unexpired)
    const futureDate = new Date(Date.now() + 48 * 3600 * 1000); // 48h future
    sponsoredExp = await Experience.create({
      name: "[TEST-DISC] Red Bull Urban Downhill Challenge",
      partner: null,
      category: "Sports",
      description: "Live pop-up urban downhill mountain bike course",
      address: "Cidco Hills",
      city: "Aurangabad",
      latitude: 19.882,
      longitude: 75.355,
      isActive: true,
      isSponsored: true,
      isTemporary: true,
      expiresAt: futureDate,
      xpReward: 300,
    });

    sponsoredQuest = await Quest.create({
      title: "[TEST-DISC] Red Bull Downhill Spectator Challenge",
      description: "Witness the downhill run and check in at the VIP gate",
      experience: sponsoredExp._id,
      xpReward: 300,
      badgeName: "Downhill Champion",
      difficulty: "Hard",
      questType: "Sponsored",
      isSponsored: true,
      sponsorName: "Red Bull",
      verificationType: "EVENT_CODE",
      eventCodeHash: "sha256_mock_secret_hash_value_that_must_never_leak",
      isActive: true,
      endDate: futureDate,
    });

    // 5. Expired Sponsored Event (Should be excluded)
    const pastDate = new Date(Date.now() - 3600 * 1000); // 1h ago
    expiredSponsoredExp = await Experience.create({
      name: "[TEST-DISC] Expired Yesterday Pop-up",
      partner: null,
      category: "Event",
      description: "This event already finished yesterday",
      address: "Old Town",
      city: "Aurangabad",
      latitude: 19.87,
      longitude: 75.34,
      isActive: true,
      isSponsored: true,
      isTemporary: true,
      expiresAt: pastDate,
    });

    expiredSponsoredQuest = await Quest.create({
      title: "[TEST-DISC] Expired Pop-up Quest",
      description: "Should not be discoverable",
      experience: expiredSponsoredExp._id,
      questType: "Sponsored",
      isSponsored: true,
      isActive: true,
      endDate: pastDate,
    });

    // 6. Inactive Quest (Should be excluded)
    inactiveQuest = await Quest.create({
      title: "[TEST-DISC] Deactivated Quest",
      description: "Paused by partner or admin",
      experience: partnerExp._id,
      isActive: false,
    });

    // 7. Bookable Experience with BookableActivity (Turf)
    bookableExp = await Experience.create({
      name: "[TEST-DISC] Arena Sports Turf & Pitch",
      partner: partnerDoc._id,
      category: "Sports",
      description: "FIFA-grade turf available for evening 5v5 matches",
      address: "Beed Bypass",
      city: "Aurangabad",
      latitude: 19.865,
      longitude: 75.33,
      isActive: true,
      hasBookableActivities: true,
      bookingNotice: "Advance slots required after 6 PM",
    });

    bookableAct = await BookableActivity.create({
      experience: bookableExp._id,
      partner: partnerDoc._id,
      title: "[TEST-DISC] 5v5 Turf Slot (60 Mins)",
      description: "Floodlight cricket and football pitch",
      category: "Turf",
      slotDurationMinutes: 60,
      pricing: {
        basePrice: 800,
        pricingType: "PER_SLOT",
        currency: "INR",
      },
      operatingHours: [{ dayOfWeek: 0, openTime: "06:00", closeTime: "23:00" }],
      isActive: true,
    });

    console.log(" Fixtures created successfully\n");

    // ======================================================
    // GROUP 1: CANONICAL CATEGORY NORMALIZATION
    // ======================================================
    console.log("--- Group 1: Canonical Category Taxonomy & Normalizer ---");

    assert(
      normalizeCategory("Restaurant") === "FOOD" &&
        normalizeCategory("food") === "FOOD" &&
        normalizeCategory("Dining") === "FOOD",
      "Scenario 1a: Maps Restaurant, food, Dining to canonical FOOD"
    );

    assert(
      normalizeCategory("Cafe") === "CAFE" &&
        normalizeCategory("café") === "CAFE" &&
        normalizeCategory("Coffee") === "CAFE",
      "Scenario 1b: Maps Cafe, café, Coffee to canonical CAFE"
    );

    assert(
      normalizeCategory("Outdoors") === "OUTDOORS" &&
        normalizeCategory("outdoor") === "OUTDOORS" &&
        normalizeCategory("Adventure") === "OUTDOORS",
      "Scenario 1c: Maps Outdoors, outdoor, Adventure to canonical OUTDOORS"
    );

    assert(
      normalizeCategory("Culture") === "CULTURE" &&
        normalizeCategory("Heritage") === "CULTURE",
      "Scenario 1d: Maps Culture and Heritage to canonical CULTURE"
    );

    assert(
      normalizeCategory("Sports") === "SPORTS" &&
        normalizeCategory("Turf") === "SPORTS",
      "Scenario 1e: Maps Sports and Turf to canonical SPORTS"
    );

    assert(
      normalizeCategory("Event") === "EVENTS" &&
        normalizeCategory("Pop-up") === "EVENTS",
      "Scenario 1f: Maps Event and Pop-up to canonical EVENTS"
    );

    // ======================================================
    // GROUP 2: PUBLIC PROJECTION SECURITY
    // ======================================================
    console.log("\n--- Group 2: Public Projection Security & Sanitization ---");

    const projectedItem = projectDiscoveryItem({
      quest: sponsoredQuest,
      experience: sponsoredExp,
      userCoords: { latitude: 19.8762, longitude: 75.3433 },
      bookableActivity: null,
    });

    assert(
      projectedItem && projectedItem.title === "[TEST-DISC] Red Bull Downhill Spectator Challenge",
      "Scenario 2a: projectDiscoveryItem returns formatted discovery item"
    );

    assert(
      !("eventCodeHash" in projectedItem) &&
        !("eventCode" in projectedItem) &&
        !("passcode" in projectedItem),
      "Scenario 2b: Security: eventCodeHash is strictly absent from public projection"
    );

    assert(
      !("ownerName" in projectedItem) &&
        !("email" in projectedItem) &&
        !("phone" in projectedItem) &&
        !("password" in projectedItem),
      "Scenario 2c: Security: partner personal contact details are strictly absent"
    );

    assert(
      !("tokenHash" in projectedItem) && !("pinHash" in projectedItem),
      "Scenario 2d: Security: verification credentials (tokenHash, pinHash) are absent"
    );

    assert(
      projectedItem.isSponsored === true &&
        projectedItem.sponsorName === "Red Bull" &&
        projectedItem.typeLabel.includes("RED BULL"),
      "Scenario 2e: Sponsored details accurately projected in safe public fields"
    );

    // ======================================================
    // GROUP 3: DISCOVERY FEED (LIFECYCLE & PRIORITIZATION)
    // ======================================================
    console.log("\n--- Group 3: Discovery Feed (/api/discovery/feed) ---");

    const feedRes = await makeRequest(getDiscoveryFeed, {
      query: { city: "Aurangabad" },
    });

    assert(feedRes.status === 200, "Scenario 3a: GET /api/discovery/feed returns HTTP 200");
    assert(
      Array.isArray(feedRes.body.items) && feedRes.body.items.length >= 3,
      "Scenario 3b: Feed returns active discoverable items"
    );

    const feedIds = feedRes.body.items.map((i) => i.id);

    // Verify active items present
    assert(
      feedIds.includes(String(partnerQuest._id)) &&
        feedIds.includes(String(outdoorQuest._id)) &&
        feedIds.includes(String(sponsoredQuest._id)),
      "Scenario 3c: Partner quest, outdoor quest, and live sponsored drop are in feed"
    );

    // Verify inactive & expired items excluded
    assert(
      !feedIds.includes(String(inactiveQuest._id)),
      "Scenario 3d: Inactive quest is strictly excluded from feed"
    );

    assert(
      !feedIds.includes(String(expiredSponsoredQuest._id)),
      "Scenario 3e: Expired temporary sponsored event is strictly excluded from feed"
    );

    // Verify Prioritization: Sponsored item appears before standard daily quest
    const sponsoredIdx = feedRes.body.items.findIndex((i) => i.id === String(sponsoredQuest._id));
    const partnerIdx = feedRes.body.items.findIndex((i) => i.id === String(partnerQuest._id));

    assert(
      sponsoredIdx !== -1 && partnerIdx !== -1 && sponsoredIdx < partnerIdx,
      `Scenario 3f: Sponsored drop (idx: ${sponsoredIdx}) prioritized over standard daily quest (idx: ${partnerIdx})`
    );

    // ======================================================
    // GROUP 4: CANONICAL CATEGORY FILTERING IN FEED
    // ======================================================
    console.log("\n--- Group 4: Canonical Category Filtering ---");

    const cafeFeed = await makeRequest(getDiscoveryFeed, {
      query: { category: "CAFE", city: "Aurangabad" },
    });

    assert(cafeFeed.status === 200, "Scenario 4a: Category filter returns HTTP 200");
    assert(
      cafeFeed.body.items.every((i) => i.category === "CAFE"),
      "Scenario 4b: Category=CAFE returns only CAFE items"
    );
    assert(
      cafeFeed.body.items.some((i) => i.id === String(partnerQuest._id)),
      "Scenario 4c: Partner roastery quest found under CAFE"
    );

    const cultureFeed = await makeRequest(getDiscoveryFeed, {
      query: { category: "CULTURE", city: "Aurangabad" },
    });

    assert(
      cultureFeed.body.items.every((i) => i.category === "CULTURE"),
      "Scenario 4d: Category=CULTURE returns only CULTURE items"
    );
    assert(
      cultureFeed.body.items.some((i) => i.id === String(outdoorQuest._id)),
      "Scenario 4e: Heritage outdoor landmark quest found under CULTURE"
    );

    // ======================================================
    // GROUP 5: GEOSPATIAL MAP DISCOVERY (/api/discovery/map)
    // ======================================================
    console.log("\n--- Group 5: Geospatial Map Discovery (/api/discovery/map) ---");

    // Coordinates of Roastery: 19.8762, 75.3433
    const geoMapRes = await makeRequest(getDiscoveryMap, {
      query: {
        lat: "19.8762",
        lng: "75.3433",
        radius: "15000",
      },
    });

    assert(geoMapRes.status === 200, "Scenario 5a: Map query with coordinates returns HTTP 200");
    assert(
      geoMapRes.body.hasCoordinates === true && geoMapRes.body.center !== null,
      "Scenario 5b: hasCoordinates is true and center coordinates acknowledged"
    );

    // Verify distance calculation
    const nearbyRoastery = geoMapRes.body.items.find((i) => i.id === String(partnerQuest._id));
    assert(
      nearbyRoastery && nearbyRoastery.distanceKm !== null && nearbyRoastery.distanceKm < 0.1,
      `Scenario 5c: Dynamic distance calculated accurately (${nearbyRoastery?.distance || "null"} < 100m)`
    );

    // Verify outdoor landmark distance (~1.5 to 2.5 km away)
    const outdoorItem = geoMapRes.body.items.find((i) => i.id === String(outdoorQuest._id));
    assert(
      outdoorItem && outdoorItem.distanceKm !== null && outdoorItem.distanceKm > 1 && outdoorItem.distanceKm < 5,
      `Scenario 5d: Heritage landmark distance calculated accurately (${outdoorItem?.distance})`
    );

    // Verify proximity sorting (closest first)
    if (geoMapRes.body.items.length >= 2) {
      const isSorted = geoMapRes.body.items.every((item, idx, arr) => {
        if (idx === 0) return true;
        return (item.distanceKm || 0) >= (arr[idx - 1].distanceKm || 0);
      });
      assert(isSorted, "Scenario 5e: Items returned by /api/discovery/map are proximity-sorted (nearest first)");
    }

    // ======================================================
    // GROUP 6: MISSING COORDINATES (NO HARDCODED FALLBACK)
    // ======================================================
    console.log("\n--- Group 6: Missing Coordinates Handling ---");

    const nonGeoMapRes = await makeRequest(getDiscoveryMap, {
      query: { city: "Aurangabad" },
    });

    assert(nonGeoMapRes.status === 200, "Scenario 6a: Non-spatial map query returns HTTP 200");
    assert(
      nonGeoMapRes.body.hasCoordinates === false && nonGeoMapRes.body.center === null,
      "Scenario 6b: Missing coordinates acknowledged without inventing fake fallback location"
    );
    assert(
      Array.isArray(nonGeoMapRes.body.items) && nonGeoMapRes.body.items.length > 0,
      "Scenario 6c: Returns discoverable destinations cleanly without location coordinates"
    );

    // Partial coordinates (lat without lng) rejected with HTTP 400
    const partialCoordRes = await makeRequest(getDiscoveryMap, {
      query: { lat: "19.87" },
    });
    assert(
      partialCoordRes.status === 400,
      "Scenario 6d: Partial coordinate query (lat without lng) rejected safely with HTTP 400"
    );

    // Out-of-bounds coordinates rejected with HTTP 400
    const outOfBoundsRes = await makeRequest(getDiscoveryMap, {
      query: { lat: "95.5", lng: "75.34" },
    });
    assert(
      outOfBoundsRes.status === 400,
      "Scenario 6e: Out-of-bounds latitude (>90) rejected safely with HTTP 400"
    );

    const outOfBoundsLngRes = await makeRequest(getDiscoveryMap, {
      query: { lat: "19.87", lng: "195.0" },
    });
    assert(
      outOfBoundsLngRes.status === 400,
      "Scenario 6f: Out-of-bounds longitude (>180) rejected safely with HTTP 400"
    );

    // ======================================================
    // GROUP 7: UNIFIED KEYWORD SEARCH (/api/discovery/search)
    // ======================================================
    console.log("\n--- Group 7: Unified Keyword Search ---");

    const searchRes = await makeRequest(searchDiscovery, {
      query: { q: "Pourover" },
    });

    assert(searchRes.status === 200, "Scenario 7a: Search endpoint returns HTTP 200");
    assert(
      searchRes.body.items.some((i) => i.id === String(partnerQuest._id)),
      "Scenario 7b: Matches quest by title/description keyword ('Pourover')"
    );

    const searchDownhill = await makeRequest(searchDiscovery, {
      query: { q: "Red Bull" },
    });

    assert(
      searchDownhill.body.items.some((i) => i.id === String(sponsoredQuest._id)),
      "Scenario 7c: Matches sponsored drop by sponsor name ('Red Bull')"
    );

    const searchMonument = await makeRequest(searchDiscovery, {
      query: { q: "Bibi Ka Maqbara" },
    });

    assert(
      searchMonument.body.items.some((i) => i.id === String(outdoorQuest._id)),
      "Scenario 7d: Matches outdoor landmark by monument name ('Bibi Ka Maqbara')"
    );

    // ======================================================
    // GROUP 8: BOOKABLE ACTIVITY BRIDGE
    // ======================================================
    console.log("\n--- Group 8: Bookable Activity Discovery Bridge ---");

    const bookableSearch = await makeRequest(searchDiscovery, {
      query: { q: "Arena Sports Turf" },
    });

    assert(bookableSearch.status === 200, "Scenario 8a: Bookable experience search returns HTTP 200");
    const turfItem = bookableSearch.body.items.find((i) => i.venueName.includes("Arena Sports"));
    assert(
      turfItem && turfItem.isBookable === true,
      "Scenario 8b: Venue with bookable activity flags isBookable=true"
    );
    assert(
      turfItem && turfItem.category === "SPORTS",
      "Scenario 8c: Turf venue normalized into SPORTS category"
    );
  } finally {
    console.log("\n🧹 Cleaning up test artifacts...");
    await Experience.deleteMany({ name: { $regex: /^\[TEST-DISC\]/ } });
    await Quest.deleteMany({ title: { $regex: /^\[TEST-DISC\]/ } });
    await Partner.deleteMany({ businessName: { $regex: /^\[TEST-DISC\]/ } });
    await BookableActivity.deleteMany({ title: { $regex: /^\[TEST-DISC\]/ } });
    await mongoose.disconnect();
    console.log(" Disconnected from MongoDB\n");
  }

  console.log("==========================================================");
  console.log(`📊 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("==========================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runDiscoveryTests().catch((err) => {
  console.error("❌ Test suite encountered unhandled error:", err);
  process.exit(1);
});
