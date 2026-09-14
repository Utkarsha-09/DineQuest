import React, { useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../services/api";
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
  QuestMeta,
  SectionHeader,
} from "../components/dinequest";

export default function QuestDetailsScreen() {
  const router = useRouter();
  const [starting, setStarting] = useState(false);

  const {
    id = "1",
    title = "Quest",
    category = "Adventure",
    xp = "100",
    distance = "0.5 km",
    icon = "⭐",
    description,
    experienceId,
    experienceName,
    address,
    city,
    difficulty,
    questType,
    badgeName,
  } = useLocalSearchParams<{
    id?: string;
    title?: string;
    category?: string;
    xp?: string;
    distance?: string;
    icon?: string;
    description?: string;
    experienceId?: string;
    experienceName?: string;
    address?: string;
    city?: string;
    difficulty?: string;
    questType?: string;
    badgeName?: string;
  }>();

  const questId = String(id);
  const questTitle = String(title);
  const questCategory = String(category);
  const questXP = String(xp);
  const questDistance = String(distance);
  const questIcon = String(icon);
  const questDifficulty = String(difficulty || "Medium");
  const venueTitle = String(experienceName || questTitle);
  const venueAddress = String(address || "Registered sector partner venue");
  const venueCity = String(city || "Local Sector");

  const getObjectiveDescription = () => {
    if (description && description.trim().length > 0) {
      return description;
    }

    switch (questCategory.toLowerCase()) {
      case "cafe":
      case "coffee":
        return "Travel to the featured cafe, experience their signature roast or blend, and verify your coordinates to complete the mission.";
      case "sports":
        return "Reach the designated sports arena or turf, participate in the local activity challenge, and verify your presence.";
      case "food":
      case "restaurant":
        return "Explore this culinary destination, taste their local specialty, and scan the partner QR checkpoint.";
      case "outdoor":
        return "Step into the city, navigate to the target waypoint, and log your arrival to secure expedition XP.";
      case "events":
        return "Attend the scheduled cultural or community gathering and complete the verification objective.";
      default:
        return "Reach the designated coordinates, complete the required local challenge, and claim your exploration reward.";
    }
  };

  const startQuest = async () => {
    if (starting) {
      return;
    }

    try {
      setStarting(true);

      const token = await AsyncStorage.getItem("explorerToken");

      if (!token) {
        Alert.alert(
          "Authentication Required",
          "Your Explorer login token was not found. Please log in again to begin quests.",
          [
            {
              text: "LOG IN",
              onPress: () => {
                router.replace("/login");
              },
            },
          ]
        );
        return;
      }

      console.log("Starting quest session for:", questId);

      const result = await apiRequest("/api/quest-sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          questId,
        }),
      });

      console.log("Start quest response:", result);

      if (!result) {
        throw new Error("No response received from server.");
      }

      if (result.message === "Authentication required") {
        throw new Error("Your login session has expired. Please log in again.");
      }

      const sessionId = result.session?._id;

      if (!sessionId) {
        throw new Error(result.message || "Quest session could not be initialized.");
      }

      console.log("Quest session initialized successfully:", sessionId);

      router.push({
        pathname: "/active-quest",
        params: {
          sessionId: String(sessionId),
          id: questId,
          title: questTitle,
          category: questCategory,
          xp: questXP,
          distance: questDistance,
          icon: questIcon,
          venueName: venueTitle,
          address: venueAddress,
          city: venueCity,
          difficulty: questDifficulty,
        },
      });
    } catch (error) {
      console.error("Start quest error:", error);
      const message =
        error instanceof Error ? error.message : "Unable to start quest. Please try again.";
      Alert.alert("Unable to Start Quest", message);
    } finally {
      setStarting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {/* ===================================================
            A. TOP NAVIGATION BAR
        =================================================== */}
        <View style={styles.topNav}>
          <DineQuestButton
            label="‹ BACK"
            variant="ghost"
            size="sm"
            onPress={() => router.back()}
            style={styles.backBtn}
          />
          <View style={styles.badgeBriefing}>
            <Ionicons name="shield-outline" size={12} color={Colors.accentPrimary} />
            <Text style={styles.badgeBriefingText}>MISSION BRIEFING</Text>
          </View>
        </View>

        {/* ===================================================
            B. HERO HEADER CARD
        =================================================== */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.iconCircle}>
              <Text style={styles.heroEmoji}>{questIcon}</Text>
            </View>
            <View style={styles.rewardPill}>
              <Ionicons name="flash" size={14} color={Colors.accentReward} />
              <Text style={styles.rewardPillText}>+{questXP} XP</Text>
            </View>
          </View>

          <QuestMeta
            category={questCategory}
            distance={questDistance}
            difficulty={questDifficulty}
            size="md"
            style={styles.metaRow}
          />

          <Text style={styles.questTitle}>{questTitle}</Text>

          <View style={styles.venueLocationRow}>
            <Ionicons name="location-sharp" size={14} color={Colors.accentPrimary} />
            <Text style={styles.venueText} numberOfLines={1}>
              {venueTitle} • {venueCity}
            </Text>
          </View>
        </View>

        {/* ===================================================
            C. MISSION TELEMETRY GRID
        =================================================== */}
        <DineQuestCard variant="default" padding="lg" style={styles.telemetryCard}>
          <View style={styles.telemetryRow}>
            <View style={styles.telemetryItem}>
              <Text style={styles.telemetryValue}>+{questXP}</Text>
              <Text style={styles.telemetryLabel}>EXP REWARD</Text>
            </View>

            <View style={styles.telemetryDivider} />

            <View style={styles.telemetryItem}>
              <Text style={styles.telemetryValue}>{questDistance}</Text>
              <Text style={styles.telemetryLabel}>DISTANCE</Text>
            </View>

            <View style={styles.telemetryDivider} />

            <View style={styles.telemetryItem}>
              <Text style={styles.telemetryValue}>{questDifficulty.toUpperCase()}</Text>
              <Text style={styles.telemetryLabel}>DIFFICULTY</Text>
            </View>
          </View>
        </DineQuestCard>

        {/* ===================================================
            D. MISSION OBJECTIVE ("WHAT YOU'LL DO")
        =================================================== */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Mission Objective"
            subtitle="Target operational briefing"
          />

          <DineQuestCard variant="default" padding="lg">
            <Text style={styles.objectiveBody}>{getObjectiveDescription()}</Text>

            <View style={styles.venueIntelRow}>
              <View style={styles.venuePinBox}>
                <Ionicons name="navigate-circle" size={20} color={Colors.accentPrimary} />
              </View>
              <View style={styles.venueIntelDetails}>
                <Text style={styles.venueIntelName}>{venueTitle}</Text>
                <Text style={styles.venueIntelAddress}>{venueAddress}</Text>
              </View>
            </View>
          </DineQuestCard>
        </View>

        {/* ===================================================
            E. OPERATIONAL PROTOCOL (STEP CHECKLIST)
        =================================================== */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Operational Protocol"
            subtitle="Execution steps for verification"
          />

          <DineQuestCard variant="default" padding="lg">
            <View style={styles.protocolStep}>
              <View style={styles.stepNumBadge}>
                <Text style={styles.stepNumText}>01</Text>
              </View>
              <View style={styles.stepInfo}>
                <Text style={styles.stepHeading}>Navigate to Target Coordinates</Text>
                <Text style={styles.stepSub}>
                  Follow sector route directions to {venueTitle}.
                </Text>
              </View>
            </View>

            <View style={styles.protocolDivider} />

            <View style={styles.protocolStep}>
              <View style={styles.stepNumBadge}>
                <Text style={styles.stepNumText}>02</Text>
              </View>
              <View style={styles.stepInfo}>
                <Text style={styles.stepHeading}>Engage Featured Experience</Text>
                <Text style={styles.stepSub}>
                  Order featured item or complete designated activity at location.
                </Text>
              </View>
            </View>

            <View style={styles.protocolDivider} />

            <View style={styles.protocolStep}>
              <View style={styles.stepNumBadge}>
                <Text style={styles.stepNumText}>03</Text>
              </View>
              <View style={styles.stepInfo}>
                <Text style={styles.stepHeading}>Scan Checkpoint QR Code</Text>
                <Text style={styles.stepSub}>
                  Scan the official DineQuest partner QR code at venue counter to harvest XP.
                </Text>
              </View>
            </View>
          </DineQuestCard>
        </View>

        {/* ===================================================
            F. ACTION TRIGGER BUTTONS
        =================================================== */}
        <View style={styles.actionBlock}>
          <DineQuestButton
            label="START QUEST"
            variant="primary"
            size="lg"
            icon="arrow-forward"
            iconPosition="right"
            loading={starting}
            onPress={startQuest}
            style={styles.startBtn}
          />

          <DineQuestButton
            label="MAYBE LATER"
            variant="ghost"
            size="md"
            disabled={starting}
            onPress={() => router.back()}
            style={styles.cancelBtn}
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
  topNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  backBtn: {
    paddingHorizontal: 0,
  },
  badgeBriefing: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.surfaceInteractive,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
  },
  badgeBriefingText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },
  heroCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.xl,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Elevation.card,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  heroEmoji: {
    fontSize: 30,
  },
  rewardPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xxs,
    backgroundColor: "rgba(255, 184, 0, 0.15)",
    borderWidth: Borders.hairline,
    borderColor: "rgba(255, 184, 0, 0.4)",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.sm,
  },
  rewardPillText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.black,
  },
  metaRow: {
    marginBottom: Spacing.sm,
  },
  questTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    lineHeight: Typography.lineHeights.h1,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: Spacing.sm,
  },
  venueLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  venueText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  telemetryCard: {
    marginBottom: Spacing.xl,
  },
  telemetryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  telemetryItem: {
    flex: 1,
    alignItems: "center",
  },
  telemetryValue: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.black,
  },
  telemetryLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginTop: Spacing.xxs,
  },
  telemetryDivider: {
    width: 1,
    height: 32,
    backgroundColor: Colors.borderSubtle,
  },
  sectionBlock: {
    marginBottom: Spacing.xl,
  },
  objectiveBody: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    lineHeight: Typography.lineHeights.body,
    marginBottom: Spacing.md,
  },
  venueIntelRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceElevated,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  venuePinBox: {
    marginRight: Spacing.md,
  },
  venueIntelDetails: {
    flex: 1,
  },
  venueIntelName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },
  venueIntelAddress: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    marginTop: 2,
  },
  protocolStep: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  stepNumBadge: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceInteractive,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
    marginTop: 2,
  },
  stepNumText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
  },
  stepInfo: {
    flex: 1,
  },
  stepHeading: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
  },
  stepSub: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
    marginTop: 2,
  },
  protocolDivider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: Spacing.md,
  },
  actionBlock: {
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },
  startBtn: {
    marginBottom: Spacing.xs,
  },
  cancelBtn: {
    alignSelf: "center",
  },
});