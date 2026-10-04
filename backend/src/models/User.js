const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    city: {
      type: String,
      default: "",
      trim: true,
    },

    role: {
      type: String,
      enum: ["USER", "ADMIN"],
      default: "USER",
    },

    isTestUser: {
      type: Boolean,
      default: false,
    },

    username: {
      type: String,
      trim: true,
      lowercase: true,
      match: [
        /^[a-z0-9_]{3,24}$/,
        "Username must be 3-24 characters alphanumeric or underscore",
      ],
    },

    publicId: {
      type: String,
      immutable: true,
      trim: true,
      lowercase: true,
    },

    bio: {
      type: String,
      maxlength: 160,
      default: "",
      trim: true,
    },

    avatar: {
      type: String,
      default: "default",
      trim: true,
    },

    followersCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    followingCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    friendsCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    privacy: {
      profileVisibility: {
        type: String,
        enum: ["PUBLIC", "FRIENDS_ONLY", "PRIVATE"],
        default: "PUBLIC",
      },
      activityVisibility: {
        type: String,
        enum: ["PUBLIC", "FRIENDS_ONLY", "PRIVATE"],
        default: "PUBLIC",
      },
      allowMessagesFrom: {
        type: String,
        enum: ["EVERYONE", "FRIENDS", "NONE"],
        default: "FRIENDS",
      },
    },

    xp: {
      type: Number,
      default: 0,
      min: 0,
    },

    level: {
      type: Number,
      default: 1,
      min: 1,
    },

    adventureScore: {
      type: Number,
      default: 0,
      min: 0,
    },

    badges: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Badge",
      },
    ],

    currentStreak: {
      type: Number,
      default: 0,
      min: 0,
    },

    bestStreak: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastActiveDate: {
      type: String,
      default: null,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Production indexes for leaderboard queries, identity lookups, and filtering
userSchema.index({ username: 1 }, { unique: true, sparse: true });
userSchema.index({ publicId: 1 }, { unique: true, sparse: true });
userSchema.index({ adventureScore: -1, xp: -1, createdAt: 1 });
userSchema.index({ city: 1, adventureScore: -1, xp: -1, createdAt: 1 });
userSchema.index({ currentStreak: -1 });
userSchema.index({ isTestUser: 1 });
userSchema.index({ role: 1 });

module.exports = mongoose.model("User", userSchema);