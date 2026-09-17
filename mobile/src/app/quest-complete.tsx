import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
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
  AchievementBadge,
  DineQuestButton,
  DineQuestCard,
  LevelBadge,
  QuestMeta,
  RewardCard,
  SectionHeader,
  XPProgress,
} from "../components/dinequest";

const XP_STORAGE_KEY = "@dinequest_total_xp";
const QUESTS_STORAGE_KEY = "@dinequest_completed_quests";
const COMPLETED_IDS_KEY = "@dinequest_completed_ids";
const HISTORY_STORAGE_KEY = "@dinequest_quest_history";

const CURRENT_STREAK_KEY = "@dinequest_current_streak";
const BEST_STREAK_KEY = "@dinequest_best_streak";
const LAST_ACTIVITY_DATE_KEY = "@dinequest_last_activity_date";

type QuestHistoryItem = {
  id: string;
  title: string;
  category: string;
  xp: number;
  icon: string;
  completedAt: string;
};

/*
 * Returns today's local date as: YYYY-MM-DD
 */
const getLocalDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/*
 * Returns yesterday's local date as: YYYY-MM-DD
 */
const getYesterdayDateString = () => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const year = yesterday.getFullYear();
  const month = String(yesterday.getMonth() + 1).padStart(2, "0");
  const day = String(yesterday.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export default function QuestComplete() {
  const router = useRouter();
  const { user, refreshUser } = useUser();

  const {
    title = "Quest",
    category = "Adventure",
    xp = "100",
    distance = "Nearby",
    icon = "⭐",
    questId: paramQuestId,
    sessionId,
    totalXP: paramTotalXP,
    level: paramLevel,
    adventureScore: paramAdventureScore,
    totalXPEarned: paramTotalXPEarned,
  } = useLocalSearchParams<{
    title?: string;
    category?: string;
    xp?: string;
    distance?: string;
    icon?: string;
    questId?: string;
    sessionId?: string;
    totalXP?: string;
    level?: string;
    adventureScore?: string;
    totalXPEarned?: string;
  }>();

  const [rewardSaved, setRewardSaved] = useState(false);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);
  const [streak, setStreak] = useState(0);

  // Entrance animation: subtle fade and slide
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 320,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 320,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const questId = String(paramQuestId || title);
  const earnedXP =
    paramTotalXPEarned && Number(paramTotalXPEarned) > 0
      ? Number(paramTotalXPEarned)
      : Number(xp) || 0;

  const displayTotalXP =
    paramTotalXP && Number(paramTotalXP) > 0
      ? Number(paramTotalXP)
      : typeof user?.xp === "number"
      ? user.xp
      : 0;

  const displayLevel =
    paramLevel && Number(paramLevel) > 0
      ? Number(paramLevel)
      : typeof user?.level === "number"
      ? user.level
      : 1;

  const displayAdventureScore =
    paramAdventureScore !== undefined && paramAdventureScore !== ""
      ? Number(paramAdventureScore)
      : typeof user?.adventureScore === "number"
      ? user.adventureScore
      : 0;

  const userBadges = Array.isArray(user?.badges) ? user.badges : [];
  const latestBadge =
    userBadges.length > 0 ? userBadges[userBadges.length - 1] : undefined;

  useEffect(() => {
    const saveQuestReward = async () => {
      try {
        if (!Number.isFinite(earnedXP) || earnedXP <= 0) {
          console.warn("Invalid XP value:", earnedXP);
          return;
        }

        /*
         * GET COMPLETED QUEST IDS
         */
        const savedCompletedIds = await AsyncStorage.getItem(COMPLETED_IDS_KEY);
        let completedIds: string[] = [];

        if (savedCompletedIds) {
          try {
            completedIds = JSON.parse(savedCompletedIds);
          } catch {
            completedIds = [];
          }
        }

        /*
         * DUPLICATE PROTECTION
         */
        if (completedIds.includes(questId)) {
          console.log("Quest already completed:", questId);
          setAlreadyCompleted(true);
          setRewardSaved(true);

          const savedStreak = await AsyncStorage.getItem(CURRENT_STREAK_KEY);
          setStreak(savedStreak ? Number(savedStreak) : 0);
          return;
        }

        /*
         * SAVE COMPLETED QUEST ID
         */
        const updatedCompletedIds = [...completedIds, questId];
        await AsyncStorage.setItem(
          COMPLETED_IDS_KEY,
          JSON.stringify(updatedCompletedIds)
        );

        /*
         * UPDATE XP
         */
        const savedXP = await AsyncStorage.getItem(XP_STORAGE_KEY);
        const currentXP = savedXP ? Number(savedXP) : 0;

        const serverTotalXP = Number(paramTotalXP);
        const newTotalXP =
          Number.isFinite(serverTotalXP) && serverTotalXP > 0
            ? serverTotalXP
            : currentXP + earnedXP;

        await AsyncStorage.setItem(XP_STORAGE_KEY, String(newTotalXP));

        /*
         * UPDATE QUEST COUNT
         */
        const savedQuestCount = await AsyncStorage.getItem(QUESTS_STORAGE_KEY);
        const currentQuestCount = savedQuestCount ? Number(savedQuestCount) : 0;
        const newQuestCount = currentQuestCount + 1;

        await AsyncStorage.setItem(
          QUESTS_STORAGE_KEY,
          String(newQuestCount)
        );

        /*
         * SAVE QUEST HISTORY
         */
        const savedHistory = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
        let history: QuestHistoryItem[] = [];

        if (savedHistory) {
          try {
            history = JSON.parse(savedHistory);
          } catch {
            history = [];
          }
        }

        const newHistoryItem: QuestHistoryItem = {
          id: questId,
          title: String(title),
          category: String(category),
          xp: earnedXP,
          icon: String(icon),
          completedAt: new Date().toISOString(),
        };

        const updatedHistory = [newHistoryItem, ...history];
        await AsyncStorage.setItem(
          HISTORY_STORAGE_KEY,
          JSON.stringify(updatedHistory)
        );

        /*
         * =========================
         * UPDATE DAILY STREAK
         * =========================
         */
        const today = getLocalDateString();
        const yesterday = getYesterdayDateString();

        const savedLastActivity = await AsyncStorage.getItem(
          LAST_ACTIVITY_DATE_KEY
        );
        const savedCurrentStreak = await AsyncStorage.getItem(
          CURRENT_STREAK_KEY
        );
        const savedBestStreak = await AsyncStorage.getItem(BEST_STREAK_KEY);

        const currentStreak = savedCurrentStreak
          ? Number(savedCurrentStreak)
          : 0;
        const bestStreak = savedBestStreak ? Number(savedBestStreak) : 0;

        let newStreak = currentStreak;

        if (!savedLastActivity) {
          newStreak = 1;
        } else if (savedLastActivity === today) {
          newStreak = currentStreak;
        } else if (savedLastActivity === yesterday) {
          newStreak = currentStreak + 1;
        } else {
          newStreak = 1;
        }

        const newBestStreak = Math.max(bestStreak, newStreak);

        await AsyncStorage.setItem(CURRENT_STREAK_KEY, String(newStreak));
        await AsyncStorage.setItem(BEST_STREAK_KEY, String(newBestStreak));
        await AsyncStorage.setItem(LAST_ACTIVITY_DATE_KEY, today);

        setStreak(newStreak);

        /*
         * REFRESH USER CONTEXT WITH SERVER TRUTH
         */
        try {
          await refreshUser();
        } catch (refreshErr) {
          console.warn("Failed to refresh user context:", refreshErr);
        }

        console.log("Quest + streak saved:", {
          questId,
          earnedXP,
          newTotalXP,
          newQuestCount,
          newStreak,
          newBestStreak,
        });

        setRewardSaved(true);
      } catch (error) {
        console.error("Failed to save quest reward:", error);
      }
    };

    saveQuestReward();
  }, [
    questId,
    earnedXP,
    title,
    category,
    icon,
    paramTotalXP,
    paramLevel,
    paramAdventureScore,
    refreshUser,
  ]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.animatedWrapper,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* ===================================================
              1. TOP STATUS BAR
          =================================================== */}
          <View style={styles.topBar}>
            <View style={styles.statusBadge}>
              <View
                style={[
                  styles.statusDot,
                  alreadyCompleted && styles.statusDotMuted,
                ]}
              />
              <Text style={styles.statusBadgeText}>
                {alreadyCompleted
                  ? "QUEST COMPLETED PREVIOUSLY"
                  : "QUEST COMPLETED"}
              </Text>
            </View>

            {sessionId ? (
              <Text style={styles.sessionCode}>
                #{String(sessionId).slice(-6).toUpperCase()}
              </Text>
            ) : null}
          </View>

          {/* ===================================================
              2. HERO HEADER
          =================================================== */}
          <View style={styles.heroSection}>
            <Text style={styles.heroPretitle}>
              {alreadyCompleted ? "VISIT RECORDED" : "QUEST COMPLETED"}
            </Text>

            <Text style={styles.heroTitle}>{title}</Text>

            <Text style={styles.heroSubtitle}>
              {alreadyCompleted
                ? "You have already completed this quest and claimed its rewards. Your check-in has been logged."
                : "Nice work. Your journey continues."}
            </Text>
          </View>

          {/* ===================================================
              3. QUEST SUMMARY CARD
          =================================================== */}
          <DineQuestCard
            variant="default"
            padding="md"
            style={styles.questSummaryCard}
          >
            <View style={styles.questSummaryRow}>
              <View style={styles.questIconBox}>
                <Text style={styles.questIconEmoji}>{icon}</Text>
              </View>

              <View style={styles.questSummaryDetails}>
                <View style={styles.summaryCategoryRow}>
                  <View style={styles.categoryPill}>
                    <Text style={styles.categoryPillText}>
                      {String(category).toUpperCase()}
                    </Text>
                  </View>
                  {distance ? (
                    <Text style={styles.summaryDistance}>{distance}</Text>
                  ) : null}
                </View>

                <Text style={styles.questSummaryTitle} numberOfLines={1}>
                  {title}
                </Text>
              </View>
            </View>
          </DineQuestCard>

          {/* ===================================================
              4. XP REWARD (RewardCard)
          =================================================== */}
          <View style={styles.rewardSection}>
            <RewardCard
              xpEarned={earnedXP}
              totalXP={displayTotalXP}
              level={displayLevel}
              isAlreadyClaimed={alreadyCompleted}
              badgeReward={
                !alreadyCompleted && latestBadge
                  ? {
                      name: latestBadge.name,
                      icon: latestBadge.icon,
                      description: latestBadge.description,
                    }
                  : undefined
              }
            />
          </View>

          {/* ===================================================
              5. JOURNEY PROGRESSION & STATS
          =================================================== */}
          <DineQuestCard
            variant="default"
            padding="lg"
            style={styles.progressionCard}
          >
            {/* Progression Header */}
            <View style={styles.progressionHeaderRow}>
              <LevelBadge level={displayLevel} size="md" />

              <View style={styles.scorePill}>
                <Text style={styles.scorePillLabel}>ADVENTURE SCORE</Text>
                <Text style={styles.scorePillValue}>
                  {displayAdventureScore}
                </Text>
              </View>
            </View>

            {/* Level XP Progress Bar */}
            <XPProgress
              currentXP={displayTotalXP % 500}
              targetXP={500}
              level={displayLevel}
              color="lime"
              style={styles.xpProgressTrack}
            />

            {/* Metrics Row */}
            <View style={styles.metricsRow}>
              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>XP EARNED</Text>
                <Text
                  style={[
                    styles.metricValue,
                    alreadyCompleted
                      ? styles.metricValueMuted
                      : styles.metricValueGold,
                  ]}
                >
                  {alreadyCompleted ? "0 XP" : `+${earnedXP} XP`}
                </Text>
              </View>

              <View style={styles.metricDivider} />

              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>TOTAL XP</Text>
                <Text style={styles.metricValue}>
                  {displayTotalXP.toLocaleString()}
                </Text>
              </View>

              <View style={styles.metricDivider} />

              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>SCORE</Text>
                <Text
                  style={[styles.metricValue, styles.metricValueLime]}
                >
                  {displayAdventureScore}
                </Text>
              </View>
            </View>
          </DineQuestCard>

          {/* ===================================================
              6. DAILY DISCOVERY STREAK (Client-Side & Separated)
          =================================================== */}
          <DineQuestCard
            variant="default"
            padding="md"
            style={styles.streakCard}
          >
            <View style={styles.streakRow}>
              <View style={styles.streakIconBox}>
                <Text style={styles.streakEmoji}>🔥</Text>
              </View>

              <View style={styles.streakInfoCol}>
                <View style={styles.streakHeaderRow}>
                  <Text style={styles.streakLabel}>DAILY EXPLORER STREAK</Text>
                  <View style={styles.streakLiveTag}>
                    <Text style={styles.streakLiveTagText}>ACTIVE</Text>
                  </View>
                </View>

                <Text style={styles.streakValue}>
                  {streak} {streak === 1 ? "Day" : "Days"}
                </Text>

                <Text style={styles.streakSubtext}>
                  {streak >= 3
                    ? "Great momentum! Daily explorer streak maintained."
                    : "Complete quests daily to build your explorer streak."}
                </Text>
              </View>
            </View>
          </DineQuestCard>

          {/* ===================================================
              7. ACHIEVEMENTS / BADGES (Server Authoritative Only)
          =================================================== */}
          {userBadges.length > 0 ? (
            <View style={styles.achievementsSection}>
              <SectionHeader
                title="Recent Badges"
                subtitle="Earned on your journey"
              />

              <View style={styles.badgesList}>
                {userBadges.slice(-2).map((b, idx) => (
                  <AchievementBadge
                    key={b.id || b._id || `badge-${idx}`}
                    badge={{
                      id: b.id || b._id,
                      name: b.name,
                      description: b.description,
                      icon: b.icon,
                      unlocked: true,
                    }}
                    compact={userBadges.length > 1}
                    style={styles.badgeItem}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {/* ===================================================
              8. PRIMARY ACTION CTA & HELPER NOTE
          =================================================== */}
          <View style={styles.actionSection}>
            <DineQuestButton
              label="CONTINUE EXPLORING →"
              variant="primary"
              size="lg"
              icon="compass"
              disabled={!rewardSaved}
              onPress={() => {
                router.replace("/(tabs)/explore");
              }}
              style={styles.continueBtn}
            />

            <View style={styles.footnoteRow}>
              <Ionicons
                name="shield-checkmark"
                size={13}
                color={Colors.textTertiary}
              />
              <Text style={styles.footnoteText}>
                Rewards saved to your explorer profile
              </Text>
            </View>
          </View>
        </Animated.View>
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
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.huge,
  },
  animatedWrapper: {
    width: "100%",
  },

  /* ---------------------------------------------------
     1. STATUS TOP BAR
  --------------------------------------------------- */
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
    height: 36,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    gap: Spacing.xs,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentSuccess,
  },
  statusDotMuted: {
    backgroundColor: Colors.textTertiary,
  },
  statusBadgeText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  sessionCode: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    fontFamily: "monospace",
  },

  /* ---------------------------------------------------
     2. HERO HEADER
  --------------------------------------------------- */
  heroSection: {
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  heroPretitle: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.xxs,
  },
  heroTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    lineHeight: Typography.lineHeights.h1,
    fontWeight: Typography.weights.bold,
    textAlign: "center",
    letterSpacing: Typography.letterSpacing.tight,
    marginBottom: Spacing.xs,
  },
  heroSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
    textAlign: "center",
    maxWidth: 320,
  },

  /* ---------------------------------------------------
     3. QUEST SUMMARY CARD
  --------------------------------------------------- */
  questSummaryCard: {
    marginBottom: Spacing.md,
  },
  questSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  questIconBox: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  questIconEmoji: {
    fontSize: 22,
  },
  questSummaryDetails: {
    flex: 1,
  },
  summaryCategoryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: 3,
  },
  categoryPill: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  categoryPillText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  summaryDistance: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
  },
  questSummaryTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },

  /* ---------------------------------------------------
     4. REWARD SECTION
  --------------------------------------------------- */
  rewardSection: {
    marginBottom: Spacing.md,
  },

  /* ---------------------------------------------------
     5. PROGRESSION CARD & METRICS
  --------------------------------------------------- */
  progressionCard: {
    marginBottom: Spacing.md,
  },
  progressionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  scorePill: {
    alignItems: "flex-end",
  },
  scorePillLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: 2,
  },
  scorePillValue: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.statSm,
    lineHeight: Typography.lineHeights.statSm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.tight,
  },
  xpProgressTrack: {
    marginBottom: Spacing.lg,
  },
  metricsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  metricCell: {
    flex: 1,
    alignItems: "center",
  },
  metricLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: 4,
  },
  metricValue: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },
  metricValueGold: {
    color: Colors.accentReward,
  },
  metricValueLime: {
    color: Colors.accentPrimary,
  },
  metricValueMuted: {
    color: Colors.textTertiary,
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.borderSubtle,
  },

  /* ---------------------------------------------------
     6. STREAK CARD
  --------------------------------------------------- */
  streakCard: {
    marginBottom: Spacing.lg,
  },
  streakRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  streakIconBox: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentRewardMuted,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderReward,
    alignItems: "center",
    justifyContent: "center",
  },
  streakEmoji: {
    fontSize: 24,
  },
  streakInfoCol: {
    flex: 1,
  },
  streakHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  streakLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  streakLiveTag: {
    backgroundColor: Colors.accentRewardMuted,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
    borderRadius: Radii.sm,
  },
  streakLiveTagText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  streakValue: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: 2,
  },
  streakSubtext: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
  },

  /* ---------------------------------------------------
     7. ACHIEVEMENTS SECTION
  --------------------------------------------------- */
  achievementsSection: {
    marginBottom: Spacing.lg,
  },
  badgesList: {
    gap: Spacing.sm,
  },
  badgeItem: {
    width: "100%",
  },

  /* ---------------------------------------------------
     8. ACTION SECTION & FOOTNOTE
  --------------------------------------------------- */
  actionSection: {
    alignItems: "center",
    paddingTop: Spacing.xs,
  },
  continueBtn: {
    width: "100%",
    marginBottom: Spacing.md,
  },
  footnoteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  footnoteText: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
    textAlign: "center",
  },
});