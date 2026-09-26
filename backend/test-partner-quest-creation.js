const mongoose = require("mongoose");
const path = require("path");
const crypto = require("crypto");
require("dotenv").config({ path: path.join(__dirname, ".env") });

// Models
const Partner = require("./src/models/Partner");
const Experience = require("./src/models/Experience");
const BookableActivity = require("./src/models/BookableActivity");
const Quest = require("./src/models/Quest");
const QuestSession = require("./src/models/QuestSession");
const QuestCompletion = require("./src/models/QuestCompletion");
const User = require("./src/models/User");

// Controllers
const {
  getPartnerVenue,
  getPartnerQuests,
  createPartnerQuest,
  updatePartnerQuest,
  toggleQuestStatus,
} = require("./src/controllers/partnerQuestController");
const { getQuests } = require("./src/controllers/questController");
const { completeQuestAtomic } = require("./src/services/questCompletionService");

// Helper to simulate Express controller invocation
const makeRequest = async (
  handler,
  { params = {}, query = {}, body = {}, partner = null, user = null } = {}
) => {
  return new Promise((resolve) => {
    let statusCode = 200;
    const req = {
      params,
      query,
      body,
      partner,
      user,
      auth: partner
        ? { id: partner._id, role: "PARTNER", type: "PARTNER" }
        : user
        ? { id: user._id, role: user.role || "USER", type: "USER" }
        : null,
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

async function runPartnerQuestCreationTests() {
  console.log("==========================================================");
  console.log("🧪 DINEQUEST STEP 3A: PARTNER QUEST CREATION TEST SUITE");
  console.log("==========================================================\n");

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("MONGODB_URI not found in backend/.env");

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB ✅\n");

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

  const cleanup = {
    completions: [],
    sessions: [],
    quests: [],
    activities: [],
    experiences: [],
    partners: [],
    users: [],
  };

  try {
    console.log("1. Setting up partner and venue fixtures...");

    const partnerA = await Partner.create({
      businessName: "Quest Haven Cafe",
      ownerName: "Alice Owner",
      email: `alice_quest_${Date.now()}@dinequest.test`,
      phone: "9100000001",
      category: "Cafe",
      description: "Premier Board Game & Coffee Lounge",
      address: "123 Adventure Boulevard",
      city: "Aurangabad",
      latitude: 19.876,
      longitude: 75.343,
      password: "password123",
      status: "APPROVED",
      isActive: true,
      isVerified: true,
    });
    cleanup.partners.push(partnerA._id);

    const partnerB = await Partner.create({
      businessName: "Rival Sports Hub",
      ownerName: "Bob Owner",
      email: `bob_quest_${Date.now()}@dinequest.test`,
      phone: "9100000002",
      category: "Sports",
      description: "Indoor Turf and Badminton Arena",
      address: "456 Stadium Road",
      city: "Aurangabad",
      latitude: 19.880,
      longitude: 75.350,
      password: "password123",
      status: "APPROVED",
      isActive: true,
      isVerified: true,
    });
    cleanup.partners.push(partnerB._id);

    const inactivePartner = await Partner.create({
      businessName: "Suspended Diner",
      ownerName: "Charlie Suspended",
      email: `charlie_quest_${Date.now()}@dinequest.test`,
      phone: "9100000003",
      category: "Restaurant",
      address: "789 Closed Ave",
      city: "Aurangabad",
      latitude: 19.885,
      longitude: 75.355,
      password: "password123",
      status: "SUSPENDED",
      isActive: false,
      isVerified: false,
    });
    cleanup.partners.push(inactivePartner._id);

    const expA = await Experience.create({
      name: "Quest Haven Cafe Venue",
      partner: partnerA._id,
      category: "Cafe",
      description: "Cozy specialty coffee & tabletop adventures",
      address: "123 Adventure Boulevard",
      city: "Aurangabad",
      latitude: 19.876,
      longitude: 75.343,
      isActive: true,
    });
    cleanup.experiences.push(expA._id);

    const expB = await Experience.create({
      name: "Rival Arena Venue",
      partner: partnerB._id,
      category: "Cafe",
      description: "Sports cafe",
      address: "456 Stadium Road",
      city: "Aurangabad",
      latitude: 19.880,
      longitude: 75.350,
      isActive: true,
    });
    cleanup.experiences.push(expB._id);

    const actA = await BookableActivity.create({
      experience: expA._id,
      partner: partnerA._id,
      title: "VIP Board Game Room (2 Hours)",
      category: "Other",
      pricingType: "PER_SLOT",
      price: 500,
      slotDurationMinutes: 120,
      operatingHours: [{ dayOfWeek: 1, openTime: "10:00", closeTime: "22:00" }],
      minMembers: 2,
      maxMembers: 8,
      slotCapacity: 1,
      isActive: true,
    });
    cleanup.activities.push(actA._id);

    const actB = await BookableActivity.create({
      experience: expB._id,
      partner: partnerB._id,
      title: "Badminton Court 1",
      category: "Sports",
      pricingType: "PER_HOUR",
      price: 400,
      slotDurationMinutes: 60,
      operatingHours: [{ dayOfWeek: 1, openTime: "06:00", closeTime: "22:00" }],
      minMembers: 2,
      maxMembers: 4,
      slotCapacity: 1,
      isActive: true,
    });
    cleanup.activities.push(actB._id);

    const explorer = await User.create({
      name: "Explorer Dave",
      email: `dave_${Date.now()}@dinequest.test`,
      password: "password123",
      role: "USER",
      xp: 0,
      level: 1,
      adventureScore: 0,
    });
    cleanup.users.push(explorer._id);

    console.log("Fixtures created successfully ✅\n");

    // ----------------------------------------------------
    // TEST 1: Partner venue retrieval (GET /api/partners/venue)
    // ----------------------------------------------------
    console.log("2. Testing Partner Venue Retrieval (GET /api/partners/venue)...");
    const venueRes = await makeRequest(getPartnerVenue, { partner: partnerA });
    assert(venueRes.status === 200, "Partner A fetches venue with 200 OK");
    assert(venueRes.body.success === true, "Response reports success: true");
    assert(venueRes.body.venue?._id?.toString() === expA._id.toString(), "Primary venue matches expA");
    assert(venueRes.body.experiences?.length === 1, "Returns 1 owned experience");
    assert(venueRes.body.activities?.length === 1, "Returns 1 configured bookable activity");
    assert(venueRes.body.activities[0].title === "VIP Board Game Room (2 Hours)", "Activity matches actA");

    // ----------------------------------------------------
    // TEST 2 & 3: Quest Creation & Deterministic XP by Difficulty
    // ----------------------------------------------------
    console.log("\n3. Testing Partner Quest Creation & XP Enforcement (Easy, Medium, Hard)...");

    // 2A: Easy Quest -> 100 XP
    const questEasyRes = await makeRequest(createPartnerQuest, {
      partner: partnerA,
      body: {
        title: "Try the Signature Pour-Over",
        description: "Order any Ethiopian pour-over coffee and rate the tasting notes with your barista.",
        difficulty: "Easy",
        questType: "Daily",
        badgeName: "Coffee Initiate",
        publish: true,
      },
    });
    assert(questEasyRes.status === 201, "Easy quest created with 201 Created");
    assert(questEasyRes.body.quest.xpReward === 100, "Deterministic XP for Easy is strictly 100");
    assert(questEasyRes.body.quest.partner?.toString() === partnerA._id.toString(), "Quest.partner is set to Partner A");
    assert(questEasyRes.body.quest.isActive === true, "Quest.isActive is true (published)");
    cleanup.quests.push(questEasyRes.body.quest._id);

    // 2B: Medium Quest -> 150 XP
    const questMedRes = await makeRequest(createPartnerQuest, {
      partner: partnerA,
      body: {
        title: "Catan Champion Match",
        description: "Win a 4-player game of Settlers of Catan in the board game lounge.",
        difficulty: "Medium",
        questType: "Weekend",
        badgeName: "Hex Master",
        publish: true,
      },
    });
    assert(questMedRes.status === 201, "Medium quest created with 201 Created");
    assert(questMedRes.body.quest.xpReward === 150, "Deterministic XP for Medium is strictly 150");
    cleanup.quests.push(questMedRes.body.quest._id);

    // 2C: Hard Quest -> 200 XP with linked bookable activity & saved as Draft
    const questHardRes = await makeRequest(createPartnerQuest, {
      partner: partnerA,
      body: {
        title: "Dungeons & Dragons Marathon",
        description: "Survive a 4-hour epic dungeon crawl campaign in the VIP suite.",
        difficulty: "Hard",
        questType: "Special",
        badgeName: "Dragon Slayer",
        bookingActivity: actA._id.toString(),
        publish: false, // Save as Draft
      },
    });
    assert(questHardRes.status === 201, "Hard quest created as draft with 201 Created");
    assert(questHardRes.body.quest.xpReward === 200, "Deterministic XP for Hard is strictly 200");
    assert(questHardRes.body.quest.isActive === false, "Draft quest has isActive: false");
    assert(questHardRes.body.quest.bookingActivity?._id?.toString() === actA._id.toString(), "Linked to actA");
    cleanup.quests.push(questHardRes.body.quest._id);

    // ----------------------------------------------------
    // TEST 4: Rejection of questType = 'Sponsored' from Partner
    // ----------------------------------------------------
    console.log("\n4. Testing Sponsored Quest Rejection...");
    const sponsoredAttempt = await makeRequest(createPartnerQuest, {
      partner: partnerA,
      body: {
        title: "Fake Brand Sponsored Quest",
        description: "This should be rejected because partners cannot create sponsored quests.",
        difficulty: "Easy",
        questType: "Sponsored",
      },
    });
    assert(sponsoredAttempt.status === 400, "Rejects questType 'Sponsored' with 400 Bad Request");
    assert(
      sponsoredAttempt.body.message.includes("Sponsored"),
      "Error message mentions sponsored prohibition"
    );

    // ----------------------------------------------------
    // TEST 5, 6, 7, 8: Injection Protections (isSponsored, xpReward, createdByAdmin, partnerId)
    // ----------------------------------------------------
    console.log("\n5. Testing Injection Attacks & Server Controls...");
    const maliciousPayload = await makeRequest(createPartnerQuest, {
      partner: partnerA,
      body: {
        title: "Malicious Exploit Quest",
        description: "Attempting to inject admin and economy fields into database.",
        difficulty: "Easy",
        // Malicious injected fields:
        isSponsored: true,
        sponsorName: "Sneaky Corp",
        xpReward: 999999,
        createdByAdmin: partnerB._id.toString(),
        partner: partnerB._id.toString(),
        partnerId: partnerB._id.toString(),
        verificationType: "EVENT_CODE",
        eventCodeHash: "fakehash123",
      },
    });
    assert(maliciousPayload.status === 201, "Quest creates with sanitized values (201)");
    const createdQuest = await Quest.findById(maliciousPayload.body.quest._id);
    cleanup.quests.push(createdQuest._id);

    assert(createdQuest.isSponsored === false, "Security: isSponsored is forced to false");
    assert(createdQuest.sponsorName === "", "Security: sponsorName is forced to empty string");
    assert(createdQuest.xpReward === 100, "Security: Injected 999999 XP overridden to deterministic 100 XP");
    assert(createdQuest.createdByAdmin === null, "Security: createdByAdmin is forced to null");
    assert(createdQuest.partner.equals(partnerA._id), "Security: Injected Partner B ID ignored; Partner A bound");
    assert(createdQuest.verificationType === "PARTNER_DYNAMIC", "Security: verificationType remains PARTNER_DYNAMIC");

    // ----------------------------------------------------
    // TEST 9: Cross-Partner Experience Rejection
    // ----------------------------------------------------
    console.log("\n6. Testing Cross-Partner Experience Protection...");
    const crossExpAttempt = await makeRequest(createPartnerQuest, {
      partner: partnerA,
      body: {
        title: "Cross Experience Theft",
        description: "Attempting to create a quest anchored to Partner B's venue.",
        difficulty: "Easy",
        experienceId: expB._id.toString(),
      },
    });
    assert(crossExpAttempt.status === 403, "Partner A creating quest for expB returns 403 Forbidden");

    // ----------------------------------------------------
    // TEST 10: Cross-Partner BookableActivity Rejection
    // ----------------------------------------------------
    console.log("\n7. Testing Cross-Partner BookableActivity Protection...");
    const crossActAttempt = await makeRequest(createPartnerQuest, {
      partner: partnerA,
      body: {
        title: "Cross Activity Theft",
        description: "Attempting to link Partner B's badminton court to my cafe quest.",
        difficulty: "Easy",
        bookingActivity: actB._id.toString(),
      },
    });
    assert(crossActAttempt.status === 403, "Partner A linking actB returns 403 Forbidden");

    // ----------------------------------------------------
    // TEST 11: Inactive / Suspended Partner Rejection
    // ----------------------------------------------------
    console.log("\n8. Testing Inactive / Suspended Partner Rejection...");
    const inactiveAttempt = await makeRequest(createPartnerQuest, {
      partner: inactivePartner,
      body: {
        title: "Suspended Partner Quest",
        description: "Should not be able to create anything while suspended.",
        difficulty: "Easy",
      },
    });
    assert(inactiveAttempt.status === 403, "Suspended partner rejected with 403 Forbidden");

    // ----------------------------------------------------
    // TEST 12: Input Validation Guards
    // ----------------------------------------------------
    console.log("\n9. Testing Field Validation Rules...");
    const shortTitle = await makeRequest(createPartnerQuest, {
      partner: partnerA,
      body: { title: "Hi", description: "Valid long description for this quest." },
    });
    assert(shortTitle.status === 400, "Title < 3 chars returns 400");

    const shortDesc = await makeRequest(createPartnerQuest, {
      partner: partnerA,
      body: { title: "Valid Title", description: "Short" },
    });
    assert(shortDesc.status === 400, "Description < 10 chars returns 400");

    const badDifficulty = await makeRequest(createPartnerQuest, {
      partner: partnerA,
      body: { title: "Valid Title", description: "Valid long description for this quest.", difficulty: "Nightmare" },
    });
    assert(badDifficulty.status === 400, "Invalid difficulty returns 400");

    const badDates = await makeRequest(createPartnerQuest, {
      partner: partnerA,
      body: {
        title: "Valid Title",
        description: "Valid long description for this quest.",
        startDate: new Date("2026-10-01"),
        endDate: new Date("2026-09-01"), // Before start
      },
    });
    assert(badDates.status === 400, "endDate <= startDate returns 400");

    // ----------------------------------------------------
    // TEST 13: Partner Quest List & Cross-Partner Isolation
    // ----------------------------------------------------
    console.log("\n10. Testing Partner Quest List & Isolation (GET /api/partners/quests)...");
    const listA = await makeRequest(getPartnerQuests, { partner: partnerA });
    assert(listA.status === 200, "Partner A fetches quests with 200 OK");
    // Partner A has 4 created quests (Easy, Med, Hard-draft, Injected)
    assert(listA.body.count === 4, "Partner A sees exactly 4 quests");
    const hasDraft = listA.body.quests.some((q) => q.isActive === false);
    assert(hasDraft, "Partner A quest list includes drafts (isActive: false)");

    const listB = await makeRequest(getPartnerQuests, { partner: partnerB });
    assert(listB.status === 200, "Partner B fetches quests with 200 OK");
    assert(listB.body.count === 0, "Partner B sees 0 quests (complete isolation from Partner A)");

    // ----------------------------------------------------
    // TEST 14: Edit Ownership Protection (PUT /api/partners/quests/:id)
    // ----------------------------------------------------
    console.log("\n11. Testing Edit Ownership Protection...");
    const editPartnerBOnA = await makeRequest(updatePartnerQuest, {
      partner: partnerB,
      params: { id: questEasyRes.body.quest._id.toString() },
      body: { title: "Hacked by Partner B" },
    });
    assert(editPartnerBOnA.status === 403, "Partner B editing Partner A's quest returns 403 Forbidden");

    const editPartnerA = await makeRequest(updatePartnerQuest, {
      partner: partnerA,
      params: { id: questEasyRes.body.quest._id.toString() },
      body: {
        title: "Updated Signature Pour-Over",
        difficulty: "Medium", // Upgrade difficulty
      },
    });
    assert(editPartnerA.status === 200, "Partner A updates their own quest with 200 OK");
    assert(editPartnerA.body.quest.title === "Updated Signature Pour-Over", "Title updated correctly");
    assert(editPartnerA.body.quest.xpReward === 150, "XP dynamically updated to 150 for Medium");

    // ----------------------------------------------------
    // TEST 15: Publish / Pause Lifecycle (PATCH /api/partners/quests/:id/status)
    // ----------------------------------------------------
    console.log("\n12. Testing Publish / Pause Lifecycle (PATCH /status)...");
    const hardQuestId = questHardRes.body.quest._id.toString();
    // Initially Hard quest was draft (isActive: false)
    const publishRes = await makeRequest(toggleQuestStatus, {
      partner: partnerA,
      params: { id: hardQuestId },
      body: { isActive: true },
    });
    assert(publishRes.status === 200, "Publish status toggle returns 200 OK");
    assert(publishRes.body.quest.isActive === true, "Quest status is now published (isActive: true)");

    const pauseRes = await makeRequest(toggleQuestStatus, {
      partner: partnerA,
      params: { id: hardQuestId },
      body: { isActive: false },
    });
    assert(pauseRes.status === 200, "Pause status toggle returns 200 OK");
    assert(pauseRes.body.quest.isActive === false, "Quest status is now paused (isActive: false)");

    // ----------------------------------------------------
    // TEST 16 & 17: Explorer Public Visibility & Exclusion
    // ----------------------------------------------------
    console.log("\n13. Testing Public Explorer API Visibility (GET /api/quests)...");
    // Currently: questEasy (active), questMed (active), questHard (paused)
    const publicQuestsRes = await makeRequest(getQuests, {
      query: { experience: expA._id.toString() },
    });
    assert(publicQuestsRes.status === 200, "Public GET /api/quests returns 200 OK");
    const publicIds = publicQuestsRes.body.quests.map((q) => q._id.toString());

    assert(publicIds.includes(questEasyRes.body.quest._id.toString()), "Active quest Easy is visible to Explorers");
    assert(publicIds.includes(questMedRes.body.quest._id.toString()), "Active quest Med is visible to Explorers");
    assert(!publicIds.includes(hardQuestId), "Paused / draft quest Hard is EXCLUDED from public Explorers");

    // ----------------------------------------------------
    // TEST 18: QuestSession & Atomic Verification Pipeline Compatibility
    // ----------------------------------------------------
    console.log("\n14. Testing QuestSession & Dynamic Verification Compatibility...");
    // 1. Create QuestSession on Partner A's active quest
    const rawToken = "test_dynamic_token_1234567890abcdef";
    const rawPin = "584920";
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const pinHash = crypto.createHash("sha256").update(rawPin).digest("hex");
    const expiresAt = new Date(Date.now() + 90 * 1000); // 90s TTL

    const session = await QuestSession.create({
      user: explorer._id,
      quest: questMedRes.body.quest._id,
      experience: expA._id,
      status: "ACTIVE",
      verificationMethod: "PARTNER_DYNAMIC_QR",
      dynamicVerification: {
        tokenHash,
        pinHash,
        expiresAt,
        isUsed: false,
      },
    });
    cleanup.sessions.push(session._id);

    // 2. Partner A verifies session using dynamic code
    const completionResult = await completeQuestAtomic({
      sessionId: session._id.toString(),
      verificationCode: rawPin,
      partnerId: partnerA._id,
    });

    assert(completionResult.session.status === "COMPLETED", "Session successfully completed");
    assert(completionResult.reward.questXP === 150, "Awarded 150 quest XP matching Medium quest");
    assert(completionResult.completion.xpEarned === 150, "QuestCompletion record stores 150 XP");
    assert(completionResult.reward.adventureScore === 150, "User adventureScore incremented to 150");

    const updatedUser = await User.findById(explorer._id);
    assert(updatedUser.adventureScore === 150, "User adventureScore persisted in DB as 150");

    // Idempotency: duplicate completion rejected
    try {
      await completeQuestAtomic({
        sessionId: session._id.toString(),
        verificationCode: rawPin,
        partnerId: partnerA._id,
      });
      assert(false, "Duplicate verification must fail");
    } catch (err) {
      assert(err.message.includes("not active") || err.message.includes("completed"), "Replay attempt rejected cleanly");
    }

    console.log("\n15. Cleaning up test fixtures...");
    await QuestCompletion.deleteMany({ _id: { $in: cleanup.completions } });
    await QuestSession.deleteMany({ _id: { $in: cleanup.sessions } });
    await Quest.deleteMany({ _id: { $in: cleanup.quests } });
    await BookableActivity.deleteMany({ _id: { $in: cleanup.activities } });
    await Experience.deleteMany({ _id: { $in: cleanup.experiences } });
    await Partner.deleteMany({ _id: { $in: cleanup.partners } });
    await User.deleteMany({ _id: { $in: cleanup.users } });
    console.log("All test fixtures cleaned up cleanly ✅");

    console.log("\n==========================================================");
    console.log(`📊 RESULTS: ${passed} PASSED | ${failed} FAILED`);
    console.log("==========================================================\n");

    await mongoose.disconnect();
    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error("Test execution failed with error:", err);
    // Emergency cleanup
    try {
      await QuestCompletion.deleteMany({ _id: { $in: cleanup.completions } });
      await QuestSession.deleteMany({ _id: { $in: cleanup.sessions } });
      await Quest.deleteMany({ _id: { $in: cleanup.quests } });
      await BookableActivity.deleteMany({ _id: { $in: cleanup.activities } });
      await Experience.deleteMany({ _id: { $in: cleanup.experiences } });
      await Partner.deleteMany({ _id: { $in: cleanup.partners } });
      await User.deleteMany({ _id: { $in: cleanup.users } });
      await mongoose.disconnect();
    } catch (cleanErr) {
      // Ignore
    }
    process.exit(1);
  }
}

runPartnerQuestCreationTests();
