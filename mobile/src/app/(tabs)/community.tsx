import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useUser } from "../../context/UserContext";
import { fetchLeaderboard } from "../../services/user";
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from "../../constants/tokens";
import {
  DineQuestButton,
  DineQuestCard,
  DineQuestTransitionLoader,
  LeaderboardRow,
  LevelBadge,
  PlayerCard,
  SectionHeader,
} from "../../components/dinequest";
import { useScreenTransition } from "../../hooks/useScreenTransition";

type Player = {
  id: string;
  name: string;
  publicId?: string;
  username?: string;
  city?: string;
  xp: number;
  level: number;
  adventureScore?: number;
  icon: string;
  isCurrentUser?: boolean;
  rank: number;
};

const getPlayerIcon = (name: string, isCurrentUser?: boolean) => {
  if (isCurrentUser) return "👤";
  const icons = ["🧑", "👨", "👩", "🧑‍💻", "👩‍🎨", "🧗", "🏃", "🚴"];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash + name.charCodeAt(i)) % icons.length;
  }
  return icons[hash];
};

export default function CommunityScreen() {
  const router = useRouter();
  const { user } = useUser();
  const [players, setPlayers] = useState<Player[]>([]);
  const [activeSegment, setActiveSegment] = useState<"leaderboard" | "explorers">("leaderboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const showLoader = useScreenTransition(650);

  const loadLeaderboardData = useCallback(
    async (isPullToRefresh = false) => {
      try {
        if (isPullToRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(false);

        const result = await fetchLeaderboard(user?.city);

        if (result && Array.isArray(result.leaderboard)) {
          const currentUserId = user?.id || (user as any)?._id;

          const mappedPlayers: Player[] = result.leaderboard.map(
            (item, index) => {
              const itemUserId =
                (item as any)?.userId ||
                (item as any)?.id ||
                (item as any)?._id;

              const isCurrent =
                itemUserId && currentUserId
                  ? String(itemUserId) === String(currentUserId)
                  : Boolean(
                      user?.name &&
                        item.name.trim().toLowerCase() ===
                          user.name.trim().toLowerCase()
                    );

              return {
                id: itemUserId
                  ? String(itemUserId)
                  : `player-${index}-${item.name}`,
                name: item.name,
                publicId: (item as any)?.publicId,
                username: (item as any)?.username,
                city: item.city,
                xp: typeof item.xp === "number" ? item.xp : 0,
                level:
                  typeof item.level === "number"
                    ? item.level
                    : Math.floor((item.xp || 0) / 500) + 1,
                adventureScore: item.adventureScore,
                icon: getPlayerIcon(item.name, isCurrent),
                isCurrentUser: isCurrent,
                rank: item.rank || index + 1,
              };
            }
          );

          setPlayers(mappedPlayers);
        } else {
          setPlayers([]);
        }
      } catch (err) {
        console.error("Failed to load leaderboard data:", err);
        setError(true);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user?.name, user?.city, user?.id]
  );

  useFocusEffect(
    useCallback(() => {
      loadLeaderboardData();
    }, [loadLeaderboardData])
  );

  const userIndex = players.findIndex((player) => player.isCurrentUser);

  const myRank =
    user?.ranking?.city ??
    user?.ranking?.global ??
    (userIndex !== -1 ? players[userIndex].rank : null);

  const explorerName = user?.name || "Explorer";
  const explorerXP =
    typeof user?.xp === "number"
      ? user.xp
      : userIndex !== -1
      ? players[userIndex].xp
      : 0;
  const explorerCity = user?.city || "Your City";

  const topThree = players.slice(0, 3);

  const handleOpenPlayerProfile = useCallback(
    (player: Player) => {
      const identifier =
        player.publicId ||
        player.username ||
        (player.isCurrentUser ? user?.publicId || user?.username : null);

      if (identifier) {
        router.push({
          pathname: "/public-profile" as any,
          params: { identifier },
        });
      }
    },
    [router, user?.publicId, user?.username]
  );

  const filteredExplorers = useMemo(() => {
    if (!searchQuery.trim()) return players;
    const q = searchQuery.toLowerCase().trim().replace(/^@/, "");
    return players.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.username && p.username.toLowerCase().includes(q)) ||
        (p.city && p.city.toLowerCase().includes(q))
    );
  }, [players, searchQuery]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {showLoader && (
        <DineQuestTransitionLoader
          visible={showLoader}
          icon="trophy-outline"
          title="Opening Community"
          duration={650}
        />
      )}
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadLeaderboardData(true)}
            tintColor={Colors.accentPrimary}
            colors={[Colors.accentPrimary]}
          />
        }
      >
        {/* ===================================================
            A. TOP HEADER — CITY LEADERBOARD & COMMUNITY
        =================================================== */}
        <View style={styles.header}>
          <View style={styles.headerTitleCol}>
            <Text style={styles.screenLabel}>
              {user?.city
                ? user.city.toUpperCase()
                : "YOUR CITY"}
            </Text>
            <Text style={styles.headerTitle}>DineQuest Community</Text>
            <Text style={styles.headerSubtitle}>
              Discover explorers, standings, and public profiles
            </Text>
          </View>

          <View style={styles.trophyRing}>
            <Ionicons name="people" size={22} color={Colors.accentPrimary} />
          </View>
        </View>

        {/* ===================================================
            SEGMENTED TOGGLE (LEADERBOARD vs EXPLORERS)
        =================================================== */}
        <View style={styles.segmentBar}>
          <Pressable
            style={[
              styles.segmentTab,
              activeSegment === "leaderboard" && styles.segmentTabActive,
            ]}
            onPress={() => setActiveSegment("leaderboard")}
          >
            <Ionicons
              name="trophy-outline"
              size={14}
              color={
                activeSegment === "leaderboard"
                  ? Colors.accentPrimary
                  : Colors.textTertiary
              }
            />
            <Text
              style={[
                styles.segmentText,
                activeSegment === "leaderboard" && styles.segmentTextActive,
              ]}
            >
              LEADERBOARD
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.segmentTab,
              activeSegment === "explorers" && styles.segmentTabActive,
            ]}
            onPress={() => setActiveSegment("explorers")}
          >
            <Ionicons
              name="filter-outline"
              size={14}
              color={
                activeSegment === "explorers"
                  ? Colors.accentPrimary
                  : Colors.textTertiary
              }
            />
            <Text
              style={[
                styles.segmentText,
                activeSegment === "explorers" && styles.segmentTextActive,
              ]}
            >
              FILTER EXPLORERS
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.accentPrimary} />
            <Text style={styles.loadingText}>
              Loading community data...
            </Text>
          </View>
        ) : error ? (
          /* ===================================================
              ERROR STATE
          =================================================== */
          <DineQuestCard variant="default" padding="lg" style={styles.errorCard}>
            <View style={styles.errorIconBox}>
              <Ionicons
                name="cloud-offline-outline"
                size={32}
                color={Colors.accentDanger}
              />
            </View>
            <Text style={styles.errorTitle}>Couldn't Load Community</Text>
            <Text style={styles.errorSubtitle}>
              Unable to reach community data. Please check your
              connection and try again.
            </Text>
            <DineQuestButton
              label="TRY AGAIN"
              variant="secondary"
              size="md"
              icon="refresh"
              onPress={() => loadLeaderboardData()}
              style={styles.retryBtn}
            />
          </DineQuestCard>
        ) : activeSegment === "explorers" ? (
          /* ===================================================
              LEADERBOARD EXPLORER FILTER VIEW
          =================================================== */
          <View style={styles.discoveryContainer}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={Colors.textTertiary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Filter leaderboard by name or @username..."
                placeholderTextColor={Colors.textTertiary}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
                  <Ionicons name="close-circle" size={16} color={Colors.textTertiary} />
                </Pressable>
              )}
            </View>

            <SectionHeader
              title="Leaderboard Explorers"
              subtitle="Filter and open public profiles for participants on this leaderboard"
              badge={filteredExplorers.length}
            />

            {filteredExplorers.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIconRing}>
                  <Ionicons name="person-outline" size={28} color={Colors.textTertiary} />
                </View>
                <Text style={styles.emptyTitle}>No matching explorers</Text>
                <Text style={styles.emptySubtitle}>
                  No explorers on the current city leaderboard match "{searchQuery}".
                </Text>
              </View>
            ) : (
              <View style={styles.explorerCardsList}>
                {filteredExplorers.map((player) => {
                  const hasIdentifier = Boolean(player.publicId || player.username || player.isCurrentUser);
                  return (
                    <Pressable
                      key={player.id}
                      style={({ pressed }) => [
                        styles.explorerCard,
                        pressed && styles.pressedCard,
                      ]}
                      disabled={!hasIdentifier}
                      onPress={() => handleOpenPlayerProfile(player)}
                    >
                      <View style={styles.explorerCardLeft}>
                        <View style={styles.explorerAvatarRing}>
                          <Text style={styles.explorerAvatarEmoji}>{player.icon}</Text>
                        </View>
                        <View style={styles.explorerMeta}>
                          <View style={styles.explorerNameRow}>
                            <Text style={styles.explorerCardName} numberOfLines={1}>
                              {player.name}
                            </Text>
                            {player.isCurrentUser && (
                              <View style={styles.youTagSmall}>
                                <Text style={styles.youTagTextSmall}>YOU</Text>
                              </View>
                            )}
                          </View>
                          {player.username && (
                            <Text style={styles.explorerUsername}>
                              @{player.username}
                            </Text>
                          )}
                          <Text style={styles.explorerCityText}>
                            {player.city || "Explorer"} · {player.xp.toLocaleString()} XP
                          </Text>
                        </View>
                      </View>

                      <View style={styles.explorerCardRight}>
                        <LevelBadge level={player.level} size="sm" />
                        <View style={styles.viewProfileBtn}>
                          <Text style={styles.viewProfileText}>VIEW</Text>
                          <Ionicons name="chevron-forward" size={12} color={Colors.accentPrimary} />
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        ) : (
          /* ===================================================
              LEADERBOARD VIEW
          =================================================== */
          <>
            {/* ===================================================
                B. YOUR POSITION CARD
            =================================================== */}
            <DineQuestCard
              variant="accent"
              padding="lg"
              style={styles.myRankCard}
            >
              <Text style={styles.yourPositionLabel}>YOUR POSITION</Text>

              <View style={styles.myRankHeaderRow}>
                <View style={styles.myRankBadge}>
                  <Text style={styles.myRankNumber}>
                    {myRank ? `#${myRank}` : "—"}
                  </Text>
                </View>

                <View style={styles.myRankDivider} />

                <View style={styles.myRankInfoCol}>
                  <View style={styles.myRankNameRow}>
                    <Text style={styles.myRankName} numberOfLines={1}>
                      {explorerName}
                    </Text>
                    <View style={styles.youTag}>
                      <Text style={styles.youTagText}>YOU</Text>
                    </View>
                  </View>

                  <Text style={styles.myRankCity}>{explorerCity}</Text>

                  <View style={styles.myRankXPRow}>
                    <Ionicons
                      name="sparkles"
                      size={12}
                      color={Colors.accentReward}
                    />
                    <Text style={styles.myRankXPText}>
                      {explorerXP.toLocaleString()} XP
                    </Text>
                  </View>
                </View>
              </View>

              {!myRank && (
                <Text style={styles.unrankedHint}>
                  Complete a quest to appear on the city leaderboard.
                </Text>
              )}
            </DineQuestCard>

            {/* ===================================================
                C. TOP 3 EXPLORERS
            =================================================== */}
            {topThree.length > 0 ? (
              <View style={styles.podiumSection}>
                <SectionHeader
                  title="Top Explorers"
                  subtitle="This city's leading adventurers · Tap to view profile"
                />

                <View style={styles.podiumContainer}>
                  {/* Rank 2 (Left) */}
                  {topThree[1] ? (
                    <PlayerCard
                      rank={2}
                      name={topThree[1].name}
                      xp={topThree[1].xp}
                      avatarEmoji={topThree[1].icon}
                      isCurrentUser={topThree[1].isCurrentUser}
                      onPress={() => handleOpenPlayerProfile(topThree[1])}
                      style={styles.podiumCard2}
                    />
                  ) : (
                    <View style={styles.podiumSpacer} />
                  )}

                  {/* Rank 1 (Center - Elevated) */}
                  {topThree[0] ? (
                    <PlayerCard
                      rank={1}
                      name={topThree[0].name}
                      xp={topThree[0].xp}
                      avatarEmoji={topThree[0].icon}
                      isCurrentUser={topThree[0].isCurrentUser}
                      onPress={() => handleOpenPlayerProfile(topThree[0])}
                      style={styles.podiumCard1}
                    />
                  ) : null}

                  {/* Rank 3 (Right) */}
                  {topThree[2] ? (
                    <PlayerCard
                      rank={3}
                      name={topThree[2].name}
                      xp={topThree[2].xp}
                      avatarEmoji={topThree[2].icon}
                      isCurrentUser={topThree[2].isCurrentUser}
                      onPress={() => handleOpenPlayerProfile(topThree[2])}
                      style={styles.podiumCard3}
                    />
                  ) : (
                    <View style={styles.podiumSpacer} />
                  )}
                </View>
              </View>
            ) : null}

            {/* ===================================================
                D. FULL LEADERBOARD (LeaderboardRow)
            =================================================== */}
            <View style={styles.standingsSection}>
              <SectionHeader
                title="All Rankings"
                subtitle="Every explorer in your city, by XP · Tap row to view profile"
                badge={players.length}
              />

              {players.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconRing}>
                    <Ionicons
                      name="trophy-outline"
                      size={28}
                      color={Colors.textTertiary}
                    />
                  </View>
                  <Text style={styles.emptyTitle}>No explorers yet</Text>
                  <Text style={styles.emptySubtitle}>
                    Be the first to complete a quest in {explorerCity} and
                    claim the top spot.
                  </Text>
                </View>
              ) : (
                <View style={styles.standingsList}>
                  {players.map((player) => (
                    <LeaderboardRow
                      key={player.id}
                      rank={player.rank}
                      name={player.name}
                      xp={player.xp}
                      city={player.city}
                      avatarEmoji={player.icon}
                      isCurrentUser={player.isCurrentUser}
                      onPress={() => handleOpenPlayerProfile(player)}
                    />
                  ))}
                </View>
              )}
            </View>

            {/* ===================================================
                E. MOTIVATION FOOTER
            =================================================== */}
            <DineQuestCard
              variant="default"
              padding="md"
              style={styles.motivationCard}
            >
              <View style={styles.motivationRow}>
                <View style={styles.motivationIconBox}>
                  <Ionicons
                    name="compass"
                    size={22}
                    color={Colors.accentPrimary}
                  />
                </View>

                <View style={styles.motivationTextCol}>
                  <Text style={styles.motivationTitle}>
                    CLIMB THE LEADERBOARD
                  </Text>
                  <Text style={styles.motivationText}>
                    Complete quests across your city to earn XP and rise in
                    the rankings.
                  </Text>
                </View>
              </View>
            </DineQuestCard>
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
  header: {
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
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    lineHeight: Typography.lineHeights.h1,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: 2,
  },
  headerSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
  },
  trophyRing: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceInteractive,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: Spacing.md,
    ...Elevation.card,
  },

  /* Loading & Error States */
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
  errorCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxl,
  },
  errorIconBox: {
    width: 60,
    height: 60,
    borderRadius: Radii.full,
    backgroundColor: Colors.accentDangerMuted,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderDanger,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  errorTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.bold,
    marginBottom: Spacing.xs,
    textAlign: "center",
  },
  errorSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
    lineHeight: Typography.lineHeights.bodySm,
    maxWidth: 280,
    marginBottom: Spacing.lg,
  },
  retryBtn: {
    minWidth: 200,
  },

  /* Your Position Card */
  myRankCard: {
    marginBottom: Spacing.xl,
  },
  yourPositionLabel: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.sm,
  },
  myRankHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  myRankBadge: {
    alignItems: "center",
    justifyContent: "center",
    paddingRight: Spacing.md,
  },
  myRankNumber: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.stat,
    lineHeight: Typography.lineHeights.stat,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.tight,
  },
  myRankDivider: {
    width: 1,
    height: 48,
    backgroundColor: Colors.borderSubtle,
    marginRight: Spacing.md,
  },
  myRankInfoCol: {
    flex: 1,
    justifyContent: "center",
  },
  myRankNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: 2,
    flexWrap: "wrap",
  },
  myRankName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.bold,
    flexShrink: 1,
  },
  youTag: {
    backgroundColor: Colors.accentPrimary,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
    borderRadius: Radii.sm,
  },
  youTagText: {
    color: Colors.textInverse,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  myRankCity: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
    marginBottom: 4,
  },
  myRankXPRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  myRankXPText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },
  unrankedHint: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    marginTop: Spacing.sm,
    textAlign: "center",
  },

  /* Top 3 Podium */
  podiumSection: {
    marginBottom: Spacing.xl,
  },
  podiumContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: Spacing.sm,
    paddingTop: Spacing.md,
  },
  podiumCard1: {
    flex: 1.1,
  },
  podiumCard2: {
    flex: 1,
  },
  podiumCard3: {
    flex: 1,
  },
  podiumSpacer: {
    flex: 1,
  },

  /* Full Leaderboard */
  standingsSection: {
    marginBottom: Spacing.xl,
  },
  standingsList: {
    gap: Spacing.xxs,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.lg,
  },
  emptyIconRing: {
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
  emptySubtitle: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
    textAlign: "center",
    maxWidth: 280,
  },

  /* Motivation Footer */
  motivationCard: {
    marginBottom: Spacing.md,
  },
  motivationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  motivationIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentPrimaryMuted,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
    alignItems: "center",
    justifyContent: "center",
  },
  motivationTextCol: {
    flex: 1,
  },
  motivationTitle: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: 2,
  },
  motivationText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
  },

  /* Segment Bar */
  segmentBar: {
    flexDirection: "row",
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    padding: 4,
    marginBottom: Spacing.xl,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  segmentTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
    borderRadius: Radii.md,
  },
  segmentTabActive: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
  },
  segmentText: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  segmentTextActive: {
    color: Colors.accentPrimary,
  },

  /* Explorer Discovery & Search */
  discoveryContainer: {
    marginBottom: Spacing.xl,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  searchInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    paddingVertical: 0,
  },
  explorerCardsList: {
    gap: Spacing.sm,
  },
  explorerCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    ...Elevation.card,
  },
  pressedCard: {
    backgroundColor: Colors.surfaceInteractiveHover,
  },
  explorerCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    flex: 1,
  },
  explorerAvatarRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  explorerAvatarEmoji: {
    fontSize: 22,
  },
  explorerMeta: {
    flex: 1,
  },
  explorerNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  explorerCardName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },
  youTagSmall: {
    backgroundColor: Colors.accentPrimary,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: Radii.sm,
  },
  youTagTextSmall: {
    color: Colors.textInverse,
    fontSize: 9,
    fontWeight: Typography.weights.black,
  },
  explorerUsername: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.semiBold,
    marginTop: 1,
  },
  explorerCityText: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    marginTop: 2,
  },
  explorerCardRight: {
    alignItems: "flex-end",
    gap: Spacing.xs,
  },
  viewProfileBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  viewProfileText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
  },
});