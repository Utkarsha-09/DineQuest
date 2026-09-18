const mongoose = require("mongoose");

const followSchema = new mongoose.Schema(
  {
    follower: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    following: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    isMutual: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate follows
followSchema.index({ follower: 1, following: 1 }, { unique: true });

// Efficient lookups for followers list, following list, and mutual friends
followSchema.index({ following: 1, createdAt: -1 });
followSchema.index({ follower: 1, createdAt: -1 });
followSchema.index({ follower: 1, isMutual: 1 });

// Prevent self-follow at schema validation layer
followSchema.pre("validate", function () {
  if (this.follower && this.following && this.follower.toString() === this.following.toString()) {
    throw new Error("Users cannot follow themselves");
  }
});

module.exports = mongoose.model("Follow", followSchema);
