const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

// Models
const Partner = require("./src/models/Partner");
const Experience = require("./src/models/Experience");
const Quest = require("./src/models/Quest");
const QuestSession = require("./src/models/QuestSession");
const QuestCompletion = require("./src/models/QuestCompletion");
const User = require("./src/models/User");
const AuditLog = require("./src/models/AuditLog");

// Controllers
const {
  createOutdoorQuest,
  getAdminQuests,
  getAdminQuestById,
  updateAdminQuest,
  toggleAdminQuestStatus,
  deleteAdminQuest,
} = require("./src/controllers/adminQuestController");

const {
  getQuests,
  getQuestById,
} = require("./src/controllers/questController");

const {
  startQuestSession,
  verifySessionLocation,
} = require("./src/controllers/questSessionController");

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

async function runOutdoorGpsQuestsTests() {
  console.log("==========================================================");
  console.log("🧪 DINEQUEST STEP 3C: OUTDOOR & ADVENTURE GPS QUESTS TEST SUITE");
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

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  // Test Entities
  let adminUser = null;
  let explorerUser = null;
  let partnerDoc = null;
  let partnerQuest = null;
  let outdoorQuestId = null;
  let outdoorExpId = null;
  let activeSessionId = null;

  // Real coordinate target: Daulatabad Fort, Aurangabad
  const targetLat = 19.9431;
  const targetLng = 75.2114;

  try {
    // ----------------------------------------------------
    // SETUP TEST FIXTURES
    // ----------------------------------------------------
    console.log("📦 Setting up test fixtures...");

    const testSuffix = Date.now().toString().slice(-6);

    // 1. Admin User
    adminUser = await User.findOne({ role: "ADMIN" });
    if (!adminUser) {
      adminUser = await User.create({
        name: `Admin Test ${testSuffix}`,
        email: `admin_${testSuffix}@dinequest.internal`,
        password: "HashedTestPassword123!",
        role: "ADMIN",
        isEmailVerified: true,
      });
    }

    // 2. Explorer User
    explorerUser = await User.create({
      name: `Explorer Test ${testSuffix}`,
      email: `explorer_${testSuffix}@dinequest.internal`,
      password: "HashedTestPassword123!",
      role: "USER",
      isEmailVerified: true,
      adventureScore: 0,
      xp: 0,
    });

    // 3. Partner User & Partner Quest (for isolation testing)
    partnerDoc = await Partner.create({
      businessName: `Partner Heritage ${testSuffix}`,
      ownerName: "Heritage Host",
      email: `heritage_${testSuffix}@dinequest.internal`,
      phone: `98765${testSuffix}`,
      password: "HashedTestPassword123!",
      address: "Heritage Road",
      city: "Aurangabad",
      category: "Restaurant",
      latitude: 19.89,
      longitude: 75.34,
      status: "APPROVED",
      isActive: true,
      isVerified: true,
    });

    const partnerExp = await Experience.create({
      name: `Partner Heritage Café ${testSuffix}`,
      partner: partnerDoc._id,
      category: "Restaurant",
      address: "Heritage Road",
      city: "Aurangabad",
      latitude: 19.89,
      longitude: 75.34,
      isActive: true,
    });

    partnerQuest = await Quest.create({
      title: `Partner Quest ${testSuffix}`,
      description: "Partner verification quest",
      experience: partnerExp._id,
      partner: partnerDoc._id,
      verificationType: "PARTNER_DYNAMIC",
      xpReward: 100,
      isActive: true,
    });

    console.log(" Fixtures created successfully\n");

    // ====================================================
    // TEST 1: Admin creates outdoor quest successfully
    // ====================================================
    console.log("--- Group 1: Admin Outdoor Quest Creation ---");

    const createRes = await makeRequest(createOutdoorQuest, {
      user: adminUser,
      body: {
        title: `Daulatabad Fort Trek ${testSuffix}`,
        description: "Hike up to the ancient citadel and enjoy panoramic views.",
        category: "Outdoors",
        xpReward: 175,
        badgeName: "Fort Conqueror",
        difficulty: "Medium",
        latitude: targetLat,
        longitude: targetLng,
        address: "Daulatabad Hill, MH",
        city: "Aurangabad",
        checkInRadiusMeters: 150,
      },
    });

    assert(
      createRes.status === 201 && createRes.body?.quest?._id,
      "Scenario 1: Admin creates outdoor quest successfully (HTTP 201)"
    );

    if (createRes.body?.quest) {
      outdoorQuestId = createRes.body.quest._id;
      outdoorExpId = createRes.body.quest.experience?._id || createRes.body.quest.experience;

      const createdQuestDoc = await Quest.findById(outdoorQuestId);
      assert(
        createdQuestDoc &&
          createdQuestDoc.partner === null &&
          createdQuestDoc.isSponsored === false &&
          createdQuestDoc.verificationType === "LOCATION" &&
          createdQuestDoc.checkInRadiusMeters === 150,
        "Scenario 1b: Quest model enforces partner=null, isSponsored=false, verificationType=LOCATION, radius=150"
      );

      const auditLog = await AuditLog.findOne({
        action: "OUTDOOR_QUEST_CREATE",
        targetId: outdoorQuestId,
      });
      assert(
        auditLog && auditLog.adminId.toString() === adminUser._id.toString(),
        "Scenario 1c: AuditLog recorded for OUTDOOR_QUEST_CREATE"
      );
    }

    // ====================================================
    // TEST 2, 3, 4: RBAC Enforcement
    // ====================================================
    console.log("\n--- Group 2: RBAC Protection ---");

    const explorerCreate = await makeRequest(createOutdoorQuest, {
      user: explorerUser,
      body: { title: "Hacker Quest", latitude: 19.9, longitude: 75.2 },
    });
    assert(
      explorerCreate.status === 403,
      "Scenario 2: Explorer user cannot create outdoor quest (HTTP 403)"
    );

    const partnerCreate = await makeRequest(createOutdoorQuest, {
      partner: partnerDoc,
      body: { title: "Partner Outdoor Quest", latitude: 19.9, longitude: 75.2 },
    });
    assert(
      partnerCreate.status === 403,
      "Scenario 3: Partner account cannot create outdoor quest via admin endpoint (HTTP 403)"
    );

    const anonCreate = await makeRequest(createOutdoorQuest, {
      body: { title: "Anonymous Quest", latitude: 19.9, longitude: 75.2 },
    });
    assert(
      anonCreate.status === 401 || anonCreate.status === 403,
      "Scenario 4: Unauthenticated request rejected (HTTP 401/403)"
    );

    // ====================================================
    // TEST 5, 6, 7: Validation Handling
    // ====================================================
    console.log("\n--- Group 3: Input & Coordinate Validation ---");

    const missingTitleRes = await makeRequest(createOutdoorQuest, {
      user: adminUser,
      body: {
        category: "Outdoors",
        latitude: targetLat,
        longitude: targetLng,
      },
    });
    assert(
      missingTitleRes.status === 400,
      "Scenario 5: Missing required title fails validation (HTTP 400)"
    );

    const invalidLatRes = await makeRequest(createOutdoorQuest, {
      user: adminUser,
      body: {
        title: "Invalid Lat Quest",
        latitude: 95.5, // > 90
        longitude: targetLng,
      },
    });
    assert(
      invalidLatRes.status === 400,
      "Scenario 6: Out-of-bounds latitude (>90) rejected (HTTP 400)"
    );

    const invalidLngRes = await makeRequest(createOutdoorQuest, {
      user: adminUser,
      body: {
        title: "Invalid Lng Quest",
        latitude: targetLat,
        longitude: -195.0, // < -180
      },
    });
    assert(
      invalidLngRes.status === 400,
      "Scenario 7: Out-of-bounds longitude (<-180) rejected (HTTP 400)"
    );

    // ====================================================
    // TEST 8 & 9: Radius Clamping (10m to 2000m)
    // ====================================================
    console.log("\n--- Group 4: Check-in Radius Clamping ---");

    const clampMinRes = await makeRequest(createOutdoorQuest, {
      user: adminUser,
      body: {
        title: `Min Clamped Quest ${testSuffix}`,
        description: "Test description for min clamped outdoor quest",
        category: "Outdoors",
        address: "Min Hill, MH",
        city: "Aurangabad",
        latitude: targetLat,
        longitude: targetLng,
        checkInRadiusMeters: 3, // < 10
      },
    });
    assert(
      clampMinRes.status === 201 && clampMinRes.body?.quest?.checkInRadiusMeters === 10,
      "Scenario 8: Check-in radius < 10m is automatically clamped to 10m"
    );

    const clampMaxRes = await makeRequest(createOutdoorQuest, {
      user: adminUser,
      body: {
        title: `Max Clamped Quest ${testSuffix}`,
        description: "Test description for max clamped outdoor quest",
        category: "Outdoors",
        address: "Max Hill, MH",
        city: "Aurangabad",
        latitude: targetLat,
        longitude: targetLng,
        checkInRadiusMeters: 5000, // > 2000
      },
    });
    assert(
      clampMaxRes.status === 201 && clampMaxRes.body?.quest?.checkInRadiusMeters === 2000,
      "Scenario 9: Check-in radius > 2000m is automatically clamped to 2000m"
    );

    // ====================================================
    // TEST 10, 11, 12: Admin Read & Update CRUD
    // ====================================================
    console.log("\n--- Group 5: Admin Management & Isolation ---");

    const listRes = await makeRequest(getAdminQuests, {
      user: adminUser,
      query: { type: "OUTDOOR" },
    });
    assert(
      listRes.status === 200 &&
        Array.isArray(listRes.body?.quests) &&
        listRes.body.quests.some((q) => q._id.toString() === outdoorQuestId.toString()),
      "Scenario 10: Admin can list outdoor quests (HTTP 200)"
    );

    const getByIdRes = await makeRequest(getAdminQuestById, {
      user: adminUser,
      params: { id: outdoorQuestId },
    });
    assert(
      getByIdRes.status === 200 && getByIdRes.body?.quest?._id.toString() === outdoorQuestId.toString(),
      "Scenario 11: Admin can retrieve outdoor quest by ID (HTTP 200)"
    );

    const updateRes = await makeRequest(updateAdminQuest, {
      user: adminUser,
      params: { id: outdoorQuestId },
      body: {
        title: `Daulatabad Fort Summit Quest ${testSuffix}`,
        xpReward: 200,
        checkInRadiusMeters: 120,
      },
    });
    assert(
      updateRes.status === 200 &&
        updateRes.body?.quest?.title?.includes("Summit") &&
        updateRes.body.quest.checkInRadiusMeters === 120 &&
        updateRes.body.quest.xpReward === 200,
      "Scenario 12: Admin can update outdoor quest details (HTTP 200)"
    );

    // ====================================================
    // TEST 13: Protection of Partner Quests
    // ====================================================
    const partnerTamperRes = await makeRequest(updateAdminQuest, {
      user: adminUser,
      params: { id: partnerQuest._id },
      body: { title: "Tampered Title" },
    });
    assert(
      partnerTamperRes.status === 400 || partnerTamperRes.status === 403,
      "Scenario 13: Partner-owned quests are protected from modification by outdoor admin endpoint (HTTP 400)"
    );

    // ====================================================
    // TEST 14 & 15: Status Toggle & Soft Delete
    // ====================================================
    const toggleRes = await makeRequest(toggleAdminQuestStatus, {
      user: adminUser,
      params: { id: outdoorQuestId },
    });
    assert(
      toggleRes.status === 200 && toggleRes.body?.quest?.isActive === false,
      "Scenario 14: Admin can toggle outdoor quest active status to false"
    );

    // Reactivate for lifecycle testing
    await makeRequest(toggleAdminQuestStatus, {
      user: adminUser,
      params: { id: outdoorQuestId },
    });

    // Create a temporary quest to test soft delete
    const tempQuestRes = await makeRequest(createOutdoorQuest, {
      user: adminUser,
      body: {
        title: `Delete Me Quest ${testSuffix}`,
        description: "Test description for delete me outdoor quest",
        category: "Outdoors",
        address: "Delete Hill, MH",
        city: "Aurangabad",
        latitude: targetLat,
        longitude: targetLng,
      },
    });
    const tempQuestId = tempQuestRes.body?.quest?._id;
    const deleteRes = await makeRequest(deleteAdminQuest, {
      user: adminUser,
      params: { id: tempQuestId },
    });
    assert(
      deleteRes.status === 200 && deleteRes.body?.success === true,
      "Scenario 15: Admin can soft-delete outdoor quest (HTTP 200)"
    );
    const softDeletedDoc = await Quest.findById(tempQuestId);
    assert(
      softDeletedDoc && softDeletedDoc.isActive === false,
      "Scenario 15b: Soft-deleted quest has isActive=false"
    );

    // ====================================================
    // TEST 16: Public Discovery & Payload Integrity
    // ====================================================
    console.log("\n--- Group 6: Explorer Discovery & Session Start ---");

    const publicListRes = await makeRequest(getQuests, {
      user: explorerUser,
      query: { category: "Outdoors" },
    });
    const foundInPublic = publicListRes.body?.quests?.find(
      (q) => q._id.toString() === outdoorQuestId.toString()
    );
    assert(
      foundInPublic &&
        foundInPublic.verificationType === "LOCATION" &&
        foundInPublic.isSponsored === false &&
        foundInPublic.partner == null,
      "Scenario 16: Outdoor quest discoverable in /api/quests with verificationType=LOCATION and partner=null"
    );

    // ====================================================
    // TEST 17: Start Outdoor Quest Session
    // ====================================================
    const startSessionRes = await makeRequest(startQuestSession, {
      user: explorerUser,
      body: { questId: outdoorQuestId },
    });
    assert(
      startSessionRes.status === 201 && startSessionRes.body?.session?._id,
      "Scenario 17: Explorer can start outdoor quest session (HTTP 201)"
    );
    activeSessionId = startSessionRes.body?.session?._id;

    // ====================================================
    // TEST 18, 19: Location Verification Input Validation
    // ====================================================
    console.log("\n--- Group 7: Location Verification Validation ---");

    const missingCoordsRes = await makeRequest(verifySessionLocation, {
      user: explorerUser,
      params: { sessionId: activeSessionId },
      body: {},
    });
    assert(
      missingCoordsRes.status === 400,
      "Scenario 18: Location verification requires latitude and longitude (HTTP 400)"
    );

    const nonFiniteCoordsRes = await makeRequest(verifySessionLocation, {
      user: explorerUser,
      params: { sessionId: activeSessionId },
      body: { latitude: "invalid-lat", longitude: targetLng },
    });
    assert(
      nonFiniteCoordsRes.status === 400,
      "Scenario 19: Non-numeric / non-finite coordinates rejected (HTTP 400)"
    );

    // ====================================================
    // TEST 20, 21: Timestamp Freshness
    // ====================================================
    const staleTimestamp = new Date(Date.now() - 180 * 1000).toISOString(); // 3 minutes old (> 120s)
    const staleRes = await makeRequest(verifySessionLocation, {
      user: explorerUser,
      params: { sessionId: activeSessionId },
      body: {
        latitude: targetLat,
        longitude: targetLng,
        clientTimestamp: staleTimestamp,
      },
    });
    assert(
      staleRes.status === 400 && staleRes.body?.message?.includes("too old"),
      "Scenario 20: Stale clientTimestamp (>120s) rejected (HTTP 400)"
    );

    const futureTimestamp = new Date(Date.now() + 120 * 1000).toISOString(); // 2 minutes future (> 60s)
    const futureRes = await makeRequest(verifySessionLocation, {
      user: explorerUser,
      params: { sessionId: activeSessionId },
      body: {
        latitude: targetLat,
        longitude: targetLng,
        clientTimestamp: futureTimestamp,
      },
    });
    assert(
      futureRes.status === 400 && futureRes.body?.message?.includes("future"),
      "Scenario 21: Future clientTimestamp (>60s future) rejected (HTTP 400)"
    );

    // ====================================================
    // TEST 22: Outside Radius Rejection
    // ====================================================
    console.log("\n--- Group 8: Distance & Atomic Completion ---");

    // Coordinates ~1.5 km away from target
    const outsideLat = targetLat + 0.015;
    const outsideLng = targetLng + 0.015;

    const outsideRes = await makeRequest(verifySessionLocation, {
      user: explorerUser,
      params: { sessionId: activeSessionId },
      body: {
        latitude: outsideLat,
        longitude: outsideLng,
        clientTimestamp: new Date().toISOString(),
      },
    });
    assert(
      outsideRes.status === 400 &&
        outsideRes.body?.distanceMeters > outsideRes.body?.radiusMeters,
      "Scenario 22: Coordinates outside radius rejected with distance and radius details (HTTP 400)"
    );

    // ====================================================
    // TEST 23: Inside Radius Success & Atomic Completion
    // ====================================================
    // Accurate coordinates (within 10m of target)
    const insideLat = targetLat + 0.00005;
    const insideLng = targetLng + 0.00005;

    const insideRes = await makeRequest(verifySessionLocation, {
      user: explorerUser,
      params: { sessionId: activeSessionId },
      body: {
        latitude: insideLat,
        longitude: insideLng,
        clientTimestamp: new Date().toISOString(),
      },
    });

    assert(
      insideRes.status === 200 && insideRes.body?.reward != null,
      "Scenario 23: Verification inside radius succeeds (HTTP 200)"
    );

    // Verify atomic pipeline results
    const completedSessionDoc = await QuestSession.findById(activeSessionId);
    assert(
      completedSessionDoc && completedSessionDoc.status === "COMPLETED",
      "Scenario 23b: QuestSession marked COMPLETED atomically"
    );

    const completionDoc = await QuestCompletion.findOne({
      session: activeSessionId,
      user: explorerUser._id,
    });
    assert(
      completionDoc && completionDoc.verificationMethod === "LOCATION",
      "Scenario 23c: QuestCompletion recorded with verificationMethod=LOCATION"
    );

    const updatedUser = await User.findById(explorerUser._id);
    assert(
      updatedUser && updatedUser.xp >= 200,
      `Scenario 23d: User XP incremented atomically (xp=${updatedUser?.xp})`
    );

    // ====================================================
    // TEST 24: Re-verification Prevention
    // ====================================================
    console.log("\n--- Group 9: Terminal State & Idempotency ---");

    const reverifyRes = await makeRequest(verifySessionLocation, {
      user: explorerUser,
      params: { sessionId: activeSessionId },
      body: {
        latitude: insideLat,
        longitude: insideLng,
      },
    });
    assert(
      reverifyRes.status === 400,
      "Scenario 24: Completed quest session cannot be re-verified (HTTP 400)"
    );

  } catch (err) {
    console.error("❌ Unexpected test runner error:", err);
    failed++;
  } finally {
    // Cleanup created test records
    console.log("\n🧹 Cleaning up test artifacts...");
    try {
      if (outdoorQuestId) {
        await Quest.deleteMany({ _id: outdoorQuestId });
      }
      if (outdoorExpId) {
        await Experience.deleteMany({ _id: outdoorExpId });
      }
      if (partnerQuest) {
        await Quest.deleteMany({ _id: partnerQuest._id });
        await Experience.deleteMany({ _id: partnerQuest.experience });
      }
      if (partnerDoc) {
        await Partner.deleteMany({ _id: partnerDoc._id });
      }
      if (explorerUser) {
        await QuestSession.deleteMany({ user: explorerUser._id });
        await QuestCompletion.deleteMany({ user: explorerUser._id });
        await User.deleteMany({ _id: explorerUser._id });
      }
      await Quest.deleteMany({ title: { $regex: /Test/ } });
      await Experience.deleteMany({ name: { $regex: /Test/ } });
    } catch (cleanupErr) {
      console.warn("Cleanup warning:", cleanupErr.message);
    }

    await mongoose.disconnect();
    console.log(" Disconnected from MongoDB\n");

    console.log("==========================================================");
    console.log(`📊 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log("==========================================================");

    if (failed > 0) {
      process.exit(1);
    }
  }
}

runOutdoorGpsQuestsTests();
