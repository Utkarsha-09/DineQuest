import React from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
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
  MissionProgress,
  MissionStep,
  QuestMeta,
  SectionHeader,
} from "../components/dinequest";

export default function ActiveQuest() {
  const router = useRouter();

  const {
    id = "",
    sessionId = "",
    title = "Active Quest",
    category = "Adventure",
    xp = "100",
    distance = "0 km",
    icon = "⭐",
    venueName,
    address,
  } = useLocalSearchParams<{
    id?: string;
    sessionId?: string;
    title?: string;
    category?: string;
    xp?: string;
    distance?: string;
    icon?: string;
    venueName?: string;
    address?: string;
  }>();

  const questTitle = String(title);
  const questCategory = String(category);
  const questXP = Number(xp) || 100;
  const questDistance = String(distance);
  const venueTitle = String(venueName || questTitle);
  const venueAddress = String(address || "Venue coordinates active");

  const missionSteps: MissionStep[] = [
    {
      id: "step-1",
      label: `Navigate to ${venueTitle}`,
      isCompleted: true,
    },
    {
      id: "step-2",
      label: "Engage in the featured activity or order",
      isCompleted: true,
    },
    {
      id: "step-3",
      label: "Scan official partner QR code to verify",
      isCompleted: false,
      isActive: true,
    },
  ];

  const handleOpenScanner = () => {
    router.push({
      pathname: "/scan",
      params: {
        id: String(id),
        sessionId: String(sessionId),
        title: questTitle,
        category: questCategory,
        xp: String(questXP),
        distance: questDistance,
        icon: String(icon),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {/* ===================================================
            A. TOP STATUS & NAVIGATION BAR
        =================================================== */}
        <View style={styles.topNav}>
          <DineQuestButton
            label="‹ RETURN"
            variant="ghost"
            size="sm"
            onPress={() => router.back()}
            style={styles.backBtn}
          />
          <View style={styles.activePill}>
            <View style={styles.pulseDot} />
            <Text style={styles.activePillText}>TACTICAL MISSION ACTIVE</Text>
          </View>
        </View>

        {/* ===================================================
            B. MISSION HUD HEADER CARD
        =================================================== */}
        <View style={styles.missionHeaderCard}>
          <View style={styles.headerTopRow}>
            <View style={styles.iconCircle}>
              <Text style={styles.iconEmoji}>{icon}</Text>
            </View>
            <View style={styles.xpBadge}>
              <Ionicons name="flash" size={14} color={Colors.accentReward} />
              <Text style={styles.xpBadgeText}>+{questXP} XP ON COMPLETION</Text>
            </View>
          </View>

          <QuestMeta
            category={questCategory}
            distance={questDistance}
            size="md"
            style={styles.metaRow}
          />

          <Text style={styles.missionTitle}>{questTitle}</Text>

          <View style={styles.venueRow}>
            <Ionicons name="location-sharp" size={14} color={Colors.accentPrimary} />
            <Text style={styles.venueText} numberOfLines={1}>
              {venueTitle}
            </Text>
          </View>
        </View>

        {/* ===================================================
            C. CURRENT OPERATIONAL OBJECTIVE
        =================================================== */}
        <DineQuestCard variant="accent" padding="lg" style={styles.objectiveCard}>
          <View style={styles.objectiveHeaderRow}>
            <View style={styles.radarIconBox}>
              <Ionicons name="scan-circle" size={24} color={Colors.accentPrimary} />
            </View>
            <View style={styles.objectiveHeaderDetails}>
              <Text style={styles.objectivePretitle}>CURRENT DIRECTIVE</Text>
              <Text style={styles.objectiveTitle}>SCAN PARTNER QR CHECKPOINT</Text>
            </View>
          </View>

          <Text style={styles.objectiveInstruction}>
            You have arrived at the mission zone. Locate the official DineQuest QR code
            displayed at the venue counter or service desk to transmit verification.
          </Text>

          <DineQuestButton
            label="LAUNCH QR SCANNER →"
            variant="primary"
            size="lg"
            icon="qr-code"
            onPress={handleOpenScanner}
            style={styles.scannerCTA}
          />
        </DineQuestCard>

        {/* ===================================================
            D. MISSION STEP PROGRESSION
        =================================================== */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Mission Execution Telemetry"
            subtitle="Real-time objective tracking"
          />

          <MissionProgress
            status="active"
            venueName={venueTitle}
            distance={questDistance}
            targetXP={questXP}
            steps={missionSteps}
          />
        </View>

        {/* ===================================================
            E. SESSION TELEMETRY DOSSIER
        =================================================== */}
        <DineQuestCard variant="default" padding="lg" style={styles.telemetryDossier}>
          <View style={styles.telemetryRow}>
            <Text style={styles.telemetryKey}>SESSION STATUS</Text>
            <View style={styles.statusOnlineTag}>
              <View style={styles.miniGreenDot} />
              <Text style={styles.statusOnlineText}>ACTIVE / EN ROUTE</Text>
            </View>
          </View>

          <View style={styles.dossierDivider} />

          <View style={styles.telemetryRow}>
            <Text style={styles.telemetryKey}>VENUE ADDRESS</Text>
            <Text style={styles.telemetryVal}>{venueAddress}</Text>
          </View>

          {sessionId ? (
            <>
              <View style={styles.dossierDivider} />
              <View style={styles.telemetryRow}>
                <Text style={styles.telemetryKey}>SESSION IDENTIFIER</Text>
                <Text style={styles.telemetryCode}>#{String(sessionId).slice(-8).toUpperCase()}</Text>
              </View>
            </>
          ) : null}
        </DineQuestCard>

        {/* Secondary Back Link */}
        <DineQuestButton
          label="KEEP MISSION ACTIVE & RETURN"
          variant="ghost"
          size="sm"
          onPress={() => router.back()}
          style={styles.suspendBtn}
        />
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
  topNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  backBtn: {
    paddingHorizontal: 0,
  },
  activePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.surfaceInteractive,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.accentPrimary,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentPrimary,
  },
  activePillText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },
  missionHeaderCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.xl,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Elevation.card,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  iconEmoji: {
    fontSize: 28,
  },
  xpBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xxs,
    backgroundColor: "rgba(255, 184, 0, 0.15)",
    borderWidth: Borders.hairline,
    borderColor: "rgba(255, 184, 0, 0.4)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.sm,
  },
  xpBadgeText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },
  metaRow: {
    marginBottom: Spacing.sm,
  },
  missionTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h2,
    lineHeight: Typography.lineHeights.h2,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: Spacing.xs,
  },
  venueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  venueText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  objectiveCard: {
    marginBottom: Spacing.xl,
  },
  objectiveHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  radarIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: "rgba(212, 255, 0, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  objectiveHeaderDetails: {
    flex: 1,
  },
  objectivePretitle: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
  },
  objectiveTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
    marginTop: 2,
  },
  objectiveInstruction: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.body,
    lineHeight: Typography.lineHeights.body,
    marginBottom: Spacing.lg,
  },
  scannerCTA: {
    width: "100%",
  },
  sectionBlock: {
    marginBottom: Spacing.xl,
  },
  telemetryDossier: {
    marginBottom: Spacing.lg,
  },
  telemetryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  telemetryKey: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  telemetryVal: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    maxWidth: 180,
    textAlign: "right",
  },
  telemetryCode: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
    fontFamily: "monospace",
  },
  statusOnlineTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  miniGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentSuccess,
  },
  statusOnlineText: {
    color: Colors.accentSuccess,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
  },
  dossierDivider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: Spacing.md,
  },
  suspendBtn: {
    alignSelf: "center",
    marginTop: Spacing.xs,
  },
});