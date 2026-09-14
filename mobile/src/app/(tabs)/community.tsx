import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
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
  LeaderboardRow,
  PlayerCard,
  SectionHeader,
} from "../../components/dinequest";

type Player = {
  id: string;
  name: string;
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
  const { user } = useUser();
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const loadLeaderboardData = useCallback(async (isPullToRefresh = false) => {
    try {
      if (isPullToRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(false);

      const result = await fetchLeaderboard(user?.city);

      if (result && Array.isArray(result.leaderboard)) {
        const mappedPlayers: Player[] = result.leaderboard.map(
          (item, index) => {
            const isCurrent = Boolean(
              user?.name &&
                item.name.trim().toLowerCase() ===
                  user.name.trim().toLowerCase()
            );

            return {
              id: `player-${index}-${item.name}`,
              name: item.name,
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
  }, [user?.name, user?.city]);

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
  const explorerCity = user?.city || "Global Division";

  const topThree = players.slice(0, 3);
  const remainingPlayers = players.slice(3);

  return (
    <SafeAreaView style={styles.safeArea}>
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
            A. TOP COMMUNITY / LEADERBOARD HEADER
        =================================================== */}
        <View style={styles.header}>
          <View style={styles.headerTitleCol}>
            <View style={styles.headerPillRow}>
              <View style={styles.pulseDot} />
              <Text style={styles.headerPillText}>
                {user?.city
                  ? `${user.city.toUpperCase()} DIVISION`
                  : "GLOBAL DIVISION"}
              </Text>
            </View>
            <Text style={styles.headerTitle}>City Leaderboard</Text>
            <Text style={styles.headerSubtitle}>
              Real-time competitive standings of verified explorers
            </Text>
          </View>

          <View style={styles.trophyRing}>
            <Ionicons name="trophy" size={22} color={Colors.accentReward} />
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.accentPrimary} />
            <Text style={styles.loadingText}>
              CONNECTING TO LEADERBOARD SENSORS...
            </Text>
          </View>
        ) : error ? (
          /* ===================================================
              ERROR RECOVERY STATE
          =================================================== */
          <DineQuestCard variant="default" padding="lg" style={styles.errorCard}>
            <View style={styles.errorIconBox}>
              <Ionicons
                name="cloud-offline-outline"
                size={32}
                color={Colors.accentDanger}
              />
            </View>
            <Text style={styles.errorTitle}>TELEMETRY LINK OFFLINE</Text>
            <Text style={styles.errorSubtitle}>
              Unable to reach the live city leaderboard. Please check your
              network connection and retry.
            </Text>
            <DineQuestButton
              label="RETRY CONNECTION"
              variant="secondary"
              size="md"
              icon="refresh"
              onPress={() => loadLeaderboardData()}
              style={styles.retryBtn}
            />
          </DineQuestCard>
        ) : (
          <>
            {/* ===================================================
                B. YOUR CURRENT STANDING CARD
            =================================================== */}
            <DineQuestCard
              variant="accent"
              padding="lg"
              style={styles.myRankCard}
            >
              <View style={styles.myRankHeaderRow}>
                <View style={styles.myRankBadge}>
                  <Text style={styles.myRankBadgeLabel}>YOUR RANK</Text>
                  <Text style={styles.myRankBadgeNumber}>
                    {myRank ? `#${myRank}` : "UNRANKED"}
                  </Text>
                </View>

                <View style={styles.myRankDivider} />

                <View style={styles.myRankInfoCol}>
                  <View style={styles.myRankIdentityRow}>
                    <Text style={styles.myRankName} numberOfLines={1}>
                      {explorerName}
                    </Text>
                    <View style={styles.youIndicator}>
                      <Text style={styles.youIndicatorText}>YOU</Text>
                    </View>
                  </View>

                  <Text style={styles.myRankSector}>
                    SECTOR: {explorerCity.toUpperCase()}
                  </Text>

                  <View style={styles.myRankXPBadge}>
                    <Ionicons
                      name="flash"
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
                  Complete a quest to register your standing on the city leaderboard.
                </Text>
              )}
            </DineQuestCard>

            {/* ===================================================
                C. TOP 3 PODIUM (Real Players Only)
            =================================================== */}
            {topThree.length > 0 ? (
              <View style={styles.podiumSection}>
                <SectionHeader
                  title="Sector Vanguard"
                  subtitle="Top 3 ranked city explorers"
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
                      style={styles.podiumCard3}
                    />
                  ) : (
                    <View style={styles.podiumSpacer} />
                  )}
                </View>
              </View>
            ) : null}

            {/* ===================================================
                D. COMPLETE STANDINGS LIST (LeaderboardRow)
            =================================================== */}
            <View style={styles.standingsSection}>
              <SectionHeader
                title="Active Standings"
                subtitle="All verified explorers ranked by accumulated XP"
                badge={players.length}
              />

              {players.length === 0 ? (
                <DineQuestCard
                  variant="default"
                  padding="lg"
                  style={styles.emptyCard}
                >
                  <View style={styles.emptyIconRing}>
                    <Ionicons
                      name="trophy-outline"
                      size={32}
                      color={Colors.textTertiary}
                    />
                  </View>
                  <Text style={styles.emptyTitle}>NO EXPLORERS RANKED</Text>
                  <Text style={styles.emptySubtitle}>
                    Be the first explorer to complete a mission in this sector
                    and claim the #1 rank.
                  </Text>
                </DineQuestCard>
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
                    />
                  ))}
                </View>
              )}
            </View>

            {/* ===================================================
                E. COMPETITIVE MOTIVATION FOOTER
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
                    New missions refresh continuously across city sectors.
                    Complete high-difficulty quests to harvest bonus XP.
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

  /* ---------------------------------------------------
     TOP HEADER
  --------------------------------------------------- */
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: Spacing.lg,
  },
  headerTitleCol: {
    flex: 1,
  },
  headerPillRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.xxs,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentPrimary,
  },
  headerPillText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    lineHeight: Typography.lineHeights.h1,
    fontWeight: Typography.weights.black,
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

  /* ---------------------------------------------------
     LOADING & ERROR STATES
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
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: Spacing.xs,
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

  /* ---------------------------------------------------
     YOUR RANK CARD
  --------------------------------------------------- */
  myRankCard: {
    marginBottom: Spacing.lg,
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
  myRankBadgeLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: 2,
  },
  myRankBadgeNumber: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.stat,
    lineHeight: Typography.lineHeights.stat,
    fontWeight: Typography.weights.black,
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
  myRankIdentityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: 2,
  },
  myRankName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.black,
    flexShrink: 1,
  },
  youIndicator: {
    backgroundColor: Colors.accentPrimary,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
    borderRadius: Radii.sm,
  },
  youIndicatorText: {
    color: Colors.textInverse,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
  },
  myRankSector: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.semiBold,
    marginBottom: 4,
  },
  myRankXPBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  myRankXPText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
  },
  unrankedHint: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    marginTop: Spacing.sm,
    textAlign: "center",
  },

  /* ---------------------------------------------------
     TOP 3 PODIUM
  --------------------------------------------------- */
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

  /* ---------------------------------------------------
     STANDINGS LIST
  --------------------------------------------------- */
  standingsSection: {
    marginBottom: Spacing.xl,
  },
  standingsList: {
    gap: Spacing.xxs,
  },
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl,
  },
  emptyIconRing: {
    width: 52,
    height: 52,
    borderRadius: Radii.full,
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
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: 4,
  },
  emptySubtitle: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
    textAlign: "center",
    maxWidth: 280,
  },

  /* ---------------------------------------------------
     COMPETITIVE MOTIVATION CARD
  --------------------------------------------------- */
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
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: 2,
  },
  motivationText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
  },
});