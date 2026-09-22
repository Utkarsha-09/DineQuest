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
const User = require("./src/models/User");

// Service & Controller
const {
  calculateSlotsForDate,
  parseDateString,
  timeToMinutes,
  minutesToTime,
} = require("./src/services/slotService");

const {
  getSlots,
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
} = require("./src/controllers/bookingController");

// Helper to invoke Express controller handlers with mocked req / res
const makeRequest = async (
  handler,
  { params = {}, query = {}, body = {}, user = null, auth = null } = {}
) => {
  return new Promise((resolve) => {
    let statusCode = 200;
    const req = {
      params,
      query,
      body,
      user,
      auth:
        auth ||
        (user ? { id: user._id, role: user.role || "USER", type: "USER" } : null),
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

async function runBookingEngineTests() {
  console.log("==========================================================");
  console.log("🧪 DINEQUEST STEP 2B: BOOKING & SLOT ENGINE TEST SUITE");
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
    });
    cleanup.users.push(testUser._id);

    const otherUser = await User.create({
      name: "Second Explorer",
      email: `second_${Date.now()}@dinequest.test`,
      password: "password123",
      role: "USER",
    });
    cleanup.users.push(otherUser._id);

    const testPartner = await Partner.create({
      businessName: "Skyline Turf & Arena",
      ownerName: "Turf Manager",
      email: `turf_mgr_${Date.now()}@dinequest.test`,
      phone: "9123456780",
      category: "Sports",
      description: "Premier sports and recreational turf complex",
      address: "12 Sports Boulevard",
      city: "Aurangabad",
      latitude: 19.8800,
      longitude: 75.3200,
      password: "hashedpassword123",
      status: "APPROVED",
      isActive: true,
      isVerified: true,
    });
    cleanup.partners.push(testPartner._id);

    const inactivePartner = await Partner.create({
      businessName: "Inactive Club",
      ownerName: "Inactive Manager",
      email: `inactive_mgr_${Date.now()}@dinequest.test`,
      phone: "9123456781",
      category: "Sports",
      description: "Inactive sports facility",
      address: "99 Closed Road",
      city: "Aurangabad",
      latitude: 19.8800,
      longitude: 75.3200,
      password: "hashedpassword123",
      status: "PENDING",
      isActive: false,
      isVerified: false,
    });
    cleanup.partners.push(inactivePartner._id);

    const testExperience = await Experience.create({
      name: "Skyline Sports Arena",
      partner: testPartner._id,
      category: "Restaurant",
      description: "Multi-court turf arena with lounge",
      address: "12 Sports Boulevard",
      city: "Aurangabad",
      latitude: 19.8800,
      longitude: 75.3200,
      hasBookableActivities: true,
      bookingNotice: "Please wear non-marking sports shoes.",
    });
    cleanup.experiences.push(testExperience._id);

    // Turf Activity: slotCapacity = 2, duration = 60m, buffer = 15m, pricing = PER_SLOT (1000)
    // Operating hours: 06:00 to 22:00 every day (0-6)
    const allDaysOperatingHours = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
      dayOfWeek: day,
      openTime: "06:00",
      closeTime: "22:00",
    }));

    const turfActivity = await BookableActivity.create({
      experience: testExperience._id,
      partner: testPartner._id,
      title: "Championship Football Turf",
      category: "Turf",
      minMembers: 2,
      maxMembers: 10,
      slotCapacity: 2,
      slotDurationMinutes: 60,
      bufferMinutes: 15,
      operatingHours: allDaysOperatingHours,
      pricing: {
        basePrice: 1000,
        pricingType: "PER_SLOT",
        currency: "INR",
      },
      isActive: true,
    });
    cleanup.activities.push(turfActivity._id);

    // Resort Activity: pricingType = PER_PERSON (500)
    const resortActivity = await BookableActivity.create({
      experience: testExperience._id,
      partner: testPartner._id,
      title: "Resort Day Pass & Pool",
      category: "Resort",
      minMembers: 1,
      maxMembers: 20,
      slotCapacity: 5,
      slotDurationMinutes: 120,
      bufferMinutes: 0,
      operatingHours: allDaysOperatingHours,
      pricing: {
        basePrice: 500,
        pricingType: "PER_PERSON",
        currency: "INR",
      },
      isActive: true,
    });
    cleanup.activities.push(resortActivity._id);

    // Trampoline Activity: pricingType = PER_HOUR (600/hr, slot is 90 mins -> 900)
    const trampolineActivity = await BookableActivity.create({
      experience: testExperience._id,
      partner: testPartner._id,
      title: "Trampoline Slam Arena",
      category: "Trampoline",
      minMembers: 1,
      maxMembers: 15,
      slotCapacity: 3,
      slotDurationMinutes: 90,
      bufferMinutes: 0,
      operatingHours: allDaysOperatingHours,
      pricing: {
        basePrice: 600,
        pricingType: "PER_HOUR",
        currency: "INR",
      },
      isActive: true,
    });
    cleanup.activities.push(trampolineActivity._id);

    // Limited Activity: slotCapacity = 1 (for race condition / concurrency test)
    const limitedActivity = await BookableActivity.create({
      experience: testExperience._id,
      partner: testPartner._id,
      title: "Private VIP Cricket Net",
      category: "Sports",
      minMembers: 1,
      maxMembers: 4,
      slotCapacity: 1,
      slotDurationMinutes: 60,
      bufferMinutes: 0,
      operatingHours: allDaysOperatingHours,
      pricing: {
        basePrice: 800,
        pricingType: "PER_SLOT",
        currency: "INR",
      },
      isActive: true,
    });
    cleanup.activities.push(limitedActivity._id);

    // Activity with Inactive Partner
    const inactivePartnerActivity = await BookableActivity.create({
      experience: testExperience._id,
      partner: inactivePartner._id,
      title: "Inactive Activity",
      category: "Turf",
      minMembers: 1,
      maxMembers: 5,
      slotCapacity: 1,
      slotDurationMinutes: 60,
      bufferMinutes: 0,
      operatingHours: allDaysOperatingHours,
      pricing: { basePrice: 500, pricingType: "PER_SLOT", currency: "INR" },
      isActive: true,
    });
    cleanup.activities.push(inactivePartnerActivity._id);

    assert(true, "Test fixtures created successfully");

    // Compute a future date for testing (7 days from now)
    const futureDateObj = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const futureDateStr = futureDateObj.toISOString().slice(0, 10); // YYYY-MM-DD

    // -----------------------------------------------------------------------
    // 2. TESTING SLOT CALCULATION ENGINE & GET /api/activities/:id/slots
    // -----------------------------------------------------------------------
    console.log("\n2. Testing Slot Calculation Engine...");

    // Helper math tests
    assert(timeToMinutes("06:00") === 360, "timeToMinutes('06:00') === 360");
    assert(timeToMinutes("22:00") === 1320, "timeToMinutes('22:00') === 1320");
    assert(minutesToTime(360) === "06:00", "minutesToTime(360) === '06:00'");
    assert(minutesToTime(435) === "07:15", "minutesToTime(435) === '07:15'");

    const parsed = parseDateString(futureDateStr);
    assert(parsed !== null, `parseDateString('${futureDateStr}') parses valid date`);
    assert(parseDateString("invalid") === null, "parseDateString rejects invalid string");
    assert(parseDateString("2026-02-31") === null, "parseDateString rejects calendar-invalid date (Feb 31)");

    // Query slots for future date via controller
    const slotsRes = await makeRequest(getSlots, {
      params: { id: turfActivity._id },
      query: { date: futureDateStr },
    });

    assert(slotsRes.status === 200, "GET /api/activities/:id/slots returns 200");
    assert(slotsRes.body.success === true, "Response has success: true");
    assert(slotsRes.body.date === futureDateStr, `Response matches date ${futureDateStr}`);
    assert(slotsRes.body.slotCapacity === 2, "slotCapacity is 2");

    const slots = slotsRes.body.slots;
    assert(Array.isArray(slots) && slots.length > 0, "Slots array generated");

    // Discrete slot check: 06:00 duration 60m + 15m buffer -> slot 1: 06:00-07:00, slot 2: 07:15-08:15
    const slot0 = slots[0];
    const slot1 = slots[1];
    assert(slot0.startTime === "06:00" && slot0.endTime === "07:00", "Slot 0 is 06:00 - 07:00");
    assert(slot1.startTime === "07:15" && slot1.endTime === "08:15", "Slot 1 is 07:15 - 08:15 (respects 15m buffer)");

    // Boundary check: no slot ends after 22:00
    const lastSlot = slots[slots.length - 1];
    assert(
      timeToMinutes(lastSlot.endTime) <= timeToMinutes("22:00"),
      `Last slot end time (${lastSlot.endTime}) does not exceed closeTime (22:00)`
    );

    // Initial availability: capacity = 2, booked = 0, remaining = 2, available = true
    assert(slot0.capacity === 2, "Slot capacity is 2");
    assert(slot0.booked === 0, "Slot booked is initially 0");
    assert(slot0.remaining === 2, "Slot remaining is initially 2");
    assert(slot0.available === true, "Slot available is initially true");

    // Past date check
    const pastRes = await makeRequest(getSlots, {
      params: { id: turfActivity._id },
      query: { date: "2020-01-01" },
    });
    assert(pastRes.status === 400, "Rejects past date with 400 Bad Request");

    // Beyond horizon check (> 60 days)
    const farFutureDate = new Date(Date.now() + 70 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const horizonRes = await makeRequest(getSlots, {
      params: { id: turfActivity._id },
      query: { date: farFutureDate },
    });
    assert(horizonRes.status === 400, "Rejects date beyond 60-day horizon with 400");

    // Inactive partner check
    const inactivePartnerRes = await makeRequest(getSlots, {
      params: { id: inactivePartnerActivity._id },
      query: { date: futureDateStr },
    });
    assert(inactivePartnerRes.status === 400, "Rejects activity with inactive partner with 400");

    // Missing date query param check
    const missingDateRes = await makeRequest(getSlots, {
      params: { id: turfActivity._id },
      query: {},
    });
    assert(missingDateRes.status === 400, "Missing date query parameter returns 400");

    // -----------------------------------------------------------------------
    // 3. TESTING BOOKING CREATION & CREDENTIAL GENERATION
    // -----------------------------------------------------------------------
    console.log("\n3. Testing Booking Creation Engine...");

    // Test member count boundaries
    const belowMinRes = await makeRequest(createBooking, {
      user: testUser,
      body: {
        activityId: turfActivity._id,
        date: futureDateStr,
        startTime: "06:00",
        numberOfMembers: 1, // minMembers is 2
      },
    });
    assert(belowMinRes.status === 400, "Rejects numberOfMembers < minMembers (400)");

    const aboveMaxRes = await makeRequest(createBooking, {
      user: testUser,
      body: {
        activityId: turfActivity._id,
        date: futureDateStr,
        startTime: "06:00",
        numberOfMembers: 15, // maxMembers is 10
      },
    });
    assert(aboveMaxRes.status === 400, "Rejects numberOfMembers > maxMembers (400)");

    // Test invalid slot time (e.g. 06:30 does not align with discrete intervals)
    const invalidSlotRes = await makeRequest(createBooking, {
      user: testUser,
      body: {
        activityId: turfActivity._id,
        date: futureDateStr,
        startTime: "06:30",
        numberOfMembers: 4,
      },
    });
    assert(invalidSlotRes.status === 400, "Rejects non-existent / invalid slot time (06:30) with 400");

    // Successful Booking 1: Turf (PER_SLOT = 1000)
    const bookingRes1 = await makeRequest(createBooking, {
      user: testUser,
      body: {
        activityId: turfActivity._id,
        date: futureDateStr,
        startTime: "06:00",
        numberOfMembers: 4,
        participants: [
          { displayName: "Captain Explorer" },
          { displayName: "Striker Dave" },
          { displayName: "Winger Alice" },
        ],
        notes: "Tournament warmup session",
      },
    });

    assert(bookingRes1.status === 201, "POST /api/bookings returns 201 Created");
    const b1 = bookingRes1.body.booking;
    const participants1 = bookingRes1.body.participants;
    cleanup.bookings.push(b1._id);

    assert(/^DQ-TRF-[A-Z0-9]+$/.test(b1.bookingReference), `bookingReference matches format (${b1.bookingReference})`);
    assert(b1.totalPrice === 1000, "PER_SLOT pricing: totalPrice is 1000");
    assert(b1.numberOfMembers === 4, "numberOfMembers is 4");
    assert(b1.status === "CONFIRMED", "Booking status is CONFIRMED");
    assert(b1.notes === "Tournament warmup session", "Notes stored correctly");

    // Verify returned credentials
    assert(Array.isArray(participants1) && participants1.length === 4, "Returned 4 participant credentials");
    assert(participants1[0].displayName === "Captain Explorer", "Participant 1 displayName matches input");
    assert(participants1[1].displayName === "Striker Dave", "Participant 2 displayName matches input");
    assert(participants1[3].displayName === "Guest Member 4", "Participant 4 defaulted to 'Guest Member 4'");

    // Check plaintext secrets in response
    const p0Cred = participants1[0];
    assert(typeof p0Cred.qrSecret === "string" && p0Cred.qrSecret.length === 64, "qrSecret is 64-char hex string");
    assert(/^\d{6}$/.test(p0Cred.pin), `PIN is 6-digit number (${p0Cred.pin})`);

    // Verify DB records: Plaintext secrets must NOT be in DB; hashes must match!
    const dbParticipants = await BookingParticipant.find({ booking: b1._id }).select("+tokenHash +pinHash");
    for (const p of dbParticipants) {
      cleanup.participants.push(p._id);
    }
    assert(dbParticipants.length === 4, "4 BookingParticipant records created in DB");

    const expectedTokenHash = crypto.createHash("sha256").update(p0Cred.qrSecret).digest("hex");
    const expectedPinHash = crypto.createHash("sha256").update(p0Cred.pin).digest("hex");
    assert(dbParticipants[0].tokenHash === expectedTokenHash, "DB tokenHash matches SHA256 of returned qrSecret");
    assert(dbParticipants[0].pinHash === expectedPinHash, "DB pinHash matches SHA256 of returned pin");

    // Test Security: Standard query without select('+tokenHash') strips sensitive hashes
    const sanitizedDbPart = await BookingParticipant.findById(dbParticipants[0]._id);
    assert(sanitizedDbPart.tokenHash === undefined, "Security: tokenHash is hidden from standard query");
    assert(sanitizedDbPart.pinHash === undefined, "Security: pinHash is hidden from standard query");

    // Test Pricing Type: PER_PERSON
    const resortRes = await makeRequest(createBooking, {
      user: testUser,
      body: {
        activityId: resortActivity._id,
        date: futureDateStr,
        startTime: "06:00",
        numberOfMembers: 3, // 500 * 3 = 1500
      },
    });
    assert(resortRes.status === 201, "PER_PERSON booking created successfully");
    cleanup.bookings.push(resortRes.body.booking._id);
    for (const p of resortRes.body.participants) {
      const partDoc = await BookingParticipant.findOne({ booking: resortRes.body.booking._id, participantNumber: p.participantNumber });
      if (partDoc) cleanup.participants.push(partDoc._id);
    }
    assert(resortRes.body.booking.totalPrice === 1500, "PER_PERSON pricing calculated correctly (3 * 500 = 1500)");

    // Test Pricing Type: PER_HOUR (600/hr, slot is 90 mins -> 900)
    const trampRes = await makeRequest(createBooking, {
      user: testUser,
      body: {
        activityId: trampolineActivity._id,
        date: futureDateStr,
        startTime: "06:00",
        numberOfMembers: 2,
      },
    });
    assert(trampRes.status === 201, "PER_HOUR booking created successfully");
    cleanup.bookings.push(trampRes.body.booking._id);
    for (const p of trampRes.body.participants) {
      const partDoc = await BookingParticipant.findOne({ booking: trampRes.body.booking._id, participantNumber: p.participantNumber });
      if (partDoc) cleanup.participants.push(partDoc._id);
    }
    assert(trampRes.body.booking.totalPrice === 900, "PER_HOUR pricing calculated correctly (600 * 1.5 = 900)");

    // -----------------------------------------------------------------------
    // 4. TESTING SLOT CAPACITY CONSUMPTION & CONCURRENCY
    // -----------------------------------------------------------------------
    console.log("\n4. Testing Slot Capacity & Concurrency Protection...");

    // Turf 06:00 slot had capacity = 2. Booking 1 consumed 1.
    // Query slots again to verify capacity consumption:
    const slotsResAfter1 = await makeRequest(getSlots, {
      params: { id: turfActivity._id },
      query: { date: futureDateStr },
    });
    const turf06After1 = slotsResAfter1.body.slots.find((s) => s.startTime === "06:00");
    assert(turf06After1.booked === 1, "Slot shows booked: 1 after 1st booking");
    assert(turf06After1.remaining === 1, "Slot shows remaining: 1 after 1st booking");
    assert(turf06After1.available === true, "Slot shows available: true when remaining > 0");

    // Booking 2 on the same slot (consumes remaining capacity):
    const bookingRes2 = await makeRequest(createBooking, {
      user: otherUser,
      body: {
        activityId: turfActivity._id,
        date: futureDateStr,
        startTime: "06:00",
        numberOfMembers: 2,
      },
    });
    assert(bookingRes2.status === 201, "Second booking on 2-capacity slot succeeds (201)");
    cleanup.bookings.push(bookingRes2.body.booking._id);
    for (const p of bookingRes2.body.participants) {
      const partDoc = await BookingParticipant.findOne({ booking: bookingRes2.body.booking._id, participantNumber: p.participantNumber });
      if (partDoc) cleanup.participants.push(partDoc._id);
    }

    // Query slots again: remaining must be 0, available must be false
    const slotsResAfter2 = await makeRequest(getSlots, {
      params: { id: turfActivity._id },
      query: { date: futureDateStr },
    });
    const turf06After2 = slotsResAfter2.body.slots.find((s) => s.startTime === "06:00");
    assert(turf06After2.booked === 2, "Slot shows booked: 2 after 2nd booking");
    assert(turf06After2.remaining === 0, "Slot shows remaining: 0 after reaching capacity");
    assert(turf06After2.available === false, "Slot shows available: false when fully booked");

    // Booking 3 on the same slot must fail with 409 Conflict
    const bookingRes3 = await makeRequest(createBooking, {
      user: testUser,
      body: {
        activityId: turfActivity._id,
        date: futureDateStr,
        startTime: "06:00",
        numberOfMembers: 2,
      },
    });
    assert(bookingRes3.status === 409, "Third booking on exhausted slot rejects with 409 Conflict");

    // Concurrency Race Condition Test on limitedActivity (capacity = 1)
    console.log("  Testing concurrent booking race condition (capacity = 1)...");
    const [raceRes1, raceRes2] = await Promise.all([
      makeRequest(createBooking, {
        user: testUser,
        body: {
          activityId: limitedActivity._id,
          date: futureDateStr,
          startTime: "06:00",
          numberOfMembers: 2,
        },
      }),
      makeRequest(createBooking, {
        user: otherUser,
        body: {
          activityId: limitedActivity._id,
          date: futureDateStr,
          startTime: "06:00",
          numberOfMembers: 2,
        },
      }),
    ]);

    const statuses = [raceRes1.status, raceRes2.status].sort();
    assert(
      statuses[0] === 201 && statuses[1] === 409,
      `Race condition protection: Exactly one succeeded (201) and one rejected (409) -> [${raceRes1.status}, ${raceRes2.status}]`
    );

    const winnerBooking = raceRes1.status === 201 ? raceRes1.body.booking : raceRes2.body.booking;
    cleanup.bookings.push(winnerBooking._id);
    const winnerParticipants = await BookingParticipant.find({ booking: winnerBooking._id });
    for (const p of winnerParticipants) {
      cleanup.participants.push(p._id);
    }

    // Verify DB count: strictly 1 confirmed booking exists for that slot
    const actualBookedCount = await Booking.countDocuments({
      activity: limitedActivity._id,
      startDateTime: winnerBooking.startDateTime,
      status: "CONFIRMED",
    });
    assert(actualBookedCount === 1, "Zero overbooking: Exactly 1 confirmed booking in DB");

    // -----------------------------------------------------------------------
    // 5. TESTING BOOKING RETRIEVAL & OWNERSHIP GUARDS
    // -----------------------------------------------------------------------
    console.log("\n5. Testing Booking Retrieval...");

    // GET /api/bookings/my-bookings for testUser
    const myBookingsRes = await makeRequest(getMyBookings, {
      user: testUser,
    });
    assert(myBookingsRes.status === 200, "GET /api/bookings/my-bookings returns 200");
    const userBookings = myBookingsRes.body.bookings;
    assert(Array.isArray(userBookings) && userBookings.length > 0, "Returns user's bookings array");
    const allBelongToUser = userBookings.every((b) => b.user.toString() === testUser._id.toString());
    assert(allBelongToUser, "All returned bookings belong strictly to the authenticated user");

    // Verify population
    assert(userBookings[0].activity && userBookings[0].activity.title, "Booking populates activity title");
    assert(userBookings[0].experience && userBookings[0].experience.name, "Booking populates experience name");
    assert(userBookings[0].partner && userBookings[0].partner.businessName, "Booking populates partner businessName");

    // GET /api/bookings/:id for owner
    const singleBookingRes = await makeRequest(getBookingById, {
      user: testUser,
      params: { id: b1._id },
    });
    assert(singleBookingRes.status === 200, "GET /api/bookings/:id returns 200 for booking owner");
    assert(singleBookingRes.body.booking._id.toString() === b1._id.toString(), "Returned booking matches requested ID");
    assert(Array.isArray(singleBookingRes.body.participants) && singleBookingRes.body.participants.length === 4, "Returns participants array");

    // Security: participants must not contain tokenHash or pinHash
    const fetchedPart0 = singleBookingRes.body.participants[0];
    assert(fetchedPart0.tokenHash === undefined, "Security: tokenHash is not in GET /api/bookings/:id response");
    assert(fetchedPart0.pinHash === undefined, "Security: pinHash is not in GET /api/bookings/:id response");
    assert(fetchedPart0.qrSecret === undefined, "Security: plaintext qrSecret is not in GET /api/bookings/:id response");

    // GET /api/bookings/:id for non-owner Explorer (otherUser) -> 403 Forbidden
    const forbiddenRes = await makeRequest(getBookingById, {
      user: otherUser,
      params: { id: b1._id },
    });
    assert(forbiddenRes.status === 403, "Non-owner Explorer receives 403 Forbidden when accessing another's booking");

    // -----------------------------------------------------------------------
    // 6. TESTING BOOKING CANCELLATION & CAPACITY RELEASE
    // -----------------------------------------------------------------------
    console.log("\n6. Testing Booking Cancellation & Capacity Release...");

    // Non-owner cannot cancel
    const forbiddenCancelRes = await makeRequest(cancelBooking, {
      user: otherUser,
      params: { id: b1._id },
      body: { reason: "Sneaky cancellation" },
    });
    assert(forbiddenCancelRes.status === 403, "Non-owner Explorer receives 403 Forbidden when canceling another's booking");

    // Owner cancels booking 1
    const cancelRes = await makeRequest(cancelBooking, {
      user: testUser,
      params: { id: b1._id },
      body: { reason: "Change of plans" },
    });
    assert(cancelRes.status === 200, "POST /api/bookings/:id/cancel returns 200");
    assert(cancelRes.body.booking.status === "CANCELLED", "Booking status updated to CANCELLED");
    assert(cancelRes.body.booking.cancelledAt !== null, "cancelledAt timestamp is set");
    assert(cancelRes.body.booking.cancellationReason === "Change of plans", "cancellationReason stored");

    // Verify participants are updated to CANCELLED
    const cancelledParticipants = await BookingParticipant.find({ booking: b1._id });
    const allPartsCancelled = cancelledParticipants.every((p) => p.status === "CANCELLED");
    assert(allPartsCancelled, "All participants transitioned to CANCELLED status");

    // Cannot cancel already cancelled booking
    const reCancelRes = await makeRequest(cancelBooking, {
      user: testUser,
      params: { id: b1._id },
    });
    assert(reCancelRes.status === 400, "Canceling already-cancelled booking returns 400");

    // CAPACITY RELEASE VERIFICATION:
    // Slot 06:00 on turfActivity had 2 bookings (b1 and b2). With b1 cancelled, 1 slot is now free!
    const slotsResAfterCancel = await makeRequest(getSlots, {
      params: { id: turfActivity._id },
      query: { date: futureDateStr },
    });
    const turf06AfterCancel = slotsResAfterCancel.body.slots.find((s) => s.startTime === "06:00");
    assert(turf06AfterCancel.booked === 1, "Slot booked count decreased from 2 to 1 after cancellation");
    assert(turf06AfterCancel.remaining === 1, "Slot remaining count restored to 1");
    assert(turf06AfterCancel.available === true, "Slot availability restored to true");

    // A new user can now book the released slot!
    const rebookRes = await makeRequest(createBooking, {
      user: testUser,
      body: {
        activityId: turfActivity._id,
        date: futureDateStr,
        startTime: "06:00",
        numberOfMembers: 2,
      },
    });
    assert(rebookRes.status === 201, "Released slot successfully rebooked (201 Created)");
    cleanup.bookings.push(rebookRes.body.booking._id);
    for (const p of rebookRes.body.participants) {
      const partDoc = await BookingParticipant.findOne({ booking: rebookRes.body.booking._id, participantNumber: p.participantNumber });
      if (partDoc) cleanup.participants.push(partDoc._id);
    }

    // -----------------------------------------------------------------------
    // 7. CLEANUP
    // -----------------------------------------------------------------------
    console.log("\n7. Cleaning up test fixtures...");

    if (cleanup.participants.length > 0) {
      await BookingParticipant.deleteMany({ _id: { $in: cleanup.participants } });
    }
    if (cleanup.bookings.length > 0) {
      await Booking.deleteMany({ _id: { $in: cleanup.bookings } });
    }
    if (cleanup.activities.length > 0) {
      await BookableActivity.deleteMany({ _id: { $in: cleanup.activities } });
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
      if (cleanup.participants.length > 0) {
        await BookingParticipant.deleteMany({ _id: { $in: cleanup.participants } });
      }
      if (cleanup.bookings.length > 0) {
        await Booking.deleteMany({ _id: { $in: cleanup.bookings } });
      }
      if (cleanup.activities.length > 0) {
        await BookableActivity.deleteMany({ _id: { $in: cleanup.activities } });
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

runBookingEngineTests();
