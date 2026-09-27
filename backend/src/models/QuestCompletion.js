const mongoose = require("mongoose");

const questCompletionSchema = new mongoose.Schema(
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

    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "QuestSession",
      default: null,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Partner",
      default: null,
    },

    verificationMethod: {
      type: String,
      enum: [
        "PARTNER_DYNAMIC_QR",
        "PARTNER_PIN",
        "QR_LEGACY",
        "LOCATION",
        "PARTNER_MANUAL",
        "EVENT_PASSCODE",
      ],
      default: "PARTNER_DYNAMIC_QR",
    },

    xpEarned: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

questCompletionSchema.index(
  { user: 1, quest: 1 },
  { unique: true }
);

questCompletionSchema.index({ user: 1, completedAt: -1 });
questCompletionSchema.index({ session: 1 });
questCompletionSchema.index({ verifiedBy: 1, completedAt: -1 });

module.exports = mongoose.model(
  "QuestCompletion",
  questCompletionSchema
);