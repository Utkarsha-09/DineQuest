const path = require("path");
module.paths.push(path.join(__dirname, "node_modules"));
require("dotenv").config({ path: path.join(__dirname, ".env") });

const mongoose = require("mongoose");
const crypto = require("crypto");

// Models
const BookableActivity = require("./src/models/BookableActivity");
const Booking = require("./src/models/Booking");
const BookingParticipant = require("./src/models/BookingParticipant");
const Experience = require("./src/models/Experience");
const Partner = require("./src/models/Partner");
const Quest = require("./src/models/Quest");
const QuestCompletion = require("./src/models/QuestCompletion");
const Badge = require("./src/models/Badge");
const User = require("./src/models/User");

// Controller
const {
  verifyParticipant,
} = require("./src/controllers/partnerBookingController");

// Helper to invoke Express controller handlers with mocked req / res
const makePartnerRequest = async (
  handler,
  { body = {}, partner = null, io = null } = {}
) => {
  return new Promise((resolve) => {
    let statusCode = 200;
    const req = {
      body,
      partner,
      auth: partner
        ? { id: partner._id, role: "PARTNER", type: "PARTNER" }
        : null,
      io,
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

async function runBookingVerificationTests() {
  console.log("==========================================================");
  console.log("🧪 DINEQUEST STEP 2C: BOOKING VERIFICATION TEST SUITE");
  console.log("==========================================================\n");

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("MONGODB_URI not found in backend/.env");

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB ✅\n");

  await BookableActivity.init();
  await Booking.init();
  await BookingParticipant.init();
  await QuestCompletion.init();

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
    // 1. SETUP TEST FIXTURES
    // -----------------------------------------------------------------------
    console.log("1. Setting up test fixtures...");

    const testUser = await User.create({
      name: "Lead Explorer",
      email: `lead_${Date.now()}@dinequest.test`,
      password: "password123",
      role: "USER",
      xp: 0,
      adventureScore: 0,
      badges: [],
      level: 1,
    });
    cleanup.users.push(testUser._id);

    const registeredMember = await User.create({
      name: "Registered Squad Member",
      email: `member_${Date.now()}@dinequest.test`,
      password: "password123",
      role: "USER",
      xp: 0,
      adventureScore: 0,
      badges: [],
      level: 1,
    });
    cleanup.users.push(registeredMember._id);

    const partnerA = await Partner.create({
      businessName: "Arena Alpha Sports",
      ownerName: "Alpha Manager",
      email: `alpha_${Date.now()}@dinequest.test`,
      phone: "9100000001",
      category: "Sports",
      description: "Premier sports facility Alpha",
      address: "1 Alpha Way",
      city: "Aurangabad",
      latitude: 19.8800,
      longitude: 75.3200,
      password: "hashedpassword123",
      status: "APPROVED",
      isActive: true,
      isVerified: true,
    });
    cleanup.partners.push(partnerA._id);

    const partnerB = await Partner.create({
      businessName: "Beta Turf Club",
      ownerName: "Beta Manager",
      email: `beta_${Date.now()}@dinequest.test`,
      phone: "9100000002",
      category: "Sports",
      description: "Alternative venue Beta",
      address: "2 Beta Way",
      city: "Aurangabad",
      latitude: 19.8850,
      longitude: 75.3250,
      password: "hashedpassword123",
      status: "APPROVED",
      isActive: true,
      isVerified: true,
    });
    cleanup.partners.push(partnerB._id);

    const inactivePartner = await Partner.create({
      businessName: "Inactive Turf",
      ownerName: "Inactive Manager",
      email: `inactive_${Date.now()}@dinequest.test`,
      phone: "9100000003",
      category: "Sports",
      description: "Inactive venue",
      address: "3 Inactive Way",
      city: "Aurangabad",
      latitude: 19.8850,
      longitude: 75.3250,
      password: "hashedpassword123",
      status: "SUSPENDED",
      isActive: false,
      isVerified: true,
    });
    cleanup.partners.push(inactivePartner._id);

    const expA = await Experience.create({
      name: "Arena Alpha Venue",
      partner: partnerA._id,
      category: "Restaurant",
      description: "Sports arena Alpha",
      address: "1 Alpha Way",
      city: "Aurangabad",
      latitude: 19.8800,
      longitude: 75.3200,
      hasBookableActivities: true,
    });
    cleanup.experiences.push(expA._id);

    // Quest associated with Activity A
    const questA = await Quest.create({
      experience: expA._id,
      title: "Play Turf Match Challenge",
      description: "Complete a verified session at Arena Alpha",
      xpReward: 150,
      durationMinutes: 60,
      category: "Foodie",
      difficulty: "Medium",
      isActive: true,
    });
    cleanup.quests.push(questA._id);

    // Activity with Associated Quest
    const activityWithQuest = await BookableActivity.create({
      experience: expA._id,
      partner: partnerA._id,
      title: "Alpha Championship Turf",
      category: "Turf",
      minMembers: 1,
      maxMembers: 10,
      slotCapacity: 3,
      slotDurationMinutes: 60,
      bufferMinutes: 0,
      pricing: { basePrice: 1000, pricingType: "PER_SLOT" },
      associatedQuest: questA._id,
      isActive: true,
    });
    cleanup.activities.push(activityWithQuest._id);

    // Activity without Quest (Pure Booking)
    const pureActivity = await BookableActivity.create({
      experience: expA._id,
      partner: partnerA._id,
      title: "Alpha Trampoline Zone",
      category: "Trampoline",
      minMembers: 1,
      maxMembers: 10,
      slotCapacity: 3,
      slotDurationMinutes: 60,
      bufferMinutes: 0,
      pricing: { basePrice: 600, pricingType: "PER_SLOT" },
      associatedQuest: null,
      isActive: true,
    });
    cleanup.activities.push(pureActivity._id);

    // Inactive Activity
    const inactiveActivity = await BookableActivity.create({
      experience: expA._id,
      partner: partnerA._id,
      title: "Closed Alpha Net",
      category: "Sports",
      minMembers: 1,
      maxMembers: 4,
      slotCapacity: 1,
      slotDurationMinutes: 60,
      bufferMinutes: 0,
      pricing: { basePrice: 500, pricingType: "PER_SLOT" },
      isActive: false,
    });
    cleanup.activities.push(inactiveActivity._id);

    assert(true, "Base test fixtures initialized successfully");

    // Helper to generate a test booking with participant credentials
    const createTestBookingWithParticipants = async ({
      activity = activityWithQuest,
      partner = partnerA,
      numberOfMembers = 4,
      status = "CONFIRMED",
      startOffsetMinutes = 30, // Starts in 30 minutes
      durationMinutes = 60,
      memberUserIds = [], // Array of User IDs (or null for guest)
      expiresAtOverride = null,
    }) => {
      const now = new Date();
      const startDateTime = new Date(now.getTime() + startOffsetMinutes * 60 * 1000);
      const endDateTime = new Date(startDateTime.getTime() + durationMinutes * 60 * 1000);
      const defaultExpiresAt = expiresAtOverride || endDateTime;

      const bookingRef = `DQ-TRF-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      const booking = await Booking.create({
        bookingReference: bookingRef,
        user: testUser._id,
        activity: activity._id,
        experience: activity.experience,
        partner: partner._id,
        bookingDate: startDateTime,
        startTime: "18:00",
        endTime: "19:00",
        startDateTime,
        endDateTime,
        numberOfMembers,
        totalPrice: 1000,
        paymentStatus: "PAY_AT_VENUE",
        status,
      });
      cleanup.bookings.push(booking._id);

      const participants = [];
      const credentials = [];

      for (let i = 1; i <= numberOfMembers; i++) {
        const rawQrSecret = crypto.randomBytes(32).toString("hex");
        const rawPin = String(crypto.randomInt(100000, 1000000));
        const tokenHash = crypto.createHash("sha256").update(rawQrSecret).digest("hex");
        const pinHash = crypto.createHash("sha256").update(rawPin).digest("hex");

        const registeredUserId = memberUserIds[i - 1] || null;

        const participant = await BookingParticipant.create({
          booking: booking._id,
          activity: activity._id,
          partner: partner._id,
          participantNumber: i,
          registeredUser: registeredUserId,
          displayName: registeredUserId ? `Member ${i} (User)` : `Guest Member ${i}`,
          tokenHash,
          pinHash,
          expiresAt: defaultExpiresAt,
          status: "PENDING",
        });
        cleanup.participants.push(participant._id);

        participants.push(participant);
        credentials.push({
          participantNumber: i,
          participantId: participant._id,
          qrSecret: rawQrSecret,
          pin: rawPin,
        });
      }

      return { booking, participants, credentials };
    };

    // Socket.IO event capture mock
    const capturedSocketEvents = [];
    const mockIo = {
      to(room) {
        return {
          emit(event, data) {
            capturedSocketEvents.push({ room, event, data });
          },
        };
      },
    };

    // -----------------------------------------------------------------------
    // A. QR VERIFICATION
    // -----------------------------------------------------------------------
    console.log("\n2. Testing A: QR Verification...");

    const fixtureA = await createTestBookingWithParticipants({
      numberOfMembers: 2,
    });
    const credA1 = fixtureA.credentials[0];

    const qrVerifyRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: credA1.qrSecret },
      io: mockIo,
    });

    assert(qrVerifyRes.status === 200, "POST /bookings/verify-participant returns 200 on valid QR");
    assert(qrVerifyRes.body.success === true, "Response has success: true");
    assert(qrVerifyRes.body.participant.status === "VERIFIED", "Participant status updated to VERIFIED");
    assert(qrVerifyRes.body.participant.verificationMethod === "QR_SCAN", "verificationMethod is QR_SCAN");
    assert(qrVerifyRes.body.participant.participantNumber === 1, "Participant number matches (1)");
    assert(qrVerifyRes.body.booking.verifiedCount === 1, "booking.verifiedCount incremented to 1");
    assert(qrVerifyRes.body.booking.status === "PARTIAL_CHECKIN", "booking.status updated to PARTIAL_CHECKIN (1 of 2)");

    // DB verification
    const dbPartA1 = await BookingParticipant.findById(credA1.participantId);
    assert(dbPartA1.status === "VERIFIED", "DB participant status is VERIFIED");
    assert(dbPartA1.verifiedBy.toString() === partnerA._id.toString(), "DB verifiedBy matches partnerA ID");
    assert(dbPartA1.verificationMethod === "QR_SCAN", "DB verificationMethod is QR_SCAN");

    // -----------------------------------------------------------------------
    // B. FALLBACK CODE (PIN) VERIFICATION
    // -----------------------------------------------------------------------
    console.log("\n3. Testing B: Fallback Code (PIN) Verification...");

    const credA2 = fixtureA.credentials[1];
    const pinVerifyRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { code: credA2.pin },
      io: mockIo,
    });

    assert(pinVerifyRes.status === 200, "POST /bookings/verify-participant returns 200 on valid fallback code");
    assert(pinVerifyRes.body.participant.status === "VERIFIED", "Participant 2 status updated to VERIFIED");
    assert(pinVerifyRes.body.participant.verificationMethod === "PIN_ENTRY", "verificationMethod is PIN_ENTRY");
    assert(pinVerifyRes.body.booking.verifiedCount === 2, "booking.verifiedCount incremented to 2");
    assert(pinVerifyRes.body.booking.status === "COMPLETED", "booking.status updated to COMPLETED (2 of 2)");

    const dbPartA2 = await BookingParticipant.findById(credA2.participantId);
    assert(dbPartA2.verificationMethod === "PIN_ENTRY", "DB verificationMethod is PIN_ENTRY");

    // -----------------------------------------------------------------------
    // C. CREDENTIAL EQUIVALENCE (QR & CODE REPRESENT SAME PASS)
    // -----------------------------------------------------------------------
    console.log("\n4. Testing C: Credential Equivalence & Cross-Invalidation...");

    const fixtureC = await createTestBookingWithParticipants({
      numberOfMembers: 2,
    });
    const credC1 = fixtureC.credentials[0];
    const credC2 = fixtureC.credentials[1];

    // C1: Verify with QR first
    const c1QrRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: credC1.qrSecret },
    });
    assert(c1QrRes.status === 200, "C1: QR verification succeeds");

    // C1: Entering fallback code for the same participant MUST return 409
    const c1CodeAfterQr = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { code: credC1.pin },
    });
    assert(c1CodeAfterQr.status === 409, "C1: Fallback code rejected with 409 after QR verification");
    assert(c1CodeAfterQr.body.message === "Member already verified.", "Safe 409 message: 'Member already verified.'");

    // C2: Verify with Fallback Code first
    const c2CodeRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { code: credC2.pin },
    });
    assert(c2CodeRes.status === 200, "C2: Fallback code verification succeeds");

    // C2: Scanning QR for the same participant MUST return 409
    const c2QrAfterCode = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: credC2.qrSecret },
    });
    assert(c2QrAfterCode.status === 409, "C2: QR scan rejected with 409 after fallback code verification");

    // -----------------------------------------------------------------------
    // D. MULTI-MEMBER STATE PROGRESSION (4 PARTICIPANTS)
    // -----------------------------------------------------------------------
    console.log("\n5. Testing D: Multi-Member State Progression (4 Participants)...");

    const fixtureD = await createTestBookingWithParticipants({
      numberOfMembers: 4,
    });

    // Step 1: Verify Member 1 -> 1/4 + PARTIAL_CHECKIN
    const m1Res = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: fixtureD.credentials[0].qrSecret },
    });
    assert(m1Res.status === 200, "Member 1 verified (200)");
    assert(m1Res.body.booking.verifiedCount === 1, "verifiedCount = 1 / 4");
    assert(m1Res.body.booking.status === "PARTIAL_CHECKIN", "Booking status is PARTIAL_CHECKIN");

    // Step 2: Verify Member 2 -> 2/4 + PARTIAL_CHECKIN
    const m2Res = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { code: fixtureD.credentials[1].pin },
    });
    assert(m2Res.status === 200, "Member 2 verified (200)");
    assert(m2Res.body.booking.verifiedCount === 2, "verifiedCount = 2 / 4");
    assert(m2Res.body.booking.status === "PARTIAL_CHECKIN", "Booking status is still PARTIAL_CHECKIN");

    // Step 3: Verify Member 3 -> 3/4 + PARTIAL_CHECKIN
    const m3Res = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: fixtureD.credentials[2].qrSecret },
    });
    assert(m3Res.status === 200, "Member 3 verified (200)");
    assert(m3Res.body.booking.verifiedCount === 3, "verifiedCount = 3 / 4");
    assert(m3Res.body.booking.status === "PARTIAL_CHECKIN", "Booking status is still PARTIAL_CHECKIN");

    // Step 4: Verify Member 4 -> 4/4 + COMPLETED
    const m4Res = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { code: fixtureD.credentials[3].pin },
    });
    assert(m4Res.status === 200, "Member 4 verified (200)");
    assert(m4Res.body.booking.verifiedCount === 4, "verifiedCount = 4 / 4");
    assert(m4Res.body.booking.status === "COMPLETED", "Booking status transitions to COMPLETED at 4/4");
    assert(m4Res.body.booking.completedAt !== null, "completedAt timestamp is set on full completion");

    // -----------------------------------------------------------------------
    // E. DUPLICATE / REPLAY PROTECTION
    // -----------------------------------------------------------------------
    console.log("\n6. Testing E: Duplicate / Replay Protection...");

    // Repeated scan of Member 1 QR
    const repeatQrRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: fixtureD.credentials[0].qrSecret },
    });
    assert(repeatQrRes.status === 409, "Replay QR scan returns 409 Conflict");

    // Repeated entry of Member 2 PIN
    const repeatPinRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { code: fixtureD.credentials[1].pin },
    });
    assert(repeatPinRes.status === 409, "Replay PIN entry returns 409 Conflict");

    // Booking verifiedCount must still be 4
    const dbBookingD = await Booking.findById(fixtureD.booking._id);
    assert(dbBookingD.verifiedCount === 4, "verifiedCount remains strictly 4 (no duplicate increment)");

    // -----------------------------------------------------------------------
    // F. CROSS-PARTNER PROTECTION
    // -----------------------------------------------------------------------
    console.log("\n7. Testing F: Cross-Partner Protection...");

    const fixtureF = await createTestBookingWithParticipants({
      partner: partnerA,
      numberOfMembers: 2,
    });
    const credF1 = fixtureF.credentials[0];

    // Attempt to verify Partner A pass at Partner B venue
    const crossPartnerQrRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerB,
      body: { qrSecret: credF1.qrSecret },
    });
    assert(crossPartnerQrRes.status === 403, "Partner A QR scanned by Partner B returns 403 Forbidden");
    assert(
      crossPartnerQrRes.body.message === "This member pass is not valid for this venue.",
      "403 error message: 'This member pass is not valid for this venue.'"
    );

    // Attempt to verify Partner A PIN at Partner B venue
    const crossPartnerPinRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerB,
      body: { code: credF1.pin },
    });
    assert(crossPartnerPinRes.status === 403, "Partner A PIN entered by Partner B returns 403 Forbidden");

    // Pass must still be PENDING at Partner A
    const partFAfter = await BookingParticipant.findById(credF1.participantId);
    assert(partFAfter.status === "PENDING", "Pass remains PENDING after rejected cross-partner attempt");

    // Now verify correctly with Partner A
    const validPartnerARes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: credF1.qrSecret },
    });
    assert(validPartnerARes.status === 200, "Same pass successfully verified by rightful Partner A");

    // -----------------------------------------------------------------------
    // G. INVALID CREDENTIAL HANDLING
    // -----------------------------------------------------------------------
    console.log("\n8. Testing G: Invalid Credential Handling...");

    const missingCredRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: {},
    });
    assert(missingCredRes.status === 400, "Missing credentials returns 400 Bad Request");

    const nonExistentQrRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" },
    });
    assert(nonExistentQrRes.status === 404, "Non-existent QR secret returns 404");
    assert(nonExistentQrRes.body.message === "Invalid member pass.", "Safe error message: 'Invalid member pass.'");

    const nonExistentPinRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { code: "000000" },
    });
    assert(nonExistentPinRes.status === 404, "Non-existent PIN returns 404");

    // -----------------------------------------------------------------------
    // H. WRONG BOOKING STATUS GUARDS
    // -----------------------------------------------------------------------
    console.log("\n9. Testing H: Wrong Booking Status Guards...");

    // CANCELLED Booking
    const cancelledFixture = await createTestBookingWithParticipants({
      status: "CANCELLED",
      numberOfMembers: 1,
    });
    const cancelledRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: cancelledFixture.credentials[0].qrSecret },
    });
    assert(cancelledRes.status === 400, "Rejects verification on CANCELLED booking (400)");

    // COMPLETED Booking
    const completedFixture = await createTestBookingWithParticipants({
      status: "COMPLETED",
      numberOfMembers: 1,
    });
    const completedRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: completedFixture.credentials[0].qrSecret },
    });
    assert(completedRes.status === 400, "Rejects verification on COMPLETED booking (400)");

    // NO_SHOW Booking
    const noShowFixture = await createTestBookingWithParticipants({
      status: "NO_SHOW",
      numberOfMembers: 1,
    });
    const noShowRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: noShowFixture.credentials[0].qrSecret },
    });
    assert(noShowRes.status === 400, "Rejects verification on NO_SHOW booking (400)");

    // -----------------------------------------------------------------------
    // I. EXPIRED PASS GUARDS
    // -----------------------------------------------------------------------
    console.log("\n10. Testing I: Expired Pass Guards...");

    // Pass with expiresAt in the past
    const expiredFixture = await createTestBookingWithParticipants({
      numberOfMembers: 1,
      expiresAtOverride: new Date(Date.now() - 5000), // 5 seconds ago
    });
    const expiredRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: expiredFixture.credentials[0].qrSecret },
    });
    assert(expiredRes.status === 400, "Expired member pass returns 400 Bad Request");
    assert(expiredRes.body.message === "Member pass has expired.", "Error message: 'Member pass has expired.'");

    // -----------------------------------------------------------------------
    // J. INACTIVE / SUSPENDED PARTNER GUARDS
    // -----------------------------------------------------------------------
    console.log("\n11. Testing J: Inactive Partner Guards...");

    const inactiveFixture = await createTestBookingWithParticipants({
      partner: inactivePartner,
      numberOfMembers: 1,
    });
    const inactiveRes = await makePartnerRequest(verifyParticipant, {
      partner: inactivePartner,
      body: { qrSecret: inactiveFixture.credentials[0].qrSecret },
    });
    assert(inactiveRes.status === 403, "Inactive/suspended partner verification returns 403");

    // -----------------------------------------------------------------------
    // K. QUEST INTEGRATION & REWARD PIPELINE
    // -----------------------------------------------------------------------
    console.log("\n12. Testing K: Quest Integration & Reward Pipeline...");

    // Member 1 is a registered User; Member 2 is a Guest (registeredUser = null)
    const questFixture = await createTestBookingWithParticipants({
      activity: activityWithQuest,
      numberOfMembers: 2,
      memberUserIds: [registeredMember._id, null],
    });

    const userInitialXP = registeredMember.xp;

    // Verify Member 1 (Registered User): Must receive quest reward
    const member1Res = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: questFixture.credentials[0].qrSecret },
    });
    assert(member1Res.status === 200, "Registered participant verified successfully");
    assert(member1Res.body.participant.xpAwarded === true, "xpAwarded is true for registered participant");
    assert(member1Res.body.questReward !== undefined, "questReward returned in response");
    assert(member1Res.body.questReward.xpEarned === 150, "xpEarned matches quest reward (150)");

    // Verify DB: User XP incremented with reward XP and milestone badge if applicable
    const expectedXP = userInitialXP + member1Res.body.questReward.totalRewardXP;
    const updatedUserDoc = await User.findById(registeredMember._id);
    assert(updatedUserDoc.xp === expectedXP, `User XP incremented by reward XP (now ${updatedUserDoc.xp})`);
    assert(updatedUserDoc.adventureScore === 150, "User adventureScore incremented to 150");

    // Verify QuestCompletion record in DB
    const completionDoc = await QuestCompletion.findOne({
      user: registeredMember._id,
      quest: questA._id,
    });
    assert(completionDoc !== null, "QuestCompletion record created in DB");
    cleanup.completions.push(completionDoc._id);

    // Verify Member 2 (Guest): Must NOT receive quest reward
    const member2GuestRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: questFixture.credentials[1].qrSecret },
    });
    assert(member2GuestRes.status === 200, "Guest participant verified successfully");
    assert(member2GuestRes.body.participant.xpAwarded === false, "xpAwarded is false for guest");
    assert(member2GuestRes.body.questReward === undefined, "No questReward returned for guest participant");

    // -----------------------------------------------------------------------
    // L. PURE BOOKING (NO ASSOCIATED QUEST)
    // -----------------------------------------------------------------------
    console.log("\n13. Testing L: Pure Booking (associatedQuest = null)...");

    const pureFixture = await createTestBookingWithParticipants({
      activity: pureActivity,
      numberOfMembers: 1,
      memberUserIds: [registeredMember._id],
    });

    const xpBeforePure = (await User.findById(registeredMember._id)).xp;

    const pureRes = await makePartnerRequest(verifyParticipant, {
      partner: partnerA,
      body: { qrSecret: pureFixture.credentials[0].qrSecret },
    });

    assert(pureRes.status === 200, "Pure booking verified (200)");
    assert(pureRes.body.participant.xpAwarded === false, "xpAwarded is false when activity has no quest");
    assert(pureRes.body.questReward === undefined, "No questReward returned for pure booking");

    const xpAfterPure = (await User.findById(registeredMember._id)).xp;
    assert(xpBeforePure === xpAfterPure, "User XP unchanged for pure booking verification");

    // -----------------------------------------------------------------------
    // M. CONCURRENCY & RACE CONDITION PROTECTION
    // -----------------------------------------------------------------------
    console.log("\n14. Testing M: Concurrency & Simultaneous Scan Protection...");

    const concFixture = await createTestBookingWithParticipants({
      numberOfMembers: 2,
    });
    const concCred = concFixture.credentials[0];

    // Fire 2 simultaneous verification requests for the SAME participant (one by QR, one by PIN)
    const [raceRes1, raceRes2] = await Promise.all([
      makePartnerRequest(verifyParticipant, {
        partner: partnerA,
        body: { qrSecret: concCred.qrSecret },
      }),
      makePartnerRequest(verifyParticipant, {
        partner: partnerA,
        body: { code: concCred.pin },
      }),
    ]);

    const concStatuses = [raceRes1.status, raceRes2.status].sort();
    assert(
      concStatuses[0] === 200 && concStatuses[1] === 409,
      `Simultaneous scans: Exactly one succeeded (200) and one rejected (409) -> [${raceRes1.status}, ${raceRes2.status}]`
    );

    // Verify DB count: strictly 1 verification recorded for the booking
    const concBookingDb = await Booking.findById(concFixture.booking._id);
    assert(concBookingDb.verifiedCount === 1, "Race protection: booking.verifiedCount incremented exactly once (1)");

    // -----------------------------------------------------------------------
    // N. SOCKET.IO EVENT EMISSIONS
    // -----------------------------------------------------------------------
    console.log("\n15. Testing N: Socket.IO Real-time Events...");

    const socketEventsFound = capturedSocketEvents.filter(
      (e) => e.event === "booking:participant_verified"
    );
    assert(socketEventsFound.length > 0, "Socket emitted 'booking:participant_verified'");
    const partnerRoomEvent = socketEventsFound.find((e) =>
      e.room.startsWith("partner:")
    );
    assert(partnerRoomEvent !== undefined, "Socket event targeted partner room");

    const completedEventsFound = capturedSocketEvents.filter(
      (e) => e.event === "booking:completed"
    );
    assert(completedEventsFound.length > 0, "Socket emitted 'booking:completed' on final participant check-in");

    // -----------------------------------------------------------------------
    // O. API RESPONSE SECURITY
    // -----------------------------------------------------------------------
    console.log("\n16. Testing O: Response Security & Sanitization...");

    const sampleResBody = member1Res.body;
    assert(sampleResBody.participant.tokenHash === undefined, "Security: tokenHash is not in response");
    assert(sampleResBody.participant.pinHash === undefined, "Security: pinHash is not in response");
    assert(sampleResBody.participant.qrSecret === undefined, "Security: qrSecret is not in response");
    assert(sampleResBody.participant.pin === undefined, "Security: pin is not in response");

    // -----------------------------------------------------------------------
    // CLEANUP
    // -----------------------------------------------------------------------
    console.log("\n17. Cleaning up test fixtures...");

    if (cleanup.completions.length > 0) {
      await QuestCompletion.deleteMany({ _id: { $in: cleanup.completions } });
    }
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
    console.log("Database disconnected.\n");

    console.log("==========================================================");
    console.log(`📊 RESULTS: ${passed} PASSED | ${failed} FAILED`);
    console.log("==========================================================\n");

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error("Test execution error:", error);

    // Emergency cleanup
    try {
      if (cleanup.completions.length > 0) {
        await QuestCompletion.deleteMany({ _id: { $in: cleanup.completions } });
      }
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
      await mongoose.disconnect();
    } catch (_) {}

    process.exit(1);
  }
}

runBookingVerificationTests();
