const mongoose = require("mongoose");

const questSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    experience: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Experience",
      required: true,
    },

    xpReward: {
      type: Number,
      required: true,
      default: 100,
      min: 0,
    },

    badgeName: {
      type: String,
      default: "",
      trim: true,
    },

    imageUrl: {
      type: String,
      default: "",
      trim: true,
    },

    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Easy",
    },

    questType: {
      type: String,
      enum: ["Daily", "Weekend", "Special"],
      default: "Daily",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    startDate: {
      type: Date,
      default: Date.now,
    },

    endDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

questSchema.index({ isActive: 1, createdAt: -1 });
questSchema.index({ experience: 1, isActive: 1 });
questSchema.index({ badgeName: 1 });

module.exports = mongoose.model("Quest", questSchema);