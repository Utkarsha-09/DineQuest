import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useUser } from "../../context/UserContext";
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from "../../constants/tokens";
import {
  AchievementBadge,
  DineQuestButton,
  DineQuestCard,
  LevelBadge,
  QuestMeta,
  SectionHeader,
  XPProgress,
} from "../../components/dinequest";

const XP_STORAGE_KEY = "@dinequest_total_xp";
const QUESTS_STORAGE_KEY = "@dinequest_completed_quests";
const HISTORY_STORAGE_KEY = "@dinequest_quest_history";
const CURRENT_STREAK_KEY = "@dinequest_current_streak";
const BEST_STREAK_KEY = "@dinequest_best_streak";

type QuestHistoryItem = {
  id: string;
  title: string;
  category: string;
  xp: number;
  icon: string;
  completedAt: string;
};

export default function ProfileScreen() {
  const router = useRouter();
  const { user, refreshUser } = useUser();

  const [fallbackXP, setFallbackXP] = useState(0);
  const [fallbackQuests, setFallbackQuests] = useState(0);
  const [history, setHistory] = useState<QuestHistoryItem[]>([]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadProfileData = useCallback(async () => {
    try {
      setLoading(true);
      await refreshUser();

      const [
        savedXP,
        savedQuestCount,
        savedHistory,
        savedCurrentStreak,
        savedBestStreak,
      ] = await Promise.all([
        AsyncStorage.getItem(XP_STORAGE_KEY),
        AsyncStorage.getItem(QUESTS_STORAGE_KEY),
        AsyncStorage.getItem(HISTORY_STORAGE_KEY),
        AsyncStorage.getItem(CURRENT_STREAK_KEY),
        AsyncStorage.getItem(BEST_STREAK_KEY),
      ]);

      setFallbackXP(savedXP ? Number(savedXP) : 0);
      setFallbackQuests(savedQuestCount ? Number(savedQuestCount) : 0);
      setCurrentStreak(savedCurrentStreak ? Number(savedCurrentStreak) : 0);
      setBestStreak(savedBestStreak ? Number(savedBestStreak) : 0);

      if (savedHistory) {
        try {
          setHistory(JSON.parse(savedHistory));
        } catch {
          setHistory([]);
        }
      } else {
        setHistory([]);
      }
    } catch (error) {
      console.error("Failed to load profile data:", error);
    } finally {
      setLoading(false);
    }
  }, [refreshUser]);

  useFocusEffect(
    useCallback(() => {
      loadProfileData();
    }, [loadProfileData])
  );

  const totalXP = typeof user?.xp === "number" ? user.xp : fallbackXP;
  const level =
    typeof user?.level === "number"
      ? user.level
      : Math.floor(totalXP / 500) + 1;
  const adventureScore =
    typeof user?.adventureScore === "number" ? user.adventureScore : 0;
  const completedQuests =
    typeof user?.completedQuests === "number"
      ? user.completedQuests
      : fallbackQuests;
  const badges = Array.isArray(user?.badges) ? user.badges : [];

  const explorerName = user?.name || "Explorer";
  const explorerCity = user?.city || "Active Sector";
  const globalRank = user?.ranking?.global;
  const cityRank = user?.ranking?.city;

  const xpInCurrentLevel = totalXP % 500;
  const xpToNextLevel = 500 - xpInCurrentLevel;
  const recentHistory = history.slice(0, 5);

  // Compute initials for callsign avatar
  const initials = explorerName
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "EX";

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* ===================================================
            A. TOP DOSSIER HEADER
        =================================================== */}
        <View style={styles.topHeader}>
          <View style={styles.headerTitleCol}>
            <View style={styles.dossierTagRow}>
              <View style={styles.dossierPulseDot} />
              <Text style={styles.dossierTagText}>EXPLORER DOSSIER</Text>
            </View>
            <Text style={styles.headerName} numberOfLines={1}>
              {explorerName}
            </Text>
            <View style={styles.locationRow}>
              <Ionicons
                name="location-sharp"
                size={12}
                color={Colors.accentPrimary}
              />
              <Text style={styles.locationText}>
                {explorerCity.toUpperCase()}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open settings and account"
            onPress={() => router.push("/settings")}
            style={({ pressed }) => [
              styles.settingsBtn,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="settings-sharp"
              size={18}
              color={Colors.textPrimary}
            />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.accentPrimary} />
            <Text style={styles.loadingText}>SYNCHRONIZING DOSSIER...</Text>
          </View>
        ) : (
          <>
            {/* ===================================================
                B. DOSSIER HERO / IDENTITY CARD
            =================================================== */}
            <DineQuestCard
              variant="default"
              padding="lg"
              style={styles.identityCard}
            >
              <View style={styles.identityTopRow}>
                {/* Monogram Avatar */}
                <View style={styles.avatarRing}>
                  <Text style={styles.avatarInitials}>{initials}</Text>
                </View>

                {/* Explorer Callout */}
                <View style={styles.identityTextCol}>
                  <View style={styles.callsignTag}>
                    <Text style={styles.callsignText}>
                      AGENT ID: #{user?.id ? user.id.slice(-6).toUpperCase() : "ONLINE"}
                    </Text>
                  </View>
                  <Text style={styles.identityName} numberOfLines={1}>
                    {explorerName}
                  </Text>
                  <View style={styles.badgeRow}>
                    <LevelBadge level={level} size="sm" />
                    {cityRank ? (
                      <View style={styles.cityRankPill}>
                        <Ionicons
                          name="ribbon"
                          size={11}
                          color={Colors.accentReward}
                        />
                        <Text style={styles.cityRankText}>
                          #{cityRank} IN {explorerCity.toUpperCase()}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>

              <View style={styles.cardDivider} />

              {/* XP Progression Bar */}
              <View style={styles.progressionBlock}>
                <View style={styles.progressionLabels}>
                  <Text style={styles.progressionCategory}>
                    LEVEL PROGRESSION
                  </Text>
                  <Text style={styles.progressionToNext}>
                    {xpToNextLevel} XP TO LEVEL {level + 1}
                  </Text>
                </View>

                <XPProgress
                  currentXP={xpInCurrentLevel}
                  targetXP={500}
                  level={level}
                  color="lime"
                  showLabels={false}
                  height={8}
                />

                <View style={styles.xpFooterRow}>
                  <Text style={styles.xpFooterCurrent}>
                    {xpInCurrentLevel} / 500 XP
                  </Text>
                  <Text style={styles.xpFooterTotal}>
                    TOTAL: {totalXP.toLocaleString()} XP
                  </Text>
                </View>
              </View>
            </DineQuestCard>

            {/* ===================================================
                C. TACTICAL TELEMETRY GRID (4 METRICS)
            =================================================== */}
            <View style={styles.metricsGrid}>
              {/* Metric 1: Adventure Score */}
              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>ADV. SCORE</Text>
                <Text style={[styles.metricValue, styles.valueLime]}>
                  {adventureScore}
                </Text>
                <Text style={styles.metricSub}>RATING</Text>
              </View>

              <View style={styles.gridDivider} />

              {/* Metric 2: Completed Quests */}
              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>MISSIONS</Text>
                <Text style={styles.metricValue}>{completedQuests}</Text>
                <Text style={styles.metricSub}>VERIFIED</Text>
              </View>

              <View style={styles.gridDivider} />

              {/* Metric 3: Daily Streak */}
              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>STREAK</Text>
                <Text style={[styles.metricValue, styles.valueAmber]}>
                  {currentStreak}D
                </Text>
                <Text style={styles.metricSub}>CONSECUTIVE</Text>
              </View>

              <View style={styles.gridDivider} />

              {/* Metric 4: Global Rank */}
              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>RANK</Text>
                <Text style={styles.metricValue}>
                  {globalRank ? `#${globalRank}` : "—"}
                </Text>
                <Text style={styles.metricSub}>GLOBAL</Text>
              </View>
            </View>

            {/* ===================================================
                D. EXPLORER STREAK CARD
            =================================================== */}
            <DineQuestCard
              variant="default"
              padding="md"
              style={styles.streakCard}
            >
              <View style={styles.streakCardInner}>
                <View style={styles.streakIconBox}>
                  <Text style={styles.streakEmoji}>🔥</Text>
                </View>

                <View style={styles.streakInfo}>
                  <View style={styles.streakHeaderRow}>
                    <Text style={styles.streakTitle}>DAILY STREAK TELEMETRY</Text>
                    <View style={styles.streakActiveTag}>
                      <Text style={styles.streakActiveText}>ACTIVE</Text>
                    </View>
                  </View>

                  <Text style={styles.streakCountText}>
                    {currentStreak} {currentStreak === 1 ? "DAY" : "DAYS"} CURRENT
                    {"  •  "}
                    {bestStreak} {bestStreak === 1 ? "DAY" : "DAYS"} BEST
                  </Text>

                  <Text style={styles.streakMotivation}>
                    {currentStreak >= 3
                      ? "Unstoppable explorer momentum! City sectors active."
                      : "Complete urban quests daily to expand your exploration streak."}
                  </Text>
                </View>
              </View>
            </DineQuestCard>

            {/* ===================================================
                E. BADGES & ACCOLADES (Authoritative Only)
            =================================================== */}
            <View style={styles.sectionBlock}>
              <SectionHeader
                title="Mission Accolades"
                subtitle="Authoritative badges unlocked on urban missions"
                badge={badges.length}
              />

              {badges.length === 0 ? (
                <DineQuestCard
                  variant="default"
                  padding="lg"
                  style={styles.emptyCard}
                >
                  <View style={styles.emptyIconCircle}>
                    <Ionicons
                      name="ribbon-outline"
                      size={28}
                      color={Colors.textTertiary}
                    />
                  </View>
                  <Text style={styles.emptyTitle}>NO ACCOLADES YET</Text>
                  <Text style={styles.emptyDescription}>
                    Complete tactical missions around your city to earn and
                    unlock official DineQuest badges.
                  </Text>
                </DineQuestCard>
              ) : (
                <View style={styles.badgeList}>
                  {badges.map((badge, index) => (
                    <AchievementBadge
                      key={badge._id || badge.id || `badge-${index}`}
                      badge={{
                        id: badge.id || badge._id,
                        name: badge.name,
                        description: badge.description,
                        icon: badge.icon,
                        unlocked: true,
                      }}
                      compact={badges.length > 2}
                      style={styles.badgeItem}
                    />
                  ))}
                </View>
              )}
            </View>

            {/* ===================================================
                F. MISSION HISTORY (Preserved Storage)
            =================================================== */}
            <View style={styles.sectionBlock}>
              <SectionHeader
                title="Mission History"
                subtitle="Recent completed operations and XP yield"
                badge={history.length}
              />

              {recentHistory.length === 0 ? (
                <DineQuestCard
                  variant="default"
                  padding="lg"
                  style={styles.emptyCard}
                >
                  <View style={styles.emptyIconCircle}>
                    <Ionicons
                      name="map-outline"
                      size={28}
                      color={Colors.textTertiary}
                    />
                  </View>
                  <Text style={styles.emptyTitle}>NO MISSIONS LOGGED</Text>
                  <Text style={styles.emptyDescription}>
                    Your completed missions will appear here with timestamps
                    and harvested XP telemetry.
                  </Text>
                </DineQuestCard>
              ) : (
                <View style={styles.historyList}>
                  {recentHistory.map((item, index) => (
                    <DineQuestCard
                      key={`${item.id}-${index}`}
                      variant="default"
                      padding="md"
                      style={styles.historyCard}
                    >
                      <View style={styles.historyRow}>
                        <View style={styles.historyIconBox}>
                          <Text style={styles.historyIconEmoji}>
                            {item.icon || "🗺️"}
                          </Text>
                        </View>

                        <View style={styles.historyDetailsCol}>
                          <Text style={styles.historyCategory}>
                            {item.category.toUpperCase()}
                          </Text>
                          <Text style={styles.historyTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <View style={styles.historyVerifiedRow}>
                            <Ionicons
                              name="checkmark-circle"
                              size={12}
                              color={Colors.accentSuccess}
                            />
                            <Text style={styles.historyVerifiedText}>
                              Verified •{" "}
                              {item.completedAt
                                ? new Date(item.completedAt).toLocaleDateString()
                                : "Completed"}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.historyXPBadge}>
                          <Ionicons
                            name="flash"
                            size={12}
                            color={Colors.accentReward}
                          />
                          <Text style={styles.historyXPText}>
                            +{item.xp} XP
                          </Text>
                        </View>
                      </View>
                    </DineQuestCard>
                  ))}
                </View>
              )}
            </View>

            {/* ===================================================
                G. QUICK SETTINGS & EXPLORATION LINKS
            =================================================== */}
            <View style={styles.footerActions}>
              <DineQuestButton
                label="ACCOUNT & PROFILE SETTINGS"
                variant="secondary"
                size="md"
                icon="settings-outline"
                onPress={() => router.push("/settings")}
                style={styles.footerActionBtn}
              />

              <DineQuestButton
                label="CONTINUE EXPLORING SECTORS →"
                variant="ghost"
                size="sm"
                onPress={() => router.push("/(tabs)/explore")}
                style={styles.footerActionBtn}
              />

              <Text style={styles.telemetryFootnote}>
                Explorer state authoritative • Synchronized with DineQuest network
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.huge + 60,
  },

  /* ---------------------------------------------------
     TOP HEADER
  --------------------------------------------------- */
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.lg,
  },
  headerTitleCol: {
    flex: 1,
  },
  dossierTagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.xxs,
  },
  dossierPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentPrimary,
  },
  dossierTagText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
  },
  headerName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h2,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: 2,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  locationText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceInteractive,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: Spacing.md,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },

  /* ---------------------------------------------------
     LOADING STATE
  --------------------------------------------------- */
  loadingContainer: {
    paddingVertical: Spacing.huge,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },

  /* ---------------------------------------------------
     IDENTITY CARD
  --------------------------------------------------- */
  identityCard: {
    marginBottom: Spacing.md,
  },
  identityTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  avatarRing: {
    width: 58,
    height: 58,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.medium,
    borderColor: Colors.accentPrimary,
    alignItems: "center",
    justifyContent: "center",
    ...Elevation.card,
  },
  avatarInitials: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
  },
  identityTextCol: {
    flex: 1,
  },
  callsignTag: {
    marginBottom: 2,
  },
  callsignText: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    fontFamily: "monospace",
  },
  identityName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.black,
    marginBottom: Spacing.xs,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    flexWrap: "wrap",
  },
  cityRankPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.accentRewardMuted,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    gap: 3,
  },
  cityRankText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },
  cardDivider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: Spacing.md,
  },

  /* PROGRESSION BLOCK */
  progressionBlock: {
    width: "100%",
  },
  progressionLabels: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  progressionCategory: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  progressionToNext: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.semiBold,
  },
  xpFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: Spacing.xs,
  },
  xpFooterCurrent: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
  },
  xpFooterTotal: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
  },

  /* ---------------------------------------------------
     METRICS GRID
  --------------------------------------------------- */
  metricsGrid: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xs,
    marginBottom: Spacing.md,
    ...Elevation.card,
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
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.tight,
    marginBottom: 2,
  },
  valueLime: {
    color: Colors.accentPrimary,
  },
  valueAmber: {
    color: Colors.accentReward,
  },
  metricSub: {
    color: Colors.textTertiary,
    fontSize: 8,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  gridDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.borderSubtle,
  },

  /* ---------------------------------------------------
     STREAK CARD
  --------------------------------------------------- */
  streakCard: {
    marginBottom: Spacing.lg,
  },
  streakCardInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  streakIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentRewardMuted,
    borderWidth: Borders.hairline,
    borderColor: "rgba(255, 184, 0, 0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  streakEmoji: {
    fontSize: 22,
  },
  streakInfo: {
    flex: 1,
  },
  streakHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  streakTitle: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  streakActiveTag: {
    backgroundColor: Colors.accentRewardMuted,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
    borderRadius: Radii.sm,
  },
  streakActiveText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
  },
  streakCountText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.black,
    marginBottom: 2,
  },
  streakMotivation: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
  },

  /* ---------------------------------------------------
     SECTIONS: BADGES & HISTORY
  --------------------------------------------------- */
  sectionBlock: {
    marginBottom: Spacing.xl,
  },
  badgeList: {
    gap: Spacing.sm,
  },
  badgeItem: {
    width: "100%",
  },
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: 4,
  },
  emptyDescription: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
    textAlign: "center",
    maxWidth: 280,
  },
  historyList: {
    gap: Spacing.xs,
  },
  historyCard: {
    width: "100%",
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  historyIconBox: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  historyIconEmoji: {
    fontSize: 20,
  },
  historyDetailsCol: {
    flex: 1,
  },
  historyCategory: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: 2,
  },
  historyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    marginBottom: 2,
  },
  historyVerifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  historyVerifiedText: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
  },
  historyXPBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.accentRewardMuted,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    gap: 2,
  },
  historyXPText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
  },

  /* ---------------------------------------------------
     FOOTER ACTIONS
  --------------------------------------------------- */
  footerActions: {
    alignItems: "center",
    paddingTop: Spacing.xs,
    gap: Spacing.sm,
  },
  footerActionBtn: {
    width: "100%",
  },
  telemetryFootnote: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
    textAlign: "center",
    marginTop: Spacing.xs,
  },
});