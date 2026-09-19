import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Borders, Colors, Typography } from "../../constants/tokens";

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);
  const tabHeight = 62 + bottomPadding;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarStyle: {
          backgroundColor: Colors.bgSecondary,
          borderTopColor: Colors.borderSubtle,
          borderTopWidth: Borders.hairline,
          height: tabHeight,
          paddingTop: 8,
          paddingBottom: bottomPadding,
        },

        tabBarActiveTintColor: Colors.accentPrimary,
        tabBarInactiveTintColor: Colors.textTertiary,

        tabBarLabelStyle: {
          fontSize: Typography.sizes.micro,
          fontWeight: Typography.weights.semiBold,
          letterSpacing: Typography.letterSpacing.normal,
        },
      }}
    >
      {/* 1. HOME TAB */}
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.iconContainer}>
              <Ionicons
                name={focused ? "compass" : "compass-outline"}
                size={size || 22}
                color={color}
              />
              {focused && <View style={styles.activeDot} />}
            </View>
          ),
        }}
      />

      {/* 2. EXPLORE TAB */}
      <Tabs.Screen
        name="explore"
        options={{
          title: "Explore",
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.iconContainer}>
              <Ionicons
                name={focused ? "map" : "map-outline"}
                size={size || 22}
                color={color}
              />
              {focused && <View style={styles.activeDot} />}
            </View>
          ),
        }}
      />

      {/* 3. DISCOVER TAB (Elevated Central Discovery Action) */}
      <Tabs.Screen
        name="discover"
        options={{
          title: "Discover",
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.scanButtonCircle,
                focused && styles.scanButtonCircleFocused,
              ]}
            >
              <Ionicons
                name={focused ? "sparkles" : "sparkles-outline"}
                size={22}
                color={focused ? Colors.textInverse : Colors.accentPrimary}
              />
            </View>
          ),
          tabBarLabel: ({ focused }) => (
            <Text
              style={[
                styles.scanLabel,
                { color: focused ? Colors.accentPrimary : Colors.textTertiary },
              ]}
            >
              Discover
            </Text>
          ),
        }}
      />

      {/* Legacy Scan Route (Preserved for in-quest check-ins, hidden from bottom tab navigation) */}
      <Tabs.Screen
        name="scan"
        options={{
          href: null,
        }}
      />

      {/* 4. COMMUNITY TAB */}
      <Tabs.Screen
        name="community"
        options={{
          title: "Community",
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.iconContainer}>
              <Ionicons
                name={focused ? "trophy" : "trophy-outline"}
                size={size || 22}
                color={color}
              />
              {focused && <View style={styles.activeDot} />}
            </View>
          ),
        }}
      />

      {/* 5. PROFILE TAB */}
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.iconContainer}>
              <Ionicons
                name={focused ? "person" : "person-outline"}
                size={size || 22}
                color={color}
              />
              {focused && <View style={styles.activeDot} />}
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    alignItems: "center",
    justifyContent: "center",
    height: 28,
  },
  activeDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.accentPrimary,
    marginTop: 3,
  },
  scanButtonCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  scanButtonCircleFocused: {
    backgroundColor: Colors.accentPrimary,
    borderColor: Colors.accentPrimary,
    shadowColor: "#000000",
    shadowOpacity: 0.35,
  },
  scanLabel: {
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginTop: 2,
  },
});