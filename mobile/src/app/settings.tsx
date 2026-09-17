import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useUser } from "../context/UserContext";
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from "../constants/tokens";
import { DineQuestTransitionLoader } from "../components/dinequest";
import { useScreenTransition } from "../hooks/useScreenTransition";

export default function SettingsScreen() {
  const router = useRouter();
  const { user } = useUser();
  const showLoader = useScreenTransition(600);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {showLoader && (
        <DineQuestTransitionLoader
          visible={showLoader}
          icon="settings-outline"
          title="Opening Settings"
          duration={600}
        />
      )}
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* ===================================================
            A. TOP NAVIGATION & HEADER
        =================================================== */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons
            name="chevron-back"
            size={20}
            color={Colors.textPrimary}
          />
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>
            Manage your account and preferences.
          </Text>
        </View>

        {/* ===================================================
            B. ACCOUNT
        =================================================== */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>ACCOUNT</Text>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push("/account")}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Account settings"
          >
            <View style={styles.menuIconBox}>
              <Ionicons
                name="person-outline"
                size={20}
                color={Colors.accentPrimary}
              />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuTitle}>Account</Text>
              <Text style={styles.menuSubtitle}>
                {user?.email || "View profile and sign out"}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={Colors.textTertiary}
            />
          </TouchableOpacity>
        </View>

        {/* ===================================================
            C. ABOUT
        =================================================== */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>ABOUT</Text>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoKey}>VERSION</Text>
              <Text style={styles.infoVal}>DineQuest v2.0</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Text style={styles.infoKey}>PLATFORM</Text>
              <Text style={styles.infoVal}>
                {Platform.OS === "ios" ? "iOS" : Platform.OS === "android" ? "Android" : "Web"}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Text style={styles.infoKey}>YOUR CITY</Text>
              <Text style={styles.infoVal}>
                {user?.city || "Not set"}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.huge,
  },

  /* Back */
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingVertical: Spacing.xs,
    paddingRight: Spacing.sm,
    marginBottom: Spacing.md,
  },
  backButtonText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
    marginLeft: 2,
  },

  /* Header */
  header: {
    marginBottom: Spacing.xl,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    lineHeight: Typography.lineHeights.h1,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: Spacing.xxs,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
  },

  /* Sections */
  sectionBlock: {
    marginBottom: Spacing.xl,
  },
  sectionLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: Spacing.sm,
  },

  /* Menu Item */
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    gap: Spacing.md,
    ...Elevation.card,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  menuTextCol: {
    flex: 1,
  },
  menuTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.semiBold,
    marginBottom: 2,
  },
  menuSubtitle: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
  },

  /* Info Card */
  infoCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    ...Elevation.card,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.sm,
  },
  infoKey: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  infoVal: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
  },
});
