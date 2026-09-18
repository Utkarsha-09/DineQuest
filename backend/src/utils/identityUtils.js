const crypto = require("crypto");

/**
 * Generates an immutable, unique DineQuest public identifier.
 * Format: dq_xxxxxxxx (8 lowercase hex characters)
 * Ensures internal MongoDB _id is never exposed publicly.
 */
const generatePublicId = () => {
  const randomHex = crypto.randomBytes(4).toString("hex");
  return `dq_${randomHex}`;
};

/**
 * Normalizes a candidate username consistently:
 * - Trims whitespace and converts to lowercase
 * - Strips leading '@' if provided
 */
const normalizeUsername = (raw) => {
  if (!raw || typeof raw !== "string") return "";

  let cleaned = raw.trim().toLowerCase();
  if (cleaned.startsWith("@")) {
    cleaned = cleaned.slice(1);
  }

  return cleaned;
};

/**
 * Sanitizes an arbitrary string (like user's full name or email)
 * into a safe, valid username slug.
 */
const sanitizeForUsername = (raw) => {
  if (!raw || typeof raw !== "string") return "";

  let cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[\s.-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/^_+|_+$/g, "");

  if (cleaned.length > 24) {
    cleaned = cleaned.slice(0, 24);
  }

  return cleaned;
};

/**
 * Validates whether a username matches the strict DineQuest identity format.
 * Must be 3-24 characters: lowercase letters, numbers, and underscores only.
 */
const isValidUsername = (username) => {
  if (!username || typeof username !== "string") return false;
  return /^[a-z0-9_]{3,24}$/.test(username);
};

module.exports = {
  generatePublicId,
  normalizeUsername,
  sanitizeForUsername,
  isValidUsername,
};
