import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageSourcePropType,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
} from "react-native-maps";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../../services/api";

type Quest = {
  id: string;
  title: string;
  description: string;
  category: string;
  xp: number;
  distance: string;
  latitude: number;
  longitude: number;
  icon: string;
  marker: ImageSourcePropType;
  badgeName: string;
  difficulty: string;
  questType: string;
  experienceId: string;
  experienceName: string;
  address: string;
  city: string;
};

type BackendExperience = {
  _id?: string;
  name?: string;
  category?: string;
  description?: string;
  address?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
};

type BackendQuest = {
  _id: string;
  title: string;
  description: string;
  experience?: BackendExperience | null;
  xpReward?: number;
  badgeName?: string;
  difficulty?: string;
  questType?: string;
  isActive?: boolean;
  startDate?: string;
  endDate?: string | null;
};

const MARKERS = {
  cafe: require("../../../assets/markers/quest-cafe.png"),
  sports: require("../../../assets/markers/quest-sports.png"),
  food: require("../../../assets/markers/quest-food.png"),
  outdoor: require("../../../assets/markers/quest-outdoor.png"),
};

const CATEGORIES = [
  "All",
  "Food",
  "Cafe",
  "Outdoor",
  "Sports",
  "Events",
];

const getMarkerForCategory = (
  category: string
): ImageSourcePropType => {
  const normalized = category.toLowerCase();

  if (
    normalized.includes("cafe") ||
    normalized.includes("coffee")
  ) {
    return MARKERS.cafe;
  }

  if (
    normalized.includes("sport") ||
    normalized.includes("football") ||
    normalized.includes("cricket")
  ) {
    return MARKERS.sports;
  }

  if (
    normalized.includes("food") ||
    normalized.includes("restaurant")
  ) {
    return MARKERS.food;
  }

  return MARKERS.outdoor;
};

const getIconForCategory = (category: string) => {
  const normalized = category.toLowerCase();

  if (
    normalized.includes("cafe") ||
    normalized.includes("coffee")
  ) {
    return "☕";
  }

  if (
    normalized.includes("sport") ||
    normalized.includes("football")
  ) {
    return "⚽";
  }

  if (normalized.includes("cricket")) {
    return "🏏";
  }

  if (
    normalized.includes("food") ||
    normalized.includes("restaurant")
  ) {
    return "🍜";
  }

  if (
    normalized.includes("event")
  ) {
    return "🎉";
  }

  return "⛰️";
};

const calculateDistance = (
  latitude: number,
  longitude: number
) => {
  /*
   * Temporary display distance.
   *
   * Later, when Expo Location is connected,
   * this can calculate the user's real distance
   * from the experience.
   */
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number"
  ) {
    return "Nearby";
  }

  return "Nearby";
};

export default function ExploreScreen() {
  const router = useRouter();

  const [selectedCategory, setSelectedCategory] =
    useState("All");

  const [selectedQuest, setSelectedQuest] =
    useState<Quest | null>(null);

  const [searchText, setSearchText] =
    useState("");

  const [quests, setQuests] = useState<Quest[]>([]);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  /*
   * ======================================================
   * LOAD QUESTS FROM BACKEND
   * ======================================================
   */

  const loadQuests = async (
    showLoader = true
  ) => {
    try {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      console.log(
        "Loading quests from backend..."
      );

      const result = await apiRequest(
        "/api/quests"
      );

      console.log(
        "Quest API response:",
        result
      );

      if (!result) {
        throw new Error(
          "No response received from server."
        );
      }

      if (
        result.message ===
        "Server error"
      ) {
        throw new Error(
          result.error ||
            "Server error while loading quests."
        );
      }

      const backendQuests: BackendQuest[] =
        Array.isArray(result.quests)
          ? result.quests
          : [];

      const mappedQuests: Quest[] =
        backendQuests
          .filter(
            (quest) =>
              quest &&
              quest._id &&
              quest.experience
          )
          .map((quest) => {
            const experience =
              quest.experience!;

            const category =
              experience.category ||
              "Adventure";

            const latitude =
              typeof experience.latitude ===
              "number"
                ? experience.latitude
                : 19.8762;

            const longitude =
              typeof experience.longitude ===
              "number"
                ? experience.longitude
                : 75.3433;

            return {
              id: String(quest._id),

              title:
                quest.title ||
                "Untitled Quest",

              description:
                quest.description ||
                "Complete this adventure and earn XP.",

              category,

              xp:
                typeof quest.xpReward ===
                "number"
                  ? quest.xpReward
                  : 100,

              distance:
                calculateDistance(
                  latitude,
                  longitude
                ),

              latitude,
              longitude,

              icon:
                getIconForCategory(
                  category
                ),

              marker:
                getMarkerForCategory(
                  category
                ),

              badgeName:
                quest.badgeName || "",

              difficulty:
                quest.difficulty ||
                "Easy",

              questType:
                quest.questType ||
                "Daily",

              experienceId:
                experience._id
                  ? String(
                      experience._id
                    )
                  : "",

              experienceName:
                experience.name ||
                "Experience",

              address:
                experience.address ||
                "",

              city:
                experience.city ||
                "",
            };
          });

      setQuests(mappedQuests);

      /*
       * If the currently selected quest no longer
       * exists, clear the selection.
       */
      setSelectedQuest((current) => {
        if (!current) {
          return null;
        }

        const stillExists =
          mappedQuests.some(
            (quest) =>
              quest.id === current.id
          );

        return stillExists
          ? current
          : null;
      });

      console.log(
        `Loaded ${mappedQuests.length} quests from MongoDB.`
      );
    } catch (error) {
      console.error(
        "Load quests error:",
        error
      );

      let message =
        "Unable to load quests. Please try again.";

      if (error instanceof Error) {
        message = error.message;
      }

      Alert.alert(
        "Unable to Load Quests",
        message
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  /*
   * ======================================================
   * LOAD ON SCREEN OPEN
   * ======================================================
   */

  useEffect(() => {
    loadQuests(true);
  }, []);

  /*
   * ======================================================
   * FILTER
   * ======================================================
   */

  const filteredQuests = useMemo(() => {
    const search = searchText
      .trim()
      .toLowerCase();

    return quests.filter((quest) => {
      const matchesCategory =
        selectedCategory === "All" ||
        quest.category.toLowerCase() ===
          selectedCategory.toLowerCase();

      const matchesSearch =
        search.length === 0 ||
        quest.title
          .toLowerCase()
          .includes(search) ||
        quest.category
          .toLowerCase()
          .includes(search) ||
        quest.experienceName
          .toLowerCase()
          .includes(search);

      return (
        matchesCategory &&
        matchesSearch
      );
    });
  }, [
    quests,
    searchText,
    selectedCategory,
  ]);

  /*
   * ======================================================
   * OPEN QUEST DETAILS
   * ======================================================
   */

  const openQuestDetails = (
    quest: Quest
  ) => {
    router.push({
      pathname: "/quest-details",
      params: {
        id: String(quest.id),

        title: quest.title,

        category: quest.category,

        xp: String(quest.xp),

        distance: quest.distance,

        icon: quest.icon,

        description:
          quest.description,

        experienceId:
          quest.experienceId,

        experienceName:
          quest.experienceName,

        address:
          quest.address,

        city:
          quest.city,

        difficulty:
          quest.difficulty,

        questType:
          quest.questType,

        badgeName:
          quest.badgeName,
      },
    });
  };

  /*
   * ======================================================
   * LOADING SCREEN
   * ======================================================
   */

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#8B2CFF"
        />

        <Text style={styles.loadingTitle}>
          DISCOVERING QUESTS
        </Text>

        <Text style={styles.loadingSubtitle}>
          Finding adventures around you...
        </Text>
      </View>
    );
  }

  /*
   * ======================================================
   * UI
   * ======================================================
   */

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={
        styles.contentContainer
      }
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* =========================
          HEADER
      ========================= */}

      <View style={styles.header}>
        <View>
          <Text style={styles.exploreTitle}>
            EXPLORE
          </Text>

          <View style={styles.locationRow}>
            <Text style={styles.locationPin}>
              📍
            </Text>

            <Text style={styles.locationText}>
              Aurangabad
            </Text>

            <Text style={styles.locationArrow}>
              ⌄
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.filterButton}
          activeOpacity={0.8}
          onPress={() =>
            loadQuests(false)
          }
        >
          <Text style={styles.filterIcon}>
            {refreshing ? "↻" : "☷"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* =========================
          SEARCH
      ========================= */}

      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>
          ⌕
        </Text>

        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search experiences, places..."
          placeholderTextColor="#79698A"
          style={styles.searchInput}
          autoCorrect={false}
        />

        {searchText.length > 0 && (
          <TouchableOpacity
            onPress={() =>
              setSearchText("")
            }
            style={styles.clearButton}
          >
            <Text style={styles.clearText}>
              ×
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* =========================
          CATEGORIES
      ========================= */}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={
          styles.categoryContent
        }
      >
        {CATEGORIES.map((category) => {
          const active =
            selectedCategory ===
            category;

          return (
            <TouchableOpacity
              key={category}
              activeOpacity={0.8}
              onPress={() => {
                setSelectedCategory(
                  category
                );

                setSelectedQuest(null);
              }}
              style={[
                styles.categoryButton,
                active &&
                  styles.categoryButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  active &&
                    styles.categoryTextActive,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* =========================
          MAP
      ========================= */}

      <View style={styles.mapWrapper}>
        <MapView
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={{
            latitude: 19.8762,
            longitude: 75.3433,
            latitudeDelta: 0.035,
            longitudeDelta: 0.035,
          }}
          showsUserLocation
          showsMyLocationButton
          zoomEnabled
          scrollEnabled
        >
          {filteredQuests.map(
            (quest) => (
              <Marker
                key={quest.id}
                coordinate={{
                  latitude:
                    quest.latitude,
                  longitude:
                    quest.longitude,
                }}
                anchor={{
                  x: 0.5,
                  y: 0.5,
                }}
                tracksViewChanges={
                  true
                }
                onPress={() =>
                  setSelectedQuest(
                    quest
                  )
                }
              >
                <View
                  style={
                    styles.mapMarker
                  }
                >
                  <Image
                    source={
                      quest.marker
                    }
                    style={
                      styles.mapMarkerImage
                    }
                    resizeMode="contain"
                  />
                </View>
              </Marker>
            )
          )}
        </MapView>

        <View
          pointerEvents="none"
          style={styles.questCount}
        >
          <Text
            style={
              styles.questCountText
            }
          >
            {filteredQuests.length}{" "}
            {filteredQuests.length ===
            1
              ? "quest"
              : "quests"}{" "}
            nearby
          </Text>
        </View>
      </View>

      {/* =========================
          SELECTED QUEST
      ========================= */}

      {selectedQuest && (
        <View
          style={
            styles.selectedQuestCard
          }
        >
          <View
            style={
              styles.selectedQuestIcon
            }
          >
            <Text
              style={
                styles.selectedQuestEmoji
              }
              allowFontScaling={false}
            >
              {selectedQuest.icon}
            </Text>
          </View>

          <View
            style={
              styles.selectedQuestInfo
            }
          >
            <Text
              style={
                styles.selectedQuestCategory
              }
            >
              {selectedQuest.category.toUpperCase()}
            </Text>

            <Text
              style={
                styles.selectedQuestTitle
              }
              numberOfLines={1}
            >
              {selectedQuest.title}
            </Text>

            <Text
              style={
                styles.selectedQuestDistance
              }
            >
              📍 {selectedQuest.distance} away
            </Text>
          </View>

          <View
            style={
              styles.selectedQuestRight
            }
          >
            <Text
              style={
                styles.selectedQuestXP
              }
            >
              +{selectedQuest.xp} XP
            </Text>

            <TouchableOpacity
              style={
                styles.viewButton
              }
              activeOpacity={0.8}
              onPress={() =>
                openQuestDetails(
                  selectedQuest
                )
              }
            >
              <Text
                style={
                  styles.viewButtonText
                }
              >
                VIEW
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* =========================
          NEARBY HEADER
      ========================= */}

      <View
        style={styles.nearbyHeader}
      >
        <View>
          <Text
            style={styles.nearbyTitle}
          >
            NEARBY QUESTS
          </Text>

          <Text
            style={
              styles.nearbySubtitle
            }
          >
            Discover adventures around you
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            setSelectedCategory(
              "All"
            );
            setSearchText("");
          }}
        >
          <Text
            style={styles.viewAllText}
          >
            VIEW ALL
          </Text>
        </TouchableOpacity>
      </View>

      {/* =========================
          QUEST CARDS
      ========================= */}

      {filteredQuests.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={
            styles.questCardsContainer
          }
        >
          {filteredQuests.map(
            (quest) => {
              const selected =
                selectedQuest?.id ===
                quest.id;

              return (
                <TouchableOpacity
                  key={quest.id}
                  activeOpacity={0.85}
                  onPress={() =>
                    setSelectedQuest(
                      quest
                    )
                  }
                  onLongPress={() =>
                    openQuestDetails(
                      quest
                    )
                  }
                  style={[
                    styles.questCard,
                    selected &&
                      styles.questCardSelected,
                  ]}
                >
                  <View
                    style={
                      styles.questCardIcon
                    }
                  >
                    <Text
                      style={
                        styles.questCardEmoji
                      }
                      allowFontScaling={
                        false
                      }
                    >
                      {quest.icon}
                    </Text>
                  </View>

                  <Text
                    style={
                      styles.questCardCategory
                    }
                  >
                    {quest.category.toUpperCase()}
                  </Text>

                  <Text
                    style={
                      styles.questCardTitle
                    }
                    numberOfLines={2}
                  >
                    {quest.title}
                  </Text>

                  <View
                    style={
                      styles.questCardBottom
                    }
                  >
                    <Text
                      style={
                        styles.questCardDistance
                      }
                    >
                      {quest.distance}
                    </Text>

                    <Text
                      style={
                        styles.questCardXP
                      }
                    >
                      +{quest.xp} XP
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            }
          )}
        </ScrollView>
      ) : (
        <View
          style={styles.noResults}
        >
          <Text
            style={styles.noResultsIcon}
          >
            🔍
          </Text>

          <Text
            style={
              styles.noResultsTitle
            }
          >
            No quests found
          </Text>

          <Text
            style={
              styles.noResultsSubtitle
            }
          >
            {quests.length === 0
              ? "No active quests are available yet."
              : "Try another category or search"}
          </Text>

          {quests.length === 0 && (
            <TouchableOpacity
              style={
                styles.retryButton
              }
              activeOpacity={0.8}
              onPress={() =>
                loadQuests(true)
              }
            >
              <Text
                style={
                  styles.retryButtonText
                }
              >
                TRY AGAIN
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </ScrollView>
  );
}

/* =====================================================
   STYLES
===================================================== */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#08020F",
  },

  contentContainer: {
    paddingBottom: 120,
  },

  /* LOADING */

  loadingContainer: {
    flex: 1,
    backgroundColor: "#08020F",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },

  loadingTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 18,
  },

  loadingSubtitle: {
    color: "#9787A5",
    fontSize: 12,
    marginTop: 7,
    textAlign: "center",
  },

  /* HEADER */

  header: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  exploreTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
  },

  locationPin: {
    fontSize: 14,
  },

  locationText: {
    color: "#B66CFF",
    fontSize: 17,
    fontWeight: "800",
    marginLeft: 5,
  },

  locationArrow: {
    color: "#806B99",
    fontSize: 20,
    marginLeft: 6,
    marginTop: -3,
  },

  filterButton: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#160923",
    borderWidth: 1.5,
    borderColor: "#7432A5",
    justifyContent: "center",
    alignItems: "center",
  },

  filterIcon: {
    color: "#C179FF",
    fontSize: 25,
    fontWeight: "800",
  },

  /* SEARCH */

  searchContainer: {
    height: 52,
    marginHorizontal: 18,
    marginTop: 4,
    marginBottom: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#43215D",
    backgroundColor: "#12071E",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },

  searchIcon: {
    color: "#A88BBB",
    fontSize: 24,
    marginRight: 8,
  },

  searchInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 14,
    paddingVertical: 0,
  },

  clearButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  clearText: {
    color: "#C179FF",
    fontSize: 24,
    fontWeight: "700",
  },

  /* CATEGORIES */

  categoryScroll: {
    flexGrow: 0,
    marginBottom: 14,
  },

  categoryContent: {
    paddingHorizontal: 18,
    gap: 9,
  },

  categoryButton: {
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#3C2451",
    backgroundColor: "#12071E",
  },

  categoryButtonActive: {
    backgroundColor: "#8B2CFF",
    borderColor: "#B96AFF",
  },

  categoryText: {
    color: "#B8A8C6",
    fontSize: 13,
    fontWeight: "800",
  },

  categoryTextActive: {
    color: "#FFFFFF",
  },

  /* MAP */

  mapWrapper: {
    height: 285,
    marginHorizontal: 18,
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#5C2A7E",
    backgroundColor: "#160923",
  },

  map: {
    ...StyleSheet.absoluteFillObject,
  },

  /* MARKERS */

  mapMarker: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },

  mapMarkerImage: {
    width: 30,
    height: 30,
  },

  /* QUEST COUNT */

  questCount: {
    position: "absolute",
    left: 12,
    bottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor:
      "rgba(15, 5, 25, 0.92)",
    borderWidth: 1,
    borderColor: "#7D3FB0",
  },

  questCountText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  /* SELECTED QUEST */

  selectedQuestCard: {
    minHeight: 104,
    marginHorizontal: 18,
    marginTop: 15,
    padding: 12,
    borderRadius: 18,
    backgroundColor: "#160923",
    borderWidth: 1.5,
    borderColor: "#7B32B0",
    flexDirection: "row",
    alignItems: "center",
  },

  selectedQuestIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#2B1040",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },

  selectedQuestEmoji: {
    fontSize: 25,
  },

  selectedQuestInfo: {
    flex: 1,
    minWidth: 0,
  },

  selectedQuestCategory: {
    color: "#C179FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  selectedQuestTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
    marginTop: 3,
  },

  selectedQuestDistance: {
    color: "#BDAEC9",
    fontSize: 11,
    marginTop: 5,
  },

  selectedQuestRight: {
    alignItems: "flex-end",
    marginLeft: 8,
  },

  selectedQuestXP: {
    color: "#FFB52B",
    fontSize: 11,
    fontWeight: "900",
    marginBottom: 8,
  },

  viewButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#8B2CFF",
  },

  viewButtonText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  /* NEARBY */

  nearbyHeader: {
    marginTop: 24,
    marginBottom: 13,
    paddingHorizontal: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  nearbyTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: 0.6,
  },

  nearbySubtitle: {
    color: "#9787A5",
    fontSize: 12,
    marginTop: 4,
  },

  viewAllText: {
    color: "#C179FF",
    fontSize: 11,
    fontWeight: "900",
  },

  /* QUEST CARDS */

  questCardsContainer: {
    paddingHorizontal: 18,
    gap: 12,
  },

  questCard: {
    width: 170,
    minHeight: 174,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#3D2453",
    backgroundColor: "#12071E",
  },

  questCardSelected: {
    borderColor: "#A94BFF",
    backgroundColor: "#1B0C2B",
  },

  questCardIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },

  questCardEmoji: {
    fontSize: 23,
  },

  questCardCategory: {
    color: "#C179FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  questCardTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "900",
    marginTop: 5,
    flex: 1,
  },

  questCardBottom: {
    marginTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },

  questCardDistance: {
    color: "#B8A8C6",
    fontSize: 11,
  },

  questCardXP: {
    color: "#FFB52B",
    fontSize: 11,
    fontWeight: "900",
  },

  /* NO RESULTS */

  noResults: {
    marginHorizontal: 18,
    paddingVertical: 36,
    paddingHorizontal: 20,
    borderRadius: 18,
    alignItems: "center",
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
  },

  noResultsIcon: {
    fontSize: 28,
  },

  noResultsTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
    marginTop: 8,
  },

  noResultsSubtitle: {
    color: "#A899B4",
    fontSize: 12,
    marginTop: 4,
    textAlign: "center",
  },

  retryButton: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#8B2CFF",
  },

  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
});