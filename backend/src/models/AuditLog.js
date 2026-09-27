const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    adminEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    // For partner-targeted audits
    partnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Partner",
      required: false,
      default: null,
      index: true,
    },

    partnerBusiness: {
      type: String,
      required: false,
      default: "",
      trim: true,
    },

    // Generic target fields for sponsored events and other admin actions
    targetType: {
      type: String,
      enum: ["PARTNER", "SPONSORED_EVENT", "QUEST"],
      default: "PARTNER",
      index: true,
    },

    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },

    targetTitle: {
      type: String,
      default: "",
      trim: true,
    },

    action: {
      type: String,
      required: true,
      enum: [
        "APPROVE",
        "REJECT",
        "SUSPEND",
        "REACTIVATE",
        "SPONSORED_CREATE",
        "SPONSORED_UPDATE",
        "SPONSORED_PUBLISH",
        "SPONSORED_PAUSE",
        "SPONSORED_EXPIRE",
        "SPONSORED_DELETE",
        "OUTDOOR_QUEST_CREATE",
        "OUTDOOR_QUEST_UPDATE",
        "OUTDOOR_QUEST_STATUS",
        "OUTDOOR_QUEST_PUBLISH",
        "OUTDOOR_QUEST_PAUSE",
        "OUTDOOR_QUEST_DELETE",
      ],
      index: true,
    },

    previousStatus: {
      type: String,
      default: "",
    },

    newStatus: {
      type: String,
      default: "",
    },

    reason: {
      type: String,
      default: "",
      trim: true,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    ip: {
      type: String,
      default: "",
      trim: true,
    },

    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

auditLogSchema.index({ targetType: 1, targetId: 1, timestamp: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
