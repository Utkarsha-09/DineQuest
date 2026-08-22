const mongoose = require("mongoose");

const questSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    quest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quest",
      required: true,
    },

    experience: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Experience",
      required: true,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "COMPLETED", "CANCELLED", "EXPIRED"],
      default: "ACTIVE",
    },

    verificationMethod: {
      type: String,
      enum: ["QR", "LOCATION", "PARTNER_MANUAL"],
      default: "QR",
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    lastKnownLatitude: {
      type: Number,
      default: null,
    },

    lastKnownLongitude: {
      type: Number,
      default: null,
    },

    qrVerifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Quickly find active quests for a particular experience
questSessionSchema.index({
  experience: 1,
  status: 1,
});

// Quickly find a user's active sessions
questSessionSchema.index({
  user: 1,
  status: 1,
});

module.exports = mongoose.model(
  "QuestSession",
  questSessionSchema
);