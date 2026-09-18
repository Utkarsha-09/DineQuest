const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    city: {
      type: String,
      default: "",
      trim: true,
    },

    role: {
      type: String,
      enum: ["USER", "ADMIN"],
      default: "USER",
    },

    isTestUser: {
      type: Boolean,
      default: false,
    },

    xp: {
      type: Number,
      default: 0,
      min: 0,
    },

    level: {
      type: Number,
      default: 1,
      min: 1,
    },

    adventureScore: {
      type: Number,
      default: 0,
      min: 0,
    },

    badges: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Badge",
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Production indexes for leaderboard queries and filtering
userSchema.index({ adventureScore: -1, xp: -1, createdAt: 1 });
userSchema.index({ city: 1, adventureScore: -1, xp: -1, createdAt: 1 });
userSchema.index({ isTestUser: 1 });
userSchema.index({ role: 1 });

module.exports = mongoose.model("User", userSchema);