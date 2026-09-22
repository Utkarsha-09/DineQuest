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

// Controllers
const {
  getPartnerBookings,
  getPartnerBookingById,
} = require("./src/controllers/partnerBookingController");

const makePartnerRequest = async (
  handler,
  { params = {}, query = {}, body = {}, partner = null } = {}
) => {
  return new Promise((resolve) => {
    let statusCode = 200;
    const req = {
      params,
      query,
      body,
      partner,
      auth: partner
        ? { id: partner._id, role: "PARTNER", type: "PARTNER" }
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

async function runPartnerBookingEndpointTests() {
  console.log("==========================================================");
  console.log("🧪 DINEQUEST STEP 2D: PARTNER BOOKING READ ENDPOINTS TEST");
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
    participants: [],
    bookings: [],
    activities: [],
    experiences: [],
    partners: [],
    users: [],
  };

  try {
    console.log("1. Setting up partner booking fixtures...");

    const testUser = await User.create({
      name: "Lead Explorer Test",
      email: `lead_read_${Date.now()}@dinequest.test`,
      password: "password123",
      role: "USER",
    });
    cleanup.users.push(testUser._id);

    const partnerA = await Partner.create({
      businessName: "Read Test Arena Alpha",
      ownerName: "Alpha Owner",
      email: `alpha_read_${Date.now()}@dinequest.test`,
      phone: "9200000001",
      category: "Sports",
      description: "Venue Alpha",
      address: "100 Stadium Road",
      city: "Aurangabad",
      latitude: 19.88,
      longitude: 75.32,
      password: "hashedpassword123",
      status: "APPROVED",
      isActive: true,
      isVerified: true,
    });
    cleanup.partners.push(partnerA._id);

    const partnerB = await Partner.create({
      businessName: "Read Test Arena Beta",
      ownerName: "Beta Owner",
      email: `beta_read_${Date.now()}@dinequest.test`,
      phone: "9200000002",
      category: "Sports",
      description: "Venue Beta",
      address: "200 Arena Road",
      city: "Aurangabad",
      latitude: 19.89,
      longitude: 75.33,
      password: "hashedpassword123",
      status: "APPROVED",
      isActive: true,
      isVerified: true,
    });
    cleanup.partners.push(partnerB._id);

    const expA = await Experience.create({
      name: "Arena Alpha Experience",
      partner: partnerA._id,
      category: "Restaurant",
      description: "Sports complex",
      address: "100 Stadium Road",
      city: "Aurangabad",
      latitude: 19.88,
      longitude: 75.32,
      hasBookableActivities: true,
    });
    cleanup.experiences.push(expA._id);

    const expB = await Experience.create({
      name: "Arena Beta Experience",
      partner: partnerB._id,
      category: "Restaurant",
      description: "Beta complex",
      address: "200 Arena Road",
      city: "Aurangabad",
      latitude: 19.89,
      longitude: 75.33,
      hasBookableActivities: true,
    });
    cleanup.experiences.push(expB._id);

    const actA1 = await BookableActivity.create({
      experience: expA._id,
      partner: partnerA._id,
      title: "Alpha Turf 1",
      category: "Turf",
      minMembers: 2,
      maxMembers: 10,
      slotCapacity: 2,
      slotDurationMinutes: 60,
      pricing: { basePrice: 1000, pricingType: "PER_SLOT" },
      isActive: true,
    });
    cleanup.activities.push(actA1._id);

    const actB1 = await BookableActivity.create({
      experience: expB._id,
      partner: partnerB._id,
      title: "Beta Turf 1",
      category: "Turf",
      minMembers: 2,
      maxMembers: 10,
      slotCapacity: 2,
      slotDurationMinutes: 60,
      pricing: { basePrice: 1000, pricingType: "PER_SLOT" },
      isActive: true,
    });
    cleanup.activities.push(actB1._id);

    // Bookings for Partner A
    // Date 1: Today
    const today = new Date();
    const todayDateStr = today.toISOString().slice(0, 10);
    const startToday1 = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 10, 0, 0));
    const endToday1 = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 11, 0, 0));

    const bookingA1 = await Booking.create({
      bookingReference: `DQ-TRF-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      user: testUser._id,
      activity: actA1._id,
      experience: expA._id,
      partner: partnerA._id,
      bookingDate: startToday1,
      startTime: "10:00",
      endTime: "11:00",
      startDateTime: startToday1,
      endDateTime: endToday1,
      numberOfMembers: 4,
      totalPrice: 1000,
      status: "CONFIRMED",
    });
    cleanup.bookings.push(bookingA1._id);

    // Date 2: Tomorrow
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const tomorrowDateStr = tomorrow.toISOString().slice(0, 10);
    const startTomorrow1 = new Date(Date.UTC(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth(), tomorrow.getUTCDate(), 14, 0, 0));
    const endTomorrow1 = new Date(Date.UTC(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth(), tomorrow.getUTCDate(), 15, 0, 0));

    const bookingA2 = await Booking.create({
      bookingReference: `DQ-TRF-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      user: testUser._id,
      activity: actA1._id,
      experience: expA._id,
      partner: partnerA._id,
      bookingDate: startTomorrow1,
      startTime: "14:00",
      endTime: "15:00",
      startDateTime: startTomorrow1,
      endDateTime: endTomorrow1,
      numberOfMembers: 2,
      totalPrice: 1000,
      status: "PARTIAL_CHECKIN",
      verifiedCount: 1,
    });
    cleanup.bookings.push(bookingA2._id);

    // Booking for Partner B
    const bookingB1 = await Booking.create({
      bookingReference: `DQ-TRF-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      user: testUser._id,
      activity: actB1._id,
      experience: expB._id,
      partner: partnerB._id,
      bookingDate: startToday1,
      startTime: "10:00",
      endTime: "11:00",
      startDateTime: startToday1,
      endDateTime: endToday1,
      numberOfMembers: 4,
      totalPrice: 1000,
      status: "CONFIRMED",
    });
    cleanup.bookings.push(bookingB1._id);

    // Participants for Booking A1
    for (let i = 1; i <= 4; i++) {
      const p = await BookingParticipant.create({
        booking: bookingA1._id,
        activity: actA1._id,
        partner: partnerA._id,
        participantNumber: i,
        displayName: `Guest Member ${i}`,
        tokenHash: crypto.createHash("sha256").update(`token_a1_${i}`).digest("hex"),
        pinHash: crypto.createHash("sha256").update(`pin_a1_${i}`).digest("hex"),
        expiresAt: endToday1,
        status: "PENDING",
      });
      cleanup.participants.push(p._id);
    }

    // -------------------------------------------------------------
    // Test 1: Partner A sees only Partner A bookings
    // -------------------------------------------------------------
    console.log("\n2. Testing Partner A bookings isolation...");

    const resA = await makePartnerRequest(getPartnerBookings, {
      partner: partnerA,
    });
    assert(resA.status === 200, "Partner A fetches bookings with 200 OK");
    assert(resA.body.success === true, "Response has success: true");
    const bookingsA = resA.body.bookings;
    assert(bookingsA.length === 2, "Partner A receives exactly 2 bookings");
    const allBelongToA = bookingsA.every((b) => b.partner.toString() === partnerA._id.toString());
    assert(allBelongToA, "All bookings belong strictly to Partner A");

    // Partner B sees only Partner B bookings
    const resB = await makePartnerRequest(getPartnerBookings, {
      partner: partnerB,
    });
    assert(resB.status === 200, "Partner B fetches bookings with 200 OK");
    const bookingsB = resB.body.bookings;
    assert(bookingsB.length === 1, "Partner B receives exactly 1 booking");
    assert(bookingsB[0]._id.toString() === bookingB1._id.toString(), "Partner B booking matches bookingB1");

    // -------------------------------------------------------------
    // Test 2: Date filtering
    // -------------------------------------------------------------
    console.log("\n3. Testing Date Filtering...");

    const resTodayA = await makePartnerRequest(getPartnerBookings, {
      partner: partnerA,
      query: { date: todayDateStr },
    });
    assert(resTodayA.body.bookings.length === 1, `Date filter (${todayDateStr}) returns 1 booking for today`);
    assert(resTodayA.body.bookings[0]._id.toString() === bookingA1._id.toString(), "Today's booking is bookingA1");

    const resTomorrowA = await makePartnerRequest(getPartnerBookings, {
      partner: partnerA,
      query: { date: tomorrowDateStr },
    });
    assert(resTomorrowA.body.bookings.length === 1, `Date filter (${tomorrowDateStr}) returns 1 booking for tomorrow`);
    assert(resTomorrowA.body.bookings[0]._id.toString() === bookingA2._id.toString(), "Tomorrow's booking is bookingA2");

    // -------------------------------------------------------------
    // Test 3: Status filtering
    // -------------------------------------------------------------
    console.log("\n4. Testing Status Filtering...");

    const resPartialA = await makePartnerRequest(getPartnerBookings, {
      partner: partnerA,
      query: { status: "PARTIAL_CHECKIN" },
    });
    assert(resPartialA.body.bookings.length === 1, "Status filter PARTIAL_CHECKIN returns 1 booking");
    assert(resPartialA.body.bookings[0]._id.toString() === bookingA2._id.toString(), "Filtered booking matches bookingA2");

    // -------------------------------------------------------------
    // Test 4: Single Booking Detail & Roster
    // -------------------------------------------------------------
    console.log("\n5. Testing Single Booking Detail & Roster...");

    const detailA1 = await makePartnerRequest(getPartnerBookingById, {
      partner: partnerA,
      params: { id: bookingA1._id },
    });
    assert(detailA1.status === 200, "Partner A fetches booking A1 details (200 OK)");
    assert(detailA1.body.booking._id.toString() === bookingA1._id.toString(), "Returned booking matches bookingA1");
    assert(Array.isArray(detailA1.body.participants), "Returns participants array");
    assert(detailA1.body.participants.length === 4, "Participants array contains 4 participants");

    // Security: No hashes or secrets in response
    const p0 = detailA1.body.participants[0];
    assert(p0.tokenHash === undefined, "Security: tokenHash is NOT exposed in partner booking detail");
    assert(p0.pinHash === undefined, "Security: pinHash is NOT exposed in partner booking detail");
    assert(p0.qrSecret === undefined, "Security: qrSecret is NOT exposed in partner booking detail");
    assert(p0.pin === undefined, "Security: pin is NOT exposed in partner booking detail");

    // -------------------------------------------------------------
    // Test 5: Cross-Partner Detail Protection (Partner B cannot read Partner A booking)
    // -------------------------------------------------------------
    console.log("\n6. Testing Cross-Partner Read Protection...");

    const forbiddenDetail = await makePartnerRequest(getPartnerBookingById, {
      partner: partnerB,
      params: { id: bookingA1._id },
    });
    assert(forbiddenDetail.status === 403, "Partner B cannot read Partner A booking (403 Forbidden)");

    // -------------------------------------------------------------
    // Clean up
    // -------------------------------------------------------------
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

    if (failed > 0) process.exit(1);
  } catch (error) {
    console.error("Test error:", error);
    try {
      if (cleanup.participants.length > 0) await BookingParticipant.deleteMany({ _id: { $in: cleanup.participants } });
      if (cleanup.bookings.length > 0) await Booking.deleteMany({ _id: { $in: cleanup.bookings } });
      if (cleanup.activities.length > 0) await BookableActivity.deleteMany({ _id: { $in: cleanup.activities } });
      if (cleanup.experiences.length > 0) await Experience.deleteMany({ _id: { $in: cleanup.experiences } });
      if (cleanup.partners.length > 0) await Partner.deleteMany({ _id: { $in: cleanup.partners } });
      if (cleanup.users.length > 0) await User.deleteMany({ _id: { $in: cleanup.users } });
      await mongoose.disconnect();
    } catch (_) {}
    process.exit(1);
  }
}

runPartnerBookingEndpointTests();

