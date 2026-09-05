import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { apiRequest } from "../services/api";

export default function QuestDetailsScreen() {
  const router = useRouter();

  const [starting, setStarting] = useState(false);

  const {
    id = "1",
    title = "Quest",
    category = "Adventure",
    xp = "100",
    distance = "0.5 km",
    icon = "⭐",
  } = useLocalSearchParams<{
    id?: string;
    title?: string;
    category?: string;
    xp?: string;
    distance?: string;
    icon?: string;
  }>();

  const questId = String(id);
  const questTitle = String(title);
  const questCategory = String(category);
  const questXP = String(xp);
  const questDistance = String(distance);
  const questIcon = String(icon);

  // ======================================================
  // QUEST DESCRIPTION
  // ======================================================

  const getDescription = () => {
    switch (questCategory) {
      case "Cafe":
        return "Discover a local cafe, complete the challenge and earn XP while exploring your city.";

      case "Sports":
        return "Visit this sports location, complete the challenge and prove your explorer skills.";

      case "Food":
        return "Explore a local food spot, experience something new and complete this food adventure.";

      case "Outdoor":
        return "Step outside and explore the city. Complete this outdoor challenge to earn your reward.";

      case "Events":
        return "Discover something happening around you and complete this special DineQuest experience.";

      default:
        return "Complete this adventure and earn XP while discovering something new around you.";
    }
  };

  // ======================================================
  // QUEST CHALLENGE
  // ======================================================

  const getChallenge = () => {
    switch (questCategory) {
      case "Cafe":
        return "Visit the location and discover the featured cafe experience.";

      case "Sports":
        return "Reach the sports location and complete the activity challenge.";

      case "Food":
        return "Visit the food location and complete your local food exploration.";

      case "Outdoor":
        return "Reach the destination and complete the outdoor exploration challenge.";

      case "Events":
        return "Visit the event location and complete the featured experience.";

      default:
        return "Reach the destination and complete the quest.";
    }
  };

  // ======================================================
  // START QUEST
  // ======================================================

  const startQuest = async () => {
    if (starting) {
      return;
    }

    try {
      setStarting(true);

      // ----------------------------------------------
      // GET LOGGED-IN EXPLORER TOKEN
      // ----------------------------------------------

      const token = await AsyncStorage.getItem(
        "explorerToken"
      );

      if (!token) {
        Alert.alert(
          "Login Required",
          "Your login session was not found. Please log in again.",
          [
            {
              text: "LOGIN",
              onPress: () => {
                router.replace("/login");
              },
            },
          ]
        );

        return;
      }

      console.log(
        "Starting quest:",
        questId
      );

      // ----------------------------------------------
      // START QUEST SESSION
      // apiRequest handles the authenticated request
      // ----------------------------------------------

      const result = await apiRequest(
        "/api/quest-sessions",
        {
          method: "POST",

          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            questId,
          }),
        }
      );

      console.log(
        "Start quest response:",
        result
      );

      // ----------------------------------------------
      // CHECK SERVER RESPONSE
      // ----------------------------------------------

      if (!result) {
        throw new Error(
          "No response received from server."
        );
      }

      if (
        result.message ===
        "Authentication required"
      ) {
        throw new Error(
          "Your login session has expired. Please log in again."
        );
      }

      // ----------------------------------------------
      // GET SESSION ID
      // ----------------------------------------------

      const sessionId =
        result.session?._id;

      if (!sessionId) {
        throw new Error(
          result.message ||
            "Quest could not be started."
        );
      }

      console.log(
        "Quest session started successfully:",
        sessionId
      );

      // ----------------------------------------------
      // MOVE TO ACTIVE QUEST
      // ----------------------------------------------

      router.push({
        pathname: "/active-quest",

        params: {
          sessionId: String(sessionId),
          id: questId,
          title: questTitle,
          category: questCategory,
          xp: questXP,
          distance: questDistance,
          icon: questIcon,
        },
      });
    } catch (error) {
      console.error(
        "Start quest error:",
        error
      );

      let message =
        "Unable to start quest. Please try again.";

      if (error instanceof Error) {
        message = error.message;
      }

      Alert.alert(
        "Unable to Start Quest",
        message
      );
    } finally {
      setStarting(false);
    }
  };

  // ======================================================
  // UI
  // ======================================================

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          styles.contentContainer
        }
      >
        {/* HEADER */}

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.8}
            onPress={() => router.back()}
          >
            <Text style={styles.backArrow}>
              ←
            </Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>
            QUEST DETAILS
          </Text>

          <View style={styles.headerSpacer} />
        </View>

        {/* HERO */}

        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Text style={styles.heroEmoji}>
              {questIcon}
            </Text>
          </View>

          <Text style={styles.category}>
            {questCategory.toUpperCase()}
          </Text>

          <Text style={styles.title}>
            {questTitle}
          </Text>

          <Text style={styles.heroSubtitle}>
            An adventure is waiting for you.
          </Text>
        </View>

        {/* QUICK INFO */}

        <View style={styles.infoRow}>
          <View style={styles.infoCard}>
            <Text style={styles.infoIcon}>
              ⚡
            </Text>

            <Text style={styles.infoValue}>
              +{questXP}
            </Text>

            <Text style={styles.infoLabel}>
              XP REWARD
            </Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoIcon}>
              📍
            </Text>

            <Text style={styles.infoValue}>
              {questDistance}
            </Text>

            <Text style={styles.infoLabel}>
              DISTANCE
            </Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoIcon}>
              🎯
            </Text>

            <Text style={styles.infoValue}>
              1
            </Text>

            <Text style={styles.infoLabel}>
              CHALLENGE
            </Text>
          </View>
        </View>

        {/* ABOUT */}

        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>
            ABOUT THIS QUEST
          </Text>

          <Text style={styles.description}>
            {getDescription()}
          </Text>
        </View>

        {/* CHALLENGE */}

        <View style={styles.challengeCard}>
          <View style={styles.challengeHeader}>
            <View style={styles.challengeIcon}>
              <Text style={styles.challengeEmoji}>
                🎯
              </Text>
            </View>

            <View style={styles.challengeHeaderText}>
              <Text style={styles.challengeLabel}>
                YOUR CHALLENGE
              </Text>

              <Text style={styles.challengeTitle}>
                Complete the adventure
              </Text>
            </View>
          </View>

          <Text style={styles.challengeText}>
            {getChallenge()}
          </Text>

          <View style={styles.instructionRow}>
            <View style={styles.instructionNumber}>
              <Text
                style={
                  styles.instructionNumberText
                }
              >
                1
              </Text>
            </View>

            <Text style={styles.instructionText}>
              Travel to the quest location.
            </Text>
          </View>

          <View style={styles.instructionRow}>
            <View style={styles.instructionNumber}>
              <Text
                style={
                  styles.instructionNumberText
                }
              >
                2
              </Text>
            </View>

            <Text style={styles.instructionText}>
              Complete the required activity.
            </Text>
          </View>

          <View style={styles.instructionRow}>
            <View style={styles.instructionNumber}>
              <Text
                style={
                  styles.instructionNumberText
                }
              >
                3
              </Text>
            </View>

            <Text style={styles.instructionText}>
              Verify your quest and claim your XP.
            </Text>
          </View>
        </View>

        {/* REWARD */}

        <View style={styles.rewardCard}>
          <Text style={styles.rewardSmall}>
            QUEST REWARD
          </Text>

          <View style={styles.rewardRow}>
            <Text style={styles.rewardXP}>
              +{questXP} XP
            </Text>

            <View style={styles.rewardBadge}>
              <Text
                style={styles.rewardBadgeText}
              >
                🔥 EXPLORE
              </Text>
            </View>
          </View>

          <Text style={styles.rewardText}>
            Complete this quest to increase your
            XP and exploration progress.
          </Text>
        </View>

        {/* START BUTTON */}

        <TouchableOpacity
          style={[
            styles.startButton,
            starting &&
              styles.startButtonDisabled,
          ]}
          activeOpacity={0.85}
          disabled={starting}
          onPress={startQuest}
        >
          {starting ? (
            <ActivityIndicator
              size="small"
              color="#FFFFFF"
            />
          ) : (
            <>
              <Text style={styles.startButtonText}>
                START QUEST
              </Text>

              <Text style={styles.startArrow}>
                →
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* CANCEL */}

        <TouchableOpacity
          style={styles.cancelButton}
          activeOpacity={0.7}
          disabled={starting}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelText}>
            MAYBE LATER
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#08020F",
  },

  contentContainer: {
    paddingHorizontal: 18,
    paddingBottom: 50,
  },

  header: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#160923",
    borderWidth: 1,
    borderColor: "#4A2565",
    alignItems: "center",
    justifyContent: "center",
  },

  backArrow: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "800",
  },

  headerTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1,
  },

  headerSpacer: {
    width: 44,
  },

  heroCard: {
    marginTop: 8,
    paddingVertical: 30,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: "#160923",
    borderWidth: 1.5,
    borderColor: "#7B32B0",
    alignItems: "center",
  },

  heroIcon: {
    width: 90,
    height: 90,
    borderRadius: 28,
    backgroundColor: "#29103D",
    borderWidth: 1,
    borderColor: "#7B32B0",
    alignItems: "center",
    justifyContent: "center",
  },

  heroEmoji: {
    fontSize: 48,
  },

  category: {
    color: "#C179FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginTop: 18,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 5,
  },

  heroSubtitle: {
    color: "#9787A5",
    fontSize: 12,
    textAlign: "center",
    marginTop: 7,
  },

  infoRow: {
    flexDirection: "row",
    gap: 9,
    marginTop: 14,
  },

  infoCard: {
    flex: 1,
    minHeight: 92,
    borderRadius: 17,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
    alignItems: "center",
    justifyContent: "center",
  },

  infoIcon: {
    fontSize: 18,
    marginBottom: 4,
  },

  infoValue: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
  },

  infoLabel: {
    color: "#82718F",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.6,
    marginTop: 3,
  },

  sectionCard: {
    marginTop: 14,
    padding: 19,
    borderRadius: 20,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
  },

  sectionLabel: {
    color: "#C179FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },

  description: {
    color: "#B8A8C6",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 9,
  },

  challengeCard: {
    marginTop: 14,
    padding: 19,
    borderRadius: 20,
    backgroundColor: "#160923",
    borderWidth: 1,
    borderColor: "#63328A",
  },

  challengeHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  challengeIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
  },

  challengeEmoji: {
    fontSize: 22,
  },

  challengeHeaderText: {
    flex: 1,
    marginLeft: 11,
  },

  challengeLabel: {
    color: "#C179FF",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  challengeTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
    marginTop: 3,
  },

  challengeText: {
    color: "#B8A8C6",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 14,
    marginBottom: 15,
  },

  instructionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 9,
  },

  instructionNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#8B2CFF",
    alignItems: "center",
    justifyContent: "center",
  },

  instructionNumberText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
  },

  instructionText: {
    flex: 1,
    color: "#D0C5D8",
    fontSize: 11,
    marginLeft: 10,
  },

  rewardCard: {
    marginTop: 14,
    padding: 19,
    borderRadius: 20,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
  },

  rewardSmall: {
    color: "#9787A5",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
  },

  rewardRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 5,
  },

  rewardXP: {
    color: "#FFB52B",
    fontSize: 27,
    fontWeight: "900",
  },

  rewardBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "#29103D",
    borderWidth: 1,
    borderColor: "#63328A",
  },

  rewardBadgeText: {
    color: "#C179FF",
    fontSize: 8,
    fontWeight: "900",
  },

  rewardText: {
    color: "#82718F",
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },

  startButton: {
    height: 58,
    borderRadius: 18,
    backgroundColor: "#8B2CFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },

  startButtonDisabled: {
    opacity: 0.6,
  },

  startButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1,
  },

  startArrow: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "900",
    marginLeft: 12,
  },

  cancelButton: {
    height: 45,
    alignItems: "center",
    justifyContent: "center",
  },

  cancelText: {
    color: "#82718F",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
});