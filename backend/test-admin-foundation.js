const path = require("path");
module.paths.push(path.join(__dirname, "node_modules"));
require("dotenv").config({ path: path.join(__dirname, ".env") });

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("./src/models/User");
const Partner = require("./src/models/Partner");
const AuditLog = require("./src/models/AuditLog");

const BASE_URL = process.env.API_BASE_URL || "http://localhost:5000";

let testAdmin = null;
let testUser = null;
let testPartnerUser = null;

let adminToken = null;
let userToken = null;
let partnerToken = null;

let testPartnerFixture1 = null;
let testPartnerFixture2 = null;

async function runAdminTests() {
  console.log("==========================================================");
  console.log("🧪 DINEQUEST ADMIN V1 BACKEND FOUNDATION TEST SUITE");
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
    // -----------------------------------------------------------------------
    // SETUP: Test Admin & Test User & Test Partner
    // -----------------------------------------------------------------------
    console.log("1. Setting up test identities...");

    const tempFixtureSecret = require("crypto").randomBytes(16).toString("hex");
    const hashedPwd = await bcrypt.hash(tempFixtureSecret, 10);

    // Create or find test admin
    testAdmin = await User.findOneAndUpdate(
      { email: "temp_admin_test@dinequest.test" },
      {
        name: "Test Administrator",
        email: "temp_admin_test@dinequest.test",
        password: hashedPwd,
        role: "ADMIN",
        city: "Delhi",
      },
      { upsert: true, returnDocument: "after" }
    );

    adminToken = jwt.sign(
      { userId: testAdmin._id.toString(), role: "ADMIN" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    // Create or find regular user (Explorer)
    testUser = await User.findOneAndUpdate(
      { email: "temp_explorer_test@dinequest.test" },
      {
        name: "Test Explorer",
        email: "temp_explorer_test@dinequest.test",
        password: hashedPwd,
        role: "USER",
        city: "Delhi",
      },
      { upsert: true, returnDocument: "after" }
    );

    userToken = jwt.sign(
      { userId: testUser._id.toString(), role: "USER" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    // Create isolated partner fixtures for testing lifecycle
    testPartnerFixture1 = await Partner.create({
      businessName: "Test Lifecycle Cafe",
      ownerName: "Owner One",
      email: "test_lifecycle_1@dinequest.test",
      category: "Cafe",
      address: "123 Test Lane",
      city: "Delhi",
      latitude: 28.6139,
      longitude: 77.209,
      password: hashedPwd,
      status: "PENDING",
      isActive: false,
      isVerified: false,
    });

    testPartnerFixture2 = await Partner.create({
      businessName: "Test Rejection Bistro",
      ownerName: "Owner Two",
      email: "test_rejection_2@dinequest.test",
      category: "Restaurant",
      address: "456 Test Blvd",
      city: "Mumbai",
      latitude: 19.076,
      longitude: 72.8777,
      password: hashedPwd,
      status: "PENDING",
      isActive: false,
      isVerified: false,
    });

    // Create a partner token using existing approved partner or fixture
    partnerToken = jwt.sign(
      { partnerId: testPartnerFixture1._id.toString(), role: "PARTNER" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    console.log("   Identities & fixtures created successfully.\n");

    // -----------------------------------------------------------------------
    // TEST 1: Authentication & RBAC Route Protection
    // -----------------------------------------------------------------------
    console.log("2. Testing RBAC & Route Protection on /api/admin/stats...");

    // Unauthenticated request
    const unauthRes = await fetch(`${BASE_URL}/api/admin/stats`);
    assert(
      unauthRes.status === 401,
      `Unauthenticated request rejected with 401 (got ${unauthRes.status})`
    );

    // Explorer (USER role) request
    const userRes = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(
      userRes.status === 403,
      `USER role rejected from admin endpoint with 403 (got ${userRes.status})`
    );

    // Merchant (PARTNER role) request
    const partnerRes = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${partnerToken}` },
    });
    assert(
      partnerRes.status === 403,
      `PARTNER role rejected from admin endpoint with 403 (got ${partnerRes.status})`
    );

    // Administrator (ADMIN role) request
    const adminRes = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(
      adminRes.status === 200,
      `ADMIN role authorized with 200 OK (got ${adminRes.status})`
    );

    const statsData = await adminRes.json();
    assert(
      statsData.stats && statsData.stats.partners && statsData.stats.users,
      "Stats endpoint returns structured counts for partners and users"
    );

    // Admin Profile endpoint (/api/admin/me)
    const meRes = await fetch(`${BASE_URL}/api/admin/me`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const meData = await meRes.json();
    assert(
      meRes.status === 200 && meData.admin.role === "ADMIN",
      "GET /api/admin/me returns authenticated admin identity"
    );

    console.log("");

    // -----------------------------------------------------------------------
    // TEST 2: Partner Listing, Filtering & Text Search
    // -----------------------------------------------------------------------
    console.log("3. Testing Partner Listing, Filtering & Search...");

    // List all
    const listAllRes = await fetch(`${BASE_URL}/api/admin/partners`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const listAllData = await listAllRes.json();
    assert(
      listAllRes.status === 200 && Array.isArray(listAllData.partners),
      `GET /api/admin/partners returns list with pagination (total: ${listAllData.pagination?.total})`
    );

    // Verify passwords are NOT exposed
    const hasPasswordInList = listAllData.partners.some((p) => p.password !== undefined);
    assert(!hasPasswordInList, "Partner listing strictly excludes password hashes");

    // Filter by status: PENDING
    const pendingRes = await fetch(
      `${BASE_URL}/api/admin/partners?status=PENDING`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    const pendingData = await pendingRes.json();
    const allPending = pendingData.partners.every((p) => p.status === "PENDING");
    assert(allPending, "Status filter ?status=PENDING returns only pending partners");

    // Filter by category: Cafe
    const categoryRes = await fetch(
      `${BASE_URL}/api/admin/partners?category=Cafe`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    const categoryData = await categoryRes.json();
    const allCafe = categoryData.partners.every((p) => p.category === "Cafe");
    assert(allCafe, "Category filter ?category=Cafe returns only cafe partners");

    // Search query
    const searchRes = await fetch(
      `${BASE_URL}/api/admin/partners?search=Lifecycle`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    const searchData = await searchRes.json();
    const foundSearch = searchData.partners.some((p) =>
      p.businessName.includes("Lifecycle")
    );
    assert(foundSearch, 'Text search ?search=Lifecycle matches "Test Lifecycle Cafe"');

    console.log("");

    // -----------------------------------------------------------------------
    // TEST 3: Partner Details & Identifier Handling
    // -----------------------------------------------------------------------
    console.log("4. Testing Partner Detail & Identifier Validation...");

    // Valid ID
    const detailRes = await fetch(
      `${BASE_URL}/api/admin/partners/${testPartnerFixture1._id}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    const detailData = await detailRes.json();
    assert(
      detailRes.status === 200 && detailData.partner.email === testPartnerFixture1.email,
      "GET /api/admin/partners/:id returns full partner details"
    );
    assert(
      detailData.partner.password === undefined,
      "Partner detail strictly excludes password hash"
    );

    // Invalid ObjectId format
    const invalidIdRes = await fetch(
      `${BASE_URL}/api/admin/partners/invalid-hex-id`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert(
      invalidIdRes.status === 400,
      `Invalid ObjectId format returns 400 Bad Request (got ${invalidIdRes.status})`
    );

    // Non-existent ObjectId
    const nonExistentId = new mongoose.Types.ObjectId();
    const notFoundRes = await fetch(
      `${BASE_URL}/api/admin/partners/${nonExistentId}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert(
      notFoundRes.status === 404,
      `Non-existent partner ID returns 404 Not Found (got ${notFoundRes.status})`
    );

    console.log("");

    // -----------------------------------------------------------------------
    // TEST 4: Invalid State Transitions (Pre-Approval Guards)
    // -----------------------------------------------------------------------
    console.log("5. Testing State Machine Guards (Pre-Approval)...");

    // Cannot suspend a PENDING partner
    const invalidSuspendRes = await fetch(
      `${BASE_URL}/api/admin/partners/${testPartnerFixture1._id}/suspend`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
      }
    );
    assert(
      invalidSuspendRes.status === 400,
      `Cannot suspend a PENDING partner -> 400 (got ${invalidSuspendRes.status})`
    );

    // Cannot reactivate a PENDING partner
    const invalidReactivateRes = await fetch(
      `${BASE_URL}/api/admin/partners/${testPartnerFixture1._id}/reactivate`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
      }
    );
    assert(
      invalidReactivateRes.status === 400,
      `Cannot reactivate a PENDING partner -> 400 (got ${invalidReactivateRes.status})`
    );

    console.log("");

    // -----------------------------------------------------------------------
    // TEST 5: APPROVE Lifecycle & Audit Logging
    // -----------------------------------------------------------------------
    console.log("6. Testing APPROVE Lifecycle & Audit Logging...");

    const approveRes = await fetch(
      `${BASE_URL}/api/admin/partners/${testPartnerFixture1._id}/approve`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason: "Meets all operational requirements" }),
      }
    );
    const approveData = await approveRes.json();
    assert(
      approveRes.status === 200 &&
        approveData.partner.status === "APPROVED" &&
        approveData.partner.isActive === true &&
        approveData.partner.isVerified === false, // Preserves existing isVerified!
      `Partner approved: status=APPROVED, isActive=true, isVerified=false preserved`
    );

    // Verify AuditLog record in DB
    const approveLog = await AuditLog.findOne({
      partnerId: testPartnerFixture1._id,
      action: "APPROVE",
    });
    assert(
      approveLog &&
        approveLog.adminEmail === testAdmin.email &&
        approveLog.previousStatus === "PENDING" &&
        approveLog.newStatus === "APPROVED",
      "AuditLog record created for APPROVE with correct actor, target & status delta"
    );

    // Invalid transition: Cannot approve an already APPROVED partner
    const doubleApproveRes = await fetch(
      `${BASE_URL}/api/admin/partners/${testPartnerFixture1._id}/approve`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert(
      doubleApproveRes.status === 400,
      `Cannot approve an already APPROVED partner -> 400 (got ${doubleApproveRes.status})`
    );

    // Invalid transition: Cannot reject an APPROVED partner
    const invalidRejectRes = await fetch(
      `${BASE_URL}/api/admin/partners/${testPartnerFixture1._id}/reject`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert(
      invalidRejectRes.status === 400,
      `Cannot reject an APPROVED partner -> 400 (got ${invalidRejectRes.status})`
    );

    console.log("");

    // -----------------------------------------------------------------------
    // TEST 6: SUSPEND Lifecycle & Audit Logging
    // -----------------------------------------------------------------------
    console.log("7. Testing SUSPEND Lifecycle & Audit Logging...");

    const suspendRes = await fetch(
      `${BASE_URL}/api/admin/partners/${testPartnerFixture1._id}/suspend`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason: "Temporary maintenance closure" }),
      }
    );
    const suspendData = await suspendRes.json();
    assert(
      suspendRes.status === 200 &&
        suspendData.partner.status === "SUSPENDED" &&
        suspendData.partner.isActive === false &&
        suspendData.partner.isVerified === false,
      "Partner suspended: status=SUSPENDED, isActive=false"
    );

    // Verify AuditLog for SUSPEND
    const suspendLog = await AuditLog.findOne({
      partnerId: testPartnerFixture1._id,
      action: "SUSPEND",
    });
    assert(
      suspendLog &&
        suspendLog.previousStatus === "APPROVED" &&
        suspendLog.newStatus === "SUSPENDED",
      "AuditLog record created for SUSPEND with status delta APPROVED -> SUSPENDED"
    );

    // Invalid transition: Cannot suspend an already SUSPENDED partner
    const doubleSuspendRes = await fetch(
      `${BASE_URL}/api/admin/partners/${testPartnerFixture1._id}/suspend`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert(
      doubleSuspendRes.status === 400,
      `Cannot suspend an already SUSPENDED partner -> 400 (got ${doubleSuspendRes.status})`
    );

    console.log("");

    // -----------------------------------------------------------------------
    // TEST 7: REACTIVATE Lifecycle & Audit Logging
    // -----------------------------------------------------------------------
    console.log("8. Testing REACTIVATE Lifecycle & Audit Logging...");

    const reactivateRes = await fetch(
      `${BASE_URL}/api/admin/partners/${testPartnerFixture1._id}/reactivate`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason: "Reopened following review" }),
      }
    );
    const reactivateData = await reactivateRes.json();
    assert(
      reactivateRes.status === 200 &&
        reactivateData.partner.status === "APPROVED" &&
        reactivateData.partner.isActive === true &&
        reactivateData.partner.isVerified === false, // Still preserved!
      "Partner reactivated: status=APPROVED, isActive=true, isVerified preserved"
    );

    // Verify AuditLog for REACTIVATE
    const reactivateLog = await AuditLog.findOne({
      partnerId: testPartnerFixture1._id,
      action: "REACTIVATE",
    });
    assert(
      reactivateLog &&
        reactivateLog.previousStatus === "SUSPENDED" &&
        reactivateLog.newStatus === "APPROVED",
      "AuditLog record created for REACTIVATE with status delta SUSPENDED -> APPROVED"
    );

    console.log("");

    // -----------------------------------------------------------------------
    // TEST 8: REJECT Lifecycle & Audit Logging
    // -----------------------------------------------------------------------
    console.log("9. Testing REJECT Lifecycle & Audit Logging...");

    const rejectRes = await fetch(
      `${BASE_URL}/api/admin/partners/${testPartnerFixture2._id}/reject`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason: "Incomplete physical establishment verification" }),
      }
    );
    const rejectData = await rejectRes.json();
    assert(
      rejectRes.status === 200 &&
        rejectData.partner.status === "REJECTED" &&
        rejectData.partner.isActive === false &&
        rejectData.partner.isVerified === false,
      "Partner rejected: status=REJECTED, isActive=false, isVerified=false"
    );

    // Verify AuditLog for REJECT
    const rejectLog = await AuditLog.findOne({
      partnerId: testPartnerFixture2._id,
      action: "REJECT",
    });
    assert(
      rejectLog &&
        rejectLog.previousStatus === "PENDING" &&
        rejectLog.newStatus === "REJECTED",
      "AuditLog record created for REJECT with status delta PENDING -> REJECTED"
    );

    // Invalid transition: Cannot reject an already REJECTED partner
    const doubleRejectRes = await fetch(
      `${BASE_URL}/api/admin/partners/${testPartnerFixture2._id}/reject`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert(
      doubleRejectRes.status === 400,
      `Cannot reject an already REJECTED partner -> 400 (got ${doubleRejectRes.status})`
    );

    console.log("");
  } catch (error) {
    console.error("Test execution failed:", error);
    failed++;
  } finally {
    // -----------------------------------------------------------------------
    // CLEANUP: Clean all test fixtures and audit logs
    // -----------------------------------------------------------------------
    console.log("10. Cleaning up test database fixtures...");

    if (testAdmin) {
      await User.deleteOne({ _id: testAdmin._id });
    }
    if (testUser) {
      await User.deleteOne({ _id: testUser._id });
    }
    if (testPartnerFixture1) {
      await Partner.deleteOne({ _id: testPartnerFixture1._id });
      await AuditLog.deleteMany({ partnerId: testPartnerFixture1._id });
    }
    if (testPartnerFixture2) {
      await Partner.deleteOne({ _id: testPartnerFixture2._id });
      await AuditLog.deleteMany({ partnerId: testPartnerFixture2._id });
    }

    console.log("    All test fixtures and audit records removed cleanly ✅\n");

    await mongoose.disconnect();
  }

  console.log("==========================================================");
  console.log(`📊 RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log("==========================================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runAdminTests();
