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
      enum: ["Daily", "Weekend", "Special", "Sponsored"],
      default: "Daily",
    },

    isSponsored: {
      type: Boolean,
      default: false,
    },

    sponsorName: {
      type: String,
      default: "",
      trim: true,
    },

    verificationType: {
      type: String,
      enum: ["PARTNER_DYNAMIC", "LOCATION", "EVENT_CODE"],
      default: "PARTNER_DYNAMIC",
    },

    eventCodeHash: {
      type: String,
      default: null,
      select: false,
    },

    checkInRadiusMeters: {
      type: Number,
      default: 100,
      min: 10,
    },

    createdByAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    partner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Partner",
      default: null,
      index: true,
    },

    bookingActivity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BookableActivity",
      default: null,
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
    toJSON: {
      transform: function (doc, ret) {
        delete ret.eventCodeHash;
        return ret;
      },
    },
    toObject: {
      transform: function (doc, ret) {
        delete ret.eventCodeHash;
        return ret;
      },
    },
  }
);

questSchema.pre("validate", function () {
  if (this.questType === "Sponsored") {
    this.isSponsored = true;
  } else if (!this.isSponsored) {
    this.sponsorName = "";
    // Allow LOCATION verification for outdoor/adventure quests; only EVENT_CODE requires sponsored
    if (this.verificationType !== "LOCATION") {
      this.verificationType = "PARTNER_DYNAMIC";
    }
    this.eventCodeHash = null;
  }
});

questSchema.index({ isActive: 1, createdAt: -1 });
questSchema.index({ experience: 1, isActive: 1 });
questSchema.index({ partner: 1, isActive: 1 });
questSchema.index({ badgeName: 1 });
questSchema.index({ isActive: 1, startDate: 1, endDate: 1 });
questSchema.index({ verificationType: 1, isActive: 1 });
questSchema.index({ isActive: 1, isSponsored: 1, questType: 1 });

module.exports = mongoose.model("Quest", questSchema);
