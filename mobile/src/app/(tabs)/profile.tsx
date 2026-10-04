import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
  DineQuestTransitionLoader,
  LevelBadge,
  SectionHeader,
  XPProgress,
} from "../../components/dinequest";
import { useScreenTransition } from "../../hooks/useScreenTransition";

import { fetchUserHistory, getStoredUser } from "../../services/user";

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
  experienceName?: string;
};

export default function ProfileScreen() {
  const router = useRouter();
  const { user, refreshUser } = useUser();

  const [fallbackXP, setFallbackXP] = useState(0);
  const [fallbackQuests, setFallbackQuests] = useState(0);
  const [history, setHistory] = useState<QuestHistoryItem[]>([]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [copiedId, setCopiedId] = useState(false);
  const [loading, setLoading] = useState(true);
  const showLoader = useScreenTransition(650);

  const handleCopyPublicId = useCallback(() => {
    if (user?.publicId) {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  }, [user?.publicId]);

  const loadProfileData = useCallback(async () => {
    try {
      setLoading(true);
      await refreshUser();

      const storedUser = await getStoredUser().catch(() => null);
      const activeUserId = user?.id || storedUser?.id;

      // 1. Authoritative server streak (fallback to storage if offline)
      const [savedCurrentStreak, savedBestStreak] = await Promise.all([
        AsyncStorage.getItem(CURRENT_STREAK_KEY),
        AsyncStorage.getItem(BEST_STREAK_KEY),
      ]);

      const authoritativeStreak =
        typeof user?.currentStreak === "number"
          ? user.currentStreak
          : savedCurrentStreak
          ? Number(savedCurrentStreak)
          : 0;

      const authoritativeBestStreak =
        typeof user?.bestStreak === "number"
          ? user.bestStreak
          : savedBestStreak
          ? Number(savedBestStreak)
          : 0;

      setCurrentStreak(authoritativeStreak);
      setBestStreak(authoritativeBestStreak);

      // 2. Fetch authoritative Travel Journal from server
      let parsedHistory: QuestHistoryItem[] = [];

      try {
        const historyRes = await fetchUserHistory(1, 25);
        if (historyRes && Array.isArray(historyRes.history) && historyRes.history.length > 0) {
          parsedHistory = historyRes.history.map((entry) => ({
            id: entry.questId || entry.id,
            title: entry.title,
            category: entry.category,
            xp: entry.xpEarned,
            icon: entry.icon || "⭐",
            completedAt: entry.completedAt,
            experienceName: entry.experienceName,
          }));
        }
      } catch (e) {
        console.warn("Server travel journal fetch failed, falling back to local cache:", e);
      }

      // If server returned no records yet or network is down, check local user-scoped storage fallback
      if (parsedHistory.length === 0 && activeUserId) {
        const scopedHistoryRaw = await AsyncStorage.getItem(
          `@dinequest_quest_history_${activeUserId}`
        );
        if (scopedHistoryRaw) {
          try {
            const list = JSON.parse(scopedHistoryRaw);
            if (Array.isArray(list)) {
              const seenIds = new Set<string>();
              for (const item of list) {
                if (item && item.id && !seenIds.has(item.id)) {
                  seenIds.add(item.id);
                  parsedHistory.push(item);
                }
              }
            }
          } catch {
            parsedHistory = [];
          }
        }
      }

      setHistory(parsedHistory);
    } catch (error) {
      console.error("Failed to load profile data:", error);
    } finally {
      setLoading(false);
    }
  }, [refreshUser, user?.id, user?.currentStreak, user?.bestStreak]);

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
  const explorerCity = user?.city || "Your City";
  const globalRank = user?.ranking?.global;
  const cityRank = user?.ranking?.city;

  const xpInCurrentLevel = totalXP % 500;
  const xpToNextLevel = 500 - xpInCurrentLevel;
  const recentHistory = history.slice(0, 5);

  // Compute initials for avatar
  const initials =
    explorerName
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "EX";

  const hasProfileData = Boolean(
    user || fallbackXP > 0 || fallbackQuests > 0 || history.length > 0
  );
  const showProfileSpinner = loading && !hasProfileData && !showLoader;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {showLoader && (
        <DineQuestTransitionLoader
          visible={showLoader}
          icon="person-outline"
          title="Opening Profile"
          duration={650}
        />
      )}
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* ===================================================
            A. TOP HEADER — YOUR JOURNEY
        =================================================== */}
        <View style={styles.topHeader}>
          <View style={styles.headerTitleCol}>
            <Text style={styles.screenLabel}>YOUR JOURNEY</Text>
            <Text style={styles.headerName} numberOfLines={1}>
              {explorerName}
            </Text>
            <View style={styles.locationRow}>
              <Ionicons
                name="location-sharp"
                size={12}
                color={Colors.textSecondary}
              />
              <Text style={styles.locationText}>{explorerCity}</Text>
            </View>
          </View>

          <View style={styles.headerActionRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open my bookings"
              onPress={() => router.push("/my-bookings" as any)}
              style={({ pressed }) => [
                styles.headerIconBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="ticket-outline"
                size={20}
                color={Colors.accentPrimary}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open direct messages"
              onPress={() => router.push("/messages" as any)}
              style={({ pressed }) => [
                styles.headerIconBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={20}
                color={Colors.accentPrimary}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              onPress={() => router.push("/settings")}
              style={({ pressed }) => [
                styles.headerIconBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="settings-outline"
                size={20}
                color={Colors.textPrimary}
              />
            </Pressable>
          </View>
        </View>

        {showProfileSpinner ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.accentPrimary} />
            <Text style={styles.loadingText}>Loading your profile...</Text>
          </View>
        ) : (
          <>
            {/* ===================================================
                B. IDENTITY CARD
            =================================================== */}
            <View style={styles.identityCard}>
              {/* Avatar + Name + Level */}
              <View style={styles.identityTopRow}>
                <View style={styles.avatarRing}>
                  <Text style={styles.avatarInitials}>{initials}</Text>
                </View>

                <View style={styles.identityTextCol}>
                  <Text style={styles.identityName} numberOfLines={1}>
                    {explorerName}
                  </Text>
                  {user?.username && (
                    <Text style={styles.identityUsername}>@{user.username}</Text>
                  )}
                  <Text style={styles.identityCity}>{explorerCity}</Text>
                  <View style={styles.identityBadgeRow}>
                    <LevelBadge level={level} size="sm" />
                    {cityRank ? (
                      <View style={styles.rankPill}>
                        <Ionicons
                          name="ribbon"
                          size={10}
                          color={Colors.accentReward}
                        />
                        <Text style={styles.rankPillText}>
                          #{cityRank} in {explorerCity}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>

              {/* Public DineQuest ID Pill with Copy */}
              {user?.publicId && (
                <View style={styles.publicIdContainer}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.publicIdPill,
                      pressed && styles.pressed,
                    ]}
                    onPress={handleCopyPublicId}
                    accessibilityRole="button"
                    accessibilityLabel="Copy DineQuest ID"
                  >
                    <Ionicons
                      name="shield-checkmark"
                      size={13}
                      color={Colors.accentPrimary}
                    />
                    <Text style={styles.publicIdText}>{user.publicId}</Text>
                    <View style={styles.copyBadge}>
                      <Ionicons
                        name={copiedId ? "checkmark" : "copy-outline"}
                        size={11}
                        color={copiedId ? Colors.accentPrimary : Colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.copyBadgeText,
                          copiedId && styles.copyBadgeTextSuccess,
                        ]}
                      >
                        {copiedId ? "COPIED" : "COPY"}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    style={styles.viewPublicLink}
                    onPress={() =>
                      router.push({
                        pathname: "/public-profile" as any,
                        params: { identifier: user.publicId || user.username },
                      })
                    }
                  >
                    <Text style={styles.viewPublicText}>Public Card →</Text>
                  </Pressable>
                </View>
              )}

              {/* Social Relationship Counters (Followers, Following, Friends) */}
              <View style={styles.socialBar}>
                <View style={styles.socialCell}>
                  <Text style={styles.socialValue}>{user?.followersCount ?? 0}</Text>
                  <Text style={styles.socialLabel}>Followers</Text>
                </View>
                <View style={styles.socialDivider} />
                <View style={styles.socialCell}>
                  <Text style={styles.socialValue}>{user?.followingCount ?? 0}</Text>
                  <Text style={styles.socialLabel}>Following</Text>
                </View>
                <View style={styles.socialDivider} />
                <View style={styles.socialCell}>
                  <Text style={[styles.socialValue, styles.socialValueGold]}>
                    {user?.friendsCount ?? 0}
                  </Text>
                  <Text style={styles.socialLabel}>Friends</Text>
                </View>
              </View>

              <View style={styles.divider} />

              {/* Level Progression */}
              <View style={styles.progressionBlock}>
                <View style={styles.progressionLabels}>
                  <Text style={styles.progressionLabel}>
                    LEVEL {level} EXPLORER
                  </Text>
                  <Text style={styles.progressionToNext}>
                    {xpToNextLevel} XP to Level {level + 1}
                  </Text>
                </View>

                <XPProgress
                  currentXP={xpInCurrentLevel}
                  targetXP={500}
                  level={level}
                  color="lime"
                  showLabels={false}
                  height={8}
                  style={styles.xpBar}
                />

                <View style={styles.xpFooterRow}>
                  <Text style={styles.xpFooterCurrent}>
                    {xpInCurrentLevel} / 500 XP
                  </Text>
                  <Text style={styles.xpFooterTotal}>
                    Total: {totalXP.toLocaleString()} XP
                  </Text>
                </View>
              </View>
            </View>

            {/* ===================================================
                C. JOURNEY STATS (4 METRICS)
            =================================================== */}
            <View style={styles.statsGrid}>
              <View style={styles.statCell}>
                <Text style={styles.statValue}>{adventureScore}</Text>
                <Text style={styles.statLabel}>Adventure Score</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statCell}>
                <Text style={styles.statValue}>{completedQuests}</Text>
                <Text style={styles.statLabel}>Quests</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statCell}>
                <Text style={[styles.statValue, styles.statValueGold]}>
                  {currentStreak}
                </Text>
                <Text style={styles.statLabel}>Day Streak</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statCell}>
                <Text style={styles.statValue}>
                  {globalRank ? `#${globalRank}` : "—"}
                </Text>
                <Text style={styles.statLabel}>Global Rank</Text>
              </View>
            </View>

            {/* ===================================================
                D. DAILY STREAK (Client-Side)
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
                    <Text style={styles.streakTitle}>
                      DAILY EXPLORER STREAK
                    </Text>
                    {currentStreak > 0 && (
                      <View style={styles.streakActiveTag}>
                        <Text style={styles.streakActiveText}>ACTIVE</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.streakCountText}>
                    {currentStreak}{" "}
                    {currentStreak === 1 ? "Day" : "Days"} current
                    {"  ·  "}
                    {bestStreak}{" "}
                    {bestStreak === 1 ? "Day" : "Days"} best
                  </Text>

                  <Text style={styles.streakMotivation}>
                    {currentStreak >= 3
                      ? "Great momentum! Keep exploring your city."
                      : "Complete quests daily to grow your streak."}
                  </Text>
                </View>
              </View>
            </DineQuestCard>

            {/* ===================================================
                E. MY BOOKINGS & PASSES
            =================================================== */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View my bookings and passes"
              onPress={() => router.push("/my-bookings" as any)}
              style={({ pressed }) => [
                styles.bookingsActionCard,
                pressed && { opacity: 0.85 },
              ]}
            >
              <View style={styles.bookingsIconBox}>
                <Ionicons
                  name="ticket-outline"
                  size={24}
                  color={Colors.accentPrimary}
                />
              </View>
              <View style={styles.bookingsInfoBox}>
                <View style={styles.bookingsTitleRow}>
                  <Text style={styles.bookingsTitle}>MY BOOKINGS & PASSES</Text>
                  <View style={styles.bookingsBadge}>
                    <Text style={styles.bookingsBadgeText}>ACTIVE</Text>
                  </View>
                </View>
                <Text style={styles.bookingsSub}>
                  Turf, resort & adventure reservations with QR passes
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.textTertiary}
              />
            </Pressable>

            {/* ===================================================
                F. YOUR COLLECTION (Real Badges Only)
            =================================================== */}
            <View style={styles.sectionBlock}>
              <SectionHeader
                title="Your Collection"
                subtitle="Badges earned on your journey"
                badge={badges.length}
              />

              {badges.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons
                      name="ribbon-outline"
                      size={26}
                      color={Colors.textTertiary}
                    />
                  </View>
                  <Text style={styles.emptyTitle}>No badges yet</Text>
                  <Text style={styles.emptyDescription}>
                    Complete quests around your city to earn exclusive
                    DineQuest badges.
                  </Text>
                </View>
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
                F. QUEST HISTORY — Travel Journal
            =================================================== */}
            <View style={styles.sectionBlock}>
              <SectionHeader
                title="Quest History"
                subtitle="Your recent adventures"
                badge={history.length > 0 ? history.length : undefined}
              />

              {recentHistory.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons
                      name="map-outline"
                      size={26}
                      color={Colors.textTertiary}
                    />
                  </View>
                  <Text style={styles.emptyTitle}>
                    {completedQuests > 0
                      ? "Travel Journal"
                      : "No quests yet"}
                  </Text>
                  <Text style={styles.emptyDescription}>
                    {completedQuests > 0
                      ? "Your completed city adventures and verified check-ins are recorded on the server."
                      : "Your completed quests will appear here as a travel journal of your city adventures."}
                  </Text>
                </View>
              ) : (
                <View style={styles.historyList}>
                  {recentHistory.map((item, index) => (
                    <View
                      key={`${item.id}-${index}`}
                      style={styles.historyItem}
                    >
                      <View style={styles.historyIconBox}>
                        <Text style={styles.historyIconEmoji}>
                          {item.icon || "🗺️"}
                        </Text>
                      </View>

                      <View style={styles.historyDetailsCol}>
                        <Text style={styles.historyCategory} numberOfLines={1}>
                          {item.category} {item.experienceName ? `· ${item.experienceName}` : "· Completed"}
                        </Text>
                        <Text style={styles.historyTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={styles.historyDate}>
                          {item.completedAt
                            ? new Date(item.completedAt).toLocaleDateString(
                                "en-US",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                }
                              )
                            : "Completed"}
                        </Text>
                      </View>

                      <View style={styles.historyXPBadge}>
                        <Ionicons
                          name="sparkles"
                          size={11}
                          color={Colors.accentReward}
                        />
                        <Text style={styles.historyXPText}>
                          +{item.xp} XP
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* ===================================================
                G. FOOTER ACTIONS
            =================================================== */}
            <View style={styles.footerActions}>
              <DineQuestButton
                label="ACCOUNT & SETTINGS"
                variant="secondary"
                size="md"
                icon="settings-outline"
                onPress={() => router.push("/settings")}
                style={styles.footerActionBtn}
              />

              <TouchableOpacity
                style={styles.exploreLink}
                activeOpacity={0.7}
                onPress={() => router.push("/(tabs)/explore")}
              >
                <Text style={styles.exploreLinkText}>
                  Continue Exploring →
                </Text>
              </TouchableOpacity>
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

  /* Top Header */
  topHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: Spacing.xl,
  },
  headerTitleCol: {
    flex: 1,
  },
  screenLabel: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.xxs,
  },
  headerName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    lineHeight: Typography.lineHeights.h1,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: 2,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  locationText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
  },
  headerActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: Spacing.md,
  },
  pressed: {
    opacity: 0.65,
  },

  /* Loading */
  loadingContainer: {
    paddingVertical: Spacing.huge,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
  },

  /* Identity Card */
  identityCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.xl,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.xl,
    marginBottom: Spacing.md,
    ...Elevation.card,
  },
  identityTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
    marginBottom: Spacing.md,
  },
  avatarRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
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
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: 2,
  },
  identityUsername: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    marginBottom: 2,
  },
  identityCity: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
    marginBottom: Spacing.xs,
  },

  /* Public ID Pill & Share */
  publicIdContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    marginBottom: Spacing.md,
  },
  publicIdPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    flex: 1,
  },
  publicIdText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace" }),
    fontWeight: Typography.weights.semiBold,
    letterSpacing: 0.5,
  },
  copyBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.surfaceInteractive,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    marginLeft: Spacing.xs,
  },
  copyBadgeText: {
    color: Colors.textSecondary,
    fontSize: 9,
    fontWeight: Typography.weights.bold,
    letterSpacing: 0.5,
  },
  copyBadgeTextSuccess: {
    color: Colors.accentPrimary,
  },
  viewPublicLink: {
    paddingVertical: 2,
    paddingHorizontal: Spacing.xs,
  },
  viewPublicText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },

  /* Social Bar (Followers, Following, Friends) */
  socialBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  socialCell: {
    flex: 1,
    alignItems: "center",
  },
  socialValue: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.tight,
    marginBottom: 2,
  },
  socialValueGold: {
    color: Colors.accentReward,
  },
  socialLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  socialDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.borderSubtle,
  },
  identityBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flexWrap: "wrap",
  },
  rankPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.accentRewardMuted,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderReward,
  },
  rankPillText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginBottom: Spacing.lg,
  },
  progressionBlock: {},
  progressionLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  progressionLabel: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  progressionToNext: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
  },
  xpBar: {
    marginBottom: Spacing.xs,
  },
  xpFooterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  xpFooterCurrent: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  xpFooterTotal: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
  },

  /* Journey Stats Grid */
  statsGrid: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    ...Elevation.card,
  },
  statCell: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.statSm,
    lineHeight: Typography.lineHeights.statSm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.tight,
    marginBottom: 2,
  },
  statValueGold: {
    color: Colors.accentReward,
  },
  statLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
    textAlign: "center",
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: Colors.borderSubtle,
  },

  /* Streak Card */
  streakCard: {
    marginBottom: Spacing.xl,
  },
  streakCardInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  streakIconBox: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentRewardMuted,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderReward,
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
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  streakCountText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.semiBold,
    marginBottom: 2,
  },
  streakMotivation: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
  },

  /* Section Block */
  sectionBlock: {
    marginBottom: Spacing.xl,
  },

  /* Empty State */
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.semiBold,
    marginBottom: Spacing.xs,
  },
  emptyDescription: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
    textAlign: "center",
    maxWidth: 280,
  },

  /* Badges */
  badgeList: {
    gap: Spacing.sm,
  },
  badgeItem: {
    width: "100%",
  },

  /* Quest History */
  historyList: {
    gap: Spacing.sm,
  },
  historyItem: {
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
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
    marginBottom: 1,
  },
  historyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.semiBold,
    marginBottom: 1,
  },
  historyDate: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
  },
  historyXPBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.accentRewardMuted,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 3,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderReward,
  },
  historyXPText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },

  /* Footer */
  footerActions: {
    alignItems: "center",
    gap: Spacing.md,
  },
  footerActionBtn: {
    width: "100%",
  },
  exploreLink: {
    paddingVertical: Spacing.sm,
  },
  exploreLinkText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  bookingsActionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
    gap: Spacing.md,
    ...Elevation.card,
  },
  bookingsIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(207, 255, 63, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  bookingsInfoBox: {
    flex: 1,
  },
  bookingsTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  bookingsTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  bookingsBadge: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.sm,
  },
  bookingsBadgeText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  bookingsSub: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    marginTop: 2,
  },
});