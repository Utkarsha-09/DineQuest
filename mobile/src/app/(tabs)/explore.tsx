import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import {
  DiscoveryItem,
  fetchDiscoveryMap,
} from "../../services/discovery";

// Safe dynamic require for expo-location
let LocationModule: any = null;
try {
  LocationModule = require("expo-location");
} catch {
  LocationModule = null;
}

const CANONICAL_CATEGORIES = [
  "ALL",
  "FOOD",
  "CAFES",
  "OUTDOORS",
  "CULTURE",
  "SPORTS",
  "EVENTS",
];

// Night Luxe Warm Charcoal Dark Map Styling
const DARK_MAP_STYLE = [
  {
    elementType: "geometry",
    stylers: [{ color: "#141412" }],
  },
  {
    elementType: "labels.text.stroke",
    stylers: [{ color: "#0B0B0A" }, { weight: 2 }],
  },
  {
    elementType: "labels.text.fill",
    stylers: [{ color: "#B2AEA4" }],
  },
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
  const norm = category.toUpperCase();
  if (norm === "CAFE") return "☕";
  if (norm === "FOOD") return "🍜";
  if (norm === "CULTURE") return "🏛️";
  if (norm === "OUTDOORS") return "🌿";
  if (norm === "SPORTS") return "⚽";
  if (norm === "EVENTS") return "✨";
  return "📍";
};

export default function ExploreScreen() {
  const router = useRouter();
  const { user } = useUser();
  const mapRef = useRef<MapView | null>(null);

  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedItem, setSelectedItem] = useState<DiscoveryItem | null>(null);
  const [searchText, setSearchText] = useState("");
  const [hideCompleted, setHideCompleted] = useState(false);
  const [items, setItems] = useState<DiscoveryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<"both" | "list">("both");
  const [loadError, setLoadError] = useState<string | null>(null);
  const showLoader = useScreenTransition(650);

  // Device GPS State
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [hasLocationPermission, setHasLocationPermission] = useState<
    boolean | null
  >(null);

  const explorerCity = user?.city || "Discover Citywide";

  // 1. Acquire real device location (never invent a location)
  useEffect(() => {
    let isMounted = true;

    async function acquireLocation() {
      if (
        LocationModule &&
        typeof LocationModule.requestForegroundPermissionsAsync === "function"
      ) {
        try {
          const { status } =
            await LocationModule.requestForegroundPermissionsAsync();
          if (!isMounted) return;

          if (status === "granted") {
            setHasLocationPermission(true);
            const loc = await LocationModule.getCurrentPositionAsync({
              accuracy: LocationModule.Accuracy?.Balanced || 3,
            });
            if (isMounted && loc?.coords) {
              setUserLocation({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
              });
            }
          } else {
            setHasLocationPermission(false);
          }
        } catch {
          if (isMounted) setHasLocationPermission(false);
        }
      } else {
        if (isMounted) setHasLocationPermission(false);
      }
    }

    acquireLocation();

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Load discovery map items
  const loadMapItems = useCallback(
    async (showLoadingSpinner = true, categoryOverride?: string) => {
      try {
        if (showLoadingSpinner) {
          setLoading(true);
        } else {
          setRefreshing(true);
        }
        setLoadError(null);

        const currentCat =
          categoryOverride !== undefined ? categoryOverride : selectedCategory;
        const mappedCat = currentCat === "CAFES" ? "CAFE" : currentCat;

        // When user coordinates are available, pass them to API for proximity query
        const params: any = {
          category: mappedCat !== "ALL" ? mappedCat : undefined,
        };

        if (userLocation) {
          params.lat = userLocation.latitude;
          params.lng = userLocation.longitude;
          params.radius = 25000; // 25 km radius
        }

        const res = await fetchDiscoveryMap(params);

        if (res && Array.isArray(res.items)) {
          setItems(res.items);
          setSelectedItem((current) => {
            if (!current) return null;
            return res.items.some((i) => i.id === current.id) ? current : null;
          });
        } else {
          setItems([]);
        }
      } catch (error) {
        console.warn("Load discovery map error:", error);
        setLoadError("Unable to load nearby destinations.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedCategory, userLocation]
  );

  // Trigger loading when userLocation is resolved or on category change
  useEffect(() => {
    loadMapItems(true);
  }, [loadMapItems]);

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    setSelectedItem(null);
    loadMapItems(false, cat);
  };

  // Filter items in memory for fast text search and completion status
  const filteredItems = useMemo(() => {
    let result = items;
    if (hideCompleted) {
      result = result.filter((item) => !item.isCompleted);
    }

    const search = searchText.trim().toLowerCase();
    if (!search) return result;

    return result.filter((item) => {
      return (
        item.title.toLowerCase().includes(search) ||
        item.category.toLowerCase().includes(search) ||
        item.venueName.toLowerCase().includes(search) ||
        item.location.toLowerCase().includes(search) ||
        item.description.toLowerCase().includes(search)
      );
    });
  }, [items, searchText, hideCompleted]);

  // Compute map region: center on user location or first discoverable item
  const mapRegion = useMemo(() => {
    if (userLocation) {
      return {
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      };
    }

    const firstValid = items.find(
      (i) => i.coordinates && typeof i.coordinates.latitude === "number"
    );
    if (firstValid?.coordinates) {
      return {
        latitude: firstValid.coordinates.latitude,
        longitude: firstValid.coordinates.longitude,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      };
    }

    return {
      latitude: 19.8762,
      longitude: 75.3433,
      latitudeDelta: 0.12,
      longitudeDelta: 0.12,
    };
  }, [userLocation, items]);

  const openItemDetails = (item: DiscoveryItem) => {
    if (item.questId) {
      router.push({
        pathname: "/quest-details",
        params: {
          id: item.questId,
          title: item.title,
          category: item.category,
          xp: String(item.xpReward),
          distance: item.distance || "Nearby",
          icon: getIconForCategory(item.category),
          description: item.description,
          experienceId: item.experienceId,
          experienceName: item.venueName,
          address: item.address,
          city: item.city,
          difficulty: item.difficulty,
          questType: item.questType,
          badgeName: item.badgeName,
          ...(item.image ? { image: item.image } : {}),
        },
      });
    } else if (item.isBookable) {
      router.push({
        pathname: "/experience-activities" as any,
        params: {
          experienceId: item.experienceId,
          experienceName: item.venueName,
          category: item.category,
          address: item.address,
          city: item.city,
        },
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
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
            onRefresh={() => loadMapItems(false)}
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
              <Ionicons
                name="location-sharp"
                size={12}
                color={Colors.accentPrimary}
              />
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
                  color={
                    viewMode === "both"
                      ? Colors.textInverse
                      : Colors.textSecondary
                  }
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
                  color={
                    viewMode === "list"
                      ? Colors.textInverse
                      : Colors.textSecondary
                  }
                />
              </Pressable>
            </View>

            {/* Refresh Button */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refresh destinations"
              onPress={() => loadMapItems(false)}
              style={({ pressed }) => [
                styles.refreshBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="sync-outline"
                size={16}
                color={Colors.textSecondary}
              />
            </Pressable>
          </View>
        </View>

        {/* Location Notice Banner if permission is not granted */}
        {hasLocationPermission === false && (
          <View style={styles.locationNoticeBox}>
            <Ionicons
              name="location-outline"
              size={16}
              color={Colors.accentReward}
            />
            <Text style={styles.locationNoticeText}>
              Location disabled. Showing all city destinations.
            </Text>
          </View>
        )}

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
            C. CANONICAL CATEGORY FILTERS RAIL
        =================================================== */}
        <View style={styles.categoriesSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRail}
          >
            {CANONICAL_CATEGORIES.map((cat) => (
              <FilterChip
                key={cat}
                label={cat}
                selected={selectedCategory === cat}
                onPress={() => handleSelectCategory(cat)}
              />
            ))}
            <FilterChip
              label={hideCompleted ? "UNCOMPLETED ONLY ✓" : "HIDE COMPLETED"}
              selected={hideCompleted}
              onPress={() => setHideCompleted((prev) => !prev)}
            />
          </ScrollView>
        </View>

        {/* ===================================================
            D. MAP VIEW SECTION
        =================================================== */}
        {viewMode === "both" && (
          <View style={styles.mapSection}>
            <View style={styles.mapWrapper}>
              <MapView
                ref={mapRef}
                provider={PROVIDER_GOOGLE}
                style={styles.map}
                customMapStyle={DARK_MAP_STYLE}
                initialRegion={mapRegion}
                zoomEnabled
                scrollEnabled
                loadingEnabled
                loadingIndicatorColor={Colors.accentPrimary}
                loadingBackgroundColor={Colors.surfaceCard}
              >
                {filteredItems
                  .filter((item) => item.coordinates)
                  .map((item) => {
                    const isSelected = selectedItem?.id === item.id;
                    const icon = getIconForCategory(item.category);

                    return (
                      <Marker
                        key={item.id}
                        coordinate={{
                          latitude: item.coordinates!.latitude,
                          longitude: item.coordinates!.longitude,
                        }}
                        anchor={{ x: 0.5, y: 0.5 }}
                        onPress={() => setSelectedItem(item)}
                      >
                        <View
                          style={[
                            styles.markerContainer,
                            isSelected && styles.markerContainerSelected,
                            item.isSponsored && styles.markerContainerSponsored,
                          ]}
                        >
                          <Text style={styles.markerEmoji}>{icon}</Text>
                          {item.xpReward > 0 && (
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
                                +{item.xpReward}
                              </Text>
                            </View>
                          )}
                        </View>
                      </Marker>
                    );
                  })}
              </MapView>

              {/* Map Floating Counter Badge */}
              <View pointerEvents="none" style={styles.mapCounterBadge}>
                <View style={styles.pulseDot} />
                <Text style={styles.mapCounterText}>
                  {filteredItems.length}{" "}
                  {filteredItems.length === 1 ? "DESTINATION" : "DESTINATIONS"}
                </Text>
              </View>
            </View>

            {/* Selected Floating Discovery Card */}
            {selectedItem && (
              <View style={styles.selectedQuestCard}>
                <View style={styles.selectedCardHeader}>
                  <View style={styles.selectedCardIcon}>
                    <Text style={styles.selectedCardEmoji}>
                      {getIconForCategory(selectedItem.category)}
                    </Text>
                  </View>
                  <View style={styles.selectedCardInfo}>
                    <Text style={styles.selectedCardCategory}>
                      {selectedItem.typeLabel}
                    </Text>
                    <Text style={styles.selectedCardTitle} numberOfLines={1}>
                      {selectedItem.title}
                    </Text>
                    <Text style={styles.selectedCardVenue} numberOfLines={1}>
                      {selectedItem.venueName}
                      {selectedItem.distance ? ` • ${selectedItem.distance}` : ""}
                    </Text>
                  </View>
                  {selectedItem.xpReward > 0 && (
                    <View style={styles.selectedCardReward}>
                      <Text style={styles.selectedCardXP}>
                        +{selectedItem.xpReward} XP
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.selectedCardActionRow}>
                  <DineQuestButton
                    label="CLOSE"
                    variant="ghost"
                    size="sm"
                    onPress={() => setSelectedItem(null)}
                    style={styles.dismissBtn}
                  />
                  <DineQuestButton
                    label={
                      selectedItem.isBookable && !selectedItem.questId
                        ? "BOOK VENUE →"
                        : "EXPLORE QUEST →"
                    }
                    variant="primary"
                    size="sm"
                    onPress={() => openItemDetails(selectedItem)}
                    style={styles.briefingBtn}
                  />
                </View>
              </View>
            )}
          </View>
        )}

        {/* ===================================================
            E. RESULTS FEED
        =================================================== */}
        <View style={styles.resultsSection}>
          <SectionHeader
            title="Destinations Around You"
            subtitle={`${filteredItems.length} ${
              filteredItems.length === 1 ? "destination" : "destinations"
            } discoverable`}
            badge={filteredItems.length > 0 ? filteredItems.length : undefined}
          />

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={Colors.accentPrimary} />
              <Text style={styles.loadingText}>
                Discovering nearby adventures...
              </Text>
            </View>
          ) : loadError && filteredItems.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons
                name="cloud-offline-outline"
                size={36}
                color={Colors.textTertiary}
              />
              <Text style={styles.emptyTitle}>COULDN'T LOAD DESTINATIONS</Text>
              <Text style={styles.emptySubtitle}>
                Check your connection and try again.
              </Text>
              <DineQuestButton
                label="RETRY"
                variant="primary"
                size="sm"
                onPress={() => loadMapItems(true)}
                style={styles.resetBtn}
              />
            </View>
          ) : filteredItems.length > 0 ? (
            <View style={styles.questFeed}>
              {filteredItems.map((item) => {
                const cardData: QuestCardData = {
                  id: item.id,
                  title: item.title,
                  category: item.category,
                  xp: item.xpReward,
                  distance: item.distance || undefined,
                  difficulty: item.difficulty,
                  image: item.image,
                  isCompleted: item.isCompleted,
                  experienceId: item.experienceId,
                  experienceName: item.venueName,
                };

                return (
                  <QuestCard
                    key={item.id}
                    quest={cardData}
                    onPress={() => openItemDetails(item)}
                  />
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons
                name="location-outline"
                size={36}
                color={Colors.textTertiary}
              />
              <Text style={styles.emptyTitle}>NO DESTINATIONS FOUND</Text>
              <Text style={styles.emptySubtitle}>
                Try another category or clear your search query.
              </Text>
              <DineQuestButton
                label="RESET FILTERS"
                variant="secondary"
                size="sm"
                onPress={() => {
                  setSelectedCategory("ALL");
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
    marginBottom: Spacing.sm,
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
  locationNoticeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: "rgba(245, 185, 66, 0.08)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: "rgba(245, 185, 66, 0.25)",
    marginBottom: Spacing.sm,
  },
  locationNoticeText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.meta,
    flex: 1,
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
  markerContainerSponsored: {
    borderColor: Colors.accentReward,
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
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  markerXPTextSelected: {
    color: Colors.textInverse,
  },
  mapCounterBadge: {
    position: "absolute",
    top: Spacing.sm,
    left: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(11, 11, 10, 0.8)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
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
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  selectedQuestCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
    padding: Spacing.md,
    marginTop: Spacing.sm,
    ...Elevation.card,
  },
  selectedCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  selectedCardIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedCardEmoji: {
    fontSize: 20,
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
  },
  selectedCardVenue: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
  },
  selectedCardReward: {
    alignItems: "flex-end",
  },
  selectedCardXP: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
  },
  selectedCardActionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: Spacing.xs,
  },
  dismissBtn: {
    paddingHorizontal: Spacing.sm,
  },
  briefingBtn: {
    minWidth: 120,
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
    maxWidth: 260,
  },
  resetBtn: {
    marginTop: Spacing.sm,
  },
  footerSpace: {
    height: Spacing.xxl,
  },
});