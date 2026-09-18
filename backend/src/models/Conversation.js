const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    type: {
      type: String,
      enum: ["DIRECT", "GROUP"],
      default: "DIRECT",
    },

    lastMessage: {
      text: { type: String, trim: true, default: "" },
      sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      sentAt: { type: Date },
    },

    // Unread count tracking per participant: { [userId]: number }
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },

    status: {
      type: String,
      enum: ["ACTIVE", "ARCHIVED", "BLOCKED"],
      default: "ACTIVE",
    },

    blockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for conversation lookups
conversationSchema.index({ participants: 1 });
conversationSchema.index({ "lastMessage.sentAt": -1 });

module.exports = mongoose.model("Conversation", conversationSchema);

