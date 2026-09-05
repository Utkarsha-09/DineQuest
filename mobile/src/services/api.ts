import AsyncStorage from "@react-native-async-storage/async-storage";

export const API_URL = "http://192.168.1.18:5000";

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
    `${API_URL}${endpoint}`,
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