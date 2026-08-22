import React, {
  useCallback,
  useState,
} from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";

const XP_STORAGE_KEY = "@dinequest_total_xp";

type Player = {
  id: string;
  name: string;
  xp: number;
  icon: string;
  isCurrentUser?: boolean;
};

const DEMO_PLAYERS: Player[] = [
  {
    id: "1",
    name: "Ayaan",
    xp: 2450,
    icon: "🧑",
  },
  {
    id: "2",
    name: "Rahul",
    xp: 2120,
    icon: "👨",
  },
  {
    id: "3",
    name: "Sara",
    xp: 1890,
    icon: "👩",
  },
  {
    id: "4",
    name: "Arman",
    xp: 850,
    icon: "🧑‍💻",
  },
  {
    id: "5",
    name: "Zoya",
    xp: 620,
    icon: "👩‍🎨",
  },
];

export default function CommunityScreen() {
  const [myXP, setMyXP] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadXP = useCallback(async () => {
    try {
      setLoading(true);

      const savedXP =
        await AsyncStorage.getItem(
          XP_STORAGE_KEY
        );

      setMyXP(
        savedXP ? Number(savedXP) : 0
      );
    } catch (error) {
      console.error(
        "Failed to load leaderboard XP:",
        error
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadXP();
    }, [loadXP])
  );

  const players: Player[] = [
    ...DEMO_PLAYERS,
    {
      id: "me",
      name: "Mudassir",
      xp: myXP,
      icon: "👤",
      isCurrentUser: true,
    },
  ];

  const sortedPlayers = [...players].sort(
    (a, b) => b.xp - a.xp
  );

  const myRank =
    sortedPlayers.findIndex(
      (player) => player.id === "me"
    ) + 1;

  const topThree =
    sortedPlayers.slice(0, 3);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={
        styles.contentContainer
      }
      showsVerticalScrollIndicator={false}
    >
      {/* HEADER */}

      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            LEADERBOARD
          </Text>

          <Text style={styles.subtitle}>
            Compete with fellow explorers
          </Text>
        </View>

        <View style={styles.trophyCircle}>
          <Text style={styles.trophy}>
            🏆
          </Text>
        </View>
      </View>

      {loading ? (
        <View
          style={styles.loadingContainer}
        >
          <ActivityIndicator
            size="large"
            color="#A83CFF"
          />
        </View>
      ) : (
        <>
          {/* MY RANK */}

          <View style={styles.myRankCard}>
            <View style={styles.myRankLeft}>
              <Text style={styles.myRankLabel}>
                YOUR RANK
              </Text>

              <Text style={styles.myRankNumber}>
                #{myRank}
              </Text>
            </View>

            <View style={styles.myRankCenter}>
              <View style={styles.myAvatar}>
                <Text style={styles.myAvatarText}>
                  👤
                </Text>
              </View>

              <View>
                <Text style={styles.myName}>
                  Mudassir
                </Text>

                <Text style={styles.myXP}>
                  {myXP} XP
                </Text>
              </View>
            </View>

            <View style={styles.rankBadge}>
              <Text style={styles.rankBadgeText}>
                {myRank <= 3
                  ? "TOP 3"
                  : "RANKED"}
              </Text>
            </View>
          </View>

          {/* TOP 3 */}

          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                TOP EXPLORERS
              </Text>

              <Text style={styles.sectionSubtitle}>
                The city's highest XP earners
              </Text>
            </View>
          </View>

          <View style={styles.podium}>
            {/* SECOND */}

            {topThree[1] && (
              <View
                style={[
                  styles.podiumPlayer,
                  styles.secondPlace,
                ]}
              >
                <View style={styles.podiumAvatar}>
                  <Text style={styles.podiumEmoji}>
                    {topThree[1].icon}
                  </Text>
                </View>

                <Text
                  style={styles.podiumRank}
                >
                  🥈
                </Text>

                <Text
                  style={styles.podiumName}
                  numberOfLines={1}
                >
                  {topThree[1].name}
                </Text>

                <Text style={styles.podiumXP}>
                  {topThree[1].xp} XP
                </Text>
              </View>
            )}

            {/* FIRST */}

            {topThree[0] && (
              <View
                style={[
                  styles.podiumPlayer,
                  styles.firstPlace,
                ]}
              >
                <Text style={styles.crown}>
                  👑
                </Text>

                <View
                  style={styles.firstAvatar}
                >
                  <Text
                    style={styles.firstEmoji}
                  >
                    {topThree[0].icon}
                  </Text>
                </View>

                <Text
                  style={styles.podiumRank}
                >
                  🥇
                </Text>

                <Text
                  style={styles.firstName}
                  numberOfLines={1}
                >
                  {topThree[0].name}
                </Text>

                <Text style={styles.firstXP}>
                  {topThree[0].xp} XP
                </Text>
              </View>
            )}

            {/* THIRD */}

            {topThree[2] && (
              <View
                style={[
                  styles.podiumPlayer,
                  styles.thirdPlace,
                ]}
              >
                <View
                  style={styles.podiumAvatar}
                >
                  <Text
                    style={styles.podiumEmoji}
                  >
                    {topThree[2].icon}
                  </Text>
                </View>

                <Text
                  style={styles.podiumRank}
                >
                  🥉
                </Text>

                <Text
                  style={styles.podiumName}
                  numberOfLines={1}
                >
                  {topThree[2].name}
                </Text>

                <Text style={styles.podiumXP}>
                  {topThree[2].xp} XP
                </Text>
              </View>
            )}
          </View>

          {/* RANKING LIST */}

          <View style={styles.rankingCard}>
            <View style={styles.rankingHeader}>
              <Text style={styles.rankingTitle}>
                ALL EXPLORERS
              </Text>

              <Text style={styles.rankingCount}>
                {sortedPlayers.length} players
              </Text>
            </View>

            {sortedPlayers.map(
              (player, index) => {
                const rank = index + 1;

                return (
                  <View
                    key={player.id}
                    style={[
                      styles.playerRow,
                      player.isCurrentUser &&
                        styles.currentUserRow,
                    ]}
                  >
                    {/* RANK */}

                    <View
                      style={styles.rankColumn}
                    >
                      <Text
                        style={[
                          styles.rankNumber,
                          player.isCurrentUser &&
                            styles.currentUserRank,
                        ]}
                      >
                        {rank}
                      </Text>
                    </View>

                    {/* AVATAR */}

                    <View
                      style={[
                        styles.playerAvatar,
                        player.isCurrentUser &&
                          styles.currentUserAvatar,
                      ]}
                    >
                      <Text
                        style={styles.playerEmoji}
                      >
                        {player.icon}
                      </Text>
                    </View>

                    {/* NAME */}

                    <View
                      style={styles.playerInfo}
                    >
                      <Text
                        style={[
                          styles.playerName,
                          player.isCurrentUser &&
                            styles.currentUserName,
                        ]}
                      >
                        {player.name}
                        {player.isCurrentUser
                          ? "  (YOU)"
                          : ""}
                      </Text>

                      <Text
                        style={styles.playerLevel}
                      >
                        Level{" "}
                        {Math.floor(
                          player.xp / 500
                        ) + 1}
                      </Text>
                    </View>

                    {/* XP */}

                    <Text
                      style={[
                        styles.playerXP,
                        player.isCurrentUser &&
                          styles.currentUserXP,
                      ]}
                    >
                      {player.xp} XP
                    </Text>
                  </View>
                );
              }
            )}
          </View>

          {/* FOOTER */}

          <View style={styles.footerCard}>
            <Text style={styles.footerIcon}>
              ⚡
            </Text>

            <View style={styles.footerInfo}>
              <Text style={styles.footerTitle}>
                Keep exploring!
              </Text>

              <Text style={styles.footerText}>
                Complete more quests to climb
                the leaderboard.
              </Text>
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#08020F",
  },

  contentContainer: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 120,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  subtitle: {
    color: "#9787A5",
    fontSize: 12,
    marginTop: 5,
  },

  trophyCircle: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: "#160923",
    borderWidth: 1.5,
    borderColor: "#7432A5",
    alignItems: "center",
    justifyContent: "center",
  },

  trophy: {
    fontSize: 25,
  },

  loadingContainer: {
    height: 400,
    alignItems: "center",
    justifyContent: "center",
  },

  myRankCard: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#160923",
    borderWidth: 1.5,
    borderColor: "#7B32B0",
    flexDirection: "row",
    alignItems: "center",
  },

  myRankLeft: {
    alignItems: "center",
    width: 55,
  },

  myRankLabel: {
    color: "#9787A5",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  myRankNumber: {
    color: "#C179FF",
    fontSize: 23,
    fontWeight: "900",
    marginTop: 2,
  },

  myRankCenter: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
  },

  myAvatar: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  myAvatarText: {
    fontSize: 22,
  },

  myName: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },

  myXP: {
    color: "#FFB52B",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 3,
  },

  rankBadge: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: "#29103D",
  },

  rankBadgeText: {
    color: "#C179FF",
    fontSize: 8,
    fontWeight: "900",
  },

  sectionHeader: {
    marginTop: 25,
    marginBottom: 12,
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  sectionSubtitle: {
    color: "#756580",
    fontSize: 11,
    marginTop: 4,
  },

  podium: {
    height: 235,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 8,
  },

  podiumPlayer: {
    width: "30%",
    alignItems: "center",
    paddingTop: 12,
    borderRadius: 18,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
  },

  firstPlace: {
    height: 210,
    borderColor: "#8B2CFF",
    backgroundColor: "#1B0C2B",
  },

  secondPlace: {
    height: 175,
  },

  thirdPlace: {
    height: 160,
  },

  crown: {
    position: "absolute",
    top: -19,
    fontSize: 25,
  },

  podiumAvatar: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
  },

  firstAvatar: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "#351052",
    borderWidth: 2,
    borderColor: "#A83CFF",
    alignItems: "center",
    justifyContent: "center",
  },

  podiumEmoji: {
    fontSize: 25,
  },

  firstEmoji: {
    fontSize: 30,
  },

  podiumRank: {
    fontSize: 18,
    marginTop: 5,
  },

  podiumName: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
    marginTop: 2,
    maxWidth: 80,
  },

  firstName: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    marginTop: 2,
  },

  podiumXP: {
    color: "#FFB52B",
    fontSize: 10,
    fontWeight: "900",
    marginTop: 3,
  },

  firstXP: {
    color: "#FFB52B",
    fontSize: 12,
    fontWeight: "900",
    marginTop: 3,
  },

  rankingCard: {
    marginTop: 15,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
  },

  rankingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },

  rankingTitle: {
    color: "#C179FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },

  rankingCount: {
    color: "#756580",
    fontSize: 10,
  },

  playerRow: {
    minHeight: 65,
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#2A1738",
  },

  currentUserRow: {
    marginHorizontal: -6,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: "#1B0C2B",
    borderTopColor: "#63328A",
  },

  rankColumn: {
    width: 28,
    alignItems: "center",
  },

  rankNumber: {
    color: "#8F7DA0",
    fontSize: 13,
    fontWeight: "900",
  },

  currentUserRank: {
    color: "#C179FF",
  },

  playerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 4,
  },

  currentUserAvatar: {
    borderWidth: 1,
    borderColor: "#A83CFF",
  },

  playerEmoji: {
    fontSize: 20,
  },

  playerInfo: {
    flex: 1,
    marginLeft: 10,
  },

  playerName: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },

  currentUserName: {
    color: "#C179FF",
  },

  playerLevel: {
    color: "#756580",
    fontSize: 9,
    marginTop: 3,
  },

  playerXP: {
    color: "#FFB52B",
    fontSize: 11,
    fontWeight: "900",
  },

  currentUserXP: {
    color: "#FFB52B",
    fontSize: 12,
  },

  footerCard: {
    marginTop: 14,
    padding: 16,
    borderRadius: 18,
    backgroundColor: "#160923",
    borderWidth: 1,
    borderColor: "#4E2769",
    flexDirection: "row",
    alignItems: "center",
  },

  footerIcon: {
    fontSize: 25,
    marginRight: 12,
  },

  footerInfo: {
    flex: 1,
  },

  footerTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },

  footerText: {
    color: "#8F7DA0",
    fontSize: 10,
    marginTop: 3,
  },
});