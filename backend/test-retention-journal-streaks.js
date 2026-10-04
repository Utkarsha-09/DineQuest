const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

// Models
const User = require("./src/models/User");
const Partner = require("./src/models/Partner");
const Experience = require("./src/models/Experience");
const Quest = require("./src/models/Quest");
const QuestSession = require("./src/models/QuestSession");
const QuestCompletion = require("./src/models/QuestCompletion");

// Controllers & Services
const {
  getUserProfile,
  getPublicProfile,
  getUserQuestHistory,
  getUserCompletedQuestIds,
} = require("./src/controllers/userController");

const {
  completeQuestAtomic,
} = require("./src/services/questCompletionService");

const {
  getDiscoveryFeed,
  getDiscoveryMap,
  searchDiscovery,
} = require("./src/controllers/discoveryController");

// Helper to simulate Express controller invocation
const makeRequest = async (
  handler,
  { params = {}, query = {}, body = {}, user = null, partner = null, auth = null } = {}
) => {
  return new Promise((resolve) => {
    let statusCode = 200;
    const req = {
      params,
      query,
      body,
      user,
      partner,
      auth: auth || (user
        ? { id: user._id, role: user.role || "USER", type: "USER" }
        : partner
        ? { id: partner._id, role: "PARTNER", type: "PARTNER" }
        : null),
      headers: {},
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
    };

    const next = (err) => {
      resolve({ status: err.statusCode || 500, body: { message: err.message, error: err } });
    };

    handler(req, res, next).catch(next);
  });
};

async function runTests() {
  console.log("\n==================================================");
  console.log("DINEQUEST STEP 5: RETENTION & TRAVEL JOURNAL TESTS");
  console.log("==================================================\n");

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("MONGODB_URI not configured");
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB Atlas ?\n");

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`? PASS: ${message}`);
      passed++;
    } else {
      console.error(`? FAIL: ${message}`);
      failed++;
    }
  }

  // Cleanup old test data
  const testTag = `retention-test-${Date.now()}`;
  await User.deleteMany({ email: { $regex: /retention.*@test\.com/ } });
  await Experience.deleteMany({ name: { $regex: /Retention Test/ } });
  await Quest.deleteMany({ title: { $regex: /Retention Quest/ } });

  let testUserA;
  let testUserB;
  let testPartner;
  let testExperience;
  let testQuests = [];

  try {
    // -----------------------------------------------------------------
    // SETUP FIXTURES
    // -----------------------------------------------------------------
    testPartner = await Partner.create({
      businessName: "Retention Partner Lounge",
      ownerName: "Retention Owner",
      email: `partner-${testTag}@test.com`,
      password: "password123",
      contactNumber: "9988776655",
      category: "Cafe",
      address: "100 MG Road",
      city: "Aurangabad",
      latitude: 19.8762,
      longitude: 75.3433,
      isVerified: true,
      isActive: true,
    });

    testExperience = await Experience.create({
      name: "Retention Test Experience",
      category: "Cafe",
      address: "100 MG Road",
      city: "Aurangabad",
      latitude: 19.8762,
      longitude: 75.3433,
      location: {
        type: "Point",
        coordinates: [75.3433, 19.8762],
      },
      partner: testPartner._id,
      isActive: true,
      xpReward: 120,
    });

    testUserA = await User.create({
      name: "Alice Explorer",
      email: `alice-${testTag}@test.com`,
      password: "hashedpassword123",
      username: `alice_${Date.now()}`.slice(0, 20),
      publicId: `dq_alice_${Date.now()}`.slice(0, 20),
      city: "Aurangabad",
      role: "USER",
      xp: 0,
      level: 1,
      adventureScore: 0,
      currentStreak: 0,
      bestStreak: 0,
      lastActiveDate: null,
    });

    testUserB = await User.create({
      name: "Bob Explorer",
      email: `bob-${testTag}@test.com`,
      password: "hashedpassword123",
      username: `bob_${Date.now()}`.slice(0, 20),
      publicId: `dq_bob_${Date.now()}`.slice(0, 20),
      city: "Aurangabad",
      role: "USER",
      xp: 0,
      level: 1,
      adventureScore: 0,
    });

    for (let i = 1; i <= 5; i++) {
      const q = await Quest.create({
        title: `Retention Quest ${i}`,
        description: `Description for quest ${i}`,
        experience: testExperience._id,
        partner: testPartner._id,
        category: "CAFE",
        questType: "Daily",
        difficulty: "Easy",
        verificationType: "LOCATION",
        xpReward: 100 * i,
        isActive: true,
      });
      testQuests.push(q);
    }

    // -----------------------------------------------------------------
    // SUITE 1: SERVER-AUTHORITATIVE STREAK ENGINE
    // -----------------------------------------------------------------
    console.log("\n--- SUITE 1: SERVER-AUTHORITATIVE STREAK ENGINE ---");

    // Test 1.1: First completion sets streak = 1, bestStreak = 1, today's date
    const session1 = await QuestSession.create({
      user: testUserA._id,
      quest: testQuests[0]._id,
      experience: testExperience._id,
      status: "ACTIVE",
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const res1 = await completeQuestAtomic({
      sessionId: session1._id,
      verificationMethod: "LOCATION",
    });

    assert(res1.streak.currentStreak === 1, "First completion sets currentStreak = 1");
    assert(res1.streak.bestStreak === 1, "First completion sets bestStreak = 1");
    assert(res1.streak.streakIncremented === true, "First completion sets streakIncremented = true");
    const todayUTC = new Date().toISOString().slice(0, 10);
    assert(res1.streak.lastActiveDate === todayUTC, `First completion records lastActiveDate = ${todayUTC}`);

    // Verify in database
    const dbUserAfter1 = await User.findById(testUserA._id);
    assert(dbUserAfter1.currentStreak === 1, "DB User has currentStreak = 1");
    assert(dbUserAfter1.bestStreak === 1, "DB User has bestStreak = 1");
    assert(dbUserAfter1.lastActiveDate === todayUTC, "DB User has lastActiveDate set to UTC date");

    // Test 1.2: Same UTC calendar day completion maintains streak
    const session2 = await QuestSession.create({
      user: testUserA._id,
      quest: testQuests[1]._id,
      experience: testExperience._id,
      status: "ACTIVE",
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const res2 = await completeQuestAtomic({
      sessionId: session2._id,
      verificationMethod: "LOCATION",
    });

    assert(res2.streak.currentStreak === 1, "Same-day completion preserves currentStreak = 1");
    assert(res2.streak.bestStreak === 1, "Same-day completion preserves bestStreak = 1");
    assert(res2.streak.streakIncremented === false, "Same-day completion sets streakIncremented = false");

    // Test 1.3: Consecutive UTC day completion increments streak
    // Simulate user completed yesterday
    const yesterdayDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    await User.findByIdAndUpdate(testUserA._id, {
      $set: { lastActiveDate: yesterdayDate, currentStreak: 1, bestStreak: 1 },
    });

    const session3 = await QuestSession.create({
      user: testUserA._id,
      quest: testQuests[2]._id,
      experience: testExperience._id,
      status: "ACTIVE",
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const res3 = await completeQuestAtomic({
      sessionId: session3._id,
      verificationMethod: "LOCATION",
    });

    assert(res3.streak.currentStreak === 2, "Consecutive-day completion increments currentStreak to 2");
    assert(res3.streak.bestStreak === 2, "bestStreak increments to 2");
    assert(res3.streak.streakIncremented === true, "Consecutive-day completion sets streakIncremented = true");

    // Test 1.4: Missed day (>1 day gap) resets streak to 1, preserves bestStreak
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    await User.findByIdAndUpdate(testUserA._id, {
      $set: { lastActiveDate: threeDaysAgo, currentStreak: 5, bestStreak: 5 },
    });

    const session4 = await QuestSession.create({
      user: testUserA._id,
      quest: testQuests[3]._id,
      experience: testExperience._id,
      status: "ACTIVE",
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const res4 = await completeQuestAtomic({
      sessionId: session4._id,
      verificationMethod: "LOCATION",
    });

    assert(res4.streak.currentStreak === 1, "Missed day (>1 day gap) resets currentStreak to 1");
    assert(res4.streak.bestStreak === 5, "Missed day preserves historical bestStreak = 5");
    assert(res4.streak.streakIncremented === true, "Reset streak marks streakIncremented = true");

    // Test 1.5: bestStreak updates when currentStreak exceeds it
    await User.findByIdAndUpdate(testUserA._id, {
      $set: { lastActiveDate: yesterdayDate, currentStreak: 5, bestStreak: 5 },
    });

    const session5 = await QuestSession.create({
      user: testUserA._id,
      quest: testQuests[4]._id,
      experience: testExperience._id,
      status: "ACTIVE",
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const res5 = await completeQuestAtomic({
      sessionId: session5._id,
      verificationMethod: "LOCATION",
    });

    assert(res5.streak.currentStreak === 6, "New consecutive day increments streak to 6");
    assert(res5.streak.bestStreak === 6, "bestStreak updates to 6 when currentStreak exceeds it");

    // -----------------------------------------------------------------
    // SUITE 2: USER PROFILE & STREAK SERIALIZATION
    // -----------------------------------------------------------------
    console.log("\n--- SUITE 2: USER PROFILE & STREAK SERIALIZATION ---");

    const profileRes = await makeRequest(getUserProfile, {
      params: { userId: testUserA._id.toString() },
      user: testUserA,
    });

    assert(profileRes.status === 200, "getUserProfile returns 200 OK");
    assert(profileRes.body.profile.currentStreak === 6, "getUserProfile includes authoritative currentStreak = 6");
    assert(profileRes.body.profile.bestStreak === 6, "getUserProfile includes authoritative bestStreak = 6");
    assert(profileRes.body.profile.lastActiveDate === todayUTC, "getUserProfile includes lastActiveDate");
    assert(profileRes.body.profile.completedQuests === 5, "getUserProfile includes accurate completedQuests = 5");

    const publicProfileRes = await makeRequest(getPublicProfile, {
      params: { identifier: testUserA.publicId },
    });

    assert(publicProfileRes.status === 200, "getPublicProfile returns 200 OK");
    assert(publicProfileRes.body.publicProfile.currentStreak === 6, "getPublicProfile includes currentStreak");
    assert(publicProfileRes.body.publicProfile.bestStreak === 6, "getPublicProfile includes bestStreak");

    // -----------------------------------------------------------------
    // SUITE 3: TRAVEL JOURNAL / ME HISTORY ENDPOINT
    // -----------------------------------------------------------------
    console.log("\n--- SUITE 3: TRAVEL JOURNAL / ME HISTORY ENDPOINT ---");

    // Test 3.1: Unauthenticated request rejected
    const unauthHistoryRes = await makeRequest(getUserQuestHistory, {});
    assert(unauthHistoryRes.status === 401, "GET /api/users/me/history unauthenticated returns 401");

    // Test 3.2: Authenticated request returns user's completions
    const authHistoryRes = await makeRequest(getUserQuestHistory, {
      user: testUserA,
    });

    assert(authHistoryRes.status === 200, "GET /api/users/me/history returns 200 OK");
    assert(Array.isArray(authHistoryRes.body.history), "history is an array");
    assert(authHistoryRes.body.history.length === 5, "User A has 5 completed quest records");
    assert(authHistoryRes.body.pagination.total === 5, "Pagination total is 5");
    assert(authHistoryRes.body.pagination.page === 1, "Pagination page is 1");

    // Test 3.3: Safe projection guarantees
    const firstHistoryItem = authHistoryRes.body.history[0];
    assert(firstHistoryItem.title.startsWith("Retention Quest"), "History entry has quest title");
    assert(firstHistoryItem.experienceName === "Retention Test Experience", "History entry has experience name");
    assert(typeof firstHistoryItem.xpEarned === "number", "History entry has xpEarned");
    assert(firstHistoryItem.completedAt !== undefined, "History entry has completedAt timestamp");
    assert(firstHistoryItem.eventCodeHash === undefined, "History entry DOES NOT expose eventCodeHash");
    assert(firstHistoryItem.dynamicVerification === undefined, "History entry DOES NOT expose dynamicVerification");

    // Test 3.4: User isolation: User B has 0 completions
    const userBHistoryRes = await makeRequest(getUserQuestHistory, {
      user: testUserB,
    });
    assert(userBHistoryRes.body.history.length === 0, "User B has 0 completion records (user isolation)");
    assert(userBHistoryRes.body.pagination.total === 0, "User B pagination total is 0");

    // Test 3.5: Pagination limit and page
    const pageHistoryRes = await makeRequest(getUserQuestHistory, {
      query: { page: 1, limit: 2 },
      user: testUserA,
    });
    assert(pageHistoryRes.body.history.length === 2, "History page limit=2 returns exactly 2 records");
    assert(pageHistoryRes.body.pagination.totalPages === 3, "Total pages is 3 for 5 items with limit 2");
    assert(pageHistoryRes.body.pagination.hasMore === true, "hasMore is true for page 1");

    // -----------------------------------------------------------------
    // SUITE 4: COMPLETED QUEST IDS ENDPOINT
    // -----------------------------------------------------------------
    console.log("\n--- SUITE 4: COMPLETED QUEST IDS ENDPOINT ---");

    const unauthIdsRes = await makeRequest(getUserCompletedQuestIds, {});
    assert(unauthIdsRes.status === 401, "GET /api/users/me/completed-ids unauthenticated returns 401");

    const authIdsRes = await makeRequest(getUserCompletedQuestIds, {
      user: testUserA,
    });

    assert(authIdsRes.status === 200, "GET /api/users/me/completed-ids returns 200 OK");
    assert(Array.isArray(authIdsRes.body.completedQuestIds), "completedQuestIds is an array");
    assert(authIdsRes.body.completedQuestIds.length === 5, "completedQuestIds contains all 5 completed quest IDs");

    const expectedId = testQuests[0]._id.toString();
    assert(authIdsRes.body.completedQuestIds.includes(expectedId), "completedQuestIds includes Quest 1 ID");

    // -----------------------------------------------------------------
    // SUITE 5: DISCOVERY ISCOMPLETED ANNOTATION
    // -----------------------------------------------------------------
    console.log("\n--- SUITE 5: DISCOVERY ISCOMPLETED ANNOTATION ---");

    // Create an uncompleted quest
    const uncompletedQuest = await Quest.create({
      title: "Retention Uncompleted Quest",
      description: "Alice has not completed this",
      experience: testExperience._id,
      partner: testPartner._id,
      category: "CAFE",
      questType: "Daily",
      difficulty: "Medium",
      verificationType: "LOCATION",
      xpReward: 300,
      isActive: true,
    });

    // Test 5.1: Authenticated feed annotates isCompleted: true for completed, false for uncompleted
    const authFeedRes = await makeRequest(getDiscoveryFeed, {
      query: { city: "Aurangabad", limit: 50 },
      user: testUserA,
    });

    assert(authFeedRes.status === 200, "Authenticated discovery feed returns 200 OK");
    const completedFeedItem = authFeedRes.body.items.find((i) => i.id === testQuests[0]._id.toString());
    const uncompletedFeedItem = authFeedRes.body.items.find((i) => i.id === uncompletedQuest._id.toString());

    assert(completedFeedItem && completedFeedItem.isCompleted === true, "Completed quest in feed has isCompleted: true");
    assert(uncompletedFeedItem && uncompletedFeedItem.isCompleted === false, "Uncompleted quest in feed has isCompleted: false");

    // Test 5.2: Anonymous feed returns isCompleted: false for all items
    const anonFeedRes = await makeRequest(getDiscoveryFeed, {
      query: { city: "Aurangabad", limit: 50 },
    });
    assert(anonFeedRes.status === 200, "Anonymous discovery feed returns 200 OK");
    const anonCompletedItem = anonFeedRes.body.items.find((i) => i.id === testQuests[0]._id.toString());
    assert(anonCompletedItem && anonCompletedItem.isCompleted === false, "Anonymous discovery returns isCompleted: false");

    // Test 5.3: Authenticated map annotates isCompleted
    const authMapRes = await makeRequest(getDiscoveryMap, {
      user: testUserA,
    });

    assert(authMapRes.status === 200, "Authenticated map returns 200 OK");
    const mapCompletedItem = authMapRes.body.items.find((i) => i.id === testQuests[0]._id.toString());
    const mapUncompletedItem = authMapRes.body.items.find((i) => i.id === uncompletedQuest._id.toString());
    assert(mapCompletedItem && mapCompletedItem.isCompleted === true, "Map item has isCompleted: true");
    assert(mapUncompletedItem && mapUncompletedItem.isCompleted === false, "Map item has isCompleted: false");

    // Test 5.4: Authenticated search annotates isCompleted
    const authSearchRes = await makeRequest(searchDiscovery, {
      query: { q: "Retention" },
      user: testUserA,
    });

    assert(authSearchRes.status === 200, "Authenticated search returns 200 OK");
    const searchCompletedItem = authSearchRes.body.items.find((i) => i.id === testQuests[0]._id.toString());
    const searchUncompletedItem = authSearchRes.body.items.find((i) => i.id === uncompletedQuest._id.toString());
    assert(searchCompletedItem && searchCompletedItem.isCompleted === true, "Search item has isCompleted: true");
    assert(searchUncompletedItem && searchUncompletedItem.isCompleted === false, "Search item has isCompleted: false");

  } finally {
    // Cleanup
    await User.deleteMany({ email: { $regex: /retention.*@test\.com/ } });
    await Experience.deleteMany({ name: { $regex: /Retention Test/ } });
    await Quest.deleteMany({ title: { $regex: /Retention Quest/ } });
    if (testExperience) {
      await QuestCompletion.deleteMany({ experience: testExperience._id });
      await QuestSession.deleteMany({ experience: testExperience._id });
    }
    if (testPartner) {
      await Partner.findByIdAndDelete(testPartner._id);
    }
    await mongoose.disconnect();
  }

  console.log("\n==================================================");
  console.log(`STEP 5 RETENTION TESTS COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log("==================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
