import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Platform,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewToken,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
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
  PhotoPlate,
} from "../../components/dinequest";
import { useScreenTransition } from "../../hooks/useScreenTransition";
import {
  DiscoveryItem,
  fetchDiscoveryFeed,
} from "../../services/discovery";

const { width: WINDOW_WIDTH, height: WINDOW_HEIGHT } = Dimensions.get("window");

const CANONICAL_FILTERS = [
  "ALL",
  "FOOD",
  "CAFES",
  "OUTDOORS",
  "CULTURE",
  "SPORTS",
  "EVENTS",
];

const getTypeColor = (item: DiscoveryItem): string => {
  if (item.isSponsored) return Colors.accentReward;
  if (item.verificationType === "LOCATION") return "#22C55E";
  if (item.isBookable) return "#38BDF8";
  if (item.category === "CAFE" || item.category === "FOOD") return Colors.accentPrimary;
  return Colors.accentPrimary;
};

export default function DiscoverScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const showLoader = useScreenTransition(650);

  const [activeFilter, setActiveFilter] = useState("ALL");
  const [items, setItems] = useState<DiscoveryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Local interaction overrides (likes & saves)
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string, boolean>>({});

  // Tab bar height estimate for snap interval
  const bottomPadding = Math.max(insets.bottom, 8);
  const tabBarHeight = 62 + bottomPadding;
  const itemHeight = WINDOW_HEIGHT - tabBarHeight;

  const loadFeed = useCallback(
    async (isPullToRefresh = false, categoryOverride?: string) => {
      try {
        if (isPullToRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setErrorMessage(null);

        const filterCategory = categoryOverride !== undefined ? categoryOverride : activeFilter;
        const mappedCat = filterCategory === "CAFES" ? "CAFE" : filterCategory;

        const res = await fetchDiscoveryFeed({
          category: mappedCat !== "ALL" ? mappedCat : undefined,
          limit: 20,
        });

        if (res && Array.isArray(res.items)) {
          setItems(res.items);
        } else {
          setItems([]);
        }
      } catch (err: any) {
        console.warn("Discover feed error:", err?.message || err);
        setErrorMessage("Unable to load discovery reels.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeFilter]
  );

  useFocusEffect(
    useCallback(() => {
      loadFeed(false);
    }, [loadFeed])
  );

  const handleSelectFilter = (filter: string) => {
    setActiveFilter(filter);
    loadFeed(false, filter);
  };

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    }
  ).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 60,
  }).current;

  const handleToggleLike = (id: string) => {
    setLikedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleToggleBookmark = (id: string) => {
    setBookmarkedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleShare = async (item: DiscoveryItem) => {
    try {
      await Share.share({
        message: `Check out "${item.title}" at ${item.venueName} on DineQuest! Explore, dine, and level up: https://dinequest.app/discover/${item.id}`,
        title: item.title,
      });
    } catch {
      // User dismissed share
    }
  };

  const handlePrimaryAction = (item: DiscoveryItem) => {
    if (item.questId) {
      router.push({
        pathname: "/quest-details",
        params: {
          id: item.questId,
          title: item.title,
          category: item.category,
          xp: String(item.xpReward),
          distance: item.distance || "Nearby",
          icon: item.category === "CAFE" ? "☕" : item.category === "FOOD" ? "🍽️" : "⭐",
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
    } else {
      router.push("/explore");
    }
  };

  const handleOpenCreator = (handle: string) => {
    if (!handle || handle === "dinequest") {
      router.push("/explore");
      return;
    }
    router.push({
      pathname: "/public-profile" as any,
      params: { identifier: `@${handle}` },
    });
  };

  const renderItem = useCallback(
    ({ item }: { item: DiscoveryItem }) => {
      const typeColor = getTypeColor(item);
      const isLiked = Boolean(likedIds[item.id]);
      const isBookmarked = Boolean(bookmarkedIds[item.id]);

      return (
        <View style={[styles.cardContainer, { height: itemHeight }]}>
          {/* Full Screen Media Base */}
          <PhotoPlate
            source={item.image || null}
            category={item.category}
            height={itemHeight}
            radius="none"
            scrim="dual"
            style={styles.fullMedia}
          />

          {/* RIGHT FLOATING ACTION COLUMN */}
          <View style={[styles.actionColumn, { bottom: 130 }]}>
            {/* Creator / Venue Tag */}
            <TouchableOpacity
              style={styles.creatorAvatarBtn}
              activeOpacity={0.8}
              onPress={() => handleOpenCreator(item.venueHandle)}
            >
              <View style={styles.creatorAvatarInner}>
                <Ionicons
                  name={item.isSponsored ? "sparkles" : "compass"}
                  size={20}
                  color={typeColor}
                />
              </View>
              <View style={[styles.creatorBadgePlus, { backgroundColor: typeColor }]}>
                <Ionicons name="add" size={10} color={Colors.textInverse} />
              </View>
            </TouchableOpacity>

            {/* Like Action */}
            <TouchableOpacity
              style={styles.actionBtn}
              activeOpacity={0.7}
              onPress={() => handleToggleLike(item.id)}
            >
              <Ionicons
                name={isLiked ? "heart" : "heart-outline"}
                size={28}
                color={isLiked ? Colors.accentDanger : Colors.textPrimary}
              />
              <Text
                style={[
                  styles.actionBtnLabel,
                  isLiked && { color: Colors.accentDanger },
                ]}
              >
                {isLiked ? "Liked" : "Like"}
              </Text>
            </TouchableOpacity>

            {/* Bookmark Action */}
            <TouchableOpacity
              style={styles.actionBtn}
              activeOpacity={0.7}
              onPress={() => handleToggleBookmark(item.id)}
            >
              <Ionicons
                name={isBookmarked ? "bookmark" : "bookmark-outline"}
                size={26}
                color={isBookmarked ? Colors.accentReward : Colors.textPrimary}
              />
              <Text style={styles.actionBtnLabel}>Save</Text>
            </TouchableOpacity>

            {/* Share Action */}
            <TouchableOpacity
              style={styles.actionBtn}
              activeOpacity={0.7}
              onPress={() => handleShare(item)}
            >
              <Ionicons name="arrow-redo-outline" size={26} color={Colors.textPrimary} />
              <Text style={styles.actionBtnLabel}>Share</Text>
            </TouchableOpacity>
          </View>

          {/* BOTTOM CONTENT OVERLAY */}
          <View style={styles.bottomOverlay}>
            {/* Tag / Type Pill Row */}
            <View style={styles.badgeRow}>
              {item.isCompleted ? (
                <View style={styles.completedPill}>
                  <Ionicons name="checkmark-circle" size={11} color={Colors.accentSuccess} />
                  <Text style={styles.completedPillText}>COMPLETED</Text>
                </View>
              ) : null}

              <View
                style={[
                  styles.typePill,
                  { borderColor: typeColor, backgroundColor: `${typeColor}22` },
                ]}
              >
                <View style={[styles.typeDot, { backgroundColor: typeColor }]} />
                <Text style={[styles.typeText, { color: typeColor }]}>
                  {item.typeLabel}
                </Text>
              </View>

              {item.xpReward > 0 && (
                <View style={styles.xpPill}>
                  <Ionicons name="sparkles" size={11} color={Colors.accentReward} />
                  <Text style={styles.xpText}>+{item.xpReward} XP</Text>
                </View>
              )}

              {item.badgeName ? (
                <View style={styles.questBadgePill}>
                  <Ionicons name="shield-checkmark" size={11} color={Colors.accentPrimary} />
                  <Text style={styles.questBadgeText}>{item.badgeName}</Text>
                </View>
              ) : null}

              {item.distance ? (
                <View style={styles.distancePill}>
                  <Ionicons name="navigate-outline" size={11} color={Colors.textSecondary} />
                  <Text style={styles.distanceText}>{item.distance}</Text>
                </View>
              ) : null}
            </View>

            {/* Venue Reference */}
            <TouchableOpacity
              style={styles.venueRow}
              activeOpacity={0.8}
              onPress={() => handleOpenCreator(item.venueHandle)}
            >
              <Ionicons name="location-sharp" size={13} color={Colors.accentPrimary} />
              <Text style={styles.venueName}>{item.venueName}</Text>
              {item.venueHandle ? (
                <Text style={styles.venueHandle}>@{item.venueHandle}</Text>
              ) : null}
            </TouchableOpacity>

            {/* Title */}
            <Text style={styles.titleText} numberOfLines={2}>
              {item.title}
            </Text>

            {/* Description */}
            <Text style={styles.descriptionText} numberOfLines={2}>
              {item.description}
            </Text>

            {/* Real World Bridge CTA Button */}
            <DineQuestButton
              label={item.isCompleted ? "COMPLETED ✓" : item.ctaLabel}
              variant={item.isCompleted ? "secondary" : "primary"}
              size="lg"
              icon={item.isCompleted ? "checkmark-circle" : item.isBookable ? "calendar" : "navigate"}
              onPress={() => handlePrimaryAction(item)}
              style={styles.primaryCta}
            />
          </View>
        </View>
      );
    },
    [itemHeight, likedIds, bookmarkedIds]
  );

  return (
    <View style={styles.screenContainer}>
      {showLoader && (
        <DineQuestTransitionLoader
          visible={showLoader}
          icon="sparkles-outline"
          title="Opening Discover"
          duration={650}
        />
      )}

      {/* TOP FLOATING CONTROLS: BRAND & CANONICAL CATEGORY FILTER */}
      <SafeAreaView edges={["top"]} style={styles.topFloatHeader}>
        <View style={styles.topBrandRow}>
          <View style={styles.brandTitleRow}>
            <Text style={styles.brandTitle}>DISCOVER</Text>
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>REELS</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.exploreMapBtn}
            activeOpacity={0.8}
            onPress={() => router.push("/explore")}
          >
            <Ionicons name="map-outline" size={16} color={Colors.textPrimary} />
            <Text style={styles.exploreMapText}>Map</Text>
          </TouchableOpacity>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterScroll}>
          {CANONICAL_FILTERS.map((f) => {
            const isActive = activeFilter === f;
            return (
              <TouchableOpacity
                key={f}
                style={[styles.filterPill, isActive && styles.filterPillActive]}
                activeOpacity={0.75}
                onPress={() => handleSelectFilter(f)}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    isActive && styles.filterPillTextActive,
                  ]}
                >
                  {f}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>

      {/* FEED CONTENT */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.accentPrimary} />
          <Text style={styles.loadingText}>Loading discovery reels...</Text>
        </View>
      ) : errorMessage && items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cloud-offline-outline" size={40} color={Colors.textTertiary} />
          <Text style={styles.emptyTitle}>COULDN'T LOAD DISCOVERIES</Text>
          <Text style={styles.emptySubtitle}>{errorMessage}</Text>
          <DineQuestButton
            label="RETRY"
            variant="secondary"
            size="sm"
            onPress={() => loadFeed(true)}
            style={{ marginTop: Spacing.md }}
          />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="compass-outline" size={44} color={Colors.textTertiary} />
          <Text style={styles.emptyTitle}>NO ADVENTURES FOUND</Text>
          <Text style={styles.emptySubtitle}>
            No experiences found in this category. Explore other categories or check back soon!
          </Text>
          <DineQuestButton
            label="SHOW ALL"
            variant="secondary"
            size="sm"
            onPress={() => handleSelectFilter("ALL")}
            style={{ marginTop: Spacing.md }}
          />
        </View>
      ) : (
        <FlatList
          data={items}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          pagingEnabled={true}
          snapToInterval={itemHeight}
          snapToAlignment="start"
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          initialNumToRender={2}
          maxToRenderPerBatch={3}
          windowSize={5}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  cardContainer: {
    width: WINDOW_WIDTH,
    position: "relative",
    backgroundColor: Colors.canvas,
  },
  fullMedia: {
    width: "100%",
    height: "100%",
  },

  /* Top Floating Header */
  topFloatHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xs,
    backgroundColor: "rgba(11, 11, 10, 0.45)",
  },
  topBrandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.xs,
  },
  brandTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  brandTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
  },
  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(207, 255, 63, 0.15)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.accentPrimary,
  },
  liveText: {
    color: Colors.accentPrimary,
    fontSize: 9,
    fontWeight: Typography.weights.black,
    letterSpacing: 0.5,
  },
  exploreMapBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  exploreMapText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },

  /* Filter Scroll */
  filterScroll: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: 4,
    flexWrap: "nowrap",
  },
  filterPill: {
    backgroundColor: "rgba(30, 30, 27, 0.70)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  filterPillActive: {
    backgroundColor: Colors.accentPrimary,
    borderColor: Colors.accentPrimary,
  },
  filterPillText: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: Typography.weights.bold,
    letterSpacing: 0.3,
  },
  filterPillTextActive: {
    color: Colors.textInverse,
  },

  /* Right Floating Actions Column */
  actionColumn: {
    position: "absolute",
    right: Spacing.md,
    alignItems: "center",
    gap: Spacing.lg,
    zIndex: 40,
  },
  creatorAvatarBtn: {
    position: "relative",
    marginBottom: Spacing.xs,
  },
  creatorAvatarInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: Colors.accentPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  creatorBadgePlus: {
    position: "absolute",
    bottom: -3,
    alignSelf: "center",
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.accentPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtn: {
    alignItems: "center",
    gap: 2,
  },
  actionBtnLabel: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: Typography.weights.semiBold,
    textShadowColor: "rgba(0, 0, 0, 0.75)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },

  /* Bottom Overlay Content */
  bottomOverlay: {
    position: "absolute",
    bottom: 24,
    left: Spacing.lg,
    right: 80,
    zIndex: 30,
    gap: 6,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing.xs,
    marginBottom: 2,
  },
  completedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.accentSuccess,
  },
  completedPillText: {
    color: Colors.accentSuccess,
    fontSize: 9,
    fontWeight: Typography.weights.black,
    letterSpacing: 0.5,
  },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
  },
  typeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  typeText: {
    fontSize: 9,
    fontWeight: Typography.weights.black,
    letterSpacing: 0.5,
  },
  xpPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.accentRewardMuted,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderReward,
  },
  xpText: {
    color: Colors.accentReward,
    fontSize: 10,
    fontWeight: Typography.weights.bold,
  },
  questBadgePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.accentPrimaryMuted,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
  },
  questBadgeText: {
    color: Colors.accentPrimary,
    fontSize: 10,
    fontWeight: Typography.weights.bold,
  },
  distancePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  distanceText: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: Typography.weights.medium,
  },
  venueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  venueName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },
  venueHandle: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
  },
  titleText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    lineHeight: Typography.lineHeights.h3,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  descriptionText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  primaryCta: {
    marginTop: 6,
    width: "100%",
  },

  /* Standby & Loading */
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    textAlign: "center",
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
    maxWidth: 280,
    lineHeight: 18,
  },
});
