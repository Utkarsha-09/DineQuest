const path = require("path");
module.paths.push(path.join(__dirname, "node_modules"));
require("dotenv").config({ path: path.join(__dirname, ".env") });

const mongoose = require("mongoose");
const crypto = require("crypto");
const Quest = require("./src/models/Quest");
const Experience = require("./src/models/Experience");
const QuestSession = require("./src/models/QuestSession");
const QuestCompletion = require("./src/models/QuestCompletion");
const User = require("./src/models/User");
const Partner = require("./src/models/Partner");
const Badge = require("./src/models/Badge");
const { completeQuestAtomic } = require("./src/services/questCompletionService");

async function runModelTests() {
  console.log("==========================================================");
  console.log("🧪 DINEQUEST STEP 1: QUEST, EXPERIENCE & SESSION TEST SUITE");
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

  const cleanupIds = {
    experiences: [],
    quests: [],
    sessions: [],
    users: [],
    partners: [],
    badges: [],
    completions: [],
  };

  try {
    // -----------------------------------------------------------------------
    // SETUP: Create base test fixture experience, partner & user
    // -----------------------------------------------------------------------
    console.log("1. Setting up test fixtures...");

    const testAdminUser = await User.create({
      name: "Step 1 Admin Tester",
      email: `step1_admin_${Date.now()}@dinequest.test`,
      password: "password123",
      role: "ADMIN",
    });
    cleanupIds.users.push(testAdminUser._id);

    const testExplorerUser = await User.create({
      name: "Step 1 Explorer Tester",
      email: `step1_explorer_${Date.now()}@dinequest.test`,
      password: "password123",
      role: "USER",
      xp: 0,
      level: 1,
      adventureScore: 0,
      badges: [],
    });
    cleanupIds.users.push(testExplorerUser._id);

    const testPartner = await Partner.create({
      businessName: "Step 1 Test Bistro",
      ownerName: "Bistro Owner",
      email: `step1_bistro_${Date.now()}@dinequest.test`,
      phone: "9998887776",
      category: "Restaurant",
      description: "Artisanal bistro for testing",
      address: "100 Culinary Blvd",
      city: "Aurangabad",
      latitude: 19.8762,
      longitude: 75.3433,
      password: "hashedpassword123",
      status: "APPROVED",
      isActive: true,
      isVerified: true,
    });
    cleanupIds.partners.push(testPartner._id);

    // Standard Experience (associated with partner)
    const normalExperience = await Experience.create({
      name: "Standard Test Cafe",
      partner: testPartner._id,
      category: "Cafe",
      address: "123 Main St",
      city: "Aurangabad",
      latitude: 19.8762,
      longitude: 75.3433,
    });
    cleanupIds.experiences.push(normalExperience._id);

    // Free Outdoor / Adventure Experience (no partner)
    const outdoorExperience = await Experience.create({
      name: "Daulatabad Fort Trail",
      partner: null,
      category: "Restaurant", // enum Restaurant | Cafe
      description: "Historic fort trekking point",
      address: "Daulatabad Hill",
      city: "Aurangabad",
      latitude: 19.9431,
      longitude: 75.2114,
    });
    cleanupIds.experiences.push(outdoorExperience._id);

    // Sponsored Pop-up Experience
    const sponsoredExperience = await Experience.create({
      name: "Sponsored Pop-Up Arena",
      partner: null,
      category: "Restaurant",
      address: "456 Event Plaza",
      city: "Aurangabad",
      latitude: 19.8800,
      longitude: 75.3500,
      isSponsored: true,
      isTemporary: true,
      expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      hasBookableActivities: true,
      bookingNotice: "Advance slot reservation recommended",
    });
    cleanupIds.experiences.push(sponsoredExperience._id);

    assert(normalExperience.isSponsored === false, "Experience defaults isSponsored to false");
    assert(normalExperience.isTemporary === false, "Experience defaults isTemporary to false");
    assert(normalExperience.expiresAt === null, "Experience defaults expiresAt to null");
    assert(normalExperience.hasBookableActivities === false, "Experience defaults hasBookableActivities to false");
    assert(normalExperience.bookingNotice === "", "Experience defaults bookingNotice to ''");
    assert(normalExperience.partner.equals(testPartner._id), "Experience retains partner reference");
    assert(outdoorExperience.partner === null, "Outdoor Experience supports partner = null (free adventure/trek)");

    assert(sponsoredExperience.isSponsored === true, "Experience accepts isSponsored = true");
    assert(sponsoredExperience.isTemporary === true, "Experience accepts isTemporary = true");
    assert(sponsoredExperience.expiresAt instanceof Date, "Experience accepts valid expiresAt Date");
    assert(sponsoredExperience.hasBookableActivities === true, "Experience accepts hasBookableActivities = true");
    assert(sponsoredExperience.bookingNotice === "Advance slot reservation recommended", "Experience accepts bookingNotice text");

    // -----------------------------------------------------------------------
    // 2. Standard Quest Backward Compatibility
    // -----------------------------------------------------------------------
    console.log("\n2. Testing Standard Quest backward compatibility...");

    const standardQuest = await Quest.create({
      title: "Morning Espresso Challenge",
      description: "Enjoy a specialty espresso beverage.",
      experience: normalExperience._id,
      xpReward: 100,
      difficulty: "Easy",
      questType: "Daily",
    });
    cleanupIds.quests.push(standardQuest._id);

    assert(standardQuest.questType === "Daily", "Standard questType is Daily");
    assert(standardQuest.isSponsored === false, "Standard quest defaults isSponsored = false");
    assert(standardQuest.sponsorName === "", "Standard quest defaults sponsorName = ''");
    assert(standardQuest.verificationType === "PARTNER_DYNAMIC", "Standard quest defaults verificationType = PARTNER_DYNAMIC");
    assert(standardQuest.eventCodeHash === null, "Standard quest defaults eventCodeHash = null");
    assert(standardQuest.checkInRadiusMeters === 100, "Standard quest defaults checkInRadiusMeters = 100");
    assert(standardQuest.createdByAdmin === null, "Standard quest defaults createdByAdmin = null");
    assert(standardQuest.bookingActivity === null, "Standard quest defaults bookingActivity = null");

    // -----------------------------------------------------------------------
    // 3. Outdoor Adventure Quest (partner=null, LOCATION verification)
    // -----------------------------------------------------------------------
    console.log("\n3. Testing Outdoor/Adventure Quest (partner=null, LOCATION)...");

    const outdoorQuest = await Quest.create({
      title: "Climb Daulatabad Pinnacle",
      description: "Trek to the fort summit and log arrival within 100m.",
      experience: outdoorExperience._id,
      questType: "Special",
      isSponsored: false,
      verificationType: "PARTNER_DYNAMIC", // default for non-sponsored
      xpReward: 150,
      difficulty: "Hard",
    });
    cleanupIds.quests.push(outdoorQuest._id);

    assert(outdoorQuest.experience.equals(outdoorExperience._id), "Outdoor quest attaches to outdoor experience");
    assert(outdoorQuest.isSponsored === false, "Outdoor quest is non-sponsored");

    // -----------------------------------------------------------------------
    // 4. Sponsored Quest Creation & Field Consistency
    // -----------------------------------------------------------------------
    console.log("\n4. Testing Sponsored Quest creation...");

    const fakeActivityId = new mongoose.Types.ObjectId();
    const sponsoredQuest = await Quest.create({
      title: "Red Bull Street Beats Pop-Up",
      description: "Visit the pop-up event and check in to claim exclusive XP.",
      experience: sponsoredExperience._id,
      questType: "Sponsored",
      sponsorName: "Red Bull",
      verificationType: "LOCATION",
      checkInRadiusMeters: 150,
      createdByAdmin: testAdminUser._id,
      bookingActivity: fakeActivityId,
      eventCodeHash: "mock_sha256_hash_value",
      xpReward: 250,
      startDate: new Date(),
      endDate: new Date(Date.now() + 24 * 3600 * 1000),
    });
    cleanupIds.quests.push(sponsoredQuest._id);

    assert(sponsoredQuest.questType === "Sponsored", "Sponsored quest has questType = 'Sponsored'");
    assert(sponsoredQuest.isSponsored === true, "questType = 'Sponsored' automatically sets isSponsored = true");
    assert(sponsoredQuest.sponsorName === "Red Bull", "Sponsored quest stores sponsorName");
    assert(sponsoredQuest.verificationType === "LOCATION", "Sponsored quest stores verificationType = LOCATION");
    assert(sponsoredQuest.checkInRadiusMeters === 150, "Sponsored quest stores checkInRadiusMeters");
    assert(sponsoredQuest.createdByAdmin.toString() === testAdminUser._id.toString(), "Sponsored quest links createdByAdmin");
    assert(sponsoredQuest.bookingActivity.toString() === fakeActivityId.toString(), "Sponsored quest stores bookingActivity reference");

    // -----------------------------------------------------------------------
    // 5. Security: eventCodeHash is never leaked in queries/JSON
    // -----------------------------------------------------------------------
    console.log("\n5. Testing Security & Masking of eventCodeHash...");

    const fetchedWithoutSelect = await Quest.findById(sponsoredQuest._id);
    assert(fetchedWithoutSelect.eventCodeHash === undefined, "select: false hides eventCodeHash from normal findById");

    const jsonOutput = fetchedWithoutSelect.toJSON();
    assert(jsonOutput.eventCodeHash === undefined, "toJSON() strips eventCodeHash");

    const fetchedWithSelect = await Quest.findById(sponsoredQuest._id).select("+eventCodeHash");
    assert(typeof fetchedWithSelect.eventCodeHash === "string", ".select('+eventCodeHash') allows secure internal check");
    const jsonFromExplicit = fetchedWithSelect.toJSON();
    assert(jsonFromExplicit.eventCodeHash === undefined, "toJSON() transform strips eventCodeHash even if explicitly selected");

    // -----------------------------------------------------------------------
    // 6. Validation: Non-sponsored quests neutralize sponsored fields
    // -----------------------------------------------------------------------
    console.log("\n6. Testing Sponsored-specific validation rules...");

    const accidentalSponsoredFields = await Quest.create({
      title: "Standard Cafe Daily Task",
      description: "Standard non-sponsored quest with accidental sponsor fields",
      experience: normalExperience._id,
      questType: "Daily",
      isSponsored: false,
      sponsorName: "Should Be Stripped",
      verificationType: "EVENT_CODE",
      eventCodeHash: "should_be_stripped_hash",
    });
    cleanupIds.quests.push(accidentalSponsoredFields._id);

    assert(accidentalSponsoredFields.isSponsored === false, "isSponsored remains false");
    assert(accidentalSponsoredFields.sponsorName === "", "sponsorName neutralized to '' when isSponsored=false");
    assert(accidentalSponsoredFields.verificationType === "PARTNER_DYNAMIC", "verificationType defaulted to PARTNER_DYNAMIC when isSponsored=false");
    assert(accidentalSponsoredFields.eventCodeHash === null, "eventCodeHash neutralized to null when isSponsored=false");

    // -----------------------------------------------------------------------
    // 7. QuestSession verificationMethod Enum Verification
    // -----------------------------------------------------------------------
    console.log("\n7. Testing QuestSession verificationMethod enum additions...");

    const partnerSession = await QuestSession.create({
      user: testExplorerUser._id,
      quest: standardQuest._id,
      experience: normalExperience._id,
      verificationMethod: "PARTNER_DYNAMIC_QR",
    });
    cleanupIds.sessions.push(partnerSession._id);
    assert(partnerSession.verificationMethod === "PARTNER_DYNAMIC_QR", "PARTNER_DYNAMIC_QR is accepted");

    const eventCodeSession = await QuestSession.create({
      user: testExplorerUser._id,
      quest: sponsoredQuest._id,
      experience: sponsoredExperience._id,
      verificationMethod: "EVENT_PASSCODE",
      status: "CANCELLED",
    });
    cleanupIds.sessions.push(eventCodeSession._id);
    assert(eventCodeSession.verificationMethod === "EVENT_PASSCODE", "EVENT_PASSCODE is accepted in verificationMethod enum");

    const locationSession = await QuestSession.create({
      user: testExplorerUser._id,
      quest: outdoorQuest._id,
      experience: outdoorExperience._id,
      verificationMethod: "LOCATION",
      status: "CANCELLED",
    });
    cleanupIds.sessions.push(locationSession._id);
    assert(locationSession.verificationMethod === "LOCATION", "LOCATION verificationMethod is preserved");

    // -----------------------------------------------------------------------
    // 8. End-to-End Quest Completion & Reward Lifecycle Verification
    // -----------------------------------------------------------------------
    console.log("\n8. Testing End-to-End Partner Quest Completion & XP Award...");

    // Generate dynamic PIN & token hash on the active partner session
    const rawPin = "654321";
    const pinHash = crypto.createHash("sha256").update(rawPin).digest("hex");
    partnerSession.dynamicVerification = {
      tokenHash: "dummy_token_hash",
      pinHash: pinHash,
      expiresAt: new Date(Date.now() + 90 * 1000),
      isUsed: false,
    };
    await partnerSession.save();

    // Verify session using completeQuestAtomic
    const completionResult = await completeQuestAtomic({
      sessionId: partnerSession._id.toString(),
      verificationCode: rawPin,
      partnerId: testPartner._id,
      io: null,
    });
    cleanupIds.completions.push(completionResult.completion._id);

    assert(completionResult.session.status === "COMPLETED", "QuestSession status transitions to COMPLETED");
    assert(completionResult.completion.xpEarned === 100, "QuestCompletion records 100 XP earned");
    assert(completionResult.reward.questXP === 100, "Quest base reward is 100 XP");
    assert(completionResult.reward.totalXP >= 100, "User totalXP incremented with quest reward and any milestone badges");
    assert(completionResult.reward.adventureScore === 100, "User adventureScore incremented to 100");

    // Check duplicate completion prevention (idempotency guard)
    let duplicateRejected = false;
    try {
      await completeQuestAtomic({
        sessionId: partnerSession._id.toString(),
        verificationCode: rawPin,
        partnerId: testPartner._id,
        io: null,
      });
    } catch (e) {
      duplicateRejected = true;
    }
    assert(duplicateRejected === true, "Duplicate completion is strictly rejected by idempotency guards");

  } catch (error) {
    console.error("Test execution error:", error);
    failed++;
  } finally {
    // -----------------------------------------------------------------------
    // CLEANUP
    // -----------------------------------------------------------------------
    console.log("\n9. Cleaning up test fixtures...");
    if (cleanupIds.completions.length > 0) {
      await QuestCompletion.deleteMany({ _id: { $in: cleanupIds.completions } });
    }
    if (cleanupIds.sessions.length > 0) {
      await QuestSession.deleteMany({ _id: { $in: cleanupIds.sessions } });
    }
    if (cleanupIds.quests.length > 0) {
      await Quest.deleteMany({ _id: { $in: cleanupIds.quests } });
    }
    if (cleanupIds.experiences.length > 0) {
      await Experience.deleteMany({ _id: { $in: cleanupIds.experiences } });
    }
    if (cleanupIds.partners.length > 0) {
      await Partner.deleteMany({ _id: { $in: cleanupIds.partners } });
    }
    if (cleanupIds.users.length > 0) {
      await User.deleteMany({ _id: { $in: cleanupIds.users } });
    }
    console.log("All test fixtures cleaned up cleanly ✅");

    await mongoose.disconnect();
    console.log("Database disconnected.");

    console.log("\n==========================================================");
    console.log(`📊 RESULTS: ${passed} PASSED | ${failed} FAILED`);
    console.log("==========================================================");

    if (failed > 0) {
      process.exit(1);
    }
  }
}

runModelTests().catch((err) => {
  console.error("Unhandled error:", err);
  process.exit(1);
});
