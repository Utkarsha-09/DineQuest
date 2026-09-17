import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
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
  DineQuestTransitionLoader,
  FilterChip,
  QuestCard,
  QuestCardData,
  SearchBar,
  SectionHeader,
} from "../../components/dinequest";
import { useScreenTransition } from "../../hooks/useScreenTransition";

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

const CATEGORIES = ["All", "Food", "Cafés", "Culture", "Outdoors"];

// Night Luxe Warm Charcoal Dark Map Styling — High legibility with distinct roads, water, and typography
const DARK_MAP_STYLE = [
  // 1. Base Dark Canvas
  {
    elementType: "geometry",
    stylers: [{ color: "#141412" }],
  },
  // 2. Global Text Stems & Fill
  {
    elementType: "labels.text.stroke",
    stylers: [{ color: "#0B0B0A" }, { weight: 2 }],
  },
  {
    elementType: "labels.text.fill",
    stylers: [{ color: "#B2AEA4" }],
  },
  // 3. Administrative / Localities
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#F5F1E8" }],
  },
  {
    featureType: "administrative.neighborhood",
    elementType: "labels.text.fill",
    stylers: [{ color: "#D1CDC7" }],
  },
  // 4. Points of Interest & Parks
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#1A1A18" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#8E8B82" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#182017" }],
  },
  {
    featureType: "poi.park",
    elementType: "labels.text.fill",
    stylers: [{ color: "#6A7D68" }],
  },
  // 5. Road Networks — Visible, High-Contrast Warm Charcoal & Linen
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#242420" }],
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#171715" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#9E9B93" }],
  },
  {
    featureType: "road.arterial",
    elementType: "geometry",
    stylers: [{ color: "#2E2D27" }],
  },
  {
    featureType: "road.arterial",
    elementType: "geometry.stroke",
    stylers: [{ color: "#1A1A17" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#3D3C33" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#1C1C18" }],
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.fill",
    stylers: [{ color: "#F5F1E8" }],
  },
  // 6. Transit Lines & Stations
  {
    featureType: "transit",
    elementType: "geometry",
    stylers: [{ color: "#1D1C19" }],
  },
  {
    featureType: "transit.station",
    elementType: "labels.text.fill",
    stylers: [{ color: "#B2AEA4" }],
  },
  // 7. Water Bodies — Distinguishable Charcoal-Navy with Contrast
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#111822" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#748698" }],
  },
];

const getIconForCategory = (category: string): string => {
  const normalized = category.toLowerCase();
  if (normalized.includes("cafe") || normalized.includes("coffee")) return "☕";
  if (normalized.includes("food") || normalized.includes("restaurant") || normalized.includes("dining")) return "🍜";
  if (normalized.includes("heritage") || normalized.includes("monument") || normalized.includes("culture")) return "🏛️";
  if (normalized.includes("outdoor") || normalized.includes("nature") || normalized.includes("sport")) return "🌿";
  return "📍";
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
  const [loadError, setLoadError] = useState<string | null>(null);
  const showLoader = useScreenTransition(650);

  const explorerCity = user?.city || "Aurangabad";

  const loadQuests = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setLoadError(null);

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

          const img =
            (experience as any).image ||
            (experience as any).imageUrl ||
            (quest as any).image ||
            (quest as any).imageUrl;

          return {
            id: String(quest._id),
            title: quest.title || "Urban Adventure",
            description:
              quest.description || "Explore this destination and earn rewards.",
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
            image: img,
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
      setLoadError(message);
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
      const catLower = quest.category.toLowerCase();
      const selLower = selectedCategory.toLowerCase();

      let matchesCategory = selectedCategory === "All";
      if (!matchesCategory) {
        if (selLower === "cafés" || selLower === "cafe") {
          matchesCategory = catLower.includes("cafe") || catLower.includes("coffee");
        } else if (selLower === "food") {
          matchesCategory = catLower.includes("food") || catLower.includes("dining") || catLower.includes("restaurant");
        } else if (selLower === "culture") {
          matchesCategory = catLower.includes("culture") || catLower.includes("heritage") || catLower.includes("monument");
        } else if (selLower === "outdoors") {
          matchesCategory = catLower.includes("outdoor") || catLower.includes("park") || catLower.includes("nature") || catLower.includes("sport");
        } else {
          matchesCategory = catLower.includes(selLower);
        }
      }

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
        ...(typeof quest.image === "string" ? { image: quest.image } : {}),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {showLoader && (
        <DineQuestTransitionLoader
          visible={showLoader}
          icon="globe-outline"
          title="Opening Explore"
          duration={650}
        />
      )}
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
            <Text style={styles.title}>Explore</Text>
            <Text style={styles.subtitle}>
              Discover places, food, and experiences around you.
            </Text>
            <View style={styles.cityRow}>
              <Ionicons name="location-sharp" size={12} color={Colors.accentPrimary} />
              <Text style={styles.cityText}>{explorerCity}</Text>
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
              accessibilityLabel="Refresh quests"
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
            placeholder="Search places, food, or quests..."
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
                provider={PROVIDER_GOOGLE}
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
                loadingEnabled
                loadingIndicatorColor={Colors.accentPrimary}
                loadingBackgroundColor={Colors.surfaceCard}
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
                  {filteredQuests.length === 1 ? "QUEST" : "QUESTS"} NEARBY
                </Text>
              </View>
            </View>

            {/* Selected Quest Floating Discovery Card */}
            {selectedQuest && (
              <View style={styles.selectedQuestCard}>
                <View style={styles.selectedCardHeader}>
                  <View style={styles.selectedCardIcon}>
                    <Text style={styles.selectedCardEmoji}>{selectedQuest.icon}</Text>
                  </View>
                  <View style={styles.selectedCardInfo}>
                    <Text style={styles.selectedCardCategory}>
                      {selectedQuest.category.toUpperCase()}
                    </Text>
                    <Text style={styles.selectedCardTitle} numberOfLines={1}>
                      {selectedQuest.title}
                    </Text>
                    <Text style={styles.selectedCardVenue}>
                      {selectedQuest.experienceName} • {selectedQuest.distance}
                    </Text>
                  </View>
                  <View style={styles.selectedCardReward}>
                    <Text style={styles.selectedCardXP}>+{selectedQuest.xp} XP</Text>
                  </View>
                </View>

                <View style={styles.selectedCardActionRow}>
                  <DineQuestButton
                    label="CLOSE"
                    variant="ghost"
                    size="sm"
                    onPress={() => setSelectedQuest(null)}
                    style={styles.dismissBtn}
                  />
                  <DineQuestButton
                    label="EXPLORE QUEST →"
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
            title="Quests Around You"
            subtitle={`${filteredQuests.length} ${filteredQuests.length === 1 ? "adventure" : "adventures"} waiting`}
            badge={filteredQuests.length > 0 ? filteredQuests.length : undefined}
          />

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={Colors.accentPrimary} />
              <Text style={styles.loadingText}>Discovering nearby quests...</Text>
            </View>
          ) : loadError && filteredQuests.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="cloud-offline-outline" size={36} color={Colors.textTertiary} />
              <Text style={styles.emptyTitle}>COULDN'T LOAD QUESTS</Text>
              <Text style={styles.emptySubtitle}>
                Check your connection and try again.
              </Text>
              <DineQuestButton
                label="RETRY"
                variant="primary"
                size="sm"
                onPress={() => loadQuests(true)}
                style={styles.resetBtn}
              />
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
              <Text style={styles.emptyTitle}>NO QUESTS NEARBY</Text>
              <Text style={styles.emptySubtitle}>
                Try another area or clear your filters.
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
    alignItems: "flex-start",
    marginBottom: Spacing.md,
  },
  headerLeft: {
    flex: 1,
    marginRight: Spacing.md,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.tight,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    marginTop: 2,
    marginBottom: Spacing.xs,
  },
  cityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  cityText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: 4,
  },
  modeToggle: {
    flexDirection: "row",
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.sm,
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
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  searchSection: {
    marginBottom: Spacing.sm,
  },
  categoriesSection: {
    marginBottom: Spacing.md,
  },
  categoryRail: {
    flexDirection: "row",
    gap: Spacing.xs,
    paddingVertical: Spacing.xxs,
  },
  mapSection: {
    marginBottom: Spacing.xl,
  },
  mapWrapper: {
    height: 240,
    borderRadius: Radii.lg,
    overflow: "hidden",
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    position: "relative",
    backgroundColor: Colors.surfaceCard,
  },
  map: {
    width: "100%",
    height: "100%",
  },
  markerContainer: {
    alignItems: "center",
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.full,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    padding: 5,
    ...Elevation.card,
  },
  markerContainerSelected: {
    borderColor: Colors.accentPrimary,
    backgroundColor: Colors.surfaceCard,
  },
  markerEmoji: {
    fontSize: 16,
  },
  markerXPTag: {
    position: "absolute",
    top: -8,
    right: -12,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.full,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: Borders.hairline,
    borderColor: "rgba(245, 185, 66, 0.4)",
  },
  markerXPTagSelected: {
    backgroundColor: Colors.accentPrimary,
    borderColor: Colors.accentPrimary,
  },
  markerXPText: {
    color: Colors.accentReward,
    fontSize: 9,
    fontWeight: Typography.weights.bold,
  },
  markerXPTextSelected: {
    color: Colors.textInverse,
  },
  mapCounterBadge: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xxs,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.accentPrimary,
  },
  mapCounterText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  selectedQuestCard: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    ...Elevation.card,
  },
  selectedCardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  selectedCardIcon: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  selectedCardEmoji: {
    fontSize: 22,
  },
  selectedCardInfo: {
    flex: 1,
  },
  selectedCardCategory: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  selectedCardTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
    marginTop: 1,
  },
  selectedCardVenue: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    marginTop: 2,
  },
  selectedCardReward: {
    marginLeft: Spacing.xs,
  },
  selectedCardXP: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
  },
  selectedCardActionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: Borders.hairline,
    borderTopColor: Colors.borderSubtle,
  },
  dismissBtn: {
    minWidth: 70,
  },
  briefingBtn: {
    flex: 1,
  },
  resultsSection: {
    marginBottom: Spacing.xl,
  },
  questFeed: {
    gap: Spacing.sm,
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
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    gap: Spacing.xs,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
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
    height: Spacing.lg,
  },
});