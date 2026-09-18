const path = require("path");
module.paths.push(path.join(__dirname, "node_modules"));
require("dotenv").config({ path: path.join(__dirname, ".env") });

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Models
const User = require("./src/models/User");
const Follow = require("./src/models/Follow");
const Conversation = require("./src/models/Conversation");
const Message = require("./src/models/Message");
const LeaderboardSnapshot = require("./src/models/LeaderboardSnapshot");

// Identity utilities
const {
  generatePublicId,
  normalizeUsername,
  sanitizeForUsername,
  isValidUsername,
} = require("./src/utils/identityUtils");

const BASE_URL = process.env.API_BASE_URL || "http://localhost:5000";

let testUserA = null;
let testUserB = null;
let tokenA = null;
let tokenB = null;

async function runTests() {
  console.log("==========================================================");
  console.log("🧪 DINEQUEST V1 SOCIAL IDENTITY & RELATIONSHIP TEST SUITE");
  console.log("==========================================================\n");

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("MONGODB_URI not found");
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET not found");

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

  try {
    // -------------------------------------------------------------
    // 1. IDENTITY UTILITIES TESTS
    // -------------------------------------------------------------
    console.log("--- TEST 1: Identity Utilities (Normalization, Validation, PublicId) ---");
    assert(normalizeUsername("  @Mudassir_Dev  ") === "mudassir_dev", "normalizeUsername strips @ and trims/lowercases");
    assert(sanitizeForUsername("John Doe!!") === "john_doe", "sanitizeForUsername converts spaces and special chars to single underscore slug");
    assert(isValidUsername("mudassir_dev"), "isValidUsername accepts valid 3-24 char alphanumeric/underscore");
    assert(!isValidUsername("ab"), "isValidUsername rejects < 3 chars");
    assert(!isValidUsername("a".repeat(25)), "isValidUsername rejects > 24 chars");
    assert(!isValidUsername("user-name"), "isValidUsername rejects hyphens");
    assert(!isValidUsername("user.name"), "isValidUsername rejects periods");

    const pid1 = generatePublicId();
    const pid2 = generatePublicId();
    assert(pid1.startsWith("dq_") && pid1.length === 11, `generatePublicId matches format dq_[8 hex chars] (${pid1})`);
    assert(pid1 !== pid2, "generatePublicId produces distinct unique IDs");

    // -------------------------------------------------------------
    // 2. USER REGISTRATION WITH USERNAME & PUBLIC ID
    // -------------------------------------------------------------
    console.log("\n--- TEST 2: Registration & Social Field Generation ---");
    const uniqueSuffix = Date.now().toString().slice(-6);
    const emailA = `social_test_a_${uniqueSuffix}@dinequest.com`;
    const emailB = `social_test_b_${uniqueSuffix}@dinequest.com`;
    const password = "Password123!";

    // Register User A with custom username
    const regResA = await fetch(`${BASE_URL}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Social Tester A",
        email: emailA,
        password,
        username: `social_a_${uniqueSuffix}`,
        city: "Mumbai",
      }),
    });
    const regDataA = await regResA.json();
    assert(regResA.status === 201, `User A registered successfully (HTTP ${regResA.status})`);
    assert(regDataA.user.username === `social_a_${uniqueSuffix}`, "User A received requested username");
    assert(regDataA.user.publicId && regDataA.user.publicId.startsWith("dq_"), "User A received unique publicId");
    assert(regDataA.user.followersCount === 0, "User A followersCount initialized to 0");
    assert(regDataA.user.followingCount === 0, "User A followingCount initialized to 0");
    assert(regDataA.user.friendsCount === 0, "User A friendsCount initialized to 0");
    testUserA = regDataA.user;

    // Register User B with invalid username (contains dash) -> expect 400
    const regResBInvalid = await fetch(`${BASE_URL}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Invalid User",
        email: `invalid_${uniqueSuffix}@dinequest.com`,
        password,
        username: "invalid-user-name",
      }),
    });
    assert(regResBInvalid.status === 400, "Registration rejected invalid username characters (HTTP 400)");

    // Register User B with duplicate username -> expect 409
    const regResBDup = await fetch(`${BASE_URL}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Dup User",
        email: `dup_${uniqueSuffix}@dinequest.com`,
        password,
        username: `social_a_${uniqueSuffix}`,
      }),
    });
    assert(regResBDup.status === 409, "Registration rejected duplicate username (HTTP 409)");

    // Register User B with valid username
    const regResB = await fetch(`${BASE_URL}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Social Tester B",
        email: emailB,
        password,
        username: `social_b_${uniqueSuffix}`,
        city: "Mumbai",
      }),
    });
    const regDataB = await regResB.json();
    assert(regResB.status === 201, `User B registered successfully (HTTP ${regResB.status})`);
    testUserB = regDataB.user;

    // Login User A and User B
    const loginResA = await fetch(`${BASE_URL}/api/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailA, password }),
    });
    const loginDataA = await loginResA.json();
    tokenA = loginDataA.token;
    assert(loginResA.status === 200, "User A login successful");
    assert(loginDataA.user.publicId === testUserA.publicId, "User A login payload contains publicId");
    assert(loginDataA.user.username === testUserA.username, "User A login payload contains username");

    const loginResB = await fetch(`${BASE_URL}/api/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailB, password }),
    });
    const loginDataB = await loginResB.json();
    tokenB = loginDataB.token;

    // -------------------------------------------------------------
    // 3. PUBLIC PROFILE & SENSITIVE FIELD MASKING
    // -------------------------------------------------------------
    console.log("\n--- TEST 3: Public Profile Query & Field Masking ---");
    // Query by publicId
    const pubRes1 = await fetch(`${BASE_URL}/api/users/public/${testUserB.publicId}`);
    const pubData1 = await pubRes1.json();
    assert(pubRes1.status === 200, "Public profile fetched by publicId");
    const p1 = pubData1.publicProfile;
    assert(p1.publicId === testUserB.publicId, "Profile matches target publicId");
    assert(p1.username === testUserB.username, "Profile matches target username");
    assert(p1._id === undefined, "CRITICAL: MongoDB _id is NOT exposed in public profile");
    assert(p1.id === undefined, "CRITICAL: id field is NOT exposed in public profile");
    assert(p1.email === undefined, "CRITICAL: email is NOT exposed in public profile");
    assert(p1.password === undefined, "CRITICAL: password is NOT exposed in public profile");
    assert(p1.role === undefined, "CRITICAL: role is NOT exposed in public profile");
    assert(p1.isTestUser === undefined, "CRITICAL: isTestUser is NOT exposed in public profile");

    // Query by @username
    const pubRes2 = await fetch(`${BASE_URL}/api/users/public/@${testUserB.username}`);
    const pubData2 = await pubRes2.json();
    assert(pubRes2.status === 200, "Public profile fetched by @username");
    assert(pubData2.publicProfile.publicId === testUserB.publicId, "Profile lookup by @username matches publicId");

    // Nonexistent identifier
    const pubRes404 = await fetch(`${BASE_URL}/api/users/public/dq_nonexistent999`);
    assert(pubRes404.status === 404, "Nonexistent publicId returns HTTP 404");

    // -------------------------------------------------------------
    // 4. FOLLOW / UNFOLLOW & MUTUAL FRIENDSHIP
    // -------------------------------------------------------------
    console.log("\n--- TEST 4: Follow, Unfollow, & Mutual Friend Mechanics ---");

    // 4a. Self-follow prevention
    const selfFollowRes = await fetch(`${BASE_URL}/api/social/follow/${testUserA.publicId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert(selfFollowRes.status === 400, "Self-follow rejected with HTTP 400");

    // 4b. User A follows User B
    const followRes = await fetch(`${BASE_URL}/api/social/follow/${testUserB.publicId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const followData = await followRes.json();
    assert(followRes.status === 200, "User A successfully followed User B");
    assert(followData.relationship.isFollowing === true, "Relationship isFollowing is true");
    assert(followData.relationship.isMutual === false, "Relationship isMutual is false (one-way)");

    // Verify User A profile has followingCount = 1
    const pResA = await fetch(`${BASE_URL}/api/users/public/${testUserA.publicId}`);
    const pDataA = await pResA.json();
    assert(pDataA.publicProfile.followingCount === 1, "User A followingCount incremented to 1");

    // Verify User B profile has followersCount = 1
    const pResB = await fetch(`${BASE_URL}/api/users/public/${testUserB.publicId}`);
    const pDataB = await pResB.json();
    assert(pDataB.publicProfile.followersCount === 1, "User B followersCount incremented to 1");

    // 4c. Duplicate follow rejection
    const dupFollowRes = await fetch(`${BASE_URL}/api/social/follow/${testUserB.publicId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert(dupFollowRes.status === 409, "Duplicate follow rejected with HTTP 409 Conflict");

    // 4d. Mutual follow: User B follows User A back -> Friendship formed!
    const mutualFollowRes = await fetch(`${BASE_URL}/api/social/follow/${testUserA.publicId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    const mutualData = await mutualFollowRes.json();
    assert(mutualFollowRes.status === 200, "User B successfully followed User A back");
    assert(mutualData.relationship.isMutual === true, "Relationship isMutual is now true");
    assert(mutualData.relationship.isFriend === true, "Relationship isFriend is now true");

    // Verify friendsCount incremented on both users
    const pMutualA = await (await fetch(`${BASE_URL}/api/users/public/${testUserA.publicId}`)).json();
    const pMutualB = await (await fetch(`${BASE_URL}/api/users/public/${testUserB.publicId}`)).json();
    assert(pMutualA.publicProfile.friendsCount === 1, "User A friendsCount incremented to 1");
    assert(pMutualB.publicProfile.friendsCount === 1, "User B friendsCount incremented to 1");

    // Check relationship state when User A views User B's public profile while authenticated
    const relRes = await fetch(`${BASE_URL}/api/users/public/${testUserB.publicId}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const relData = await relRes.json();
    assert(relData.publicProfile.relationship.isFollowing === true, "Auth profile view shows isFollowing = true");
    assert(relData.publicProfile.relationship.isFollowedBy === true, "Auth profile view shows isFollowedBy = true");
    assert(relData.publicProfile.relationship.isFriend === true, "Auth profile view shows isFriend = true");

    // 4e. Friends list endpoint
    const friendsRes = await fetch(`${BASE_URL}/api/social/friends/${testUserA.publicId}`);
    const friendsData = await friendsRes.json();
    assert(friendsRes.status === 200, "Fetched friends list successfully");
    assert(friendsData.count === 1, "Friends list contains 1 friend");
    assert(friendsData.friends[0].publicId === testUserB.publicId, "Friend in list is User B");
    assert(friendsData.friends[0]._id === undefined, "Friend record does NOT leak MongoDB _id");

    // 4f. Unfollow: User A unfollows User B -> Friendship broken, one-way remains (B still follows A)
    const unfollowRes = await fetch(`${BASE_URL}/api/social/unfollow/${testUserB.publicId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert(unfollowRes.status === 200, "User A unfollowed User B");

    // Verify counters after unfollow
    const pAfterA = await (await fetch(`${BASE_URL}/api/users/public/${testUserA.publicId}`)).json();
    const pAfterB = await (await fetch(`${BASE_URL}/api/users/public/${testUserB.publicId}`)).json();
    assert(pAfterA.publicProfile.followingCount === 0, "User A followingCount decremented to 0");
    assert(pAfterA.publicProfile.friendsCount === 0, "User A friendsCount decremented to 0");
    assert(pAfterB.publicProfile.followersCount === 0, "User B followersCount decremented to 0");
    assert(pAfterB.publicProfile.friendsCount === 0, "User B friendsCount decremented to 0");

    // -------------------------------------------------------------
    // 5. DIRECT MESSAGING FOUNDATION SCHEMA VALIDATION
    // -------------------------------------------------------------
    console.log("\n--- TEST 5: Direct Messaging Foundation Architecture ---");
    // Ensure Conversation and Message collections create documents correctly
    const uDocA = await User.findOne({ publicId: testUserA.publicId });
    const uDocB = await User.findOne({ publicId: testUserB.publicId });

    const convo = await Conversation.create({
      participants: [uDocA._id, uDocB._id],
      type: "DIRECT",
      lastMessage: {
        text: "Hey! Ready for the next quest?",
        sender: uDocA._id,
        sentAt: new Date(),
      },
      unreadCounts: new Map([[uDocB._id.toString(), 1]]),
    });
    assert(convo._id != null, "Conversation model created document successfully");
    assert(convo.participants.length === 2, "Conversation has 2 participants");
    assert(convo.unreadCounts.get(uDocB._id.toString()) === 1, "Unread counts tracked per participant");

    const msg = await Message.create({
      conversation: convo._id,
      sender: uDocA._id,
      text: "Hey! Ready for the next quest?",
      readBy: [{ user: uDocA._id, readAt: new Date() }],
    });
    assert(msg._id != null, "Message model created document successfully");
    assert(msg.text === "Hey! Ready for the next quest?", "Message text preserved");
    assert(msg.readBy.length === 1, "Message readBy recipient tracked");

    // Clean up conversation and message
    await Message.deleteMany({ conversation: convo._id });
    await Conversation.deleteOne({ _id: convo._id });
    assert(true, "Direct messaging foundation models verified and cleaned up");

    // -------------------------------------------------------------
    // 6. LEADERBOARD PUBLIC ID SANITIZATION
    // -------------------------------------------------------------
    console.log("\n--- TEST 6: Leaderboard Identity & Sanitization ---");
    const lbRes = await fetch(`${BASE_URL}/api/users/leaderboard`);
    const lbData = await lbRes.json();
    assert(lbRes.status === 200, "Leaderboard fetched successfully");
    if (lbData.leaderboard.length > 0) {
      const top = lbData.leaderboard[0];
      assert(top.publicId !== undefined, "Leaderboard entry has publicId");
      assert(top.username !== undefined, "Leaderboard entry has username");
      assert(top._id === undefined, "Leaderboard entry does NOT expose MongoDB _id");
      assert(top.id === undefined, "Leaderboard entry does NOT expose id");
    }

  } finally {
    // Clean up all test users and follows created during tests
    const testUsers = await User.find({
      $or: [
        { email: { $regex: /^social_test_/ } },
        { email: { $regex: /^invalid_/ } },
        { email: { $regex: /^dup_/ } },
        ...(testUserA?.publicId ? [{ publicId: testUserA.publicId }] : []),
        ...(testUserB?.publicId ? [{ publicId: testUserB.publicId }] : []),
      ],
    });

    if (testUsers.length > 0) {
      const ids = testUsers.map((u) => u._id);
      await Promise.all([
        Follow.deleteMany({
          $or: [{ follower: { $in: ids } }, { following: { $in: ids } }],
        }),
        LeaderboardSnapshot.deleteMany({ user: { $in: ids } }),
        User.deleteMany({ _id: { $in: ids } }),
      ]);
      console.log(`\nCleaned up ${testUsers.length} test user(s) and associated social records ✅`);
    }

    await mongoose.disconnect();
    console.log("Database connection closed cleanly.");
  }

  console.log("\n==========================================================");
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("==========================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
