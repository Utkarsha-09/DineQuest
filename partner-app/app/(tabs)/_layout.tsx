import { Tabs } from "expo-router";
import React from "react";
import { Platform } from "react-native";

import { HapticTab } from "@/components/haptic-tab";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Nocturne } from "@/constants/nocturne";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Nocturne.colors.primary,
        tabBarInactiveTintColor: Nocturne.colors.textMuted,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          backgroundColor: Nocturne.colors.bg,
          borderTopColor: Nocturne.colors.surfaceElevated,
          borderTopWidth: 1,
          height: Platform.OS === "ios" ? 84 : 64,
          paddingBottom: Platform.OS === "ios" ? 24 : 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "700",
          letterSpacing: 0.5,
        },
      }}
    >
      {/* 1. DASHBOARD / HOME */}
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color }) => (
            <IconSymbol size={24} name="house.fill" color={color} />
          ),
        }}
      />

      {/* 2. SCANNER / VERIFY */}
      <Tabs.Screen
        name="scanner"
        options={{
          title: "Verify",
          tabBarIcon: ({ color }) => (
            <IconSymbol size={24} name="qrcode.viewfinder" color={color} />
          ),
        }}
      />

      {/* 3. VENUE & QUESTS */}
      <Tabs.Screen
        name="experiences"
        options={{
          title: "Venue",
          tabBarIcon: ({ color }) => (
            <IconSymbol size={24} name="storefront.fill" color={color} />
          ),
        }}
      />

      {/* 4. PARTNER PROFILE & LOGOUT */}
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => (
            <IconSymbol size={24} name="person.crop.circle.fill" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}