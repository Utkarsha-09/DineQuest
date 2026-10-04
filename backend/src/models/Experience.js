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
      enum: [
        "Restaurant",
        "Cafe",
        "Event",
        "Outdoors",
        "Sports",
        "Culture",
        "Pop-up",
      ],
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

    // GeoJSON Point for geospatial queries ($nearSphere, $geoWithin)
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: undefined,
      },
    },

    imageUrl: {
      type: String,
      default: "",
      trim: true,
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
      default: undefined,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isSponsored: {
      type: Boolean,
      default: false,
    },

    isTemporary: {
      type: Boolean,
      default: false,
    },

    expiresAt: {
      type: Date,
      default: null,
    },

    hasBookableActivities: {
      type: Boolean,
      default: false,
    },

    bookingNotice: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

experienceSchema.pre("validate", function () {
  if (!this.qrCode) {
    this.qrCode = undefined;
  }
  if (
    typeof this.latitude === "number" &&
    typeof this.longitude === "number" &&
    (!this.location || !this.location.coordinates || this.location.coordinates.length === 0)
  ) {
    this.location = {
      type: "Point",
      coordinates: [this.longitude, this.latitude],
    };
  } else if (!this.location || !this.location.coordinates || this.location.coordinates.length === 0) {
    this.location = undefined;
  }
});

experienceSchema.index({ location: "2dsphere" });
experienceSchema.index({ isActive: 1, createdAt: -1 });
experienceSchema.index({ partner: 1, isActive: 1 });
experienceSchema.index({ city: 1, isActive: 1 });
experienceSchema.index({ isTemporary: 1, expiresAt: 1 });
experienceSchema.index({ category: 1, isActive: 1 });
experienceSchema.index({ city: 1, category: 1, isActive: 1 });
experienceSchema.index({ isSponsored: 1, isActive: 1, expiresAt: 1 });
experienceSchema.index({ hasBookableActivities: 1, isActive: 1 });

module.exports = mongoose.model("Experience", experienceSchema);
