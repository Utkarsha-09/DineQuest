import React, { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
  PhotoPlate,
  QuestMeta,
  SectionHeader,
} from "../components/dinequest";
import { fetchExperienceActivities } from "../services/booking";

export default function QuestDetailsScreen() {
  const router = useRouter();
  const [starting, setStarting] = useState(false);

  const {
    id = "1",
    title = "Quest",
    category = "Adventure",
    xp = "100",
    distance = "Nearby",
    icon = "⭐",
    description,
    experienceId,
    experienceName,
    address,
    city,
    difficulty,
    questType,
    badgeName,
    image,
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
    image?: string;
  }>();

  const questId = String(id);
  const questTitle = String(title);
  const questCategory = String(category);
  const questXP = String(xp);
  const questDistance = String(distance);
  const questDifficulty = String(difficulty || "Easy");
  const venueTitle = String(experienceName || questTitle);
  const venueAddress = String(address || "Registered partner venue");
  const venueCity = String(city || "Aurangabad");

  const [hasBookable, setHasBookable] = useState(false);
  const [resolvedExperienceId, setResolvedExperienceId] = useState<string | undefined>(experienceId);
  const [questData, setQuestData] = useState<any>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadQuestAndActivities() {
      try {
        let expId = experienceId;
        if (questId) {
          const qRes = await apiRequest(`/api/quests/${questId}`);
          if (qRes?.quest && isMounted) {
            setQuestData(qRes.quest);
            if (qRes.quest.experience) {
              expId = typeof qRes.quest.experience === "object"
                ? String(qRes.quest.experience._id)
                : String(qRes.quest.experience);
              setResolvedExperienceId(expId);
            }
          }
        }

        if (expId) {
          const res = await fetchExperienceActivities(expId);
          if (
            isMounted &&
            ((res && res.activities && res.activities.length > 0) ||
              res?.experience?.hasBookableActivities)
          ) {
            setHasBookable(true);
            setResolvedExperienceId(expId);
          }
        }
      } catch (err) {
        // Non-blocking
      }
    }

    loadQuestAndActivities();

    return () => {
      isMounted = false;
    };
  }, [experienceId, questId]);

  const isLocationQuest =
    questData?.verificationType === "LOCATION" ||
    questCategory.toLowerCase().includes("outdoor") ||
    questCategory.toLowerCase().includes("sport") ||
    questCategory.toLowerCase().includes("culture");
  const checkInRadius = questData?.checkInRadiusMeters || 100;

  const getCompellingDescription = () => {
    if (description && description.trim().length > 0) {
      return description;
    }

    switch (questCategory.toLowerCase()) {
      case "cafe":
      case "cafés":
      case "coffee":
        return "Tucked away in the city, this specialty cafe serves artisanal brews crafted by passionate baristas. Visit in person, savor the aroma, and check in to level up.";
      case "food":
      case "restaurant":
      case "dining":
        return "Taste iconic local recipes and culinary specialties. Explore the menu, experience the hospitality, and verify your visit to unlock rewards.";
      case "heritage":
      case "culture":
        return "Walk through historic gates and cultural landmarks. Immerse yourself in the city's living story and claim your explorer rewards.";
      case "outdoor":
      case "outdoors":
        return "Discover scenic urban walkways and open-air escapes. Head to the destination and log your arrival to boost your journey score.";
      default:
        return "Take on this real-world urban quest, explore a handpicked local destination, and earn rewards upon checking in.";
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
          "Your Explorer login session was not found. Please log in again to begin quests.",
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
          icon: String(icon),
          venueName: venueTitle,
          address: venueAddress,
          city: venueCity,
          difficulty: questDifficulty,
          verificationType: isLocationQuest ? "LOCATION" : "PARTNER_DYNAMIC",
          checkInRadiusMeters: String(checkInRadius),
          targetLatitude: String(questData?.experience?.latitude || ""),
          targetLongitude: String(questData?.experience?.longitude || ""),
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
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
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
          <View style={styles.categoryPill}>
            <Text style={styles.categoryPillText}>{questCategory.toUpperCase()}</Text>
          </View>
        </View>

        {/* ===================================================
            B. LARGE CINEMATIC PHOTOGRAPHIC HERO
        =================================================== */}
        <View style={styles.heroWrapper}>
          <PhotoPlate
            source={image || null}
            category={questCategory}
            height={240}
            radius="lg"
            scrim="bottom"
          >
            <View style={styles.heroOverlayContent}>
              <View style={styles.xpBadge}>
                <Ionicons name="sparkles" size={12} color={Colors.accentReward} />
                <Text style={styles.xpBadgeText}>+{questXP} XP</Text>
              </View>
            </View>
          </PhotoPlate>
        </View>

        {/* ===================================================
            C. TITLE & METADATA SECTION
        =================================================== */}
        <View style={styles.titleSection}>
          <Text style={styles.venueTitle}>{venueTitle}</Text>
          <Text style={styles.questSubtitle}>{questTitle}</Text>

          <View style={styles.metaRow}>
            <QuestMeta
              category={questCategory}
              distance={questDistance}
              difficulty={questDifficulty}
              size="md"
            />
          </View>

          <View style={styles.locationRow}>
            <Ionicons name="location-sharp" size={14} color={Colors.accentPrimary} />
            <Text style={styles.locationText} numberOfLines={1}>
              {venueAddress}, {venueCity}
            </Text>
          </View>

          {isLocationQuest && (
            <View style={styles.gpsBadge}>
              <Ionicons name="navigate-circle" size={15} color="#22C55E" />
              <Text style={styles.gpsBadgeText}>
                GPS Check-In • Within {checkInRadius}m of landmark
              </Text>
            </View>
          )}
        </View>

        {/* ===================================================
            D. ABOUT THIS ADVENTURE
        =================================================== */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionEyebrow}>ABOUT THIS ADVENTURE</Text>
          <Text style={styles.descriptionText}>{getCompellingDescription()}</Text>
        </View>

        {/* ===================================================
            E. WHAT YOU'LL EXPERIENCE (STEP GUIDE)
        =================================================== */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="What You'll Experience"
            subtitle="Follow these steps to complete your quest"
          />

          <View style={styles.stepsContainer}>
            {/* Step 1 */}
            <View style={styles.stepItem}>
              <View style={styles.stepNumberCircle}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <View style={styles.stepDetails}>
                <Text style={styles.stepTitle}>Visit the Venue</Text>
                <Text style={styles.stepBody}>
                  Head over to {venueTitle} in {venueCity}.
                </Text>
              </View>
            </View>

            {/* Step 2 */}
            <View style={styles.stepItem}>
              <View style={styles.stepNumberCircle}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <View style={styles.stepDetails}>
                <Text style={styles.stepTitle}>Enjoy the Experience</Text>
                <Text style={styles.stepBody}>
                  Try signature items, enjoy the local atmosphere, or complete the activity.
                </Text>
              </View>
            </View>

            {/* Step 3 */}
            <View style={styles.stepItem}>
              <View style={[styles.stepNumberCircle, isLocationQuest && styles.stepNumberCircleGps]}>
                <Text style={[styles.stepNumberText, isLocationQuest && styles.stepNumberTextGps]}>3</Text>
              </View>
              <View style={styles.stepDetails}>
                <Text style={styles.stepTitle}>
                  {isLocationQuest ? "GPS Check-In to Complete" : "Scan to Complete"}
                </Text>
                <Text style={styles.stepBody}>
                  {isLocationQuest
                    ? `Arrive within ${checkInRadius}m of ${venueTitle} and tap Check In on your device to claim +${questXP} XP.`
                    : `Locate the DineQuest QR stand at the venue to check in and earn +${questXP} XP.`}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ===================================================
            F. BOOKABLE ACTIVITIES (IF AVAILABLE)
        =================================================== */}
        {hasBookable && (
          <View style={styles.bookableCard}>
            <View style={styles.bookableBadgeRow}>
              <View style={styles.bookableTag}>
                <Ionicons
                  name="calendar-outline"
                  size={12}
                  color={Colors.accentPrimary}
                />
                <Text style={styles.bookableTagText}>BOOKABLE VENUE</Text>
              </View>
            </View>
            <Text style={styles.bookableTitle}>
              Turfs, Resorts & Scheduled Activities
            </Text>
            <Text style={styles.bookableBody}>
              This venue offers bookable slots with single-use group passes. Reserve your slot in advance and pay at the venue.
            </Text>
            <DineQuestButton
              label="BOOK AN ACTIVITY →"
              variant="secondary"
              size="md"
              onPress={() =>
                router.push({
                  pathname: "/experience-activities" as any,
                  params: {
                    experienceId: resolvedExperienceId || experienceId,
                    experienceName: venueTitle,
                    category: questCategory,
                    address: venueAddress,
                    city: venueCity,
                  },
                })
              }
              style={{ marginTop: Spacing.sm }}
            />
          </View>
        )}

        {/* ===================================================
            G. ACTION BUTTONS
        =================================================== */}
        <View style={styles.actionBlock}>
          <DineQuestButton
            label="START QUEST →"
            variant="primary"
            size="lg"
            loading={starting}
            onPress={startQuest}
            style={styles.startBtn}
          />

          <DineQuestButton
            label="Maybe Later"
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
  categoryPill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  categoryPillText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  heroWrapper: {
    marginBottom: Spacing.lg,
  },
  heroOverlayContent: {
    flex: 1,
    justifyContent: "flex-end",
    padding: Spacing.md,
  },
  xpBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xxs,
    backgroundColor: "rgba(11, 11, 10, 0.75)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: "rgba(245, 185, 66, 0.4)",
  },
  xpBadgeText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
  },
  titleSection: {
    marginBottom: Spacing.xl,
  },
  venueTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    lineHeight: Typography.lineHeights.h1,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.tight,
  },
  questSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.body,
    marginTop: 4,
    marginBottom: Spacing.sm,
  },
  metaRow: {
    marginBottom: Spacing.xs,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  locationText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
  },
  sectionBlock: {
    marginBottom: Spacing.xl,
  },
  sectionEyebrow: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: Spacing.xs,
  },
  descriptionText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.body,
    lineHeight: Typography.lineHeights.bodyLg,
  },
  stepsContainer: {
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  stepItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  stepNumberCircle: {
    width: 28,
    height: 28,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumberCircleGps: {
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    borderColor: "#22C55E",
  },
  stepNumberText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },
  stepNumberTextGps: {
    color: "#22C55E",
  },
  gpsBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    borderWidth: Borders.hairline,
    borderColor: "rgba(34, 197, 94, 0.3)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    marginTop: Spacing.xs,
    alignSelf: "flex-start",
  },
  gpsBadgeText: {
    color: "#22C55E",
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
  },
  stepDetails: {
    flex: 1,
  },
  stepTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
    marginBottom: 2,
  },
  stepBody: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
  },
  actionBlock: {
    marginTop: Spacing.md,
    gap: Spacing.xs,
  },
  startBtn: {
    width: "100%",
  },
  cancelBtn: {
    alignSelf: "center",
  },
  bookableCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: "rgba(207, 255, 63, 0.35)",
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    ...Elevation.card,
  },
  bookableBadgeRow: {
    flexDirection: "row",
    marginBottom: Spacing.xs,
  },
  bookableTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(207, 255, 63, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  bookableTagText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.normal,
  },
  bookableTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    marginTop: 4,
    marginBottom: 4,
  },
  bookableBody: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: 18,
    marginBottom: Spacing.sm,
  },
});