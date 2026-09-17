const fs = require("fs");
const path = require("path");

function loadEnv(filePath) {
  try {
    if (!fs.existsSync(filePath)) return;
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx !== -1) {
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (typeof process.env[key] === "undefined") {
          process.env[key] = val;
        }
      }
    }
  } catch (_e) {
    // Ignore error
  }
}

// Load .env.local then .env
try {
  require("dotenv").config({ path: path.resolve(__dirname, ".env.local") });
  require("dotenv").config({ path: path.resolve(__dirname, ".env") });
} catch (_e) {
  // Fallback to manual parsing if dotenv is not present
}

loadEnv(path.resolve(__dirname, ".env.local"));
loadEnv(path.resolve(__dirname, ".env"));

module.exports = ({ config }) => {
  const googleMapsApiKey =
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
    "";

  const existingPlugins = (config.plugins || []).filter((p) => {
    if (typeof p === "string") return p !== "react-native-maps";
    if (Array.isArray(p)) return p[0] !== "react-native-maps";
    return true;
  });

  return {
    ...config,
    android: {
      ...config.android,
      package: "com.dinequest.explorer",
      config: {
        ...config.android?.config,
        googleMaps: {
          apiKey: googleMapsApiKey,
        },
      },
    },
    plugins: [
      ...existingPlugins,
      [
        "react-native-maps",
        {
          androidGoogleMapsApiKey: googleMapsApiKey,
        },
      ],
    ],
  };
};


