const path = require("path");
module.paths.push(path.join(__dirname, "../node_modules"));

require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mongoose = require("mongoose");

// Models
const User = require("../src/models/User");
const Partner = require("../src/models/Partner");
const Experience = require("../src/models/Experience");
const Quest = require("../src/models/Quest");
const QuestSession = require("../src/models/QuestSession");
const QuestCompletion = require("../src/models/QuestCompletion");
const Badge = require("../src/models/Badge");
const LeaderboardSnapshot = require("../src/models/LeaderboardSnapshot");

// Known dev/test accounts to safely exclude from public leaderboards
const KNOWN_TEST_EMAILS = [
  "test@dinequest.com",
  "qrtest@dinequest.com",
  "test_admin_phase1@dinequest.com",
];

async function runMigration() {
  const isDryRun = process.argv.includes("--dry-run");

  console.log("==========================================================");
  console.log(`🚀 DINEQUEST PRODUCTION PHASE 3 MIGRATION ${isDryRun ? "[DRY RUN PREVIEW]" : "[LIVE EXECUTION]"}`);
  console.log("==========================================================\n");

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is not defined in backend/.env");
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB Atlas replica set ✅\n");

  const report = {
    mode: isDryRun ? "DRY_RUN (No changes applied)" : "LIVE (Changes committed)",
    usersToReceiveRole: [],
    usersPreservingAdmin: [],
    testUsersToFlag: [],
    experiencesReceivingLocation: [],
    partnersReceivingLocation: [],
    badgesToInsert: [],
    questsToDeactivate: [],
    staleSessionsToExpire: [],
    legacyCompletionsToBackfill: [],
    indexesToSync: [],
    unmigratableRecords: [],
  };

  // =========================================================================
  // 1. AUDIT USERS: ROLE BACKFILL & TEST USER FLAGGING
  // =========================================================================
  const allUsers = await User.find({}).lean();
  for (const user of allUsers) {
    // Check role
    if (!user.role) {
      report.usersToReceiveRole.push({
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        currentRole: "undefined",
        targetRole: "USER",
      });
    } else if (user.role === "ADMIN") {
      report.usersPreservingAdmin.push({
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: "ADMIN",
      });
    }

    // Check test account flag
    if (KNOWN_TEST_EMAILS.includes(user.email.toLowerCase())) {
      if (!user.isTestUser) {
        report.testUsersToFlag.push({
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          currentIsTestUser: !!user.isTestUser,
          targetIsTestUser: true,
        });
      }
    }
  }

  // =========================================================================
  // 2. AUDIT EXPERIENCES: GEOJSON POINT BACKFILL & VALIDATION
  // =========================================================================
  const allExperiences = await Experience.find({}).lean();
  for (const exp of allExperiences) {
    const lat = exp.latitude;
    const lng = exp.longitude;

    // Validate coordinates
    if (typeof lat !== "number" || typeof lng !== "number" || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      report.unmigratableRecords.push({
        collection: "experiences",
        id: exp._id.toString(),
        name: exp.name,
        reason: `Invalid coordinates: lat=${lat}, lng=${lng}`,
      });
      continue;
    }

    const hasValidLocation =
      exp.location &&
      exp.location.type === "Point" &&
      Array.isArray(exp.location.coordinates) &&
      exp.location.coordinates.length === 2;

    if (!hasValidLocation) {
      report.experiencesReceivingLocation.push({
        id: exp._id.toString(),
        name: exp.name,
        city: exp.city,
        latitude: lat,
        longitude: lng,
        targetCoordinates: [lng, lat], // GeoJSON order: [longitude, latitude]
      });
    }
  }

  // =========================================================================
  // 3. AUDIT PARTNERS: GEOJSON POINT BACKFILL & VALIDATION
  // =========================================================================
  const allPartners = await Partner.find({}).lean();
  for (const partner of allPartners) {
    const lat = partner.latitude;
    const lng = partner.longitude;

    if (typeof lat !== "number" || typeof lng !== "number" || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      report.unmigratableRecords.push({
        collection: "partners",
        id: partner._id.toString(),
        name: partner.businessName,
        reason: `Invalid coordinates: lat=${lat}, lng=${lng}`,
      });
      continue;
    }

    const hasValidLocation =
      partner.location &&
      partner.location.type === "Point" &&
      Array.isArray(partner.location.coordinates) &&
      partner.location.coordinates.length === 2;

    if (!hasValidLocation) {
      report.partnersReceivingLocation.push({
        id: partner._id.toString(),
        businessName: partner.businessName,
        city: partner.city,
        latitude: lat,
        longitude: lng,
        targetCoordinates: [lng, lat],
      });
    }
  }

  // =========================================================================
  // 4. AUDIT BADGES: MISSING "Coffee Explorer" BADGE SEEDING
  // =========================================================================
  const coffeeExplorerBadge = await Badge.findOne({ name: "Coffee Explorer" }).lean();
  if (!coffeeExplorerBadge) {
    report.badgesToInsert.push({
      name: "Coffee Explorer",
      description: "Discover artisanal coffee houses and complete cafe challenges.",
      icon: "☕",
      requirementType: "QUEST_COUNT",
      requirementValue: 2,
      xpReward: 100,
      isActive: true,
    });
  }

  // =========================================================================
  // 5. AUDIT QUESTS: DEACTIVATE "Live Partner Test Quest"
  // =========================================================================
  const liveTestQuest = await Quest.findOne({ title: "Live Partner Test Quest" }).lean();
  if (liveTestQuest && liveTestQuest.isActive) {
    report.questsToDeactivate.push({
      id: liveTestQuest._id.toString(),
      title: liveTestQuest.title,
      description: liveTestQuest.description,
      currentIsActive: true,
      targetIsActive: false,
    });
  }

  // =========================================================================
  // 6. AUDIT QUEST SESSIONS: EXPIRE STALE ACTIVE SESSIONS (>24 HOURS)
  // =========================================================================
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const staleSessions = await QuestSession.find({
    status: "ACTIVE",
    createdAt: { $lt: oneDayAgo },
  }).lean();

  for (const s of staleSessions) {
    report.staleSessionsToExpire.push({
      id: s._id.toString(),
      userId: s.user?.toString(),
      questId: s.quest?.toString(),
      createdAt: s.createdAt,
      ageHours: Math.round((Date.now() - new Date(s.createdAt).getTime()) / (1000 * 60 * 60)),
    });
  }

  // =========================================================================
  // 7. AUDIT LEGACY COMPLETIONS: SET verificationMethod = "QR_LEGACY"
  // =========================================================================
  const legacyCompletions = await QuestCompletion.find({
    $or: [
      { verificationMethod: { $exists: false } },
      { verificationMethod: null },
      { verificationMethod: "" },
    ],
  }).lean();

  for (const c of legacyCompletions) {
    report.legacyCompletionsToBackfill.push({
      id: c._id.toString(),
      userId: c.user?.toString(),
      questId: c.quest?.toString(),
      xpEarned: c.xpEarned,
      completedAt: c.completedAt,
      currentMethod: c.verificationMethod || "undefined",
      targetMethod: "QR_LEGACY",
    });
  }

  // =========================================================================
  // 8. AUDIT INDEXES
  // =========================================================================
  report.indexesToSync = [
    { model: "User", indexes: ["{ adventureScore: -1, xp: -1, createdAt: 1 }", "{ city: 1, adventureScore: -1, xp: -1, createdAt: 1 }", "{ isTestUser: 1 }", "{ role: 1 }"] },
    { model: "Partner", indexes: ["{ location: '2dsphere' }", "{ city: 1, isActive: 1 }", "{ isActive: 1 }"] },
    { model: "Experience", indexes: ["{ location: '2dsphere' }", "{ isActive: 1, createdAt: -1 }", "{ partner: 1, isActive: 1 }", "{ city: 1, isActive: 1 }"] },
    { model: "Quest", indexes: ["{ isActive: 1, createdAt: -1 }", "{ experience: 1, isActive: 1 }", "{ badgeName: 1 }"] },
    { model: "QuestSession", indexes: ["{ status: 1, expiresAt: 1 }", "{ user: 1, createdAt: -1 }"] },
    { model: "QuestCompletion", indexes: ["{ user: 1, completedAt: -1 }", "{ session: 1 }", "{ verifiedBy: 1, completedAt: -1 }"] },
    { model: "Badge", indexes: ["{ isActive: 1, requirementType: 1, requirementValue: 1 }"] },
    { model: "LeaderboardSnapshot", indexes: ["{ scope: 1, city: 1, rank: 1 }"] },
  ];

  // =========================================================================
  // DISPLAY SAFETY REPORT
  // =========================================================================
  console.log("==========================================================");
  console.log("📊 MIGRATION SAFETY AUDIT & EXECUTION PLAN");
  console.log("==========================================================\n");

  console.log(`1. USERS TO RECEIVE EXPLICIT ROLE "USER" (${report.usersToReceiveRole.length}):`);
  report.usersToReceiveRole.forEach((u, i) => {
    console.log(`   [${i + 1}] ${u.name} <${u.email}> (ID: ${u.id}) -> role: "USER"`);
  });
  console.log(`   * Preserved ADMIN users (${report.usersPreservingAdmin.length}): ${report.usersPreservingAdmin.map(a => `${a.name} <${a.email}>`).join(", ")}\n`);

  console.log(`2. TEST USERS TO BE FLAGGED (${report.testUsersToFlag.length}):`);
  report.testUsersToFlag.forEach((u, i) => {
    console.log(`   [${i + 1}] ${u.name} <${u.email}> (ID: ${u.id}) -> isTestUser: true (Excluded from public leaderboard)`);
  });
  console.log("");

  console.log(`3. EXPERIENCES RECEIVING GEOJSON LOCATION (${report.experiencesReceivingLocation.length}):`);
  report.experiencesReceivingLocation.forEach((e, i) => {
    console.log(`   [${i + 1}] "${e.name}" (${e.city}) -> Point coordinates: [${e.targetCoordinates.join(", ")}]`);
  });
  console.log("");

  console.log(`4. PARTNERS RECEIVING GEOJSON LOCATION (${report.partnersReceivingLocation.length}):`);
  report.partnersReceivingLocation.forEach((p, i) => {
    console.log(`   [${i + 1}] "${p.businessName}" (${p.city}) -> Point coordinates: [${p.targetCoordinates.join(", ")}]`);
  });
  console.log("");

  console.log(`5. MISSING BADGES TO BE INSERTED (${report.badgesToInsert.length}):`);
  report.badgesToInsert.forEach((b, i) => {
    console.log(`   [${i + 1}] "${b.name}" (${b.icon}) -> Req: ${b.requirementType} >= ${b.requirementValue} (+${b.xpReward} XP)`);
  });
  console.log("");

  console.log(`6. TEST QUESTS TO BE DEACTIVATED (${report.questsToDeactivate.length}):`);
  report.questsToDeactivate.forEach((q, i) => {
    console.log(`   [${i + 1}] "${q.title}" (ID: ${q.id}) -> isActive: false (Historical completions & XP preserved)`);
  });
  console.log("");

  console.log(`7. STALE ACTIVE SESSIONS TO EXPIRE (${report.staleSessionsToExpire.length}):`);
  report.staleSessionsToExpire.forEach((s, i) => {
    console.log(`   [${i + 1}] Session ID: ${s.id} (Age: ${s.ageHours}h, User: ${s.userId}) -> status: "EXPIRED"`);
  });
  console.log("");

  console.log(`8. LEGACY COMPLETIONS TO BACKFILL METADATA (${report.legacyCompletionsToBackfill.length}):`);
  report.legacyCompletionsToBackfill.forEach((c, i) => {
    console.log(`   [${i + 1}] Completion ID: ${c.id} (User: ${c.userId}, Quest: ${c.questId}) -> verificationMethod: "QR_LEGACY"`);
  });
  console.log("");

  console.log(`9. UNMIGRATABLE RECORDS DETECTED (${report.unmigratableRecords.length}):`);
  if (report.unmigratableRecords.length === 0) {
    console.log("   Zero unmigratable or corrupted records detected. Safe to proceed! ✅\n");
  } else {
    report.unmigratableRecords.forEach((r, i) => {
      console.log(`   [${i + 1}] ${r.collection} ${r.id}: ${r.reason}`);
    });
    console.log("   ❌ ABORTING: Cannot proceed with unmigratable records!\n");
    await mongoose.disconnect();
    process.exit(1);
  }

  console.log(`10. PRODUCTION INDEXES TO SYNCHRONIZE (${report.indexesToSync.reduce((acc, curr) => acc + curr.indexes.length, 0)} total indexes):`);
  report.indexesToSync.forEach((item) => {
    console.log(`   - Model ${item.model}: ${item.indexes.join(", ")}`);
  });
  console.log("");

  // =========================================================================
  // IF DRY RUN -> STOP HERE
  // =========================================================================
  if (isDryRun) {
    console.log("==========================================================");
    console.log("🔍 DRY RUN COMPLETED SUCCESSFULLY. NO DATA WAS MODIFIED.");
    console.log("==========================================================\n");
    await mongoose.disconnect();
    return;
  }

  // =========================================================================
  // LIVE EXECUTION (Only executed when NOT dry-run)
  // =========================================================================
  console.log("==========================================================");
  console.log("⚡ EXECUTING LIVE DATABASE MIGRATION...");
  console.log("==========================================================\n");

  // 1. Apply user roles
  if (report.usersToReceiveRole.length > 0) {
    const roleRes = await User.updateMany(
      { role: { $exists: false } },
      { $set: { role: "USER" } }
    );
    console.log(`  [1/7] User roles backfilled: ${roleRes.modifiedCount} updated ✅`);
  }

  // 2. Flag test users
  if (report.testUsersToFlag.length > 0) {
    const testRes = await User.updateMany(
      { email: { $in: KNOWN_TEST_EMAILS.map(e => new RegExp(`^${e}$`, "i")) } },
      { $set: { isTestUser: true } }
    );
    console.log(`  [2/7] Test users flagged: ${testRes.modifiedCount} updated ✅`);
  }

  // 3. Backfill Experience GeoJSON locations
  for (const item of report.experiencesReceivingLocation) {
    await Experience.updateOne(
      { _id: item.id },
      { $set: { location: { type: "Point", coordinates: item.targetCoordinates } } }
    );
  }
  console.log(`  [3/7] Experience locations backfilled: ${report.experiencesReceivingLocation.length} updated ✅`);

  // 4. Backfill Partner GeoJSON locations
  for (const item of report.partnersReceivingLocation) {
    await Partner.updateOne(
      { _id: item.id },
      { $set: { location: { type: "Point", coordinates: item.targetCoordinates } } }
    );
  }
  console.log(`  [4/7] Partner locations backfilled: ${report.partnersReceivingLocation.length} updated ✅`);

  // 5. Seed missing badge
  for (const badgeData of report.badgesToInsert) {
    await Badge.create(badgeData);
  }
  console.log(`  [5/7] Badges seeded: ${report.badgesToInsert.length} created ✅`);

  // 6. Deactivate test quests
  for (const q of report.questsToDeactivate) {
    await Quest.updateOne({ _id: q.id }, { $set: { isActive: false } });
  }
  console.log(`  [6/7] Test quests deactivated: ${report.questsToDeactivate.length} updated ✅`);

  // 7. Expire stale sessions & backfill legacy completions
  for (const s of report.staleSessionsToExpire) {
    await QuestSession.updateOne({ _id: s.id }, { $set: { status: "EXPIRED" } });
  }
  for (const c of report.legacyCompletionsToBackfill) {
    await QuestCompletion.updateOne({ _id: c.id }, { $set: { verificationMethod: "QR_LEGACY" } });
  }
  console.log(`  [7/7] Stale sessions expired (${report.staleSessionsToExpire.length}) & legacy completions updated (${report.legacyCompletionsToBackfill.length}) ✅`);

  // 8. Synchronize all indexes
  console.log("\nSynchronizing and building production indexes...");
  await User.syncIndexes();
  await Partner.syncIndexes();
  await Experience.syncIndexes();
  await Quest.syncIndexes();
  await QuestSession.syncIndexes();
  await QuestCompletion.syncIndexes();
  await Badge.syncIndexes();
  await LeaderboardSnapshot.syncIndexes();
  console.log("All production indexes successfully built and synchronized ✅");

  console.log("\n==========================================================");
  console.log("🎉 LIVE MIGRATION FINISHED SUCCESSFULLY");
  console.log("==========================================================\n");

  await mongoose.disconnect();
}

runMigration().catch(err => {
  console.error("Migration failed:", err);
  process.exit(1);
});
