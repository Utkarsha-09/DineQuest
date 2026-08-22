import React, { useCallback, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function HomeScreen() {
  const router = useRouter();

  const [totalXP, setTotalXP] = useState(0);
  const [completedQuests, setCompletedQuests] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);

  useFocusEffect(
    useCallback(() => {
      const loadHomeData = async () => {
        try {
          const [xpValue, questValue, streakValue] =
            await Promise.all([
              AsyncStorage.getItem("@dinequest_total_xp"),
              AsyncStorage.getItem("@dinequest_completed_quests"),
              AsyncStorage.getItem("@dinequest_current_streak"),
            ]);

          const parsedXP = xpValue ? Number(xpValue) : 0;
          const parsedQuests = questValue ? Number(questValue) : 0;
          const parsedStreak = streakValue ? Number(streakValue) : 0;

          setTotalXP(
            Number.isFinite(parsedXP) ? parsedXP : 0
          );
          setCompletedQuests(
            Number.isFinite(parsedQuests) ? parsedQuests : 0
          );
          setCurrentStreak(
            Number.isFinite(parsedStreak) ? parsedStreak : 0
          );
        } catch (error) {
          console.error("Failed to load home data:", error);
        }
      };

      loadHomeData();
    }, [])
  );

  const experienceProgress = Math.min(
    completedQuests * 10,
    100
  );

  const adventureProgress = Math.min(
    completedQuests,
    3
  );

  const openQuest = (
    title: string,
    category: string,
    xp: string,
    distance: string,
    icon: string
  ) => {
    router.push({
      pathname: "/quest-details",
      params: {
        title,
        category,
        xp,
        distance,
        icon,
      },
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* HEADER */}

      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>GOOD MORNING 👋</Text>
          <Text style={styles.name}>Mudassir</Text>
        </View>

        <TouchableOpacity
          style={styles.notification}
          activeOpacity={0.8}
        >
          <Text style={styles.notificationIcon}>🔔</Text>
        </TouchableOpacity>
      </View>

      {/* LOCATION */}

      <TouchableOpacity
        style={styles.locationCard}
        activeOpacity={0.8}
      >
        <View style={styles.locationIcon}>
          <Text>📍</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.smallLabel}>YOUR LOCATION</Text>
          <Text style={styles.locationText}>Aurangabad</Text>
        </View>

        <Text style={styles.arrow}>›</Text>
      </TouchableOpacity>

      {/* LIVE STATS */}

      <View style={styles.liveStats}>
        <View style={styles.liveStat}>
          <Text style={styles.liveStatIcon}>⚡</Text>
          <View>
            <Text style={styles.liveStatValue}>
              {totalXP} XP
            </Text>
            <Text style={styles.liveStatLabel}>
              TOTAL XP
            </Text>
          </View>
        </View>

        <View style={styles.liveDivider} />

        <View style={styles.liveStat}>
          <Text style={styles.liveStatIcon}>🔥</Text>
          <View>
            <Text style={styles.liveStatValue}>
              {currentStreak}{" "}
              {currentStreak === 1 ? "DAY" : "DAYS"}
            </Text>
            <Text style={styles.liveStatLabel}>
              CURRENT STREAK
            </Text>
          </View>
        </View>
      </View>

      {/* TODAY'S ADVENTURE */}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>
            TODAY'S ADVENTURE
          </Text>

          <Text style={styles.sectionSubtitle}>
            Complete 3 experiences today
          </Text>
        </View>

        <Text style={styles.progressText}>
          {adventureProgress} / 3
        </Text>
      </View>

      <View style={styles.adventureCard}>
        <View style={styles.progressBarBackground}>
          <View
            style={[
              styles.progressBar,
              {
                width: `${Math.round(
                  (adventureProgress / 3) * 100
                )}%`,
              },
            ]}
          />
        </View>

        <View style={styles.challengeRow}>
          <Challenge
            icon="☕"
            title="Visit a Café"
            progress={
              completedQuests > 0 ? "1 / 1" : "0 / 1"
            }
            active={completedQuests === 0}
            completed={completedQuests > 0}
          />

          <Challenge
            icon="⚽"
            title="Play a Sport"
            progress={
              completedQuests > 1 ? "1 / 1" : "0 / 1"
            }
            active={completedQuests === 1}
            completed={completedQuests > 1}
          />

          <Challenge
            icon="🍜"
            title="Try Local Food"
            progress={
              completedQuests > 2 ? "1 / 1" : "0 / 1"
            }
            completed={completedQuests > 2}
          />
        </View>

        <View style={styles.rewardRow}>
          <View>
            <Text style={styles.rewardLabel}>
              TODAY'S REWARD
            </Text>

            <Text style={styles.rewardValue}>
              🏆 +200 XP
            </Text>
          </View>

          <Text style={styles.badgeText}>
            ✦ Adventure Badge
          </Text>
        </View>
      </View>

      {/* YOUR PROGRESS */}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>
            YOUR PROGRESS
          </Text>

          <Text style={styles.sectionSubtitle}>
            Keep exploring your city
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => router.push("/profile")}
        >
          <Text style={styles.viewAll}>VIEW ALL</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.progressCard}>
        <View style={styles.circle}>
          <Text style={styles.circleText}>
            {experienceProgress}%
          </Text>
        </View>

        <View style={styles.progressInfo}>
          <Text style={styles.purpleLabel}>
            CITY EXPLORER
          </Text>

          <Text style={styles.cityText}>
            Aurangabad
          </Text>

          <View style={styles.longProgressBackground}>
            <View
              style={[
                styles.longProgress,
                {
                  width: `${experienceProgress}%`,
                },
              ]}
            />
          </View>

          <Text style={styles.progressSmall}>
            {completedQuests}{" "}
            {completedQuests === 1
              ? "Experience"
              : "Experiences"}{" "}
            completed
          </Text>
        </View>

        <Text style={styles.arrow}>›</Text>
      </View>

      {/* NEARBY QUESTS */}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>
            NEARBY QUESTS
          </Text>

          <Text style={styles.sectionSubtitle}>
            Adventures waiting for you
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => router.push("/explore")}
        >
          <Text style={styles.viewAll}>VIEW ALL</Text>
        </TouchableOpacity>
      </View>

      <Quest
        icon="☕"
        category="CAFE"
        title="Cafe Aroma Challenge"
        distance="0.6 km away"
        xp="+150 XP"
        onPress={() =>
          openQuest(
            "Cafe Aroma Challenge",
            "Cafe",
            "150",
            "0.6 km",
            "☕"
          )
        }
      />

      <Quest
        icon="⚽"
        category="SPORTS"
        title="Football Turf Challenge"
        distance="1.2 km away"
        xp="+120 XP"
        onPress={() =>
          openQuest(
            "Football Turf Challenge",
            "Sports",
            "120",
            "1.2 km",
            "⚽"
          )
        }
      />

      <Quest
        icon="🍜"
        category="FOOD"
        title="Local Food Explorer"
        distance="1.5 km away"
        xp="+100 XP"
        onPress={() =>
          openQuest(
            "Local Food Explorer",
            "Food",
            "100",
            "1.5 km",
            "🍜"
          )
        }
      />

      {/* FRIENDS ACTIVITY */}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>
            FRIENDS ACTIVITY
          </Text>

          <Text style={styles.sectionSubtitle}>
            See what your friends are doing
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => router.push("/community")}
        >
          <Text style={styles.viewAll}>VIEW ALL</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.friendsCard}>
        <Friend
          initial="A"
          name="Aman"
          action="unlocked Coffee Hunter badge"
          time="Just now"
        />

        <Friend
          initial="S"
          name="Shruti"
          action="completed a Trail Adventure"
          time="1h ago"
        />

        <Friend
          initial="U"
          name="Utkarsh"
          action="earned +150 XP"
          time="2h ago"
        />
      </View>

      {/* FOOTER */}

      <View style={styles.footer}>
        <Text style={styles.quote}>
          "Life is the biggest quest ever created."
        </Text>

        <Text style={styles.footerText}>
          Go out. Explore it. ✦
        </Text>
      </View>
    </ScrollView>
  );
}

/* ---------------- COMPONENTS ---------------- */

function Challenge({
  icon,
  title,
  progress,
  active,
  completed,
}: {
  icon: string;
  title: string;
  progress: string;
  active?: boolean;
  completed?: boolean;
}) {
  return (
    <View style={styles.challenge}>
      <View
        style={[
          styles.challengeIcon,
          active && styles.challengeActive,
          completed && styles.challengeCompleted,
        ]}
      >
        <Text style={styles.challengeEmoji}>{icon}</Text>
      </View>

      <Text style={styles.challengeTitle}>{title}</Text>

      <Text
        style={[
          styles.challengeProgress,
          completed && styles.completedText,
        ]}
      >
        {progress}
      </Text>
    </View>
  );
}

function Quest({
  icon,
  category,
  title,
  distance,
  xp,
  onPress,
}: {
  icon: string;
  category: string;
  title: string;
  distance: string;
  xp: string;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity style={styles.questCard} activeOpacity={0.82} onPress={onPress}>
      <View style={styles.questIcon}>
        <Text style={styles.questEmoji}>{icon}</Text>
      </View>

      <View style={styles.questInfo}>
        <Text style={styles.questCategory}>{category}</Text>
        <Text style={styles.questTitle}>{title}</Text>
        <Text style={styles.questDistance}>{distance}</Text>
      </View>

      <View style={styles.questRight}>
        <Text style={styles.questXP}>{xp}</Text>
        <Text style={styles.arrow}>›</Text>
      </View>
    </TouchableOpacity>
  );
}

function Friend({
  initial,
  name,
  action,
  time,
}: {
  initial: string;
  name: string;
  action: string;
  time: string;
}) {
  return (
    <View style={styles.friend}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initial}</Text>
      </View>

      <View style={styles.friendInfo}>
        <Text style={styles.friendText}>
          <Text style={styles.friendName}>{name}</Text> {action}
        </Text>

        <Text style={styles.friendTime}>{time}</Text>
      </View>

      <Text style={styles.friendStar}>✦</Text>
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#08020F",
  },

  content: {
    padding: 18,
    paddingBottom: 40,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  greeting: {
    color: "#A98BCF",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },

  name: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "900",
    marginTop: 2,
  },

  notification: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#160C25",
    borderWidth: 1,
    borderColor: "#5D2A91",
    alignItems: "center",
    justifyContent: "center",
  },

  notificationIcon: {
    fontSize: 18,
  },

  locationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#130821",
    borderWidth: 1,
    borderColor: "#4B2275",
    borderRadius: 14,
    padding: 13,
    marginBottom: 25,
  },

  locationIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#24113A",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },

  smallLabel: {
    color: "#9678B8",
    fontSize: 8,
    fontWeight: "800",
  },

  locationText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 2,
  },

  arrow: {
    color: "#B66CFF",
    fontSize: 25,
  },

  liveStats: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#11061D",
    borderWidth: 1,
    borderColor: "#4B2275",
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginBottom: 25,
  },

  liveStat: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  liveStatIcon: {
    fontSize: 18,
    marginRight: 8,
  },

  liveStatValue: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },

  liveStatLabel: {
    color: "#806B99",
    fontSize: 7,
    fontWeight: "800",
    marginTop: 2,
  },

  liveDivider: {
    width: 1,
    height: 32,
    backgroundColor: "#352044",
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 10,
    marginTop: 4,
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  sectionSubtitle: {
    color: "#806B99",
    fontSize: 9,
    marginTop: 2,
  },

  progressText: {
    color: "#FFB000",
    fontSize: 11,
    fontWeight: "900",
  },

  viewAll: {
    color: "#B66CFF",
    fontSize: 8,
    fontWeight: "900",
  },

  adventureCard: {
    backgroundColor: "#11061D",
    borderWidth: 1,
    borderColor: "#4B2275",
    borderRadius: 16,
    padding: 14,
    marginBottom: 25,
  },

  progressBarBackground: {
    height: 3,
    backgroundColor: "#32164E",
    borderRadius: 3,
    marginBottom: 18,
  },

  progressBar: {
    width: "35%",
    height: 3,
    backgroundColor: "#A83CFF",
    borderRadius: 3,
  },

  challengeRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },

  challenge: {
    width: "30%",
    alignItems: "center",
  },

  challengeIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: "#21122F",
    borderWidth: 1,
    borderColor: "#55316D",
    alignItems: "center",
    justifyContent: "center",
  },

  challengeActive: {
    borderColor: "#FFAA00",
  },

  challengeCompleted: {
    borderColor: "#24D38A",
  },

  challengeEmoji: {
    fontSize: 19,
  },

  challengeTitle: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 7,
  },

  challengeProgress: {
    color: "#88759C",
    fontSize: 8,
    marginTop: 3,
  },

  completedText: {
    color: "#24D38A",
  },

  rewardRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#2D173E",
    marginTop: 16,
    paddingTop: 13,
  },

  rewardLabel: {
    color: "#806B99",
    fontSize: 7,
    fontWeight: "800",
  },

  rewardValue: {
    color: "#FFAE00",
    fontSize: 13,
    fontWeight: "900",
    marginTop: 2,
  },

  badgeText: {
    color: "#B66CFF",
    fontSize: 8,
    fontWeight: "800",
  },

  progressCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#11061D",
    borderWidth: 1,
    borderColor: "#4B2275",
    borderRadius: 16,
    padding: 14,
    marginBottom: 25,
  },

  circle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 4,
    borderColor: "#A83CFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },

  circleText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
  },

  progressInfo: {
    flex: 1,
  },

  purpleLabel: {
    color: "#A83CFF",
    fontSize: 8,
    fontWeight: "900",
  },

  cityText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
    marginTop: 2,
  },

  longProgressBackground: {
    height: 5,
    backgroundColor: "#28143B",
    borderRadius: 5,
    marginTop: 9,
  },

  longProgress: {
    width: "72%",
    height: 5,
    backgroundColor: "#A83CFF",
    borderRadius: 5,
  },

  progressSmall: {
    color: "#796889",
    fontSize: 7,
    marginTop: 4,
  },

  questCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#11061D",
    borderWidth: 1,
    borderColor: "#3B1B58",
    borderRadius: 14,
    padding: 12,
    marginBottom: 9,
  },

  questIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#241133",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },

  questEmoji: {
    fontSize: 19,
  },

  questInfo: {
    flex: 1,
  },

  questCategory: {
    color: "#A83CFF",
    fontSize: 7,
    fontWeight: "900",
  },

  questTitle: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
    marginTop: 2,
  },

  questDistance: {
    color: "#796889",
    fontSize: 8,
    marginTop: 3,
  },

  questRight: {
    alignItems: "flex-end",
  },

  questXP: {
    color: "#FFAE00",
    fontSize: 10,
    fontWeight: "900",
    marginBottom: 3,
  },

  friendsCard: {
    backgroundColor: "#11061D",
    borderWidth: 1,
    borderColor: "#3B1B58",
    borderRadius: 14,
    paddingHorizontal: 12,
    marginBottom: 25,
  },

  friend: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#251231",
  },

  avatar: {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: "#5D2A91",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  avatarText: {
    color: "#FFFFFF",
    fontWeight: "900",
  },

  friendInfo: {
    flex: 1,
  },

  friendText: {
    color: "#A997B6",
    fontSize: 9,
  },

  friendName: {
    color: "#FFFFFF",
    fontWeight: "900",
  },

  friendTime: {
    color: "#675672",
    fontSize: 7,
    marginTop: 3,
  },

  friendStar: {
    color: "#FFAE00",
    fontSize: 13,
  },

  footer: {
    alignItems: "center",
    backgroundColor: "#10051A",
    borderWidth: 1,
    borderColor: "#32174A",
    borderRadius: 14,
    paddingVertical: 18,
    marginTop: 5,
  },

  quote: {
    color: "#B9A9C4",
    fontSize: 9,
    fontStyle: "italic",
  },

  footerText: {
    color: "#8A6AA0",
    fontSize: 7,
    marginTop: 5,
  },
});