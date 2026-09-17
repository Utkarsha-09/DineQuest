import React, { useState } from "react";
import {
  Alert,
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
import { DineQuestButton, LevelBadge } from "../components/dinequest";

export default function AccountScreen() {
  const router = useRouter();
  const { logout: userLogout, user } = useUser();
  const [loggingOut, setLoggingOut] = useState(false);

  const confirmLogout = () => {
    Alert.alert(
      "Log out?",
      "You'll need to sign in again to access your account on this device.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Log Out",
          style: "destructive",
          onPress: logout,
        },
      ]
    );
  };

  const logout = async () => {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);

    try {
      await userLogout();
      router.replace("/login");
    } catch (error) {
      console.error("Explorer logout error:", error);
      setLoggingOut(false);
      Alert.alert(
        "Log Out Failed",
        "Unable to sign out. Please check your connection and try again."
      );
    }
  };

  const explorerName = user?.name || "Explorer";
  const explorerEmail = user?.email || "No email on record";
  const explorerCity = user?.city || "Not set";
  const explorerLevel = typeof user?.level === "number" ? user.level : 1;
  const totalXP = typeof user?.xp === "number" ? user.xp : 0;

  // Initials for the avatar
  const initials =
    explorerName
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "EX";

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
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
          accessibilityLabel="Go back to settings"
        >
          <Ionicons
            name="chevron-back"
            size={20}
            color={Colors.textPrimary}
          />
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>Account</Text>
          <Text style={styles.subtitle}>
            Your profile and session information.
          </Text>
        </View>

        {/* ===================================================
            B. IDENTITY CARD
        =================================================== */}
        <View style={styles.identityCard}>
          {/* Avatar + name row */}
          <View style={styles.identityTopRow}>
            <View style={styles.avatarRing}>
              <Text style={styles.avatarInitials}>{initials}</Text>
            </View>

            <View style={styles.identityTextCol}>
              <Text style={styles.identityName} numberOfLines={1}>
                {explorerName}
              </Text>
              <Text style={styles.identityEmail} numberOfLines={1}>
                {explorerEmail}
              </Text>
              <View style={styles.levelRow}>
                <LevelBadge level={explorerLevel} size="sm" />
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Info rows */}
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>NAME</Text>
            <Text style={styles.infoVal}>{explorerName}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>EMAIL</Text>
            <Text style={styles.infoVal} numberOfLines={1}>{explorerEmail}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>CITY</Text>
            <Text style={styles.infoVal}>{explorerCity}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>LEVEL</Text>
            <Text style={styles.infoVal}>Level {explorerLevel}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>TOTAL XP</Text>
            <Text style={styles.infoValAccent}>
              {totalXP.toLocaleString()} XP
            </Text>
          </View>
        </View>

        {/* ===================================================
            C. LOG OUT
        =================================================== */}
        <View style={styles.logoutSection}>
          <Text style={styles.logoutDescription}>
            Signing out will remove your session from this device. Your
            progress, XP, and badges remain safely stored on DineQuest servers.
          </Text>

          <DineQuestButton
            label={loggingOut ? "Signing out..." : "LOG OUT"}
            variant="danger"
            size="lg"
            icon="log-out"
            loading={loggingOut}
            onPress={confirmLogout}
            style={styles.logoutBtn}
          />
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

  /* Identity Card */
  identityCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.xl,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
    ...Elevation.card,
  },
  identityTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  avatarRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.accentPrimaryMuted,
    borderWidth: 2,
    borderColor: Colors.accentPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  identityTextCol: {
    flex: 1,
  },
  identityName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.bold,
    marginBottom: 2,
  },
  identityEmail: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    marginBottom: Spacing.xs,
  },
  levelRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: Spacing.xs,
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
    flexShrink: 1,
    textAlign: "right",
    marginLeft: Spacing.md,
  },
  infoValAccent: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },

  /* Log Out */
  logoutSection: {
    gap: Spacing.md,
  },
  logoutDescription: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
  },
  logoutBtn: {
    width: "100%",
  },
});
