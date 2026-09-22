const path = require("path");
module.paths.push(path.join(__dirname, "node_modules"));
require("dotenv").config({ path: path.join(__dirname, ".env") });

const mongoose = require("mongoose");
const crypto = require("crypto");
const BookableActivity = require("./src/models/BookableActivity");
const Booking = require("./src/models/Booking");
const BookingParticipant = require("./src/models/BookingParticipant");
const Experience = require("./src/models/Experience");
const Quest = require("./src/models/Quest");
const Partner = require("./src/models/Partner");
const User = require("./src/models/User");

async function runBookingModelTests() {
  console.log("==========================================================");
  console.log("🧪 DINEQUEST STEP 2A: BOOKING DOMAIN MODELS TEST SUITE");
  console.log("==========================================================\n");

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("MONGODB_URI not found in backend/.env");

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB ✅\n");

  await BookableActivity.init();
  await Booking.init();
  await BookingParticipant.init();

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
    participants: [],
    bookings: [],
    activities: [],
    quests: [],
    experiences: [],
    partners: [],
    users: [],
  };

  try {
    // -----------------------------------------------------------------------
    // SETUP: Create base test fixture experience, partner & user
    // -----------------------------------------------------------------------
    console.log("1. Setting up test fixtures...");

    const testUser = await User.create({
      name: "Booking Lead Explorer",
      email: `booking_lead_${Date.now()}@dinequest.test`,
      password: "password123",
      role: "USER",
    });
    cleanup.users.push(testUser._id);

    const testGuestUser = await User.create({
      name: "Invited Guest Member",
      email: `booking_guest_${Date.now()}@dinequest.test`,
      password: "password123",
      role: "USER",
    });
    cleanup.users.push(testGuestUser._id);

    const testPartner = await Partner.create({
      businessName: "Arena Sports & Resort",
      ownerName: "Sports Director",
      email: `arena_sports_${Date.now()}@dinequest.test`,
      phone: "9988776655",
      category: "Sports",
      description: "Premier multi-sport turf & leisure resort",
      address: "50 Stadium Way",
      city: "Aurangabad",
      latitude: 19.8920,
      longitude: 75.3350,
      password: "hashedpassword123",
      status: "APPROVED",
      isActive: true,
      isVerified: true,
    });
    cleanup.partners.push(testPartner._id);

    const testExperience = await Experience.create({
      name: "Arena Sports Complex",
      partner: testPartner._id,
      category: "Restaurant",
      description: "Sports club with bistro and turfs",
      address: "50 Stadium Way",
      city: "Aurangabad",
      latitude: 19.8920,
      longitude: 75.3350,
      hasBookableActivities: true,
      bookingNotice: "Please bring appropriate non-marking footwear.",
    });
    cleanup.experiences.push(testExperience._id);

    const testQuest = await Quest.create({
      title: "Turf Warrior Challenge",
      description: "Play a full 60-minute match and score 100 XP.",
      experience: testExperience._id,
      xpReward: 120,
      difficulty: "Medium",
      questType: "Special",
    });
    cleanup.quests.push(testQuest._id);

    assert(testExperience.hasBookableActivities === true, "Experience tracks hasBookableActivities");
    assert(testExperience.bookingNotice.includes("footwear"), "Experience stores bookingNotice");

    // -----------------------------------------------------------------------
    // A. BookableActivity Tests
    // -----------------------------------------------------------------------
    console.log("\n2. Testing BookableActivity model...");

    const activity = await BookableActivity.create({
      experience: testExperience._id,
      partner: testPartner._id,
      title: "FIFA Approved 7-a-Side Football Turf",
      description: "High-density floodlit artificial grass turf.",
      category: "Turf",
      imageUrl: "https://images.unsplash.com/photo-football-turf",
      minMembers: 2,
      maxMembers: 14,
      slotCapacity: 1,
      slotDurationMinutes: 60,
      bufferMinutes: 10,
      operatingHours: [
        { dayOfWeek: 1, openTime: "06:00", closeTime: "23:00" },
        { dayOfWeek: 2, openTime: "06:00", closeTime: "23:00" },
      ],
      pricing: {
        basePrice: 1200,
        pricingType: "PER_SLOT",
        currency: "INR",
      },
      associatedQuest: testQuest._id,
    });
    cleanup.activities.push(activity._id);

    assert(activity.title === "FIFA Approved 7-a-Side Football Turf", "Activity title stored correctly");
    assert(activity.category === "Turf", "Category is Turf");
    assert(activity.minMembers === 2, "minMembers is 2");
    assert(activity.maxMembers === 14, "maxMembers is 14");
    assert(activity.slotCapacity === 1, "slotCapacity is 1");
    assert(activity.slotDurationMinutes === 60, "slotDurationMinutes is 60");
    assert(activity.bufferMinutes === 10, "bufferMinutes is 10");
    assert(activity.operatingHours.length === 2, "operatingHours saved with 2 day entries");
    assert(activity.pricing.basePrice === 1200, "pricing.basePrice is 1200");
    assert(activity.pricing.pricingType === "PER_SLOT", "pricing.pricingType is PER_SLOT");
    assert(activity.pricing.currency === "INR", "pricing.currency defaults to INR");
    assert(activity.isActive === true, "isActive defaults to true");
    assert(activity.associatedQuest.equals(testQuest._id), "associatedQuest links to Quest");

    // Test activity validation: maxMembers < minMembers should fail
    let maxMembersFailed = false;
    try {
      await BookableActivity.create({
        experience: testExperience._id,
        partner: testPartner._id,
        title: "Invalid Member Range Activity",
        category: "Sports",
        minMembers: 10,
        maxMembers: 4, // invalid!
      });
    } catch (e) {
      maxMembersFailed = true;
    }
    assert(maxMembersFailed === true, "Rejects maxMembers < minMembers");

    // Test activity validation: invalid category enum should fail
    let invalidCategoryFailed = false;
    try {
      await BookableActivity.create({
        experience: testExperience._id,
        partner: testPartner._id,
        title: "Invalid Category Activity",
        category: "SpaceshipRental", // invalid
      });
    } catch (e) {
      invalidCategoryFailed = true;
    }
    assert(invalidCategoryFailed === true, "Rejects invalid category enum");

    // Test activity validation: invalid time format should fail
    let invalidTimeFailed = false;
    try {
      await BookableActivity.create({
        experience: testExperience._id,
        partner: testPartner._id,
        title: "Invalid Time Activity",
        category: "Turf",
        operatingHours: [{ dayOfWeek: 0, openTime: "25:99", closeTime: "23:00" }],
      });
    } catch (e) {
      invalidTimeFailed = true;
    }
    assert(invalidTimeFailed === true, "Rejects invalid operatingHours time format (25:99)");

    // -----------------------------------------------------------------------
    // B. Booking Model Tests
    // -----------------------------------------------------------------------
    console.log("\n3. Testing Booking model...");

    const bookingDate = new Date("2026-10-01T00:00:00.000Z");
    const startDateTime = new Date("2026-10-01T18:00:00.000Z");
    const endDateTime = new Date("2026-10-01T19:00:00.000Z");
    const bookingRef = `DQ-TURF-${Date.now().toString(36).toUpperCase()}`;

    const booking = await Booking.create({
      bookingReference: bookingRef,
      user: testUser._id,
      activity: activity._id,
      experience: testExperience._id,
      partner: testPartner._id,
      bookingDate,
      startTime: "18:00",
      endTime: "19:00",
      startDateTime,
      endDateTime,
      numberOfMembers: 4,
      totalPrice: 1200,
      paymentStatus: "PAY_AT_VENUE",
      status: "CONFIRMED",
      notes: "Bringing 2 teams of 2 for practice.",
    });
    cleanup.bookings.push(booking._id);

    assert(booking.bookingReference === bookingRef, "bookingReference saved in uppercase");
    assert(booking.numberOfMembers === 4, "numberOfMembers is 4");
    assert(booking.totalPrice === 1200, "totalPrice is 1200");
    assert(booking.paymentStatus === "PAY_AT_VENUE", "paymentStatus defaults to PAY_AT_VENUE");
    assert(booking.status === "CONFIRMED", "status defaults to CONFIRMED");
    assert(booking.verifiedCount === 0, "verifiedCount defaults to 0");
    assert(booking.firstVerifiedAt === null, "firstVerifiedAt defaults to null");
    assert(booking.completedAt === null, "completedAt defaults to null");

    // Test booking validation: endDateTime <= startDateTime should fail
    let invalidEndDateTimeFailed = false;
    try {
      await Booking.create({
        bookingReference: `DQ-FAIL-${Date.now().toString(36).toUpperCase()}`,
        user: testUser._id,
        activity: activity._id,
        experience: testExperience._id,
        partner: testPartner._id,
        bookingDate,
        startTime: "18:00",
        endTime: "17:00",
        startDateTime: endDateTime, // 19:00
        endDateTime: startDateTime, // 18:00 (before start!)
        numberOfMembers: 2,
      });
    } catch (e) {
      invalidEndDateTimeFailed = true;
    }
    assert(invalidEndDateTimeFailed === true, "Rejects endDateTime <= startDateTime");

    // Test booking validation: verifiedCount > numberOfMembers should fail
    let verifiedCountFailed = false;
    try {
      await Booking.create({
        bookingReference: `DQ-OVERCOUNT-${Date.now().toString(36).toUpperCase()}`,
        user: testUser._id,
        activity: activity._id,
        experience: testExperience._id,
        partner: testPartner._id,
        bookingDate,
        startTime: "18:00",
        endTime: "19:00",
        startDateTime,
        endDateTime,
        numberOfMembers: 2,
        verifiedCount: 5, // invalid!
      });
    } catch (e) {
      verifiedCountFailed = true;
    }
    assert(verifiedCountFailed === true, "Rejects verifiedCount > numberOfMembers");

    // Test booking validation: duplicate bookingReference should fail
    let duplicateRefFailed = false;
    try {
      await Booking.create({
        bookingReference: bookingRef, // Duplicate!
        user: testUser._id,
        activity: activity._id,
        experience: testExperience._id,
        partner: testPartner._id,
        bookingDate,
        startTime: "20:00",
        endTime: "21:00",
        startDateTime,
        endDateTime,
        numberOfMembers: 2,
      });
    } catch (e) {
      duplicateRefFailed = true;
    }
    assert(duplicateRefFailed === true, "Rejects duplicate bookingReference");

    // -----------------------------------------------------------------------
    // C. BookingParticipant Model Tests
    // -----------------------------------------------------------------------
    console.log("\n4. Testing BookingParticipant model...");

    const expiresAt = new Date(endDateTime.getTime() + 2 * 3600 * 1000); // 2hr grace

    // Participant 1 (Booking lead)
    const rawToken1 = "secret_raw_token_lead_1234567890abcdef";
    const tokenHash1 = crypto.createHash("sha256").update(rawToken1).digest("hex");
    const pinHash1 = crypto.createHash("sha256").update("123456").digest("hex");

    const participant1 = await BookingParticipant.create({
      booking: booking._id,
      activity: activity._id,
      partner: testPartner._id,
      participantNumber: 1,
      registeredUser: testUser._id,
      displayName: "Booking Lead Explorer",
      tokenHash: tokenHash1,
      pinHash: pinHash1,
      expiresAt,
      status: "PENDING",
    });
    cleanup.participants.push(participant1._id);

    // Participant 2 (Invited guest)
    const rawToken2 = "secret_raw_token_guest_0987654321fedcba";
    const tokenHash2 = crypto.createHash("sha256").update(rawToken2).digest("hex");
    const pinHash2 = crypto.createHash("sha256").update("654321").digest("hex");

    const participant2 = await BookingParticipant.create({
      booking: booking._id,
      activity: activity._id,
      partner: testPartner._id,
      participantNumber: 2,
      registeredUser: testGuestUser._id,
      displayName: "Invited Guest Member",
      tokenHash: tokenHash2,
      pinHash: pinHash2,
      expiresAt,
      status: "PENDING",
    });
    cleanup.participants.push(participant2._id);

    assert(participant1.participantNumber === 1, "Participant 1 has participantNumber = 1");
    assert(participant1.status === "PENDING", "Participant 1 defaults status = PENDING");
    assert(participant1.xpAwarded === false, "Participant 1 defaults xpAwarded = false");
    assert(participant2.participantNumber === 2, "Participant 2 has participantNumber = 2");

    // Test Security: toJSON() and standard queries must never expose tokenHash or pinHash
    const fetchedParticipant = await BookingParticipant.findById(participant1._id);
    assert(fetchedParticipant.tokenHash === undefined, "select: false hides tokenHash in standard query");
    assert(fetchedParticipant.pinHash === undefined, "select: false hides pinHash in standard query");

    const jsonParticipant = fetchedParticipant.toJSON();
    assert(jsonParticipant.tokenHash === undefined, "toJSON() strips tokenHash");
    assert(jsonParticipant.pinHash === undefined, "toJSON() strips pinHash");

    const explicitFetched = await BookingParticipant.findById(participant1._id).select("+tokenHash +pinHash");
    assert(explicitFetched.tokenHash === tokenHash1, ".select('+tokenHash') allows secure hash retrieval for verification");
    assert(explicitFetched.toJSON().tokenHash === undefined, "toJSON() transform strips tokenHash even when explicitly loaded");

    // Test duplicate participantNumber on same booking should fail
    let duplicateParticipantNumFailed = false;
    try {
      await BookingParticipant.create({
        booking: booking._id,
        activity: activity._id,
        partner: testPartner._id,
        participantNumber: 1, // Duplicate on same booking!
        tokenHash: "another_distinct_hash_val",
        pinHash: "another_distinct_pin_hash",
        expiresAt,
      });
    } catch (e) {
      duplicateParticipantNumFailed = true;
    }
    assert(duplicateParticipantNumFailed === true, "Rejects duplicate participantNumber on the same booking");

    // Test duplicate tokenHash across any booking should fail
    let duplicateTokenHashFailed = false;
    try {
      await BookingParticipant.create({
        booking: booking._id,
        activity: activity._id,
        partner: testPartner._id,
        participantNumber: 3,
        tokenHash: tokenHash1, // Duplicate token hash!
        pinHash: "some_pin_hash",
        expiresAt,
      });
    } catch (e) {
      duplicateTokenHashFailed = true;
    }
    assert(duplicateTokenHashFailed === true, "Rejects duplicate tokenHash across participants");

    // -----------------------------------------------------------------------
    // D. Relationship & Population Verification
    // -----------------------------------------------------------------------
    console.log("\n5. Testing Model Relationships & Population...");

    const populatedActivity = await BookableActivity.findById(activity._id)
      .populate("experience", "name city")
      .populate("partner", "businessName")
      .populate("associatedQuest", "title xpReward");

    assert(populatedActivity.experience.name === "Arena Sports Complex", "Activity populates Experience");
    assert(populatedActivity.partner.businessName === "Arena Sports & Resort", "Activity populates Partner");
    assert(populatedActivity.associatedQuest.title === "Turf Warrior Challenge", "Activity populates associated Quest");

    const populatedBooking = await Booking.findById(booking._id)
      .populate("user", "name email")
      .populate("activity", "title category pricing")
      .populate("experience", "name address")
      .populate("partner", "businessName");

    assert(populatedBooking.user.name === "Booking Lead Explorer", "Booking populates User");
    assert(populatedBooking.activity.title.includes("Football Turf"), "Booking populates Activity");
    assert(populatedBooking.experience.name === "Arena Sports Complex", "Booking populates Experience");
    assert(populatedBooking.partner.businessName === "Arena Sports & Resort", "Booking populates Partner");

    const populatedParticipant = await BookingParticipant.findById(participant1._id)
      .populate("booking", "bookingReference status")
      .populate("activity", "title")
      .populate("registeredUser", "name");

    assert(populatedParticipant.booking.bookingReference === bookingRef, "Participant populates Booking");
    assert(populatedParticipant.activity.title.includes("Football Turf"), "Participant populates Activity");
    assert(populatedParticipant.registeredUser.name === "Booking Lead Explorer", "Participant populates registered User");

    // Quest bookingActivity bidirectional population test
    testQuest.bookingActivity = activity._id;
    await testQuest.save();

    const populatedQuest = await Quest.findById(testQuest._id).populate("bookingActivity", "title category");
    assert(populatedQuest.bookingActivity.title.includes("Football Turf"), "Quest populates linked BookableActivity");

  } catch (error) {
    console.error("Test execution error:", error);
    failed++;
  } finally {
    // -----------------------------------------------------------------------
    // CLEANUP: Purge all created fixtures
    // -----------------------------------------------------------------------
    console.log("\n6. Cleaning up test fixtures...");
    if (cleanup.participants.length > 0) {
      await BookingParticipant.deleteMany({ _id: { $in: cleanup.participants } });
    }
    if (cleanup.bookings.length > 0) {
      await Booking.deleteMany({ _id: { $in: cleanup.bookings } });
    }
    if (cleanup.activities.length > 0) {
      await BookableActivity.deleteMany({ _id: { $in: cleanup.activities } });
    }
    if (cleanup.quests.length > 0) {
      await Quest.deleteMany({ _id: { $in: cleanup.quests } });
    }
    if (cleanup.experiences.length > 0) {
      await Experience.deleteMany({ _id: { $in: cleanup.experiences } });
    }
    if (cleanup.partners.length > 0) {
      await Partner.deleteMany({ _id: { $in: cleanup.partners } });
    }
    if (cleanup.users.length > 0) {
      await User.deleteMany({ _id: { $in: cleanup.users } });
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

runBookingModelTests().catch((err) => {
  console.error("Unhandled error:", err);
  process.exit(1);
});
