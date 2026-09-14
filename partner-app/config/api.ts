const configuredApiUrl =
  process.env.EXPO_PUBLIC_API_URL?.trim();

if (!configuredApiUrl) {
  throw new Error(
    "EXPO_PUBLIC_API_URL is required for the partner app."
  );
}

export const BASE_URL = configuredApiUrl.replace(
  /\/+$/,
  ""
);
