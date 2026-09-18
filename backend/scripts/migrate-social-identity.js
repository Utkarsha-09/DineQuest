const path = require("path");
module.paths.push(path.join(__dirname, "../node_modules"));

require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mongoose = require("mongoose");

// Models
const User = require("../src/models/User");
const Follow = require("../src/models/Follow");
const Conversation = require("../src/models/Conversation");
const Message = require("../src/models/Message");

// Identity utilities
const {
  generatePublicId,
  normalizeUsername,
  isValidUsername,
} = require("../src/utils/identityUtils");

async function runSocialMigration() {
  const isDryRun = process.argv.includes("--dry-run");

  console.log("==========================================================");
  console.log(`🌐 DINEQUEST SOCIAL IDENTITY MIGRATION ${isDryRun ? "[DRY RUN PREVIEW]" : "[LIVE EXECUTION]"}`);
  console.log("==========================================================\n");

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is not defined in backend/.env");
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB Atlas replica set ✅\n");

  const allUsers = await User.find({}).lean();
  console.log(`Auditing ${allUsers.length} total users in database...\n`);

  // Track taken usernames and publicIds to avoid collisions
  const existingUsernames = new Set();
  const existingPublicIds = new Set();

  for (const u of allUsers) {
    if (u.username) existingUsernames.add(u.username.toLowerCase());
    if (u.publicId) existingPublicIds.add(u.publicId.toLowerCase());
  }

  const plannedUpdates = [];
  const alreadyMigrated = [];

  for (const user of allUsers) {
    let needsUpdate = false;
    const updateDoc = {};

    // 1. Username backfill
    if (!user.username) {
      needsUpdate = true;
      let rawBase = (user.name || user.email.split("@")[0] || "explorer")
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "_")
        .replace(/_+/g, "_")
        .replace(/^_+|_+$/g, "");

      if (rawBase.length < 3) rawBase = `explorer_${rawBase}`;
      rawBase = rawBase.slice(0, 18);

      let candidate = rawBase;
      let counter = 1;
      while (existingUsernames.has(candidate)) {
        candidate = `${rawBase}_${counter++}`;
      }

      existingUsernames.add(candidate);
      updateDoc.username = candidate;
    }

    // 2. PublicId backfill
    if (!user.publicId) {
      needsUpdate = true;
      let candidateId = generatePublicId();
      while (existingPublicIds.has(candidateId)) {
        candidateId = generatePublicId();
      }

      existingPublicIds.add(candidateId);
      updateDoc.publicId = candidateId;
    }

    // 3. Social counters backfill if missing
    if (user.followersCount === undefined) {
      needsUpdate = true;
      updateDoc.followersCount = 0;
    }
    if (user.followingCount === undefined) {
      needsUpdate = true;
      updateDoc.followingCount = 0;
    }
    if (user.friendsCount === undefined) {
      needsUpdate = true;
      updateDoc.friendsCount = 0;
    }

    // 4. Privacy defaults if missing
    if (!user.privacy) {
      needsUpdate = true;
      updateDoc.privacy = {
        profileVisibility: "PUBLIC",
        activityVisibility: "PUBLIC",
        allowMessagesFrom: "EVERYONE",
      };
    }

    if (needsUpdate) {
      plannedUpdates.push({
        userId: user._id,
        name: user.name,
        email: user.email,
        existingUsername: user.username || "(missing)",
        newUsername: updateDoc.username || user.username,
        existingPublicId: user.publicId || "(missing)",
        newPublicId: updateDoc.publicId || user.publicId,
        updateDoc,
      });
    } else {
      alreadyMigrated.push({
        userId: user._id,
        username: user.username,
        publicId: user.publicId,
      });
    }
  }

  // Display audit summary
  console.log(`[AUDIT SUMMARY]`);
  console.log(`  Total users scanned: ${allUsers.length}`);
  console.log(`  Already compliant:   ${alreadyMigrated.length}`);
  console.log(`  Requiring migration: ${plannedUpdates.length}\n`);

  if (plannedUpdates.length > 0) {
    console.log("Planned Changes:");
    for (const plan of plannedUpdates) {
      console.log(`  - Explorer: ${plan.name}`);
      console.log(`    Username: ${plan.existingUsername} -> ${plan.newUsername}`);
      console.log(`    PublicId: ${plan.existingPublicId} -> ${plan.newPublicId}`);
      console.log(`    Fields to set: ${Object.keys(plan.updateDoc).join(", ")}`);
    }
    console.log("");
  }

  if (isDryRun) {
    console.log("==========================================================");
    console.log("🔍 DRY RUN COMPLETE: 0 writes made to the database.");
    console.log("Run without '--dry-run' to apply these changes.");
    console.log("==========================================================");
  } else {
    console.log("Applying updates to database...");
    let updatedCount = 0;

    for (const plan of plannedUpdates) {
      await User.collection.updateOne({ _id: plan.userId }, { $set: plan.updateDoc });
      updatedCount++;
    }

    console.log(`Updated ${updatedCount} user records ✅\n`);

    console.log("Syncing database indexes...");
    await Promise.all([
      User.syncIndexes(),
      Follow.syncIndexes(),
      Conversation.syncIndexes(),
      Message.syncIndexes(),
    ]);
    console.log("Indexes synchronized across User, Follow, Conversation, Message ✅\n");

    console.log("==========================================================");
    console.log("🎉 LIVE MIGRATION COMPLETED SUCCESSFULLY");
    console.log("==========================================================");
  }

  await mongoose.disconnect();
  console.log("Database connection closed cleanly.");
}

runSocialMigration().catch((err) => {
  console.error("Migration failed with error:", err.message);
  process.exit(1);
});
