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
      enum: ["PARTNER_DYNAMIC_QR", "PARTNER_PIN", "QR_LEGACY", "LOCATION", "PARTNER_MANUAL", "EVENT_PASSCODE"],
      default: "PARTNER_DYNAMIC_QR",
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24-hour expiration
    },

    completedAt: {
      type: Date,
      default: null,
    },

    qrVerifiedAt: {
      type: Date,
      default: null,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Partner",
      default: null,
    },

    // Dynamic short-lived verification security (single-use, 90s TTL)
    dynamicVerification: {
      tokenHash: {
        type: String,
        default: null,
      },
      pinHash: {
        type: String,
        default: null,
      },
      expiresAt: {
        type: Date,
        default: null,
      },
      isUsed: {
        type: Boolean,
        default: false,
      },
      usedAt: {
        type: Date,
        default: null,
      },
    },

    lastKnownLatitude: {
      type: Number,
      default: null,
    },

    lastKnownLongitude: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Unique partial index: Prevent multiple ACTIVE sessions for the same user + quest
questSessionSchema.index(
  { user: 1, quest: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "ACTIVE" },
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

// Quickly find expired active sessions for background cleanup/auto-expiration
questSessionSchema.index({
  status: 1,
  expiresAt: 1,
});

// Explorer quest history
questSessionSchema.index({
  user: 1,
  createdAt: -1,
});

module.exports = mongoose.model(
  "QuestSession",
  questSessionSchema
);