const mongoose = require("mongoose");
const path = require("path");
const crypto = require("crypto");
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
  getSponsoredEvents,
  getSponsoredEvent,
  createSponsoredEvent,
  updateSponsoredEvent,
  toggleSponsoredEventStatus,
  deleteSponsoredEvent,
  sweepExpiredSponsoredEvents,
} = require("./src/controllers/adminSponsoredController");

const {
  getQuests,
  getQuestById,
  createQuest,
} = require("./src/controllers/questController");

const {
  getExperiences,
  getExperienceById,
} = require("./src/controllers/experienceController");

const {
  startQuestSession,
  verifySessionLocation,
  verifySessionEventCode,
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

async function runAdminSponsoredEventsTests() {
  console.log("==========================================================");
  console.log("🧪 DINEQUEST STEP 3B: ADMIN SPONSORED EVENTS TEST SUITE");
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
  let partnerExperience = null;
  let standaloneQuestId = null;
  let standaloneExpId = null;
  let partnerHostedQuestId = null;
  let initialPasscode = null;

  try {
    // ----------------------------------------------------
    // SETUP TEST FIXTURES
    // ----------------------------------------------------
    console.log("📦 Setting up test fixtures...");

    const testSuffix = Date.now().toString().slice(-6);

    // 1. Admin User
    adminUser = await User.create({
      name: `Admin Test ${testSuffix}`,
      email: `admin_${testSuffix}@dinequest.com`,
      password: "TestPassword123!",
      role: "ADMIN",
      xp: 1000,
      adventureScore: 500,
      level: 3,
    });

    // 2. Explorer User
    const existingBadges = await mongoose.connection.collection("badges").find({}).toArray();
    explorerUser = await User.create({
      name: `Explorer Test ${testSuffix}`,
      email: `explorer_${testSuffix}@dinequest.com`,
      password: "TestPassword123!",
      role: "USER",
      xp: 0,
      adventureScore: 0,
      level: 1,
      badges: existingBadges.map((b) => b._id),
    });

    // 3. Partner
    partnerDoc = await Partner.create({
      businessName: `Sponsor Host Venue ${testSuffix}`,
      ownerName: "Partner Host",
      email: `partner_host_${testSuffix}@venue.com`,
      phone: `98765${testSuffix}`,
      password: "password123",
      address: "100 MG Road",
      latitude: 12.9716,
      longitude: 77.5946,
      category: "Restaurant",
      city: "Bangalore",
      status: "APPROVED",
      isActive: true,
      isVerified: true,
    });

    // 4. Partner Experience
    partnerExperience = await Experience.create({
      name: `Host Venue ${testSuffix}`,
      partner: partnerDoc._id,
      category: "Restaurant",
      description: "Host restaurant for partner quests",
      address: "100 MG Road",
      city: "Bangalore",
      latitude: 12.9716,
      longitude: 77.5946,
      xpReward: 100,
    });

    console.log(" Fixtures created successfully\n");

    // ====================================================
    // 1. MODEL VALIDATIONS & INDEXES
    // ====================================================
    console.log("--- 1. Models & Indexes ---");

    const expIndexes = await Experience.collection.indexes();
    const hasSponsoredExpIndex = expIndexes.some(
      (idx) => idx.key.isSponsored === 1 && idx.key.isTemporary === 1
    );
    assert(hasSponsoredExpIndex, "Experience has compound index on isSponsored, isTemporary, expiresAt");

    const questIndexes = await Quest.collection.indexes();
    const hasSponsoredQuestIndex = questIndexes.some(
      (idx) => idx.key.isSponsored === 1 && idx.key.isActive === 1
    );
    assert(hasSponsoredQuestIndex, "Quest has compound index on isSponsored, isActive, endDate");

    const auditIndexes = await AuditLog.collection.indexes();
    const hasAuditTargetIndex = auditIndexes.some(
      (idx) => idx.key.targetType === 1 && idx.key.targetId === 1
    );
    assert(hasAuditTargetIndex, "AuditLog has index on targetType and targetId");

    // ====================================================
    // 2. RBAC & SECURITY PROTECTION
    // ====================================================
    console.log("\n--- 2. RBAC & Protection ---");

    // Partner tries to create sponsored quest via standard createQuest
    const partnerCreateAttempt = await makeRequest(createQuest, {
      body: {
        title: "Malicious Sponsored Quest",
        description: "Partner trying to set isSponsored",
        experience: partnerExperience._id,
        isSponsored: true,
        sponsorName: "Fake Sponsor",
      },
      partner: partnerDoc,
    });
    assert(
      partnerCreateAttempt.status === 201 && partnerCreateAttempt.body.quest.isSponsored === false,
      "Partner createQuest strips isSponsored and forces false"
    );
    // Cleanup fake quest
    if (partnerCreateAttempt.body?.quest?._id) {
      await Quest.findByIdAndDelete(partnerCreateAttempt.body.quest._id);
    }

    // ====================================================
    // 3. CREATE STANDALONE SPONSORED EVENT
    // ====================================================
    console.log("\n--- 3. Standalone Sponsored Event Creation ---");

    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const standalonePayload = {
      title: "Bangalore Food Carnival 2026",
      description: "Annual food and music festival at Central Park",
      hostingMode: "STANDALONE",
      sponsorName: "Foodie Brand Co",
      category: "Pop-up",
      city: "Bangalore",
      address: "Central Promenade, Bangalore",
      latitude: 12.975,
      longitude: 77.6,
      startDate: new Date(),
      endDate: nextWeek,
      xpReward: 250,
      badgeName: "Carnival Master",
      difficulty: "Medium",
      verificationType: "LOCATION",
      checkInRadiusMeters: 75,
    };

    const standaloneRes = await makeRequest(createSponsoredEvent, {
      body: standalonePayload,
      user: adminUser,
    });

    assert(standaloneRes.status === 201, "Admin creates standalone sponsored event (HTTP 201)");
    assert(
      standaloneRes.body.quest && standaloneRes.body.quest.isSponsored === true,
      "Quest has isSponsored=true"
    );
    assert(
      standaloneRes.body.quest.sponsorName === "Foodie Brand Co",
      "Quest preserves sponsorName"
    );
    assert(
      standaloneRes.body.quest.verificationType === "LOCATION",
      "Quest verificationType is LOCATION"
    );
    assert(
      standaloneRes.body.quest.checkInRadiusMeters === 75,
      "Quest checkInRadiusMeters is 75"
    );

    standaloneQuestId = standaloneRes.body.quest._id;
    standaloneExpId = standaloneRes.body.experience._id;

    // Verify linked temporary Experience
    const createdExp = await Experience.findById(standaloneExpId);
    assert(createdExp !== null, "Temporary experience was created in DB");
    assert(createdExp.partner === null, "Temporary experience has partner: null");
    assert(createdExp.isTemporary === true, "Temporary experience has isTemporary: true");
    assert(createdExp.isSponsored === true, "Temporary experience has isSponsored: true");
    assert(createdExp.category === "Pop-up", "Temporary experience category is Pop-up");
    assert(createdExp.expiresAt.toISOString() === nextWeek.toISOString(), "Temporary experience expiresAt matches quest endDate");

    // Verify AuditLog was written
    const createAudit = await AuditLog.findOne({
      action: "SPONSORED_CREATE",
      targetId: standaloneQuestId,
    });
    assert(createAudit !== null, "AuditLog created with action SPONSORED_CREATE");
    assert(createAudit.adminId.toString() === adminUser._id.toString(), "AuditLog references admin user ID");
    assert(createAudit.metadata.hostingMode === "STANDALONE", "AuditLog metadata has hostingMode STANDALONE");

    // ====================================================
    // 4. CREATE PARTNER-HOSTED EVENT WITH EVENT_CODE
    // ====================================================
    console.log("\n--- 4. Partner-Hosted Sponsored Event with EVENT_CODE ---");

    const partnerHostedPayload = {
      title: "Chef's Secret Tasting Night",
      description: "Exclusive 5-course tasting menu sponsored by DineQuest",
      hostingMode: "PARTNER_HOSTED",
      experienceId: partnerExperience._id,
      sponsorName: "DineQuest Reserve",
      startDate: new Date(),
      endDate: nextWeek,
      xpReward: 300,
      badgeName: "Connoisseur",
      verificationType: "EVENT_CODE",
      eventPasscode: "CHEF-SECRET-2026",
    };

    const partnerHostedRes = await makeRequest(createSponsoredEvent, {
      body: partnerHostedPayload,
      user: adminUser,
    });

    assert(partnerHostedRes.status === 201, "Admin creates partner-hosted sponsored event (HTTP 201)");
    assert(partnerHostedRes.body.quest.isSponsored === true, "Partner-hosted quest isSponsored=true");
    assert(
      partnerHostedRes.body.quest.partner.toString() === partnerDoc._id.toString(),
      "Partner-hosted quest binds partner ID from existing experience"
    );
    assert(
      partnerHostedRes.body.eventPasscode === "CHEF-SECRET-2026",
      "Plaintext event passcode returned ONCE in creation response"
    );
    initialPasscode = partnerHostedRes.body.eventPasscode;
    partnerHostedQuestId = partnerHostedRes.body.quest._id;

    // Verify PASSCODE SECURITY in DB
    const dbQuest = await Quest.findById(partnerHostedQuestId).select("+eventCodeHash");
    assert(dbQuest.eventCodeHash !== undefined && dbQuest.eventCodeHash.length === 64, "Event code is hashed (SHA-256 hex length 64)");
    assert(dbQuest.eventPasscode === undefined, "Plaintext eventPasscode is NEVER saved on Quest document");

    const expectedHash = crypto.createHash("sha256").update("CHEF-SECRET-2026").digest("hex");
    assert(dbQuest.eventCodeHash === expectedHash, "DB eventCodeHash matches SHA-256 of normalized passcode");

    // Verify AuditLog does NOT contain secret passcode
    const partnerAudit = await AuditLog.findOne({
      action: "SPONSORED_CREATE",
      targetId: partnerHostedQuestId,
    });
    assert(partnerAudit !== null, "AuditLog written for partner-hosted sponsored event");
    assert(
      JSON.stringify(partnerAudit.metadata).includes("CHEF-SECRET") === false,
      "AuditLog metadata NEVER contains secret passcode"
    );

    // ====================================================
    // 5. SECRECY / NO LEAK IN READ ENDPOINTS
    // ====================================================
    console.log("\n--- 5. Secrecy in Read Endpoints ---");

    // Admin List
    const adminListRes = await makeRequest(getSponsoredEvents, {
      query: { status: "ALL" },
      user: adminUser,
    });
    assert(adminListRes.status === 200, "Admin can list sponsored events (HTTP 200)");
    const listedQuest = adminListRes.body.events.find((e) => e._id.toString() === partnerHostedQuestId.toString());
    assert(listedQuest !== undefined, "Partner-hosted event appears in admin list");
    assert(listedQuest.eventCodeHash === undefined, "eventCodeHash stripped from admin list");
    assert(listedQuest.eventPasscode === undefined, "eventPasscode stripped from admin list");

    // Admin Detail
    const adminDetailRes = await makeRequest(getSponsoredEvent, {
      params: { id: partnerHostedQuestId },
      user: adminUser,
    });
    assert(adminDetailRes.status === 200, "Admin can view sponsored event detail");
    assert(adminDetailRes.body.event.eventCodeHash === undefined, "eventCodeHash stripped from admin detail");
    assert(adminDetailRes.body.event.eventPasscode === undefined, "eventPasscode stripped from admin detail");

    // Public Quest List
    const publicListRes = await makeRequest(getQuests, {
      query: {},
    });
    assert(publicListRes.status === 200, "Public quests returned");
    const publicQuest = publicListRes.body.quests.find((q) => q._id.toString() === partnerHostedQuestId.toString());
    assert(publicQuest !== undefined, "Sponsored quest returned in public list");
    assert(publicQuest.eventCodeHash === undefined, "eventCodeHash excluded from public quest list");

    // Public Quest Detail
    const publicDetailRes = await makeRequest(getQuestById, {
      params: { id: partnerHostedQuestId },
    });
    assert(publicDetailRes.status === 200, "Public quest detail returned");
    assert(publicDetailRes.body.quest.eventCodeHash === undefined, "eventCodeHash excluded from public quest detail");

    // ====================================================
    // 6. UPDATE & PASSCODE ROTATION
    // ====================================================
    console.log("\n--- 6. Update & Passcode Rotation ---");

    const updateRes = await makeRequest(updateSponsoredEvent, {
      params: { id: partnerHostedQuestId },
      body: {
        title: "Chef's Secret Tasting Night - VIP Edition",
        xpReward: 350,
        rotatePasscode: true,
        newEventPasscode: "VIP-CHEF-9999",
      },
      user: adminUser,
    });

    assert(updateRes.status === 200, "Admin updates sponsored event (HTTP 200)");
    assert(updateRes.body.quest.title === "Chef's Secret Tasting Night - VIP Edition", "Title updated");
    assert(updateRes.body.quest.xpReward === 350, "xpReward updated to 350");
    assert(
      updateRes.body.rotatedEventPasscode === "VIP-CHEF-9999",
      "New rotated passcode returned ONCE in update response"
    );

    const rotatedDbQuest = await Quest.findById(partnerHostedQuestId).select("+eventCodeHash");
    const newExpectedHash = crypto.createHash("sha256").update("VIP-CHEF-9999").digest("hex");
    assert(rotatedDbQuest.eventCodeHash === newExpectedHash, "DB hash updated to new rotated passcode");

    // Verify AuditLog for UPDATE
    const updateAudit = await AuditLog.findOne({
      action: "SPONSORED_UPDATE",
      targetId: partnerHostedQuestId,
    });
    assert(updateAudit !== null, "AuditLog written with action SPONSORED_UPDATE");
    assert(updateAudit.metadata.passcodeRotated === true, "AuditLog metadata notes passcodeRotated: true");
    assert(
      JSON.stringify(updateAudit.metadata).includes("VIP-CHEF") === false,
      "AuditLog metadata NEVER contains new passcode"
    );

    // ====================================================
    // 7. PUBLISH & PAUSE TOGGLE
    // ====================================================
    console.log("\n--- 7. Publish & Pause Toggle ---");

    // Pause standalone event
    const pauseRes = await makeRequest(toggleSponsoredEventStatus, {
      params: { id: standaloneQuestId },
      body: { isActive: false },
      user: adminUser,
    });
    assert(pauseRes.status === 200, "Pause sponsored event succeeded");
    assert(pauseRes.body.quest.isActive === false, "Quest isActive=false");

    const pausedExp = await Experience.findById(standaloneExpId);
    assert(pausedExp.isActive === false, "Temporary experience mirrored isActive=false");

    const pauseAudit = await AuditLog.findOne({
      action: "SPONSORED_PAUSE",
      targetId: standaloneQuestId,
    });
    assert(pauseAudit !== null, "AuditLog written for SPONSORED_PAUSE");

    // Resume / Publish standalone event
    const resumeRes = await makeRequest(toggleSponsoredEventStatus, {
      params: { id: standaloneQuestId },
      body: { isActive: true },
      user: adminUser,
    });
    assert(resumeRes.status === 200, "Resume sponsored event succeeded");
    assert(resumeRes.body.quest.isActive === true, "Quest isActive=true");

    const resumedExp = await Experience.findById(standaloneExpId);
    assert(resumedExp.isActive === true, "Temporary experience mirrored isActive=true");

    const publishAudit = await AuditLog.findOne({
      action: "SPONSORED_PUBLISH",
      targetId: standaloneQuestId,
    });
    assert(publishAudit !== null, "AuditLog written for SPONSORED_PUBLISH");

    // ====================================================
    // 8. EXPLORER LOCATION VERIFICATION FLOW
    // ====================================================
    console.log("\n--- 8. Explorer Location Verification Flow ---");

    // Start session
    const startLocSession = await makeRequest(startQuestSession, {
      body: { questId: standaloneQuestId },
      user: explorerUser,
    });
    assert(startLocSession.status === 201, "Explorer started session for standalone quest (HTTP 201)");
    assert(
      startLocSession.body.session.verificationMethod === "LOCATION",
      "Session verificationMethod initialized to LOCATION"
    );
    const locSessionId = startLocSession.body.session._id;

    // Verify location - TOO FAR (e.g. 5km away)
    const farLocRes = await makeRequest(verifySessionLocation, {
      params: { id: locSessionId },
      body: { latitude: 13.05, longitude: 77.65 },
      user: explorerUser,
    });
    assert(farLocRes.status === 400, "Location verification rejected when too far (HTTP 400)");
    assert(farLocRes.body.message.includes("too far"), "Error message explains distance is too far");

    // Verify location - WITHIN RADIUS (exact location: 12.975, 77.600)
    const validLocRes = await makeRequest(verifySessionLocation, {
      params: { id: locSessionId },
      body: { latitude: 12.97501, longitude: 77.60001 },
      user: explorerUser,
    });
    assert(validLocRes.status === 200, "Location verification accepted within radius (HTTP 200)");

    // Check completion and XP
    const locSessionAfter = await QuestSession.findById(locSessionId);
    assert(locSessionAfter.status === "COMPLETED", "QuestSession status changed to COMPLETED");
    assert(locSessionAfter.verificationMethod === "LOCATION", "Session verificationMethod is LOCATION");

    const locCompletion = await QuestCompletion.findOne({
      user: explorerUser._id,
      quest: standaloneQuestId,
    });
    assert(locCompletion !== null, "QuestCompletion created in DB");
    assert(locCompletion.verificationMethod === "LOCATION", "QuestCompletion verificationMethod is LOCATION");
    assert(locCompletion.xpEarned === 250, "QuestCompletion xpEarned is 250");

    const explorerAfterLoc = await User.findById(explorerUser._id);
    assert(explorerAfterLoc.xp === 250, "Explorer user XP incremented to 250");
    assert(explorerAfterLoc.adventureScore === 250, "Explorer user adventureScore incremented to 250");

    // Cannot check in twice
    const doubleLocRes = await makeRequest(verifySessionLocation, {
      params: { id: locSessionId },
      body: { latitude: 12.97501, longitude: 77.60001 },
      user: explorerUser,
    });
    assert(doubleLocRes.status === 400, "Cannot check in to already completed session (HTTP 400)");

    // ====================================================
    // 9. EXPLORER PASSCODE VERIFICATION FLOW
    // ====================================================
    console.log("\n--- 9. Explorer Passcode Verification Flow ---");

    // Start session
    const startCodeSession = await makeRequest(startQuestSession, {
      body: { questId: partnerHostedQuestId },
      user: explorerUser,
    });
    assert(startCodeSession.status === 201, "Explorer started session for partner-hosted quest (HTTP 201)");
    assert(
      startCodeSession.body.session.verificationMethod === "EVENT_PASSCODE",
      "Session verificationMethod initialized to EVENT_PASSCODE"
    );
    const codeSessionId = startCodeSession.body.session._id;

    // Old passcode fails (since it was rotated)
    const oldCodeRes = await makeRequest(verifySessionEventCode, {
      params: { id: codeSessionId },
      body: { eventCode: initialPasscode },
      user: explorerUser,
    });
    assert(oldCodeRes.status === 400, "Old/rotated passcode rejected (HTTP 400)");

    // Wrong passcode fails
    const wrongCodeRes = await makeRequest(verifySessionEventCode, {
      params: { id: codeSessionId },
      body: { eventCode: "INCORRECT-CODE" },
      user: explorerUser,
    });
    assert(wrongCodeRes.status === 400, "Incorrect passcode rejected (HTTP 400)");

    // Valid rotated passcode succeeds (case-insensitive test: "vip-chef-9999")
    const validCodeRes = await makeRequest(verifySessionEventCode, {
      params: { id: codeSessionId },
      body: { eventCode: "vip-chef-9999" },
      user: explorerUser,
    });
    assert(validCodeRes.status === 200, "Valid passcode accepted with case-normalization (HTTP 200)");

    // Check completion and XP
    const codeSessionAfter = await QuestSession.findById(codeSessionId);
    assert(codeSessionAfter.status === "COMPLETED", "QuestSession status changed to COMPLETED");

    const codeCompletion = await QuestCompletion.findOne({
      user: explorerUser._id,
      quest: partnerHostedQuestId,
    });
    assert(codeCompletion !== null, "QuestCompletion created for passcode quest");
    assert(codeCompletion.verificationMethod === "EVENT_PASSCODE", "QuestCompletion method is EVENT_PASSCODE");
    assert(codeCompletion.xpEarned === 350, "QuestCompletion xpEarned is 350");

    const explorerAfterCode = await User.findById(explorerUser._id);
    assert(explorerAfterCode.xp === 250 + 350, "Explorer total XP incremented to 600 (250 + 350)");
    assert(explorerAfterCode.level === 2, "Explorer level up to Level 2 (600 XP >= 500 XP)");

    // ====================================================
    // 10. EXPIRATION GUARDS & SWEEPER
    // ====================================================
    console.log("\n--- 10. Expiration Guards & Background Sweeper ---");

    // Create an expired standalone event directly in DB
    const pastDate = new Date(Date.now() - 3600 * 1000); // 1 hour ago
    const pastStartDate = new Date(Date.now() - 7200 * 1000);

    const expiredExp = await Experience.create({
      name: "Expired Pop-Up",
      partner: null,
      category: "Pop-up",
      address: "Old Street",
      city: "Bangalore",
      latitude: 12.9,
      longitude: 77.5,
      isSponsored: true,
      isTemporary: true,
      isActive: true,
      expiresAt: pastDate,
    });

    const expiredQuest = await Quest.create({
      title: "Expired Flash Quest",
      description: "Should be expired",
      experience: expiredExp._id,
      isSponsored: true,
      sponsorName: "Flash Brand",
      startDate: pastStartDate,
      endDate: pastDate,
      isActive: true,
      verificationType: "LOCATION",
    });

    // Public list excludes expired quests
    const publicAfterExpiry = await makeRequest(getQuests, { query: {} });
    const foundExpiredQuest = publicAfterExpiry.body.quests.find((q) => q._id.toString() === expiredQuest._id.toString());
    assert(foundExpiredQuest === undefined, "Expired quest is excluded from public GET /api/quests");

    // Public detail returns 404 for expired quest
    const publicExpiredDetail = await makeRequest(getQuestById, { params: { id: expiredQuest._id } });
    assert(publicExpiredDetail.status === 404, "Public GET /api/quests/:id returns 404 for expired quest");

    // Public experiences excludes expired temporary experience
    const publicExpList = await makeRequest(getExperiences, { query: {} });
    const foundExpiredExp = publicExpList.body.experiences.find((e) => e._id.toString() === expiredExp._id.toString());
    assert(foundExpiredExp === undefined, "Expired temporary experience is excluded from public GET /api/experiences");

    // Cannot start session for expired quest
    const startExpiredSession = await makeRequest(startQuestSession, {
      body: { questId: expiredQuest._id },
      user: explorerUser,
    });
    assert(startExpiredSession.status === 400, "Explorer cannot start session on expired quest (HTTP 400)");

    // Run sweeper
    const sweptCount = await sweepExpiredSponsoredEvents();
    assert(sweptCount >= 1, "Background sweeper deactivated expired sponsored events");

    const sweptQuestDoc = await Quest.findById(expiredQuest._id);
    assert(sweptQuestDoc.isActive === false, "Sweeper marked expired quest isActive=false");

    const sweptExpDoc = await Experience.findById(expiredExp._id);
    assert(sweptExpDoc.isActive === false, "Sweeper marked expired temporary experience isActive=false");

    const expireAudit = await AuditLog.findOne({
      action: "SPONSORED_EXPIRE",
      targetId: expiredQuest._id,
    });
    assert(expireAudit !== null, "AuditLog created with action SPONSORED_EXPIRE");

    // Cleanup expired test fixtures
    await Quest.findByIdAndDelete(expiredQuest._id);
    await Experience.findByIdAndDelete(expiredExp._id);

    // ====================================================
    // 11. SOFT DELETION
    // ====================================================
    console.log("\n--- 11. Soft Deletion ---");

    const deleteRes = await makeRequest(deleteSponsoredEvent, {
      params: { id: standaloneQuestId },
      user: adminUser,
    });
    assert(deleteRes.status === 200, "Admin deletes sponsored event (HTTP 200)");

    const deletedQuest = await Quest.findById(standaloneQuestId);
    assert(deletedQuest.isActive === false, "Soft-deleted quest isActive=false");

    const deletedExp = await Experience.findById(standaloneExpId);
    assert(deletedExp.isActive === false, "Soft-deleted temporary experience isActive=false");

    const deleteAudit = await AuditLog.findOne({
      action: "SPONSORED_DELETE",
      targetId: standaloneQuestId,
    });
    assert(deleteAudit !== null, "AuditLog created with action SPONSORED_DELETE");

  } catch (error) {
    console.error("❌ Unexpected test exception:", error);
    failed++;
  } finally {
    // ----------------------------------------------------
    // CLEANUP TEST FIXTURES
    // ----------------------------------------------------
    console.log("\n🧹 Cleaning up test fixtures...");
    if (adminUser) await User.findByIdAndDelete(adminUser._id);
    if (explorerUser) await User.findByIdAndDelete(explorerUser._id);
    if (partnerDoc) await Partner.findByIdAndDelete(partnerDoc._id);
    if (partnerExperience) await Experience.findByIdAndDelete(partnerExperience._id);
    if (standaloneQuestId) await Quest.findByIdAndDelete(standaloneQuestId);
    if (standaloneExpId) await Experience.findByIdAndDelete(standaloneExpId);
    if (partnerHostedQuestId) await Quest.findByIdAndDelete(partnerHostedQuestId);

    // Clean test completions and sessions
    if (explorerUser) {
      await QuestCompletion.deleteMany({ user: explorerUser._id });
      await QuestSession.deleteMany({ user: explorerUser._id });
    }
    // Clean test audit logs
    if (adminUser) {
      await AuditLog.deleteMany({ adminId: adminUser._id });
    }

    await mongoose.disconnect();
    console.log(" Disconnected from MongoDB\n");
  }

  // ----------------------------------------------------
  // TEST SUMMARY
  // ----------------------------------------------------
  console.log("==========================================================");
  console.log(`TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("==========================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runAdminSponsoredEventsTests();
