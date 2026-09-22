const mongoose = require("mongoose");

const operatingHourSchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },
    openTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "openTime must be in HH:mm format"],
    },
    closeTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "closeTime must be in HH:mm format"],
    },
  },
  { _id: false }
);

const bookableActivitySchema = new mongoose.Schema(
  {
    experience: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Experience",
      required: true,
    },

    partner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Partner",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    category: {
      type: String,
      required: true,
      enum: ["Turf", "Resort", "Trampoline", "Adventure", "Sports", "Other"],
    },

    imageUrl: {
      type: String,
      default: "",
      trim: true,
    },

    minMembers: {
      type: Number,
      default: 1,
      min: 1,
    },

    maxMembers: {
      type: Number,
      default: 10,
      min: 1,
    },

    slotCapacity: {
      type: Number,
      default: 1,
      min: 1,
    },

    slotDurationMinutes: {
      type: Number,
      default: 60,
      min: 1,
    },

    bufferMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },

    operatingHours: {
      type: [operatingHourSchema],
      default: [],
    },

    pricing: {
      basePrice: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
      },
      pricingType: {
        type: String,
        enum: ["PER_SLOT", "PER_PERSON", "PER_HOUR"],
        default: "PER_SLOT",
      },
      currency: {
        type: String,
        default: "INR",
        trim: true,
      },
    },

    associatedQuest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quest",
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

bookableActivitySchema.pre("validate", function () {
  if (typeof this.minMembers === "number" && typeof this.maxMembers === "number") {
    if (this.maxMembers < this.minMembers) {
      this.invalidate("maxMembers", "maxMembers cannot be less than minMembers");
    }
  }
});

bookableActivitySchema.index({ experience: 1, isActive: 1 });
bookableActivitySchema.index({ partner: 1, isActive: 1 });
bookableActivitySchema.index({ category: 1, isActive: 1 });

module.exports = mongoose.model("BookableActivity", bookableActivitySchema);

