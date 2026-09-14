import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../config/api";

export const apiRequest = async (
  endpoint: string,
  options: RequestInit = {}
) => {
  const token = await AsyncStorage.getItem(
    "explorerToken"
  );

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {}),
  };

  const response = await fetch(
    `${BASE_URL}${endpoint}`,
    {
      ...options,
      headers,
    }
  );

  let result: any = null;

  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (response.status === 401) {
    await AsyncStorage.removeItem(
      "explorerToken"
    );

    await AsyncStorage.removeItem(
      "explorerUser"
    );

    throw new Error(
      result?.message ||
        "Your session has expired. Please log in again."
    );
  }

  if (!response.ok) {
    throw new Error(
      result?.message ||
        "Something went wrong."
    );
  }

  return result;
};