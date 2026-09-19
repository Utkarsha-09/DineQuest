import React, { useCallback, useRef, useState } from "react";
import {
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
import { useRouter } from "expo-router";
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

const { width: WINDOW_WIDTH, height: WINDOW_HEIGHT } = Dimensions.get("window");

export type DiscoverContentType =
  | "EXPERIENCE"
  | "EVENT"
  | "PROMO"
  | "COMMUNITY"
  | "ANNOUNCEMENT";

export interface DiscoverItem {
  id: string;
  type: DiscoverContentType;
  typeLabel: string;
  typeColor: string;
  title: string;
  description: string;
  venueName: string;
  venueHandle: string;
  location: string;
  distance: string;
  xpReward: number;
  badgeName?: string;
  mediaCategory: string;
  mediaUri?: string;
  likesCount: number;
  isLiked?: boolean;
  isBookmarked?: boolean;
  ctaLabel: string;
  questId?: string;
  questTitle?: string;
  category?: string;
}

const DISCOVER_ITEMS: DiscoverItem[] = [
  {
    id: "disc-1",
    type: "EXPERIENCE",
    typeLabel: "FEATURED QUEST",
    typeColor: Colors.accentPrimary,
    title: "Old Delhi Spice Trail",
    description: "Navigate the vibrant lanes of Khari Baoli, discover authentic artisanal spice blends, and complete your culinary challenge at Karim's Historic Dining.",
    venueName: "Karim's Historic Dining",
    venueHandle: "karimsdelhi",
    location: "Old Delhi, Delhi",
    distance: "Verified Quest",
    xpReward: 150,
    badgeName: "Spice Explorer",
    mediaCategory: "dining",
    mediaUri: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80",
    likesCount: 0,
    ctaLabel: "START QUEST →",
    questId: "6a89601d3ea7f8ec00810996",
    questTitle: "Old Delhi Spice Trail",
    category: "Dining",
  },
  {
    id: "disc-2",
    type: "PROMO",
    typeLabel: "PARTNER PERK · PREVIEW",
    typeColor: Colors.accentReward,
    title: "Sunset Rooftop Mocktails & Chef's Small Plates",
    description: "Exclusive partner perk preview: complimentary artisan mezze with any chef special order upon check-in at Skyline Lounge.",
    venueName: "Skyline Lounge",
    venueHandle: "skylinedelhi",
    location: "Aerocity, New Delhi",
    distance: "3.5 km",
    xpReward: 200,
    badgeName: "Night Luxe",
    mediaCategory: "dining",
    mediaUri: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
    likesCount: 0,
    ctaLabel: "EXPLORE VENUE →",
    category: "Dining",
  },
  {
    id: "disc-3",
    type: "EVENT",
    typeLabel: "LIMITED CHALLENGE · PREVIEW",
    typeColor: "#F43F5E",
    title: "Weekend Heritage Food Walk & Tasting Challenge",
    description: "Preview of upcoming heritage trail challenges. Complete legacy check-ins within the time limit to earn bonus XP.",
    venueName: "Delhi Heritage Walks",
    venueHandle: "delhiheritagewalks",
    location: "Old Delhi, Delhi",
    distance: "Upcoming Drop",
    xpReward: 300,
    badgeName: "Heritage Trail",
    mediaCategory: "heritage",
    mediaUri: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=80",
    likesCount: 0,
    ctaLabel: "EXPLORE EXPERIENCES →",
    category: "Heritage",
  },
  {
    id: "disc-4",
    type: "COMMUNITY",
    typeLabel: "COMMUNITY SPOTLIGHT",
    typeColor: "#38BDF8",
    title: "Top 5 Hidden Roasteries Discovered This Month",
    description: "Curated by @mudassir: The quietest nooks with the finest single-origin roasts in the capital city.",
    venueName: "Community Roundup",
    venueHandle: "mudassir",
    location: "Citywide Curated List",
    distance: "Top Rated",
    xpReward: 0,
    badgeName: "Trendsetter",
    mediaCategory: "cafe",
    mediaUri: "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1200&q=80",
    likesCount: 0,
    ctaLabel: "VIEW CREATOR PROFILE →",
    category: "Curated",
  },
  {
    id: "disc-5",
    type: "ANNOUNCEMENT",
    typeLabel: "SEASONAL PREVIEW",
    typeColor: Colors.accentPrimary,
    title: "The Autumn Truffle & Sourdough Tasting Trail",
    description: "Preview of seasonal drops coming to participating artisanal bakeries across 8 partner cities.",
    venueName: "DineQuest Drops",
    venueHandle: "dinequest",
    location: "Across 8 Cities",
    distance: "Coming Soon",
    xpReward: 250,
    badgeName: "Truffle Hunter",
    mediaCategory: "food",
    mediaUri: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1200&q=80",
    likesCount: 0,
    ctaLabel: "COMING SOON",
    category: "Seasonal",
  },
];

const FILTERS = ["ALL", "EXPERIENCES", "EVENTS", "PERKS", "COMMUNITY"];

export default function DiscoverScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const showLoader = useScreenTransition(650);

  const [activeFilter, setActiveFilter] = useState("ALL");
  const [items, setItems] = useState<DiscoverItem[]>(DISCOVER_ITEMS);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Tab bar height estimate for snap interval
  const bottomPadding = Math.max(insets.bottom, 8);
  const tabBarHeight = 62 + bottomPadding;
  const itemHeight = WINDOW_HEIGHT - tabBarHeight;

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
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const isLiked = !item.isLiked;
          return {
            ...item,
            isLiked,
          };
        }
        return item;
      })
    );
  };

  const handleToggleBookmark = (id: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return { ...item, isBookmarked: !item.isBookmarked };
        }
        return item;
      })
    );
  };

  const handleShare = async (item: DiscoverItem) => {
    try {
      await Share.share({
        message: `Check out "${item.title}" at ${item.venueName} on DineQuest! Explore, dine, and level up: https://dinequest.app/discover/${item.id}`,
        title: item.title,
      });
    } catch {
      // User dismissed share
    }
  };

  const handlePrimaryAction = (item: DiscoverItem) => {
    if (item.questId) {
      router.push({
        pathname: "/quest-details",
        params: {
          id: item.questId,
          title: item.questTitle || item.title,
          category: item.category || "Adventure",
          xp: String(item.xpReward),
          distance: item.distance,
          icon: "🍽️",
        },
      });
    } else if (item.type === "COMMUNITY" && item.venueHandle) {
      router.push({
        pathname: "/public-profile" as any,
        params: { identifier: `@${item.venueHandle}` },
      });
    } else if (item.ctaLabel === "COMING SOON") {
      Alert.alert(
        "Coming Soon",
        `"${item.title}" is an upcoming seasonal drop. Quests will unlock as partner dates go live. Explore active quests in your city!`,
        [
          { text: "Explore Active Quests", onPress: () => router.push("/explore") },
          { text: "Dismiss", style: "cancel" },
        ]
      );
    } else {
      router.push("/explore");
    }
  };

  const handleOpenCreator = (handle: string) => {
    router.push({
      pathname: "/public-profile" as any,
      params: { identifier: `@${handle}` },
    });
  };

  const filteredItems = items.filter((item) => {
    if (activeFilter === "ALL") return true;
    if (activeFilter === "EXPERIENCES") return item.type === "EXPERIENCE";
    if (activeFilter === "EVENTS") return item.type === "EVENT";
    if (activeFilter === "PERKS") return item.type === "PROMO";
    if (activeFilter === "COMMUNITY") return item.type === "COMMUNITY";
    return true;
  });

  const renderItem = useCallback(
    ({ item, index }: { item: DiscoverItem; index: number }) => {
      return (
        <View style={[styles.cardContainer, { height: itemHeight }]}>
          {/* Full Screen Media Base */}
          <PhotoPlate
            source={item.mediaUri}
            category={item.mediaCategory}
            height={itemHeight}
            radius="none"
            scrim="dual"
            style={styles.fullMedia}
          />

          {/* RIGHT FLOATING ACTION COLUMN */}
          <View style={[styles.actionColumn, { bottom: 130 }]}>
            {/* Creator Avatar / Venue Tag */}
            <TouchableOpacity
              style={styles.creatorAvatarBtn}
              activeOpacity={0.8}
              onPress={() => handleOpenCreator(item.venueHandle)}
            >
              <View style={styles.creatorAvatarInner}>
                <Ionicons name="compass" size={20} color={Colors.accentPrimary} />
              </View>
              <View style={styles.creatorBadgePlus}>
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
                name={item.isLiked ? "heart" : "heart-outline"}
                size={28}
                color={item.isLiked ? Colors.accentDanger : Colors.textPrimary}
              />
              <Text
                style={[
                  styles.actionBtnLabel,
                  item.isLiked && { color: Colors.accentDanger },
                ]}
              >
                {item.isLiked ? "Liked" : "Like"}
              </Text>
            </TouchableOpacity>

            {/* Bookmark Action */}
            <TouchableOpacity
              style={styles.actionBtn}
              activeOpacity={0.7}
              onPress={() => handleToggleBookmark(item.id)}
            >
              <Ionicons
                name={item.isBookmarked ? "bookmark" : "bookmark-outline"}
                size={26}
                color={item.isBookmarked ? Colors.accentReward : Colors.textPrimary}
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
            {/* Tag / Type Pill */}
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.typePill,
                  { borderColor: item.typeColor, backgroundColor: `${item.typeColor}22` },
                ]}
              >
                <View style={[styles.typeDot, { backgroundColor: item.typeColor }]} />
                <Text style={[styles.typeText, { color: item.typeColor }]}>
                  {item.typeLabel}
                </Text>
              </View>

              <View style={styles.xpPill}>
                <Ionicons name="sparkles" size={11} color={Colors.accentReward} />
                <Text style={styles.xpText}>+{item.xpReward} XP</Text>
              </View>

              {item.badgeName ? (
                <View style={styles.questBadgePill}>
                  <Ionicons name="shield-checkmark" size={11} color={Colors.accentPrimary} />
                  <Text style={styles.questBadgeText}>{item.badgeName}</Text>
                </View>
              ) : null}
            </View>

            {/* Venue / Creator Reference */}
            <TouchableOpacity
              style={styles.venueRow}
              activeOpacity={0.8}
              onPress={() => handleOpenCreator(item.venueHandle)}
            >
              <Ionicons name="location-sharp" size={13} color={Colors.accentPrimary} />
              <Text style={styles.venueName}>{item.venueName}</Text>
              <Text style={styles.venueHandle}>@{item.venueHandle}</Text>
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
              label={item.ctaLabel}
              variant="primary"
              size="lg"
              icon="navigate"
              onPress={() => handlePrimaryAction(item)}
              style={styles.primaryCta}
            />
          </View>
        </View>
      );
    },
    [itemHeight, handleToggleLike, handleToggleBookmark, handleShare, handlePrimaryAction]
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

      {/* TOP FLOATING CONTROLS: BRAND & CATEGORY FILTER */}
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
          {FILTERS.map((f) => {
            const isActive = activeFilter === f;
            return (
              <TouchableOpacity
                key={f}
                style={[
                  styles.filterPill,
                  isActive && styles.filterPillActive,
                ]}
                activeOpacity={0.75}
                onPress={() => setActiveFilter(f)}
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

      {/* FULL-SCREEN VERTICAL REELS FEED */}
      <FlatList
        data={filteredItems}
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
});
