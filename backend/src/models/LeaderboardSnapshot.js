const mongoose = require("mongoose");

const leaderboardSnapshotSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    scope: {
      type: String,
      enum: ["global", "city"],
      required: true,
    },

    city: {
      type: String,
      default: null,
    },

    rank: {
      type: Number,
      required: true,
    },

    adventureScore: {
      type: Number,
      required: true,
      default: 0,
    },

    recordedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

leaderboardSnapshotSchema.index(
  { user: 1, scope: 1, city: 1 },
  { unique: true }
);

leaderboardSnapshotSchema.index({ scope: 1, city: 1, rank: 1 });

module.exports = mongoose.model(
  "LeaderboardSnapshot",
  leaderboardSnapshotSchema
);