import React, { useMemo, useState } from "react";
import { useRouter } from "expo-router";
import {
  Image,
  ImageSourcePropType,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
} from "react-native-maps";

type Quest = {
  id: number;
  title: string;
  category: string;
  xp: number;
  distance: string;
  latitude: number;
  longitude: number;
  icon: string;
  marker: ImageSourcePropType;
};

/* =========================
   MAP MARKERS
========================= */

const MARKERS = {
  cafe: require("../../../assets/markers/quest-cafe.png"),
  sports: require("../../../assets/markers/quest-sports.png"),
  food: require("../../../assets/markers/quest-food.png"),
  outdoor: require("../../../assets/markers/quest-outdoor.png"),
};

/* =========================
   QUEST DATA
========================= */

const QUESTS: Quest[] = [
  {
    id: 1,
    title: "Cafe Aroma Challenge",
    category: "Cafe",
    xp: 150,
    distance: "0.6 km",
    latitude: 19.8762,
    longitude: 75.3433,
    icon: "☕",
    marker: MARKERS.cafe,
  },
  {
    id: 2,
    title: "Football Turf Challenge",
    category: "Sports",
    xp: 120,
    distance: "1.2 km",
    latitude: 19.8815,
    longitude: 75.349,
    icon: "⚽",
    marker: MARKERS.sports,
  },
  {
    id: 3,
    title: "Local Food Explorer",
    category: "Food",
    xp: 100,
    distance: "1.5 km",
    latitude: 19.872,
    longitude: 75.337,
    icon: "🍜",
    marker: MARKERS.food,
  },
  {
    id: 4,
    title: "Hilltop Trek",
    category: "Outdoor",
    xp: 200,
    distance: "2.4 km",
    latitude: 19.889,
    longitude: 75.356,
    icon: "⛰️",
    marker: MARKERS.outdoor,
  },
  {
  id: 5,
  title: "Streak Test Quest",
  category: "Events",
  xp: 10,
  distance: "0.1 km",
  latitude: 19.878,
  longitude: 75.345,
  icon: "🔥",
  marker: MARKERS.outdoor,
},
 {
    id: 6,
    title: "cricket Turf Challenge",
    category: "Sports",
    xp: 120,
    distance: "1.8 km",
    latitude: 19.8815,
    longitude: 75.349,
    icon: "🏏",
    marker: MARKERS.sports,
  },
];


const CATEGORIES = [
  "All",
  "Food",
  "Cafe",
  "Outdoor",
  "Sports",
  "Events",
];

export default function ExploreScreen() {
  const router = useRouter();

  const [selectedCategory, setSelectedCategory] =
    useState("All");

  const [selectedQuest, setSelectedQuest] =
    useState<Quest | null>(null);

  const [searchText, setSearchText] =
    useState("");

  /* =========================
     FILTER
  ========================= */

  const filteredQuests = useMemo(() => {
    const search = searchText
      .trim()
      .toLowerCase();

    return QUESTS.filter((quest) => {
      const matchesCategory =
        selectedCategory === "All" ||
        quest.category === selectedCategory;

      const matchesSearch =
        search.length === 0 ||
        quest.title
          .toLowerCase()
          .includes(search) ||
        quest.category
          .toLowerCase()
          .includes(search);

      return (
        matchesCategory &&
        matchesSearch
      );
    });
  }, [searchText, selectedCategory]);

  /* =========================
     OPEN QUEST DETAILS
  ========================= */

  const openQuestDetails = () => {
    if (!selectedQuest) {
      return;
    }

    router.push({
      pathname: "/quest-details",
      params: {
        id: String(selectedQuest.id),
        title: selectedQuest.title,
        category: selectedQuest.category,
        xp: String(selectedQuest.xp),
        distance: selectedQuest.distance,
        icon: selectedQuest.icon,
      },
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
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
        >
          <Text style={styles.filterIcon}>
            ☷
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
            onPress={() => setSearchText("")}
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
            selectedCategory === category;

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
          {filteredQuests.map((quest) => (
            <Marker
              key={quest.id}
              coordinate={{
                latitude: quest.latitude,
                longitude: quest.longitude,
              }}
              anchor={{
                x: 0.5,
                y: 0.5,
              }}
              tracksViewChanges={true}
              onPress={() =>
                setSelectedQuest(quest)
              }
            >
              <View style={styles.mapMarker}>
                <Image
                  source={quest.marker}
                  style={styles.mapMarkerImage}
                  resizeMode="contain"
                />
              </View>
            </Marker>
          ))}
        </MapView>

        <View
          pointerEvents="none"
          style={styles.questCount}
        >
          <Text style={styles.questCountText}>
            {filteredQuests.length}{" "}
            {filteredQuests.length === 1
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
        <View style={styles.selectedQuestCard}>
          <View style={styles.selectedQuestIcon}>
            <Text
              style={styles.selectedQuestEmoji}
              allowFontScaling={false}
            >
              {selectedQuest.icon}
            </Text>
          </View>

          <View style={styles.selectedQuestInfo}>
            <Text
              style={
                styles.selectedQuestCategory
              }
            >
              {selectedQuest.category.toUpperCase()}
            </Text>

            <Text
              style={styles.selectedQuestTitle}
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

          <View style={styles.selectedQuestRight}>
            <Text style={styles.selectedQuestXP}>
              +{selectedQuest.xp} XP
            </Text>

            {/* REAL VIEW BUTTON */}

<TouchableOpacity
  style={styles.viewButton}
  activeOpacity={0.8}
  onPress={() => {
    if (!selectedQuest) return;

    router.push({
      pathname: "/quest-details",
      params: {
        title: selectedQuest.title,
        category: selectedQuest.category,
        xp: String(selectedQuest.xp),
        distance: selectedQuest.distance,
        icon: selectedQuest.icon,
      },
    });
  }}
>
  <Text style={styles.viewButtonText}>VIEW</Text>
</TouchableOpacity>
          </View>
        </View>
      )}

      {/* =========================
          NEARBY HEADER
      ========================= */}

      <View style={styles.nearbyHeader}>
        <View>
          <Text style={styles.nearbyTitle}>
            NEARBY QUESTS
          </Text>

          <Text style={styles.nearbySubtitle}>
            Discover adventures around you
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            // Handle view all press
          }}
        >
          <Text style={styles.viewAllText}>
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
          {filteredQuests.map((quest) => {
            const selected =
              selectedQuest?.id === quest.id;

            return (
              <TouchableOpacity
                key={quest.id}
                activeOpacity={0.85}
                onPress={() =>
                  setSelectedQuest(quest)
                }
                style={[
                  styles.questCard,
                  selected &&
                    styles.questCardSelected,
                ]}
              >
                <View
                  style={styles.questCardIcon}
                >
                  <Text
                    style={
                      styles.questCardEmoji
                    }
                    allowFontScaling={false}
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
                  style={styles.questCardTitle}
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
                    style={styles.questCardXP}
                  >
                    +{quest.xp} XP
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : (
        <View style={styles.noResults}>
          <Text style={styles.noResultsIcon}>
            🔍
          </Text>

          <Text style={styles.noResultsTitle}>
            No quests found
          </Text>

          <Text
            style={styles.noResultsSubtitle}
          >
            Try another category or search
          </Text>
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
  },
});
