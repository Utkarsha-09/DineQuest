const mongoose = require("mongoose");

const badgeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    icon: {
      type: String,
      default: "🏅",
    },

    requirementType: {
      type: String,
      enum: [
        "QUEST_COUNT",
        "EXPERIENCE_COUNT",
        "CATEGORY_COUNT",
        "CITY_COUNT",
        "XP_TOTAL",
      ],
      required: true,
    },

    requirementValue: {
      type: Number,
      required: true,
      min: 1,
    },

    xpReward: {
      type: Number,
      default: 0,
      min: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

badgeSchema.index({ isActive: 1, requirementType: 1, requirementValue: 1 });

module.exports = mongoose.model("Badge", badgeSchema);