const mongoose = require("mongoose");

const experienceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    partner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Partner",
      default: null,
    },

    category: {
      type: String,
      required: true,
      enum: ["Restaurant", "Cafe"],
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    latitude: {
      type: Number,
      required: true,
    },

    longitude: {
      type: Number,
      required: true,
    },

    xpReward: {
      type: Number,
      default: 100,
      min: 0,
    },

    badgeName: {
      type: String,
      default: "",
      trim: true,
    },

    // Legacy field.
    // Production verification will use temporary dynamic QR tokens.
    qrCode: {
      type: String,
      unique: true,
      sparse: true,
      default: null,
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

module.exports = mongoose.model("Experience", experienceSchema);