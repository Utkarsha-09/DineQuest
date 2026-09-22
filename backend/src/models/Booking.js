const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    activity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BookableActivity",
      required: true,
    },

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

    bookingDate: {
      type: Date,
      required: true,
    },

    startTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "startTime must be in HH:mm format"],
    },

    endTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "endTime must be in HH:mm format"],
    },

    startDateTime: {
      type: Date,
      required: true,
    },

    endDateTime: {
      type: Date,
      required: true,
    },

    numberOfMembers: {
      type: Number,
      required: true,
      min: 1,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    paymentStatus: {
      type: String,
      enum: ["PAY_AT_VENUE", "PAID", "REFUNDED", "FAILED"],
      default: "PAY_AT_VENUE",
    },

    status: {
      type: String,
      enum: [
        "CONFIRMED",
        "PARTIAL_CHECKIN",
        "COMPLETED",
        "CANCELLED",
        "NO_SHOW",
      ],
      default: "CONFIRMED",
    },

    verifiedCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    firstVerifiedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancellationReason: {
      type: String,
      default: "",
      trim: true,
    },

    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.pre("validate", function () {
  if (this.startDateTime && this.endDateTime && this.endDateTime <= this.startDateTime) {
    this.invalidate("endDateTime", "endDateTime must be strictly after startDateTime");
  }

  if (typeof this.numberOfMembers === "number" && typeof this.verifiedCount === "number") {
    if (this.verifiedCount > this.numberOfMembers) {
      this.invalidate("verifiedCount", "verifiedCount cannot exceed numberOfMembers");
    }
  }

  if (this.bookingReference) {
    this.bookingReference = this.bookingReference.trim().toUpperCase();
  }
});

bookingSchema.index({ user: 1, bookingDate: -1 });
bookingSchema.index({ partner: 1, bookingDate: 1, status: 1 });
bookingSchema.index({ activity: 1, startDateTime: 1, status: 1 });
bookingSchema.index({ activity: 1, endDateTime: 1, status: 1 });

module.exports = mongoose.model("Booking", bookingSchema);
