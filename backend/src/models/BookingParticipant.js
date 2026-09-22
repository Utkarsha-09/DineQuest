const mongoose = require("mongoose");

const bookingParticipantSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },

    activity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BookableActivity",
      required: true,
    },

    partner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Partner",
      required: true,
    },

    participantNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    registeredUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    displayName: {
      type: String,
      default: "Guest Member",
      trim: true,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },

    pinHash: {
      type: String,
      required: true,
      select: false,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["PENDING", "VERIFIED", "CANCELLED", "EXPIRED"],
      default: "PENDING",
    },

    verifiedAt: {
      type: Date,
      default: null,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Partner",
      default: null,
    },

    verificationMethod: {
      type: String,
      enum: ["QR_SCAN", "PIN_ENTRY", "STAFF_MANUAL"],
      default: null,
    },

    xpAwarded: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: function (doc, ret) {
        delete ret.tokenHash;
        delete ret.pinHash;
        return ret;
      },
    },
    toObject: {
      transform: function (doc, ret) {
        delete ret.tokenHash;
        delete ret.pinHash;
        return ret;
      },
    },
  }
);

bookingParticipantSchema.index(
  { booking: 1, participantNumber: 1 },
  { unique: true }
);
bookingParticipantSchema.index({ partner: 1, status: 1 });
bookingParticipantSchema.index({ registeredUser: 1, status: 1 });

module.exports = mongoose.model(
  "BookingParticipant",
  bookingParticipantSchema
);
