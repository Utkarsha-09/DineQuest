import React, { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useRouter, useSegments } from "expo-router";
import { ActivityIndicator, View } from "react-native";

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    checkAuthentication();
  }, []);

  useEffect(() => {
    if (checkingAuth) {
      return;
    }

    const firstSegment = segments[0];

    const isAuthScreen =
      firstSegment === "login" ||
      firstSegment === "register";

    const isAppScreen =
      firstSegment === "(tabs)" ||
      firstSegment === "quest-details" ||
      firstSegment === "quest-complete" ||
      firstSegment === "active-quest";

    // --------------------------------------------
    // USER IS NOT LOGGED IN
    // --------------------------------------------

    if (!isLoggedIn && isAppScreen) {
      router.replace("/login");
      return;
    }

    // --------------------------------------------
    // USER IS ALREADY LOGGED IN
    // --------------------------------------------

    if (isLoggedIn && isAuthScreen) {
      router.replace("/(tabs)");
      return;
    }
  }, [
    checkingAuth,
    isLoggedIn,
    segments,
  ]);

  const checkAuthentication = async () => {
    try {
      const token =
        await AsyncStorage.getItem(
          "explorerToken"
        );

      setIsLoggedIn(!!token);
    } catch (error) {
      console.error(
        "Authentication check error:",
        error
      );

      setIsLoggedIn(false);
    } finally {
      setCheckingAuth(false);
    }
  };

  // --------------------------------------------
  // WAIT UNTIL AUTH CHECK FINISHES
  // --------------------------------------------

  if (checkingAuth) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#08020F",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator
          size="large"
          color="#A83CFF"
        />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "fade",
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="quest-details" />
      <Stack.Screen name="quest-complete" />
      <Stack.Screen name="active-quest" />
    </Stack>
  );
}