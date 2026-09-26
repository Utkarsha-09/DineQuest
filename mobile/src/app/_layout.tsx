import React, { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useRouter, useSegments } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { UserProvider } from "../context/UserContext";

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

    let cancelled = false;

    const enforceAuthentication = async () => {
      const firstSegment = segments[0];

      const isAuthScreen =
        firstSegment === "login" ||
        firstSegment === "register";

      const isAppScreen =
        firstSegment === "(tabs)" ||
        firstSegment === "quest-details" ||
        firstSegment === "quest-complete" ||
        firstSegment === "active-quest" ||
        firstSegment === "settings" ||
        firstSegment === "account" ||
        firstSegment === "design-system-preview" ||
        (firstSegment as string) === "public-profile" ||
        (firstSegment as string) === "messages" ||
        (firstSegment as string) === "experience-activities" ||
        (firstSegment as string) === "book-activity" ||
        (firstSegment as string) === "booking-confirmed" ||
        (firstSegment as string) === "member-passes" ||
        (firstSegment as string) === "my-bookings";

      let token: string | null = null;

      try {
        token =
          await AsyncStorage.getItem(
            "explorerToken"
          );
      } catch (error) {
        console.error(
          "Authentication re-check error:",
          error
        );
      }

      if (cancelled) {
        return;
      }

      const authenticated = !!token;

      if (authenticated !== isLoggedIn) {
        setIsLoggedIn(authenticated);
      }

      if (!authenticated && isAppScreen) {
        router.replace("/login");
        return;
      }

      if (authenticated && isAuthScreen) {
        router.replace("/(tabs)");
      }
    };

    enforceAuthentication();

    return () => {
      cancelled = true;
    };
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
          backgroundColor: "#0A0B0D",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator
          size="large"
          color="#D4FF00"
        />
      </View>
    );
  }

  return (
    <UserProvider>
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
        <Stack.Screen name="settings" />
        <Stack.Screen name="account" />
        <Stack.Screen name="design-system-preview" />
        <Stack.Screen name="public-profile" />
        <Stack.Screen name="messages" />
        <Stack.Screen name="experience-activities" />
        <Stack.Screen name="book-activity" />
        <Stack.Screen name="booking-confirmed" />
        <Stack.Screen name="member-passes" />
        <Stack.Screen name="my-bookings" />
      </Stack>
    </UserProvider>
  );
}