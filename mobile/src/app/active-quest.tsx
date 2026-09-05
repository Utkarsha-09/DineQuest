import React from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  useLocalSearchParams,
  useRouter,
} from "expo-router";

export default function ActiveQuest() {
  const router = useRouter();

  const {
    id = "",
    sessionId = "",
    title = "Active Quest",
    category = "Adventure",
    xp = "100",
    distance = "0 km",
    icon = "⭐",
  } = useLocalSearchParams<{
    id?: string;
    sessionId?: string;
    title?: string;
    category?: string;
    xp?: string;
    distance?: string;
    icon?: string;
  }>();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* HEADER */}

        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.8}
          onPress={() => router.back()}
        >
          <Text style={styles.backArrow}>‹</Text>
          <Text style={styles.backText}>BACK</Text>
        </TouchableOpacity>

        <Text style={styles.status}>
          QUEST ACTIVE
        </Text>

        <Text style={styles.heading}>
          Your adventure has started.
        </Text>

        {/* QUEST CARD */}

        <View style={styles.questCard}>
          <View style={styles.iconBox}>
            <Text
              style={styles.icon}
              allowFontScaling={false}
            >
              {icon}
            </Text>
          </View>

          <Text style={styles.category}>
            {String(category).toUpperCase()}
          </Text>

          <Text style={styles.title}>
            {title}
          </Text>

          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>
                +{xp}
              </Text>

              <Text style={styles.statLabel}>
                XP
              </Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.stat}>
              <Text style={styles.statValue}>
                {distance}
              </Text>

              <Text style={styles.statLabel}>
                AWAY
              </Text>
            </View>
          </View>
        </View>

        {/* PROGRESS */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            QUEST PROGRESS
          </Text>

          <View style={styles.progressHeader}>
            <Text style={styles.progressText}>
              0 / 3 STEPS
            </Text>

            <Text style={styles.progressPercent}>
              0%
            </Text>
          </View>

          <View style={styles.progressBackground}>
            <View style={styles.progressFill} />
          </View>
        </View>

        {/* STEPS */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            YOUR MISSION
          </Text>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>
                1
              </Text>
            </View>

            <View style={styles.stepInfo}>
              <Text style={styles.stepTitle}>
                Reach the location
              </Text>

              <Text style={styles.stepDescription}>
                Travel to the quest location shown
                on the map.
              </Text>
            </View>
          </View>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>
                2
              </Text>
            </View>

            <View style={styles.stepInfo}>
              <Text style={styles.stepTitle}>
                Complete the challenge
              </Text>

              <Text style={styles.stepDescription}>
                Follow the instructions and
                complete the activity.
              </Text>
            </View>
          </View>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>
                3
              </Text>
            </View>

            <View style={styles.stepInfo}>
              <Text style={styles.stepTitle}>
                Verify your quest
              </Text>

              <Text style={styles.stepDescription}>
                Scan the location QR code to
                complete the quest.
              </Text>
            </View>
          </View>
        </View>

        {/* SCAN BUTTON */}

        <TouchableOpacity
          style={styles.scanButton}
          activeOpacity={0.85}
          onPress={() => {
            router.push({
              pathname: "/scan",
              params: {
                id: String(id),
                sessionId: String(sessionId),
                title: String(title),
                category: String(category),
                xp: String(xp),
                distance: String(distance),
                icon: String(icon),
              },
            });
          }}
        >
          <Text style={styles.scanIcon}>
            ◉
          </Text>

          <Text style={styles.scanButtonText}>
            SCAN TO COMPLETE
          </Text>

          <Text style={styles.scanArrow}>
            →
          </Text>
        </TouchableOpacity>

        <Text style={styles.bottomText}>
          Complete the quest to claim your XP reward.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#08020F",
  },

  content: {
    paddingHorizontal: 18,
    paddingTop: 15,
    paddingBottom: 50,
  },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 20,
  },

  backArrow: {
    color: "#C179FF",
    fontSize: 34,
    lineHeight: 30,
  },

  backText: {
    color: "#C179FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    marginLeft: 5,
  },

  status: {
    color: "#C179FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.3,
  },

  heading: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "900",
    marginTop: 7,
    marginBottom: 20,
  },

  questCard: {
    alignItems: "center",
    padding: 24,
    borderRadius: 24,
    backgroundColor: "#160923",
    borderWidth: 1.5,
    borderColor: "#7B32B0",
  },

  iconBox: {
    width: 82,
    height: 82,
    borderRadius: 25,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
  },

  icon: {
    fontSize: 42,
  },

  category: {
    color: "#C179FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 17,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 6,
  },

  stats: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 22,
  },

  stat: {
    width: 100,
    alignItems: "center",
  },

  statValue: {
    color: "#FFB52B",
    fontSize: 17,
    fontWeight: "900",
  },

  statLabel: {
    color: "#8F7DA0",
    fontSize: 9,
    fontWeight: "900",
    marginTop: 4,
  },

  statDivider: {
    width: 1,
    height: 35,
    backgroundColor: "#4A2A60",
  },

  section: {
    marginTop: 18,
    padding: 18,
    borderRadius: 20,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
  },

  sectionTitle: {
    color: "#C179FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 14,
  },

  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  progressText: {
    color: "#A899B4",
    fontSize: 11,
    fontWeight: "800",
  },

  progressPercent: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
  },

  progressBackground: {
    height: 9,
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: "#2A1738",
    overflow: "hidden",
  },

  progressFill: {
    width: "0%",
    height: "100%",
    backgroundColor: "#8B2CFF",
  },

  step: {
    flexDirection: "row",
    marginTop: 14,
  },

  stepNumber: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#8B2CFF",
    alignItems: "center",
    justifyContent: "center",
  },

  stepNumberText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },

  stepInfo: {
    flex: 1,
    marginLeft: 12,
  },

  stepTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },

  stepDescription: {
    color: "#9787A5",
    fontSize: 11,
    lineHeight: 17,
    marginTop: 3,
  },

  scanButton: {
    height: 58,
    marginTop: 22,
    borderRadius: 17,
    backgroundColor: "#8B2CFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#B96AFF",
  },

  scanIcon: {
    color: "#FFFFFF",
    fontSize: 18,
    marginRight: 10,
  },

  scanButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  scanArrow: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    marginLeft: 10,
  },

  bottomText: {
    color: "#665570",
    textAlign: "center",
    fontSize: 11,
    marginTop: 14,
  },
});