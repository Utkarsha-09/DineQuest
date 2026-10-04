import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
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
  FeaturedQuestCard,
  FeaturedQuestData,
  FilterChip,
  LevelBadge,
  QuestCard,
  QuestCardData,
  SectionHeader,
  XPProgress,
} from "../../components/dinequest";
import { useScreenTransition } from "../../hooks/useScreenTransition";
import {
  DiscoveryItem,
  fetchDiscoveryFeed,
} from "../../services/discovery";

const CANONICAL_CATEGORIES = [
  "ALL",
  "FOOD",
  "CAFES",
  "OUTDOORS",
  "CULTURE",
  "SPORTS",
  "EVENTS",
];

export default function HomeScreen() {
  const router = useRouter();
  const { user, refreshUser } = useUser();

  const [currentStreak, setCurrentStreak] = useState(0);
  const [legacyXP, setLegacyXP] = useState(0);
  const [legacyQuests, setLegacyQuests] = useState(0);
  const [discoveryItems, setDiscoveryItems] = useState<DiscoveryItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const showLoader = useScreenTransition(650);

  // Time-based greeting with explorer name
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const getFeaturedSectionTitle = () => {
    const hour = new Date().getHours();
    if (hour >= 18) return "TONIGHT'S ADVENTURE";
    return "TODAY'S ADVENTURE";
  };

  // Load curated discovery items from backend
  const loadHomeData = useCallback(async (isPullToRefresh = false) => {
    try {
      if (isPullToRefresh) {
        setRefreshing(true);
      }
      setErrorMessage(null);

      await refreshUser();

      const [xpVal, questVal, streakVal, discoveryRes] = await Promise.all([
        AsyncStorage.getItem("@dinequest_total_xp"),
        AsyncStorage.getItem("@dinequest_completed_quests"),
        AsyncStorage.getItem("@dinequest_current_streak"),
        fetchDiscoveryFeed({ limit: 15 }).catch((err) => {
          console.warn("Home discovery feed fetch error:", err);
          return null;
        }),
      ]);

      setLegacyXP(xpVal ? Number(xpVal) || 0 : 0);
      setLegacyQuests(questVal ? Number(questVal) || 0 : 0);
      setCurrentStreak(streakVal ? Number(streakVal) || 0 : 0);

      if (discoveryRes && Array.isArray(discoveryRes.items)) {
        setDiscoveryItems(discoveryRes.items);
      } else if (!discoveryRes) {
        setErrorMessage("Could not connect to DineQuest.");
      }
    } catch (error) {
      console.warn("Home data loading error:", error);
      setErrorMessage("Unable to load latest adventures.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshUser]);

  useFocusEffect(
    useCallback(() => {
      loadHomeData(false);
    }, [loadHomeData])
  );

  const totalXP = user ? user.xp : legacyXP;
  const level = user ? user.level : Math.floor(totalXP / 500) + 1;
  const adventureScore = user ? user.adventureScore : 0;
  const completedQuests = user ? user.completedQuests : legacyQuests;
  const explorerName = user?.name || "Explorer";
  const explorerCity = user?.city || "Aurangabad";

  // Featured Hero Adventure: Top prioritized item from the discovery feed
  // (Sponsored drops, weekend/high-XP quests prioritized algorithmically by backend)
  const topFeatured = discoveryItems.length > 0 ? discoveryItems[0] : null;

  const featuredQuestData:
    | (FeaturedQuestData & {
        experienceId?: string;
        experienceName?: string;
        isBookable?: boolean;
      })
    | null = topFeatured
    ? {
        id: topFeatured.id,
        title: topFeatured.title,
        category: topFeatured.category,
        xp: topFeatured.xpReward,
        distance: topFeatured.distance || "Nearby",
        difficulty: topFeatured.difficulty || "Easy",
        description:
          topFeatured.description ||
          "Discover one of your city's handpicked destinations and earn rewards.",
        image: topFeatured.image,
        experienceId: topFeatured.experienceId,
        experienceName: topFeatured.venueName,
        isBookable: topFeatured.isBookable,
      }
    : null;

  // Filter nearby quests by canonical category
  const filteredNearby = discoveryItems.slice(1).filter((item) => {
    if (selectedCategory === "ALL") return true;
    const catUpper = item.category.toUpperCase();
    const selUpper = selectedCategory.toUpperCase();
    const mappedSel = selUpper === "CAFES" ? "CAFE" : selUpper;
    return catUpper === mappedSel;
  });

  const openItemDetails = (item: {
    id: string;
    title: string;
    category: string;
    xp: number | string;
    distance?: string;
    image?: any;
    experienceId?: string;
    experienceName?: string;
    isBookable?: boolean;
    questId?: string | null;
  }) => {
    if (item.questId || item.id) {
      router.push({
        pathname: "/quest-details",
        params: {
          id: item.questId || item.id,
          title: item.title,
          category: item.category,
          xp: String(item.xp),
          distance: item.distance || "Nearby",
          icon: "⭐",
          ...(item.experienceId ? { experienceId: item.experienceId } : {}),
          ...(item.experienceName ? { experienceName: item.experienceName } : {}),
          ...(typeof item.image === "string" ? { image: item.image } : {}),
        },
      });
    } else if (item.isBookable && item.experienceId) {
      router.push({
        pathname: "/experience-activities" as any,
        params: {
          experienceId: item.experienceId,
          experienceName: item.experienceName,
          category: item.category,
        },
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {showLoader && (
        <DineQuestTransitionLoader
          visible={showLoader}
          icon="compass"
          title="Opening Home"
          duration={650}
        />
      )}
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadHomeData(true)}
            tintColor={Colors.accentPrimary}
            colors={[Colors.accentPrimary]}
          />
        }
      >
        {/* ===================================================
            A. TOP GREETING & CITY BAR
        =================================================== */}
        <View style={styles.topBar}>
          <View style={styles.identityCol}>
            <Text style={styles.greetingText}>{getGreeting()},</Text>
            <Text style={styles.explorerName} numberOfLines={1}>
              {explorerName}
            </Text>
            <View style={styles.cityRow}>
              <Ionicons
                name="location-sharp"
                size={13}
                color={Colors.accentPrimary}
              />
              <Text style={styles.cityText}>{explorerCity}</Text>
            </View>
          </View>

          <View style={styles.topActions}>
            {/* Streak Chip */}
            <View style={styles.streakChip}>
              <Text style={styles.streakEmoji}>🔥</Text>
              <Text style={styles.streakCount}>
                {currentStreak} {currentStreak === 1 ? "Day" : "Days"}
              </Text>
            </View>

            {/* Profile Avatar Entry */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              onPress={() => router.push("/profile")}
              style={({ pressed }) => [
                styles.avatarBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="person" size={16} color={Colors.textPrimary} />
            </Pressable>
          </View>
        </View>

        {/* ===================================================
            B. FEATURED ADVENTURE (PRIORITY DISCOVERY HERO)
        =================================================== */}
        <View style={styles.heroSection}>
          <Text style={styles.sectionEyebrow}>
            {getFeaturedSectionTitle()}
          </Text>
          {loading ? (
            <View style={styles.heroStandbyCard}>
              <ActivityIndicator size="small" color={Colors.accentPrimary} />
              <Text style={styles.heroStandbyText}>
                Discovering adventures...
              </Text>
            </View>
          ) : featuredQuestData ? (
            <FeaturedQuestCard
              quest={featuredQuestData}
              onPress={() => openItemDetails(featuredQuestData)}
            />
          ) : errorMessage ? (
            <View style={styles.heroStandbyCard}>
              <Ionicons
                name="cloud-offline-outline"
                size={30}
                color={Colors.textTertiary}
              />
              <Text style={styles.heroStandbyTitle}>COULDN'T LOAD QUESTS</Text>
              <Text style={styles.heroStandbySubtitle}>
                Check your connection and tap below to retry.
              </Text>
              <DineQuestButton
                label="RETRY"
                variant="secondary"
                size="sm"
                onPress={() => loadHomeData(true)}
                style={styles.standbyActionBtn}
              />
            </View>
          ) : (
            <View style={styles.heroStandbyCard}>
              <Ionicons
                name="compass-outline"
                size={32}
                color={Colors.textTertiary}
              />
              <Text style={styles.heroStandbyTitle}>NO QUESTS NEARBY</Text>
              <Text style={styles.heroStandbySubtitle}>
                Discover another area or explore the map to find active adventures.
              </Text>
              <DineQuestButton
                label="EXPLORE MAP"
                variant="secondary"
                size="sm"
                onPress={() => router.push("/(tabs)/explore")}
                style={styles.standbyActionBtn}
              />
            </View>
          )}
        </View>

        {/* ===================================================
            C. YOUR JOURNEY (PROGRESSION SNAPSHOT)
        =================================================== */}
        <View style={styles.journeySection}>
          <SectionHeader
            title="Your Journey"
            subtitle="Current explorer rank and milestones"
          />

          <View style={styles.progressionCard}>
            <View style={styles.progressionTopRow}>
              <LevelBadge level={level} size="md" />

              <View style={styles.adventureBadge}>
                <Text style={styles.adventureScoreLabel}>ADVENTURE SCORE</Text>
                <Text style={styles.adventureScoreValue}>{adventureScore}</Text>
              </View>
            </View>

            {/* XP Progress Bar */}
            <XPProgress
              currentXP={totalXP % 500}
              targetXP={500}
              level={level}
              color="lime"
              style={styles.xpTrack}
            />

            {/* Metrics Row */}
            <View style={styles.statsSummaryRow}>
              <View style={styles.statMini}>
                <Text style={styles.statMiniValue}>
                  {totalXP.toLocaleString()} XP
                </Text>
                <Text style={styles.statMiniLabel}>TOTAL SCORE</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statMini}>
                <Text style={styles.statMiniValue}>{completedQuests}</Text>
                <Text style={styles.statMiniLabel}>QUESTS COMPLETED</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statMini}>
                <Text style={styles.statMiniValue}>
                  {currentStreak} {currentStreak === 1 ? "Day" : "Days"}
                </Text>
                <Text style={styles.statMiniLabel}>STREAK</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ===================================================
            D. CANONICAL CATEGORIES RAIL
        =================================================== */}
        <View style={styles.categorySection}>
          <SectionHeader
            title="Categories"
            subtitle="Explore by venue style and taste"
          />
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
                onPress={() => setSelectedCategory(cat)}
              />
            ))}
          </ScrollView>
        </View>

        {/* ===================================================
            E. DISCOVER NEARBY DESTINATIONS
        =================================================== */}
        <View style={styles.nearbySection}>
          <SectionHeader
            title="Discover Nearby"
            subtitle={`${filteredNearby.length} ${
              filteredNearby.length === 1 ? "adventure" : "adventures"
            } waiting near you`}
            badge={filteredNearby.length > 0 ? filteredNearby.length : undefined}
            actionLabel="EXPLORE MAP"
            onActionPress={() => router.push("/(tabs)/explore")}
          />

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={Colors.accentPrimary} />
              <Text style={styles.loadingText}>
                Discovering nearby adventures...
              </Text>
            </View>
          ) : filteredNearby.length > 0 ? (
            <View style={styles.questStack}>
              {filteredNearby.map((item) => {
                const cardData: QuestCardData = {
                  id: item.id,
                  title: item.title,
                  category: item.category,
                  xp: item.xpReward,
                  distance: item.distance || "Nearby",
                  difficulty: item.difficulty,
                  image: item.image,
                  experienceId: item.experienceId,
                  experienceName: item.venueName,
                };

                return (
                  <QuestCard
                    key={item.id}
                    quest={cardData}
                    onPress={() =>
                      openItemDetails({
                        ...cardData,
                        isBookable: item.isBookable,
                        questId: item.questId,
                      })
                    }
                    style={styles.questCardSpacing}
                  />
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons
                name="compass-outline"
                size={32}
                color={Colors.textTertiary}
              />
              <Text style={styles.emptyTitle}>NO QUESTS IN THIS CATEGORY</Text>
              <Text style={styles.emptySubtitle}>
                Try selecting another category or browse the full city map.
              </Text>
              <Pressable
                onPress={() => setSelectedCategory("ALL")}
                style={styles.resetBtn}
              >
                <Text style={styles.resetBtnText}>SHOW ALL QUESTS</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* ===================================================
            F. EDITORIAL FOOTER
        =================================================== */}
        <View style={styles.footer}>
          <Text style={styles.footerQuote}>
            "Explore. Dine. Discover. Level Up."
          </Text>
          <Text style={styles.footerBrand}>DINEQUEST</Text>
        </View>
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
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.xl,
    paddingTop: Spacing.xs,
  },
  identityCol: {
    flex: 1,
    marginRight: Spacing.md,
  },
  greetingText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  explorerName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    lineHeight: Typography.lineHeights.h1,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
    marginTop: 2,
    marginBottom: 4,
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
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: 4,
  },
  streakChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xxs,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: "rgba(245, 185, 66, 0.35)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
  },
  streakEmoji: {
    fontSize: 13,
  },
  streakCount: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  heroSection: {
    marginBottom: Spacing.xl,
  },
  sectionEyebrow: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: Spacing.xs,
  },
  heroStandbyCard: {
    minHeight: 160,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  heroStandbyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginTop: Spacing.xs,
    textAlign: "center",
  },
  heroStandbySubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    textAlign: "center",
    maxWidth: 280,
    lineHeight: 16,
  },
  heroStandbyText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
  },
  standbyActionBtn: {
    marginTop: Spacing.sm,
  },
  journeySection: {
    marginBottom: Spacing.xl,
  },
  progressionCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    ...Elevation.card,
  },
  progressionTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  adventureBadge: {
    alignItems: "flex-end",
  },
  adventureScoreLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  adventureScoreValue: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.black,
    marginTop: 1,
  },
  xpTrack: {
    marginBottom: Spacing.md,
  },
  statsSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: Spacing.md,
    borderTopWidth: Borders.hairline,
    borderTopColor: Colors.borderSubtle,
  },
  statMini: {
    alignItems: "center",
    flex: 1,
  },
  statMiniValue: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },
  statMiniLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 22,
    backgroundColor: Colors.borderSubtle,
  },
  categorySection: {
    marginBottom: Spacing.xl,
  },
  categoryRail: {
    flexDirection: "row",
    gap: Spacing.xs,
    paddingVertical: Spacing.xxs,
  },
  nearbySection: {
    marginBottom: Spacing.xl,
  },
  questStack: {
    gap: Spacing.sm,
  },
  questCardSpacing: {
    marginBottom: 0,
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
    maxWidth: 260,
  },
  resetBtn: {
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
  },
  resetBtnText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
  },
  footer: {
    alignItems: "center",
    paddingTop: Spacing.lg,
    borderTopWidth: Borders.hairline,
    borderTopColor: Colors.borderSubtle,
    gap: Spacing.xxs,
  },
  footerQuote: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontStyle: "italic",
    textAlign: "center",
  },
  footerBrand: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.widest,
    textAlign: "center",
  },
});