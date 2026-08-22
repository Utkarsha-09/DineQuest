import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";

const XP_STORAGE_KEY = "@dinequest_total_xp";
const QUESTS_STORAGE_KEY = "@dinequest_completed_quests";
const COMPLETED_IDS_KEY = "@dinequest_completed_ids";
const HISTORY_STORAGE_KEY = "@dinequest_quest_history";

const CURRENT_STREAK_KEY = "@dinequest_current_streak";
const BEST_STREAK_KEY = "@dinequest_best_streak";
const LAST_ACTIVITY_DATE_KEY =
  "@dinequest_last_activity_date";

type QuestHistoryItem = {
  id: string;
  title: string;
  category: string;
  xp: number;
  icon: string;
  completedAt: string;
};

/*
 * Returns today's local date as:
 * YYYY-MM-DD
 */
const getLocalDateString = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(
    now.getMonth() + 1
  ).padStart(2, "0");
  const day = String(
    now.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

/*
 * Returns yesterday's local date as:
 * YYYY-MM-DD
 */
const getYesterdayDateString = () => {
  const yesterday = new Date();

  yesterday.setDate(
    yesterday.getDate() - 1
  );

  const year =
    yesterday.getFullYear();

  const month = String(
    yesterday.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    yesterday.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function QuestComplete() {
  const router = useRouter();

  const {
    title = "Quest",
    category = "Adventure",
    xp = "100",
    icon = "⭐",
  } = useLocalSearchParams<{
    title?: string;
    category?: string;
    xp?: string;
    icon?: string;
  }>();

  const [rewardSaved, setRewardSaved] =
    useState(false);

  const [alreadyCompleted, setAlreadyCompleted] =
    useState(false);

  const [streak, setStreak] =
    useState(0);

  useEffect(() => {
    const saveQuestReward = async () => {
      try {
        const questId = String(title);
        const earnedXP = Number(xp);

        if (
          !Number.isFinite(earnedXP) ||
          earnedXP <= 0
        ) {
          console.warn(
            "Invalid XP value:",
            xp
          );
          return;
        }

        /*
         * GET COMPLETED QUEST IDS
         */

        const savedCompletedIds =
          await AsyncStorage.getItem(
            COMPLETED_IDS_KEY
          );

        let completedIds: string[] = [];

        if (savedCompletedIds) {
          try {
            completedIds =
              JSON.parse(
                savedCompletedIds
              );
          } catch {
            completedIds = [];
          }
        }

        /*
         * DUPLICATE PROTECTION
         */

        if (
          completedIds.includes(
            questId
          )
        ) {
          console.log(
            "Quest already completed:",
            questId
          );

          setAlreadyCompleted(true);
          setRewardSaved(true);

          /*
           * Still load the current
           * streak for display.
           */

          const savedStreak =
            await AsyncStorage.getItem(
              CURRENT_STREAK_KEY
            );

          setStreak(
            savedStreak
              ? Number(savedStreak)
              : 0
          );

          return;
        }

        /*
         * SAVE COMPLETED QUEST ID
         */

        const updatedCompletedIds = [
          ...completedIds,
          questId,
        ];

        await AsyncStorage.setItem(
          COMPLETED_IDS_KEY,
          JSON.stringify(
            updatedCompletedIds
          )
        );

        /*
         * UPDATE XP
         */

        const savedXP =
          await AsyncStorage.getItem(
            XP_STORAGE_KEY
          );

        const currentXP = savedXP
          ? Number(savedXP)
          : 0;

        const newTotalXP =
          currentXP + earnedXP;

        await AsyncStorage.setItem(
          XP_STORAGE_KEY,
          String(newTotalXP)
        );

        /*
         * UPDATE QUEST COUNT
         */

        const savedQuestCount =
          await AsyncStorage.getItem(
            QUESTS_STORAGE_KEY
          );

        const currentQuestCount =
          savedQuestCount
            ? Number(savedQuestCount)
            : 0;

        const newQuestCount =
          currentQuestCount + 1;

        await AsyncStorage.setItem(
          QUESTS_STORAGE_KEY,
          String(newQuestCount)
        );

        /*
         * SAVE QUEST HISTORY
         */

        const savedHistory =
          await AsyncStorage.getItem(
            HISTORY_STORAGE_KEY
          );

        let history: QuestHistoryItem[] =
          [];

        if (savedHistory) {
          try {
            history =
              JSON.parse(
                savedHistory
              );
          } catch {
            history = [];
          }
        }

        const newHistoryItem: QuestHistoryItem =
          {
            id: questId,
            title: String(title),
            category: String(category),
            xp: earnedXP,
            icon: String(icon),
            completedAt:
              new Date().toISOString(),
          };

        const updatedHistory = [
          newHistoryItem,
          ...history,
        ];

        await AsyncStorage.setItem(
          HISTORY_STORAGE_KEY,
          JSON.stringify(
            updatedHistory
          )
        );

        /*
         * =========================
         * UPDATE DAILY STREAK
         * =========================
         */

        const today =
          getLocalDateString();

        const yesterday =
          getYesterdayDateString();

        const savedLastActivity =
          await AsyncStorage.getItem(
            LAST_ACTIVITY_DATE_KEY
          );

        const savedCurrentStreak =
          await AsyncStorage.getItem(
            CURRENT_STREAK_KEY
          );

        const savedBestStreak =
          await AsyncStorage.getItem(
            BEST_STREAK_KEY
          );

        const currentStreak =
          savedCurrentStreak
            ? Number(
                savedCurrentStreak
              )
            : 0;

        const bestStreak =
          savedBestStreak
            ? Number(savedBestStreak)
            : 0;

        let newStreak =
          currentStreak;

        /*
         * First ever activity
         */

        if (!savedLastActivity) {
          newStreak = 1;
        }

        /*
         * Already active today
         *
         * Do not increase streak.
         */

        else if (
          savedLastActivity ===
          today
        ) {
          newStreak =
            currentStreak;
        }

        /*
         * Activity yesterday
         *
         * Continue streak.
         */

        else if (
          savedLastActivity ===
          yesterday
        ) {
          newStreak =
            currentStreak + 1;
        }

        /*
         * Missed one or more days
         *
         * Start a new streak.
         */

        else {
          newStreak = 1;
        }

        const newBestStreak =
          Math.max(
            bestStreak,
            newStreak
          );

        await AsyncStorage.setItem(
          CURRENT_STREAK_KEY,
          String(newStreak)
        );

        await AsyncStorage.setItem(
          BEST_STREAK_KEY,
          String(newBestStreak)
        );

        await AsyncStorage.setItem(
          LAST_ACTIVITY_DATE_KEY,
          today
        );

        setStreak(newStreak);

        console.log(
          "Quest + streak saved:",
          {
            questId,
            earnedXP,
            newTotalXP,
            newQuestCount,
            newStreak,
            newBestStreak,
          }
        );

        setRewardSaved(true);
      } catch (error) {
        console.error(
          "Failed to save quest reward:",
          error
        );
      }
    };

    saveQuestReward();
  }, [
    title,
    category,
    xp,
    icon,
  ]);

  return (
    <SafeAreaView
      style={styles.container}
    >
      <View style={styles.content}>

        {/* SUCCESS ICON */}

        <View
          style={styles.successCircle}
        >
          <Text style={styles.check}>
            ✓
          </Text>
        </View>

        <Text
          style={styles.completeLabel}
        >
          QUEST COMPLETE
        </Text>

        <Text style={styles.heading}>
          {alreadyCompleted
            ? "Already Completed!"
            : "Amazing! 🎉"}
        </Text>

        <Text style={styles.subtitle}>
          {alreadyCompleted
            ? "You have already completed this quest. XP cannot be earned twice."
            : "You completed your quest and earned your reward."}
        </Text>

        {/* QUEST CARD */}

        <View
          style={styles.questCard}
        >
          <View
            style={styles.questIcon}
          >
            <Text
              style={styles.emoji}
            >
              {icon}
            </Text>
          </View>

          <Text
            style={styles.category}
          >
            {String(
              category
            ).toUpperCase()}
          </Text>

          <Text
            style={styles.questTitle}
          >
            {title}
          </Text>
        </View>

        {/* XP REWARD */}

        <View
          style={styles.rewardCard}
        >
          <Text
            style={styles.rewardLabel}
          >
            {alreadyCompleted
              ? "XP ALREADY CLAIMED"
              : "XP EARNED"}
          </Text>

          <Text
            style={[
              styles.xp,
              alreadyCompleted &&
                styles.xpAlreadyClaimed,
            ]}
          >
            {alreadyCompleted
              ? "CLAIMED"
              : `+${xp} XP`}
          </Text>

          <Text
            style={styles.rewardMessage}
          >
            {alreadyCompleted
              ? "Complete other quests to earn more XP."
              : "Keep exploring to level up!"}
          </Text>
        </View>

        {/* STREAK */}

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

          <View
            style={styles.streakInfo}
          >
            <Text
              style={styles.streakLabel}
            >
              CURRENT STREAK
            </Text>

            <Text
              style={styles.streakValue}
            >
              {streak}{" "}
              {streak === 1
                ? "DAY"
                : "DAYS"}
            </Text>
          </View>

          <Text
            style={styles.streakMessage}
          >
            {streak >= 3
              ? "You're on fire!"
              : "Keep it going!"}
          </Text>
        </View>

        {/* CONTINUE */}

        <TouchableOpacity
          style={
            styles.continueButton
          }
          activeOpacity={0.85}
          disabled={!rewardSaved}
          onPress={() => {
            router.replace(
              "/(tabs)/explore"
            );
          }}
        >
          <Text
            style={styles.continueText}
          >
            CONTINUE EXPLORING
          </Text>

          <Text style={styles.arrow}>
            →
          </Text>
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#08020F",
  },

  content: {
    flex: 1,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#29103D",
    borderWidth: 2,
    borderColor: "#A94BFF",
    alignItems: "center",
    justifyContent: "center",
  },

  check: {
    color: "#B96AFF",
    fontSize: 55,
    fontWeight: "900",
  },

  completeLabel: {
    color: "#C179FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.5,
    marginTop: 25,
  },

  heading: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "900",
    marginTop: 5,
    textAlign: "center",
  },

  subtitle: {
    color: "#9787A5",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
    maxWidth: 300,
  },

  questCard: {
    width: "100%",
    marginTop: 25,
    padding: 18,
    borderRadius: 20,
    backgroundColor: "#160923",
    borderWidth: 1,
    borderColor: "#6F2B9C",
    alignItems: "center",
  },

  questIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
  },

  emoji: {
    fontSize: 30,
  },

  category: {
    color: "#C179FF",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 10,
  },

  questTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 4,
  },

  rewardCard: {
    width: "100%",
    marginTop: 12,
    paddingVertical: 20,
    borderRadius: 20,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
    alignItems: "center",
  },

  rewardLabel: {
    color: "#9787A5",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },

  xp: {
    color: "#FFB52B",
    fontSize: 34,
    fontWeight: "900",
    marginTop: 4,
  },

  xpAlreadyClaimed: {
    color: "#8F7DA0",
    fontSize: 22,
  },

  rewardMessage: {
    color: "#8F7DA0",
    fontSize: 11,
    marginTop: 4,
    textAlign: "center",
  },

  streakCard: {
    width: "100%",
    marginTop: 12,
    padding: 13,
    borderRadius: 18,
    backgroundColor: "#160923",
    borderWidth: 1,
    borderColor: "#63328A",
    flexDirection: "row",
    alignItems: "center",
  },

  streakIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
  },

  streakEmoji: {
    fontSize: 24,
  },

  streakInfo: {
    flex: 1,
    marginLeft: 11,
  },

  streakLabel: {
    color: "#9787A5",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  streakValue: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
    marginTop: 2,
  },

  streakMessage: {
    color: "#FFB52B",
    fontSize: 9,
    fontWeight: "900",
  },

  continueButton: {
    width: "100%",
    height: 56,
    borderRadius: 17,
    backgroundColor: "#8B2CFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },

  continueText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  arrow: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    marginLeft: 10,
  },
});