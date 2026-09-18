import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../config/api";

const DEFAULT_TIMEOUT_MS = 15000;

export const apiRequest = async (
  endpoint: string,
  options: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
) => {
  const token = await AsyncStorage.getItem("explorerToken");

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {}),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });

    let result: any = null;

    try {
      result = await response.json();
    } catch {
      result = null;
    }

    if (response.status === 401) {
      await AsyncStorage.removeItem("explorerToken");
      await AsyncStorage.removeItem("explorerUser");

      throw new Error(
        result?.message || "Your session has expired. Please log in again."
      );
    }

    if (!response.ok) {
      throw new Error(result?.message || "Something went wrong.");
    }

    return result;
  } catch (error: any) {
    if (error.name === "AbortError") {
      throw new Error(
        "Request timed out. Please check your internet connection and try again."
      );
    }

    if (error.message && error.message.includes("Network request failed")) {
      throw new Error(
        "Network request failed. Please check your connection to the server."
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};