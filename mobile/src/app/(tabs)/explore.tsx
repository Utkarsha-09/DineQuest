import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import MapView, { Marker } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import { useUser } from "../../context/UserContext";
import { apiRequest } from "../../services/api";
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
  FilterChip,
  QuestCard,
  QuestCardData,
  SearchBar,
  SectionHeader,
} from "../../components/dinequest";

export interface Quest extends QuestCardData {
  latitude: number;
  longitude: number;
  icon: string;
  badgeName: string;
  questType: string;
  experienceId: string;
  experienceName: string;
  address: string;
  city: string;
  description: string;
}

interface BackendExperience {
  _id?: string;
  name?: string;
  category?: string;
  description?: string;
  address?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
}

interface BackendQuest {
  _id: string;
  title: string;
  description: string;
  experience?: BackendExperience | null;
  xpReward?: number;
  badgeName?: string;
  difficulty?: string;
  questType?: string;
  isActive?: boolean;
}

const CATEGORIES = ["All", "Food", "Cafe", "Outdoor", "Sports", "Events"];

// Tactical Dark Map Styling
const DARK_MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#121418" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0A0B0D" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8E929B" }] },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#F4F4F2" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#A0A4AB" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#181B22" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#242830" }],
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#1A1D23" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#2E333D" }],
  },
  {
    featureType: "transit",
    elementType: "geometry",
    stylers: [{ color: "#1F232B" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0A0B0D" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#5E626C" }],
  },
];

const getIconForCategory = (category: string): string => {
  const normalized = category.toLowerCase();
  if (normalized.includes("cafe") || normalized.includes("coffee")) return "☕";
  if (normalized.includes("sport") || normalized.includes("football") || normalized.includes("cricket")) return "⚽";
  if (normalized.includes("food") || normalized.includes("restaurant")) return "🍜";
  if (normalized.includes("event")) return "🎉";
  return "🗺️";
};

export default function ExploreScreen() {
  const router = useRouter();
  const { user } = useUser();

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedQuest, setSelectedQuest] = useState<Quest | null>(null);
  const [searchText, setSearchText] = useState("");
  const [quests, setQuests] = useState<Quest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<"both" | "list">("both");

  const explorerCity = user?.city || "Your Sector";

  const loadQuests = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const result = await apiRequest("/api/quests");

      if (!result) {
        throw new Error("No response received from server.");
      }

      const backendQuests: BackendQuest[] = Array.isArray(result.quests)
        ? result.quests
        : [];

      const mappedQuests: Quest[] = backendQuests
        .filter((q) => q && q._id && q.experience)
        .map((quest) => {
          const experience = quest.experience!;
          const category = experience.category || "Adventure";
          const latitude =
            typeof experience.latitude === "number"
              ? experience.latitude
              : 19.8762;
          const longitude =
            typeof experience.longitude === "number"
              ? experience.longitude
              : 75.3433;

          return {
            id: String(quest._id),
            title: quest.title || "Untitled Quest",
            description:
              quest.description || "Complete this adventure and earn XP.",
            category,
            xp: typeof quest.xpReward === "number" ? quest.xpReward : 100,
            distance: "Nearby",
            latitude,
            longitude,
            icon: getIconForCategory(category),
            badgeName: quest.badgeName || "",
            difficulty: quest.difficulty || "Easy",
            questType: quest.questType || "Daily",
            experienceId: experience._id ? String(experience._id) : "",
            experienceName: experience.name || "Experience",
            address: experience.address || "",
            city: experience.city || "",
          };
        });

      setQuests(mappedQuests);

      setSelectedQuest((current) => {
        if (!current) return null;
        return mappedQuests.some((q) => q.id === current.id) ? current : null;
      });
    } catch (error) {
      console.error("Load quests error:", error);
      const message =
        error instanceof Error ? error.message : "Unable to load quests.";
      Alert.alert("Unable to Load Quests", message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadQuests(true);
  }, [loadQuests]);

  const filteredQuests = useMemo(() => {
    const search = searchText.trim().toLowerCase();

    return quests.filter((quest) => {
      const matchesCategory =
        selectedCategory === "All" ||
        quest.category.toLowerCase() === selectedCategory.toLowerCase();

      const matchesSearch =
        search.length === 0 ||
        quest.title.toLowerCase().includes(search) ||
        quest.category.toLowerCase().includes(search) ||
        quest.experienceName.toLowerCase().includes(search) ||
        quest.address.toLowerCase().includes(search);

      return matchesCategory && matchesSearch;
    });
  }, [quests, searchText, selectedCategory]);

  const openQuestDetails = (quest: Quest) => {
    router.push({
      pathname: "/quest-details",
      params: {
        id: String(quest.id),
        title: quest.title,
        category: quest.category,
        xp: String(quest.xp),
        distance: quest.distance,
        icon: quest.icon,
        description: quest.description,
        experienceId: quest.experienceId,
        experienceName: quest.experienceName,
        address: quest.address,
        city: quest.city,
        difficulty: quest.difficulty,
        questType: quest.questType,
        badgeName: quest.badgeName,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadQuests(false)}
            tintColor={Colors.accentPrimary}
            colors={[Colors.accentPrimary]}
          />
        }
      >
        {/* ===================================================
            A. HEADER
        =================================================== */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>EXPLORE</Text>
            <View style={styles.sectorChip}>
              <Ionicons name="location-sharp" size={11} color={Colors.accentPrimary} />
              <Text style={styles.sectorText}>{explorerCity.toUpperCase()}</Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            {/* View Mode Toggle */}
            <View style={styles.modeToggle}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Map view"
                onPress={() => setViewMode("both")}
                style={[
                  styles.toggleBtn,
                  viewMode === "both" && styles.toggleBtnActive,
                ]}
              >
                <Ionicons
                  name="map"
                  size={14}
                  color={viewMode === "both" ? Colors.textInverse : Colors.textSecondary}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="List view only"
                onPress={() => setViewMode("list")}
                style={[
                  styles.toggleBtn,
                  viewMode === "list" && styles.toggleBtnActive,
                ]}
              >
                <Ionicons
                  name="list"
                  size={14}
                  color={viewMode === "list" ? Colors.textInverse : Colors.textSecondary}
                />
              </Pressable>
            </View>

            {/* Refresh Button */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refresh missions"
              onPress={() => loadQuests(false)}
              style={({ pressed }) => [styles.refreshBtn, pressed && styles.pressed]}
            >
              <Ionicons
                name="sync-outline"
                size={16}
                color={Colors.textSecondary}
              />
            </Pressable>
          </View>
        </View>

        {/* ===================================================
            B. SEARCH BAR
        =================================================== */}
        <View style={styles.searchSection}>
          <SearchBar
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search missions, venues, categories..."
          />
        </View>

        {/* ===================================================
            C. CATEGORY FILTERS RAIL
        =================================================== */}
        <View style={styles.categoriesSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRail}
          >
            {CATEGORIES.map((category) => (
              <FilterChip
                key={category}
                label={category}
                selected={selectedCategory === category}
                onPress={() => {
                  setSelectedCategory(category);
                  setSelectedQuest(null);
                }}
              />
            ))}
          </ScrollView>
        </View>

        {/* ===================================================
            D. MAP VIEW SECTION
        =================================================== */}
        {viewMode === "both" && (
          <View style={styles.mapSection}>
            <View style={styles.mapWrapper}>
              <MapView
                style={styles.map}
                customMapStyle={DARK_MAP_STYLE}
                initialRegion={{
                  latitude: 19.8762,
                  longitude: 75.3433,
                  latitudeDelta: 0.045,
                  longitudeDelta: 0.045,
                }}
                zoomEnabled
                scrollEnabled
              >
                {filteredQuests.map((quest) => {
                  const isSelected = selectedQuest?.id === quest.id;

                  return (
                    <Marker
                      key={quest.id}
                      coordinate={{
                        latitude: quest.latitude,
                        longitude: quest.longitude,
                      }}
                      anchor={{ x: 0.5, y: 0.5 }}
                      onPress={() => setSelectedQuest(quest)}
                    >
                      <View
                        style={[
                          styles.markerContainer,
                          isSelected && styles.markerContainerSelected,
                        ]}
                      >
                        <Text style={styles.markerEmoji}>{quest.icon}</Text>
                        <View
                          style={[
                            styles.markerXPTag,
                            isSelected && styles.markerXPTagSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.markerXPText,
                              isSelected && styles.markerXPTextSelected,
                            ]}
                          >
                            +{quest.xp}
                          </Text>
                        </View>
                      </View>
                    </Marker>
                  );
                })}
              </MapView>

              {/* Map Floating Counter Badge */}
              <View pointerEvents="none" style={styles.mapCounterBadge}>
                <View style={styles.pulseDot} />
                <Text style={styles.mapCounterText}>
                  {filteredQuests.length}{" "}
                  {filteredQuests.length === 1 ? "MISSION" : "MISSIONS"} IN SECTOR
                </Text>
              </View>
            </View>

            {/* Selected Quest Floating HUD Card */}
            {selectedQuest && (
              <View style={styles.selectedHUDCard}>
                <View style={styles.selectedHUDHeader}>
                  <View style={styles.selectedHUDIcon}>
                    <Text style={styles.selectedHUDEmoji}>{selectedQuest.icon}</Text>
                  </View>
                  <View style={styles.selectedHUDInfo}>
                    <Text style={styles.selectedHUDCategory}>
                      {selectedQuest.category.toUpperCase()}
                    </Text>
                    <Text style={styles.selectedHUDTitle} numberOfLines={1}>
                      {selectedQuest.title}
                    </Text>
                    <Text style={styles.selectedHUDVenue}>
                      {selectedQuest.experienceName} • {selectedQuest.distance}
                    </Text>
                  </View>
                  <View style={styles.selectedHUDReward}>
                    <Text style={styles.selectedHUDXP}>+{selectedQuest.xp} XP</Text>
                  </View>
                </View>

                <View style={styles.selectedHUDActionRow}>
                  <DineQuestButton
                    label="DISMISS"
                    variant="ghost"
                    size="sm"
                    onPress={() => setSelectedQuest(null)}
                    style={styles.dismissBtn}
                  />
                  <DineQuestButton
                    label="MISSION BRIEFING →"
                    variant="primary"
                    size="sm"
                    onPress={() => openQuestDetails(selectedQuest)}
                    style={styles.briefingBtn}
                  />
                </View>
              </View>
            )}
          </View>
        )}

        {/* ===================================================
            E. QUEST RESULTS FEED
        =================================================== */}
        <View style={styles.resultsSection}>
          <SectionHeader
            title="Sector Missions"
            subtitle={`${filteredQuests.length} available expeditions`}
            badge={filteredQuests.length}
          />

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={Colors.accentPrimary} />
              <Text style={styles.loadingText}>Calibrating sector coordinates...</Text>
            </View>
          ) : filteredQuests.length > 0 ? (
            <View style={styles.questFeed}>
              {filteredQuests.map((quest) => (
                <QuestCard
                  key={quest.id}
                  quest={quest}
                  onPress={() => openQuestDetails(quest)}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="location-outline" size={36} color={Colors.textTertiary} />
              <Text style={styles.emptyTitle}>NO MISSIONS FOUND IN THIS SECTOR</Text>
              <Text style={styles.emptySubtitle}>
                Try broadening your keyword search or switching to another category.
              </Text>
              <DineQuestButton
                label="RESET FILTERS"
                variant="secondary"
                size="sm"
                onPress={() => {
                  setSelectedCategory("All");
                  setSearchText("");
                }}
                style={styles.resetBtn}
              />
            </View>
          )}
        </View>

        <View style={styles.footerSpace} />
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
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.huge,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  headerLeft: {
    gap: Spacing.xxs,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.tight,
  },
  sectorChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xxs,
  },
  sectorText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  modeToggle: {
    flexDirection: "row",
    backgroundColor: Colors.surfaceInteractive,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: 2,
  },
  toggleBtn: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  toggleBtnActive: {
    backgroundColor: Colors.accentPrimary,
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceInteractive,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.8,
  },
  searchSection: {
    marginBottom: Spacing.md,
  },
  categoriesSection: {
    marginBottom: Spacing.lg,
  },
  categoryRail: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingVertical: Spacing.xxs,
  },
  mapSection: {
    marginBottom: Spacing.xl,
  },
  mapWrapper: {
    height: 240,
    borderRadius: Radii.xl,
    overflow: "hidden",
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surfaceElevated,
    position: "relative",
    ...Elevation.card,
  },
  map: {
    width: "100%",
    height: "100%",
  },
  mapCounterBadge: {
    position: "absolute",
    top: Spacing.md,
    left: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: Colors.surfaceTranslucent,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.sm,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentPrimary,
  },
  mapCounterText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
  },
  markerContainer: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    borderRadius: Radii.md,
    padding: 6,
    ...Elevation.card,
  },
  markerContainerSelected: {
    borderColor: Colors.accentPrimary,
    backgroundColor: Colors.surfaceInteractive,
    transform: [{ scale: 1.15 }],
    ...Elevation.glowLime,
  },
  markerEmoji: {
    fontSize: 16,
  },
  markerXPTag: {
    backgroundColor: "rgba(255, 184, 0, 0.2)",
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: Radii.sm,
    marginTop: 2,
  },
  markerXPTagSelected: {
    backgroundColor: Colors.accentPrimary,
  },
  markerXPText: {
    color: Colors.accentReward,
    fontSize: 8,
    fontWeight: Typography.weights.black,
  },
  markerXPTextSelected: {
    color: Colors.textInverse,
  },
  selectedHUDCard: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
    padding: Spacing.md,
    ...Elevation.glowLime,
  },
  selectedHUDHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  selectedHUDIcon: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  selectedHUDEmoji: {
    fontSize: 22,
  },
  selectedHUDInfo: {
    flex: 1,
  },
  selectedHUDCategory: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  selectedHUDTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
    marginTop: 2,
  },
  selectedHUDVenue: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    marginTop: 2,
  },
  selectedHUDReward: {
    alignItems: "flex-end",
    paddingLeft: Spacing.sm,
  },
  selectedHUDXP: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
  },
  selectedHUDActionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: Spacing.sm,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: Borders.hairline,
    borderTopColor: Colors.borderSubtle,
  },
  dismissBtn: {
    minHeight: 34,
    paddingHorizontal: Spacing.sm,
  },
  briefingBtn: {
    minHeight: 34,
    paddingHorizontal: Spacing.md,
  },
  resultsSection: {
    marginBottom: Spacing.xl,
  },
  questFeed: {
    gap: Spacing.md,
  },
  loadingContainer: {
    paddingVertical: Spacing.xxxl,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxxl,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    gap: Spacing.xs,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
    marginTop: Spacing.xs,
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
    lineHeight: Typography.lineHeights.bodySm,
    maxWidth: 280,
  },
  resetBtn: {
    marginTop: Spacing.sm,
  },
  footerSpace: {
    height: 40,
  },
});