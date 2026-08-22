const mongoose = require("mongoose");

const questCompletionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    quest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quest",
      required: true,
    },

    experience: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Experience",
      required: true,
    },

    xpEarned: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

questCompletionSchema.index(
  { user: 1, quest: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "QuestCompletion",
  questCompletionSchema
);