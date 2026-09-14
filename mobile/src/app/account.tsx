import React, { useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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
import {
  DineQuestButton,
  DineQuestCard,
  LevelBadge,
  SectionHeader,
} from "../components/dinequest";

export default function AccountScreen() {
  const router = useRouter();
  const { logout: userLogout, user } = useUser();
  const [loggingOut, setLoggingOut] = useState(false);

  const confirmLogout = () => {
    Alert.alert(
      "Terminate Active Session?",
      "You will need to enter your explorer credentials to access your dossier on this device.",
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
        "Logout Failed",
        "Unable to terminate active session. Please check your connection and try again."
      );
    }
  };

  const explorerName = user?.name || "Explorer";
  const explorerEmail = user?.email || "No email on record";
  const explorerCity = user?.city || "Active Sector";
  const explorerLevel = typeof user?.level === "number" ? user.level : 1;
  const explorerId = user?.id
    ? `#${user.id.slice(-8).toUpperCase()}`
    : "#ONLINE";

  return (
    <SafeAreaView style={styles.safeArea}>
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
          <Text style={styles.backButtonText}>RETURN</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.badgeRow}>
            <View style={styles.pulseDot} />
            <Text style={styles.badgeText}>IDENTITY & SESSION DOSSIER</Text>
          </View>
          <Text style={styles.title}>Account Access</Text>
          <Text style={styles.subtitle}>
            Manage authenticated credentials and active device sessions.
          </Text>
        </View>

        {/* ===================================================
            B. ACTIVE PROFILE DOSSIER
        =================================================== */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Authenticated Dossier"
            subtitle="Verified identity parameters on the DineQuest network"
          />

          <DineQuestCard
            variant="default"
            padding="lg"
            style={styles.dossierCard}
          >
            <View style={styles.dossierHeaderRow}>
              <View style={styles.dossierAvatar}>
                <Ionicons
                  name="shield-checkmark"
                  size={26}
                  color={Colors.accentPrimary}
                />
              </View>

              <View style={styles.dossierHeaderDetails}>
                <Text style={styles.dossierName} numberOfLines={1}>
                  {explorerName}
                </Text>
                <Text style={styles.dossierEmail} numberOfLines={1}>
                  {explorerEmail}
                </Text>
              </View>

              <LevelBadge level={explorerLevel} size="sm" />
            </View>

            <View style={styles.divider} />

            {/* Spec Row 1 */}
            <View style={styles.infoRow}>
              <Text style={styles.infoKey}>EXPLORER CALLSIGN</Text>
              <Text style={styles.infoVal}>{explorerName}</Text>
            </View>

            <View style={styles.divider} />

            {/* Spec Row 2 */}
            <View style={styles.infoRow}>
              <Text style={styles.infoKey}>ASSIGNED SECTOR</Text>
              <Text style={styles.infoVal}>{explorerCity.toUpperCase()}</Text>
            </View>

            <View style={styles.divider} />

            {/* Spec Row 3 */}
            <View style={styles.infoRow}>
              <Text style={styles.infoKey}>AGENT IDENTIFIER</Text>
              <Text style={styles.infoValMonospace}>{explorerId}</Text>
            </View>
          </DineQuestCard>
        </View>

        {/* ===================================================
            C. SESSION TERMINATION / LOGOUT
        =================================================== */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Session Management"
            subtitle="Terminate authentication on this terminal"
          />

          <DineQuestCard
            variant="default"
            padding="lg"
            style={styles.securityCard}
          >
            <View style={styles.securityAlertRow}>
              <Ionicons
                name="alert-circle-outline"
                size={20}
                color={Colors.accentDanger}
              />
              <Text style={styles.securityAlertTitle}>TERMINATION NOTICE</Text>
            </View>

            <Text style={styles.securityDescription}>
              Terminating your session will unauthenticate this device. Your XP,
              earned accolades, adventure score, and mission history remain
              safely preserved on the DineQuest server.
            </Text>

            <DineQuestButton
              label={loggingOut ? "TERMINATING SESSION..." : "TERMINATE SESSION (LOG OUT)"}
              variant="danger"
              size="lg"
              icon="log-out"
              loading={loggingOut}
              onPress={confirmLogout}
              style={styles.logoutBtn}
            />
          </DineQuestCard>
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

  /* ---------------------------------------------------
     TOP NAVIGATION & HEADER
  --------------------------------------------------- */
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
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginLeft: 2,
  },
  header: {
    marginBottom: Spacing.xl,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceInteractive,
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    gap: Spacing.xs,
    alignSelf: "flex-start",
    marginBottom: Spacing.sm,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentPrimary,
  },
  badgeText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    lineHeight: Typography.lineHeights.h1,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: Spacing.xxs,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
    maxWidth: 320,
  },

  /* ---------------------------------------------------
     DOSSIER CARD
  --------------------------------------------------- */
  sectionBlock: {
    marginBottom: Spacing.xl,
  },
  dossierCard: {
    width: "100%",
  },
  dossierHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  dossierAvatar: {
    width: 48,
    height: 48,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
    alignItems: "center",
    justifyContent: "center",
  },
  dossierHeaderDetails: {
    flex: 1,
  },
  dossierName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.black,
    marginBottom: 2,
  },
  dossierEmail: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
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
    paddingVertical: Spacing.xs,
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
    fontWeight: Typography.weights.bold,
  },
  infoValMonospace: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    fontFamily: "monospace",
  },

  /* ---------------------------------------------------
     SECURITY & LOGOUT CARD
  --------------------------------------------------- */
  securityCard: {
    width: "100%",
  },
  securityAlertRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  securityAlertTitle: {
    color: Colors.accentDanger,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },
  securityDescription: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
    marginBottom: Spacing.lg,
  },
  logoutBtn: {
    width: "100%",
  },
});
