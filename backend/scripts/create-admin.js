const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const path = require("path");
const dns = require("node:dns");

require("dotenv").config({ path: path.join(__dirname, "../.env") });
if (process.env.NODE_ENV !== "production") {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}


const User = require("../src/models/User");

const createOrPromoteAdmin = async () => {
  const args = process.argv.slice(2);
  const getArg = (flag) => {
    const idx = args.indexOf(flag);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
  };

  const email = (getArg("--email") || process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  const password = getArg("--password") || process.env.ADMIN_PASSWORD || "";
  const name = getArg("--name") || "DineQuest Admin";
  const city = getArg("--city") || "San Francisco";

  if (!email) {
    console.error("❌ Error: Admin email is required. Usage: node create-admin.js --email admin@dinequest.com --password <password> [--name <name>]");
    process.exit(1);
  }

  if (!process.env.MONGODB_URI) {
    console.error("❌ Error: MONGODB_URI is missing from backend/.env");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB ✅");

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      existingUser.role = "ADMIN";
      if (password) {
        if (password.length < 6) {
          console.error("❌ Error: Password must be at least 6 characters.");
          process.exit(1);
        }
        existingUser.password = await bcrypt.hash(password, 12);
      }
      await existingUser.save();
      console.log(`✅ User ${email} promoted to ADMIN successfully.`);
    } else {
      if (!password || password.length < 6) {
        console.error("❌ Error: A valid password of at least 6 characters is required to create a new admin.");
        process.exit(1);
      }
      const hashedPassword = await bcrypt.hash(password, 12);
      const newAdmin = await User.create({
        name,
        email,
        password: hashedPassword,
        city,
        role: "ADMIN",
      });
      console.log(`✅ New ADMIN created: ${newAdmin.email} (ID: ${newAdmin._id})`);
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("❌ Failed to create/promote admin:", error.message);
    process.exit(1);
  }
};

createOrPromoteAdmin();

