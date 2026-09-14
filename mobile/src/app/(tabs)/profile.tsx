import React, {
  useCallback,
  useState,
} from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";

const XP_STORAGE_KEY =
  "@dinequest_total_xp";

const QUESTS_STORAGE_KEY =
  "@dinequest_completed_quests";

const HISTORY_STORAGE_KEY =
  "@dinequest_quest_history";

const CURRENT_STREAK_KEY =
  "@dinequest_current_streak";

const BEST_STREAK_KEY =
  "@dinequest_best_streak";

type QuestHistoryItem = {
  id: string;
  title: string;
  category: string;
  xp: number;
  icon: string;
  completedAt: string;
};

type Achievement = {
  id: string;
  icon: string;
  title: string;
  description: string;
  unlocked: boolean;
};

export default function ProfileScreen() {
  const router = useRouter();

  const [totalXP, setTotalXP] =
    useState(0);

  const [completedQuests, setCompletedQuests] =
    useState(0);

  const [history, setHistory] =
    useState<QuestHistoryItem[]>([]);

  const [currentStreak, setCurrentStreak] =
    useState(0);

  const [bestStreak, setBestStreak] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const loadProfileData =
    useCallback(async () => {
      try {
        setLoading(true);

        const savedXP =
          await AsyncStorage.getItem(
            XP_STORAGE_KEY
          );

        const savedQuestCount =
          await AsyncStorage.getItem(
            QUESTS_STORAGE_KEY
          );

        const savedHistory =
          await AsyncStorage.getItem(
            HISTORY_STORAGE_KEY
          );

        const savedCurrentStreak =
          await AsyncStorage.getItem(
            CURRENT_STREAK_KEY
          );

        const savedBestStreak =
          await AsyncStorage.getItem(
            BEST_STREAK_KEY
          );

        setTotalXP(
          savedXP
            ? Number(savedXP)
            : 0
        );

        setCompletedQuests(
          savedQuestCount
            ? Number(savedQuestCount)
            : 0
        );

        setCurrentStreak(
          savedCurrentStreak
            ? Number(
                savedCurrentStreak
              )
            : 0
        );

        setBestStreak(
          savedBestStreak
            ? Number(
                savedBestStreak
              )
            : 0
        );

        if (savedHistory) {
          try {
            setHistory(
              JSON.parse(
                savedHistory
              )
            );
          } catch {
            setHistory([]);
          }
        } else {
          setHistory([]);
        }
      } catch (error) {
        console.error(
          "Failed to load profile data:",
          error
        );
      } finally {
        setLoading(false);
      }
    }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfileData();
    }, [loadProfileData])
  );

  const level =
    Math.floor(totalXP / 500) + 1;

  const xpInCurrentLevel =
    totalXP % 500;

  const xpToNextLevel =
    500 - xpInCurrentLevel;

  const progress =
    xpInCurrentLevel / 500;

  /*
   * =========================
   * ACHIEVEMENTS
   * =========================
   */

  const achievements: Achievement[] = [
    {
      id: "first_quest",
      icon: "🥇",
      title: "First Quest",
      description:
        "Complete your first quest",
      unlocked:
        completedQuests >= 1,
    },

    {
      id: "xp_hunter",
      icon: "⚡",
      title: "XP Hunter",
      description:
        "Earn 500 XP",
      unlocked:
        totalXP >= 500,
    },

    {
      id: "explorer",
      icon: "🗺️",
      title: "Explorer",
      description:
        "Complete 3 quests",
      unlocked:
        completedQuests >= 3,
    },

    {
      id: "quest_master",
      icon: "🔥",
      title: "Quest Master",
      description:
        "Complete 5 quests",
      unlocked:
        completedQuests >= 5,
    },

    {
      id: "elite_explorer",
      icon: "👑",
      title: "Elite Explorer",
      description:
        "Earn 1,000 XP",
      unlocked:
        totalXP >= 1000,
    },
  ];

  const unlockedAchievements =
    achievements.filter(
      (achievement) =>
        achievement.unlocked
    ).length;

  const recentHistory =
    history.slice(0, 5);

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
            MY PROFILE
          </Text>

          <Text style={styles.subtitle}>
            Your DineQuest journey
          </Text>
        </View>

        <TouchableOpacity
          style={styles.profileIcon}
          activeOpacity={0.8}
          onPress={() => router.push("/settings")}
          accessibilityRole="button"
          accessibilityLabel="Open settings"
        >
          <Text
            style={styles.profileIconText}
          >
            ⚙
          </Text>
        </TouchableOpacity>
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
          {/* LEVEL CARD */}

          <View style={styles.levelCard}>
            <View style={styles.levelTop}>
              <View>
                <Text
                  style={styles.levelLabel}
                >
                  CURRENT LEVEL
                </Text>

                <Text
                  style={styles.levelNumber}
                >
                  LEVEL {level}
                </Text>
              </View>

              <View style={styles.xpBadge}>
                <Text
                  style={styles.xpBadgeText}
                >
                  {totalXP} XP
                </Text>
              </View>
            </View>

            <View
              style={styles.progressHeader}
            >
              <Text
                style={styles.progressText}
              >
                {xpInCurrentLevel} / 500 XP
              </Text>

              <Text
                style={styles.progressText}
              >
                {xpToNextLevel} XP to next
                level
              </Text>
            </View>

            <View
              style={
                styles.progressBackground
              }
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${progress * 100}%`,
                  },
                ]}
              />
            </View>
          </View>

          {/* STATS */}

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>
                ⚡
              </Text>

              <Text
                style={styles.statValue}
              >
                {totalXP}
              </Text>

              <Text
                style={styles.statLabel}
              >
                TOTAL XP
              </Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statIcon}>
                🏆
              </Text>

              <Text
                style={styles.statValue}
              >
                {completedQuests}
              </Text>

              <Text
                style={styles.statLabel}
              >
                QUESTS DONE
              </Text>
            </View>
          </View>

          {/* STREAK */}

          <View style={styles.streakRow}>
            <View
              style={styles.streakCard}
            >
              <View
                style={styles.streakIcon}
              >
                <Text
                  style={styles.streakEmoji}
                >
                  🔥
                </Text>
              </View>

              <Text
                style={styles.streakValue}
              >
                {currentStreak}
              </Text>

              <Text
                style={styles.streakLabel}
              >
                CURRENT STREAK
              </Text>

              <Text
                style={styles.streakDays}
              >
                {currentStreak === 1
                  ? "DAY"
                  : "DAYS"}
              </Text>
            </View>

            <View
              style={styles.streakCard}
            >
              <View
                style={styles.bestStreakIcon}
              >
                <Text
                  style={styles.streakEmoji}
                >
                  🏆
                </Text>
              </View>

              <Text
                style={styles.streakValue}
              >
                {bestStreak}
              </Text>

              <Text
                style={styles.streakLabel}
              >
                BEST STREAK
              </Text>

              <Text
                style={styles.streakDays}
              >
                {bestStreak === 1
                  ? "DAY"
                  : "DAYS"}
              </Text>
            </View>
          </View>

          {/* ACHIEVEMENTS */}

          <View
            style={
              styles.achievementsCard
            }
          >
            <View
              style={
                styles.achievementsHeader
              }
            >
              <View>
                <Text
                  style={styles.sectionLabel}
                >
                  ACHIEVEMENTS
                </Text>

                <Text
                  style={
                    styles.achievementsSubtitle
                  }
                >
                  Unlock badges by exploring
                </Text>
              </View>

              <Text
                style={
                  styles.achievementCount
                }
              >
                {unlockedAchievements}/
                {achievements.length}
              </Text>
            </View>

            {achievements.map(
              (achievement) => (
                <View
                  key={achievement.id}
                  style={[
                    styles.achievementItem,
                    achievement.unlocked &&
                      styles.achievementUnlocked,
                  ]}
                >
                  <View
                    style={[
                      styles.achievementIcon,
                      !achievement.unlocked &&
                        styles.achievementLockedIcon,
                    ]}
                  >
                    <Text
                      style={[
                        styles.achievementEmoji,
                        !achievement.unlocked &&
                          styles.lockedEmoji,
                      ]}
                    >
                      {achievement.icon}
                    </Text>
                  </View>

                  <View
                    style={
                      styles.achievementInfo
                    }
                  >
                    <Text
                      style={
                        styles.achievementTitle
                      }
                    >
                      {achievement.title}
                    </Text>

                    <Text
                      style={
                        styles.achievementDescription
                      }
                    >
                      {achievement.description}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      achievement.unlocked &&
                        styles.statusBadgeUnlocked,
                    ]}
                  >
                    <Text
                      style={
                        styles.statusText
                      }
                    >
                      {achievement.unlocked
                        ? "✓"
                        : "🔒"}
                    </Text>
                  </View>
                </View>
              )
            )}
          </View>

          {/* QUEST HISTORY */}

          <View
            style={styles.historyCard}
          >
            <View
              style={styles.historyHeader}
            >
              <View>
                <Text
                  style={styles.sectionLabel}
                >
                  QUEST HISTORY
                </Text>

                <Text
                  style={
                    styles.historySubtitle
                  }
                >
                  Your completed adventures
                </Text>
              </View>

              <Text
                style={styles.historyCount}
              >
                {history.length}
              </Text>
            </View>

            {recentHistory.length === 0 ? (
              <View
                style={styles.emptyHistory}
              >
                <Text
                  style={styles.emptyIcon}
                >
                  🗺️
                </Text>

                <Text
                  style={styles.emptyTitle}
                >
                  No quests yet
                </Text>

                <Text
                  style={styles.emptyText}
                >
                  Complete your first quest
                  to see it here.
                </Text>
              </View>
            ) : (
              recentHistory.map(
                (quest, index) => (
                  <View
                    key={`${quest.id}-${index}`}
                    style={
                      styles.historyItem
                    }
                  >
                    <View
                      style={
                        styles.historyIcon
                      }
                    >
                      <Text
                        style={
                          styles.historyEmoji
                        }
                      >
                        {quest.icon}
                      </Text>
                    </View>

                    <View
                      style={
                        styles.historyInfo
                      }
                    >
                      <Text
                        style={
                          styles.historyCategory
                        }
                      >
                        {quest.category.toUpperCase()}
                      </Text>

                      <Text
                        style={
                          styles.historyTitle
                        }
                        numberOfLines={2}
                      >
                        {quest.title}
                      </Text>

                      <Text
                        style={
                          styles.completedText
                        }
                      >
                        ✓ Completed
                      </Text>
                    </View>

                    <View
                      style={
                        styles.historyXP
                      }
                    >
                      <Text
                        style={
                          styles.historyXPValue
                        }
                      >
                        +{quest.xp}
                      </Text>

                      <Text
                        style={
                          styles.historyXPLabel
                        }
                      >
                        XP
                      </Text>
                    </View>
                  </View>
                )
              )
            )}
          </View>

          {/* JOURNEY CARD */}

          <View
            style={styles.journeyCard}
          >
            <Text
              style={styles.sectionLabel}
            >
              YOUR JOURNEY
            </Text>

            <Text
              style={styles.journeyTitle}
            >
              Keep exploring, keep earning.
            </Text>

            <Text
              style={styles.journeySubtitle}
            >
              Complete more quests around
              your city to level up and
              unlock new adventures.
            </Text>

            <View
              style={styles.journeyDivider}
            />

            <View
              style={styles.journeyRow}
            >
              <View
                style={styles.journeyDot}
              >
                <Text
                  style={
                    styles.journeyDotText
                  }
                >
                  ✓
                </Text>
              </View>

              <View
                style={styles.journeyInfo}
              >
                <Text
                  style={
                    styles.journeyItemTitle
                  }
                >
                  Quests completed
                </Text>

                <Text
                  style={
                    styles.journeyItemText
                  }
                >
                  {completedQuests} adventures
                  completed
                </Text>
              </View>
            </View>

            <View
              style={styles.journeyRow}
            >
              <View
                style={styles.journeyDot}
              >
                <Text
                  style={
                    styles.journeyDotText
                  }
                >
                  ⚡
                </Text>
              </View>

              <View
                style={styles.journeyInfo}
              >
                <Text
                  style={
                    styles.journeyItemTitle
                  }
                >
                  XP earned
                </Text>

                <Text
                  style={
                    styles.journeyItemText
                  }
                >
                  {totalXP} XP collected
                </Text>
              </View>
            </View>

            <View
              style={styles.journeyRow}
            >
              <View
                style={styles.journeyDot}
              >
                <Text
                  style={
                    styles.journeyDotText
                  }
                >
                  🔥
                </Text>
              </View>

              <View
                style={styles.journeyInfo}
              >
                <Text
                  style={
                    styles.journeyItemTitle
                  }
                >
                  Exploration streak
                </Text>

                <Text
                  style={
                    styles.journeyItemText
                  }
                >
                  {currentStreak} day
                  {currentStreak === 1
                    ? ""
                    : "s"} current •{" "}
                  {bestStreak} day
                  {bestStreak === 1
                    ? ""
                    : "s"} best
                </Text>
              </View>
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
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  subtitle: {
    color: "#9787A5",
    fontSize: 13,
    marginTop: 5,
  },

  profileIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: "#160923",
    borderWidth: 1.5,
    borderColor: "#7432A5",
    alignItems: "center",
    justifyContent: "center",
  },

  profileIconText: {
    color: "#B96AFF",
    fontSize: 26,
  },

  loadingContainer: {
    height: 300,
    alignItems: "center",
    justifyContent: "center",
  },

  levelCard: {
    padding: 20,
    borderRadius: 22,
    backgroundColor: "#160923",
    borderWidth: 1.5,
    borderColor: "#7B32B0",
  },

  levelTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  levelLabel: {
    color: "#A58CB8",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },

  levelNumber: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "900",
    marginTop: 4,
  },

  xpBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "#29103D",
    borderWidth: 1,
    borderColor: "#8B2CFF",
  },

  xpBadgeText: {
    color: "#FFB52B",
    fontSize: 12,
    fontWeight: "900",
  },

  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 22,
    marginBottom: 8,
  },

  progressText: {
    color: "#A899B4",
    fontSize: 10,
    fontWeight: "700",
  },

  progressBackground: {
    height: 9,
    borderRadius: 10,
    backgroundColor: "#2A123B",
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: 10,
    backgroundColor: "#A83CFF",
  },

  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
  },

  statCard: {
    flex: 1,
    paddingVertical: 20,
    borderRadius: 18,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
    alignItems: "center",
  },

  statIcon: {
    fontSize: 23,
    marginBottom: 7,
  },

  statValue: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "900",
  },

  statLabel: {
    color: "#9787A5",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
    marginTop: 4,
  },

  /* =========================
     STREAK
  ========================= */

  streakRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
  },

  streakCard: {
    flex: 1,
    paddingVertical: 17,
    borderRadius: 18,
    backgroundColor: "#160923",
    borderWidth: 1,
    borderColor: "#63328A",
    alignItems: "center",
  },

  streakIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
  },

  bestStreakIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
  },

  streakEmoji: {
    fontSize: 23,
  },

  streakValue: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    marginTop: 7,
  },

  streakLabel: {
    color: "#C179FF",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.7,
    marginTop: 3,
  },

  streakDays: {
    color: "#FFB52B",
    fontSize: 9,
    fontWeight: "900",
    marginTop: 2,
  },

  /* =========================
     ACHIEVEMENTS
  ========================= */

  achievementsCard: {
    marginTop: 14,
    padding: 20,
    borderRadius: 20,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
  },

  achievementsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },

  sectionLabel: {
    color: "#C179FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },

  achievementsSubtitle: {
    color: "#756580",
    fontSize: 11,
    marginTop: 4,
  },

  achievementCount: {
    color: "#FFB52B",
    fontSize: 16,
    fontWeight: "900",
  },

  achievementItem: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginBottom: 8,
    borderRadius: 15,
    backgroundColor: "#0D0616",
    borderWidth: 1,
    borderColor: "#281635",
    opacity: 0.55,
  },

  achievementUnlocked: {
    opacity: 1,
    borderColor: "#63328A",
    backgroundColor: "#160923",
  },

  achievementIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
  },

  achievementLockedIcon: {
    backgroundColor: "#17101D",
  },

  achievementEmoji: {
    fontSize: 23,
  },

  lockedEmoji: {
    opacity: 0.35,
  },

  achievementInfo: {
    flex: 1,
    marginLeft: 12,
  },

  achievementTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },

  achievementDescription: {
    color: "#8F7DA0",
    fontSize: 10,
    marginTop: 3,
  },

  statusBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#211624",
    alignItems: "center",
    justifyContent: "center",
  },

  statusBadgeUnlocked: {
    backgroundColor: "#29103D",
  },

  statusText: {
    fontSize: 14,
  },

  /* =========================
     HISTORY
  ========================= */

  historyCard: {
    marginTop: 14,
    padding: 20,
    borderRadius: 20,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
  },

  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },

  historySubtitle: {
    color: "#756580",
    fontSize: 11,
    marginTop: 4,
  },

  historyCount: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
  },

  emptyHistory: {
    alignItems: "center",
    paddingVertical: 25,
  },

  emptyIcon: {
    fontSize: 32,
  },

  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
    marginTop: 8,
  },

  emptyText: {
    color: "#756580",
    fontSize: 11,
    marginTop: 4,
    textAlign: "center",
  },

  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: "#2A1738",
  },

  historyIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
  },

  historyEmoji: {
    fontSize: 24,
  },

  historyInfo: {
    flex: 1,
    marginLeft: 12,
    paddingRight: 8,
  },

  historyCategory: {
    color: "#A83CFF",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  historyTitle: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
    marginTop: 3,
  },

  completedText: {
    color: "#7DCA9A",
    fontSize: 9,
    fontWeight: "800",
    marginTop: 4,
  },

  historyXP: {
    alignItems: "flex-end",
  },

  historyXPValue: {
    color: "#FFB52B",
    fontSize: 14,
    fontWeight: "900",
  },

  historyXPLabel: {
    color: "#756580",
    fontSize: 8,
    fontWeight: "900",
    marginTop: 1,
  },

  /* =========================
     JOURNEY
  ========================= */

  journeyCard: {
    marginTop: 14,
    padding: 20,
    borderRadius: 20,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
  },

  journeyTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 8,
  },

  journeySubtitle: {
    color: "#9787A5",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },

  journeyDivider: {
    height: 1,
    backgroundColor: "#2F1A3F",
    marginVertical: 18,
  },

  journeyRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },

  journeyDot: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#29103D",
    borderWidth: 1,
    borderColor: "#7B32B0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  journeyDotText: {
    color: "#B96AFF",
    fontSize: 16,
    fontWeight: "900",
  },

  journeyInfo: {
    flex: 1,
  },

  journeyItemTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },

  journeyItemText: {
    color: "#8F7DA0",
    fontSize: 11,
    marginTop: 3,
  },
});