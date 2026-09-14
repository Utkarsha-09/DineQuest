import React from "react";
import {
  Platform,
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
  SectionHeader,
} from "../components/dinequest";

export default function SettingsScreen() {
  const router = useRouter();
  const { user } = useUser();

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
          accessibilityLabel="Go back"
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
            <Text style={styles.badgeText}>CLIENT CONTROL PANEL</Text>
          </View>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>
            Manage your Explorer dossier credentials and device telemetry.
          </Text>
        </View>

        {/* ===================================================
            B. ACCOUNT & ACCESS SECTION
        =================================================== */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Explorer Account"
            subtitle="Credentials, session security, and authorization"
          />

          <TouchableOpacity
            style={styles.cardTouch}
            onPress={() => router.push("/account")}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Open account and security settings"
          >
            <DineQuestCard
              variant="default"
              padding="md"
              style={styles.accountCard}
            >
              <View style={styles.accountRow}>
                <View style={styles.accountIconBox}>
                  <Ionicons
                    name="person"
                    size={22}
                    color={Colors.accentPrimary}
                  />
                </View>

                <View style={styles.accountTextCol}>
                  <Text style={styles.accountTitle}>
                    ACCOUNT & ACCESS MANAGEMENT
                  </Text>
                  <Text style={styles.accountSubtitle}>
                    {user?.email || "Manage Explorer session and security"}
                  </Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={Colors.textTertiary}
                />
              </View>
            </DineQuestCard>
          </TouchableOpacity>
        </View>

        {/* ===================================================
            C. SYSTEM TELEMETRY & ABOUT
        =================================================== */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="System Specifications"
            subtitle="Application runtime and network telemetry"
          />

          <DineQuestCard
            variant="default"
            padding="lg"
            style={styles.telemetryCard}
          >
            {/* Spec Row 1 */}
            <View style={styles.telemetryRow}>
              <Text style={styles.specKey}>CLIENT VERSION</Text>
              <Text style={styles.specVal}>DineQuest v2.0 (Night Mode)</Text>
            </View>

            <View style={styles.divider} />

            {/* Spec Row 2 */}
            <View style={styles.telemetryRow}>
              <Text style={styles.specKey}>OPERATIONAL PLATFORM</Text>
              <Text style={styles.specVal}>
                {Platform.OS.toUpperCase()} Terminal
              </Text>
            </View>

            <View style={styles.divider} />

            {/* Spec Row 3 */}
            <View style={styles.telemetryRow}>
              <Text style={styles.specKey}>NETWORK PROTOCOL</Text>
              <View style={styles.statusOnlineTag}>
                <View style={styles.statusDotGreen} />
                <Text style={styles.statusOnlineText}>
                  REST / Socket.IO Authoritative
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Spec Row 4 */}
            <View style={styles.telemetryRow}>
              <Text style={styles.specKey}>ASSIGNED SECTOR</Text>
              <Text style={styles.specVal}>
                {user?.city?.toUpperCase() || "GLOBAL DIVISION"}
              </Text>
            </View>
          </DineQuestCard>
        </View>

        {/* ===================================================
            D. QUICK ACTION
        =================================================== */}
        <View style={styles.footerAction}>
          <DineQuestButton
            label="MANAGE ACCOUNT & ACCESS →"
            variant="secondary"
            size="md"
            icon="shield-outline"
            onPress={() => router.push("/account")}
            style={styles.actionBtn}
          />

          <Text style={styles.footerNotice}>
            Client telemetry is synchronized securely with the DineQuest engine.
          </Text>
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
     ACCOUNT CARD
  --------------------------------------------------- */
  sectionBlock: {
    marginBottom: Spacing.xl,
  },
  cardTouch: {
    width: "100%",
  },
  accountCard: {
    width: "100%",
  },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  accountIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  accountTextCol: {
    flex: 1,
  },
  accountTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginBottom: 2,
  },
  accountSubtitle: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
  },

  /* ---------------------------------------------------
     TELEMETRY CARD
  --------------------------------------------------- */
  telemetryCard: {
    width: "100%",
  },
  telemetryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.xs,
  },
  specKey: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  specVal: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: Spacing.xs,
  },
  statusOnlineTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceInteractive,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    gap: 4,
  },
  statusDotGreen: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.accentSuccess,
  },
  statusOnlineText: {
    color: Colors.accentSuccess,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
  },

  /* ---------------------------------------------------
     FOOTER ACTION
  --------------------------------------------------- */
  footerAction: {
    alignItems: "center",
    paddingTop: Spacing.xs,
  },
  actionBtn: {
    width: "100%",
    marginBottom: Spacing.md,
  },
  footerNotice: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    textAlign: "center",
  },
});
