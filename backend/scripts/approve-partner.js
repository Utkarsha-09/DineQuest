const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const Partner = require("../src/models/Partner");

const targetEmail = process.argv[2]?.toLowerCase().trim();

(async () => {
  if (!process.env.MONGODB_URI) {
    console.error("❌ MONGODB_URI is required in backend/.env");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB 🟢\n");

    if (!targetEmail) {
      console.log("Usage: node scripts/approve-partner.js <email>\n");
      console.log("Listing current partners & statuses:");
      const partners = await Partner.find({}).select(
        "businessName ownerName email category city status isActive isVerified"
      );
      console.table(
        partners.map((p) => ({
          ID: p._id.toString(),
          Business: p.businessName,
          Email: p.email,
          Category: p.category,
          City: p.city,
          Status: p.status || (p.isActive ? "APPROVED" : "PENDING"),
          Active: p.isActive,
          Verified: p.isVerified,
        }))
      );
      process.exit(0);
    }

    const partner = await Partner.findOne({ email: targetEmail });

    if (!partner) {
      console.error(`❌ No partner found with email: ${targetEmail}`);
      process.exit(1);
    }

    partner.status = "APPROVED";
    partner.isActive = true;
    partner.isVerified = true;
    await partner.save();

    console.log(`✅ Partner successfully APPROVED:`);
    console.log(`   Business:  ${partner.businessName}`);
    console.log(`   Email:     ${partner.email}`);
    console.log(`   Status:    ${partner.status}`);
    console.log(`   Active:    ${partner.isActive}`);
    console.log(`   Verified:  ${partner.isVerified}\n`);
    console.log("Partner can now log in to the DineQuest Partner Portal.");
  } catch (error) {
    console.error("Error approving partner:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
})();
