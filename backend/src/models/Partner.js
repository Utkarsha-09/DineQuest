const mongoose = require("mongoose");

const partnerSchema = new mongoose.Schema(
  {
    businessName: {
      type: String,
      required: true,
      trim: true,
    },

    ownerName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Restaurant",
        "Cafe",
        "Sports",
        "Outdoor",
        "Activity",
        "Other",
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

    password: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"],
      default: "PENDING",
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

partnerSchema.pre("validate", function () {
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

partnerSchema.index({ location: "2dsphere" });
partnerSchema.index({ city: 1, isActive: 1 });
partnerSchema.index({ isActive: 1 });
partnerSchema.index({ status: 1 });

module.exports = mongoose.model("Partner", partnerSchema);