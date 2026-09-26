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

const CATEGORIES = ["All", "Food", "Cafés", "Culture", "Outdoors", "Experiences"];

interface RawQuest {
  _id: string;
  title: string;
  description: string;
  category?: string;
  xpReward?: number;
  difficulty?: string;
  experience?: {
    _id?: string;
    name?: string;
    category?: string;
    address?: string;
    city?: string;
  };
}

export default function HomeScreen() {
  const router = useRouter();
  const { user, refreshUser } = useUser();

  const [currentStreak, setCurrentStreak] = useState(0);
  const [legacyXP, setLegacyXP] = useState(0);
  const [legacyQuests, setLegacyQuests] = useState(0);
  const [quests, setQuests] = useState<QuestCardData[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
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

  // Load real quests from backend
  const loadHomeData = useCallback(async (isPullToRefresh = false) => {
    try {
      if (isPullToRefresh) {
        setRefreshing(true);
      }
      setErrorMessage(null);

      await refreshUser();

      const [xpVal, questVal, streakVal, questRes] = await Promise.all([
        AsyncStorage.getItem("@dinequest_total_xp"),
        AsyncStorage.getItem("@dinequest_completed_quests"),
        AsyncStorage.getItem("@dinequest_current_streak"),
        apiRequest("/api/quests").catch((err) => {
          console.error("Home quests fetch error:", err);
          return null;
        }),
      ]);

      setLegacyXP(xpVal ? Number(xpVal) || 0 : 0);
      setLegacyQuests(questVal ? Number(questVal) || 0 : 0);
      setCurrentStreak(streakVal ? Number(streakVal) || 0 : 0);

      if (questRes && Array.isArray(questRes.quests)) {
        const mapped: QuestCardData[] = questRes.quests.map((q: RawQuest) => {
          const cat = q.experience?.category || q.category || "Adventure";
          const img =
            (q.experience as any)?.image ||
            (q.experience as any)?.imageUrl ||
            (q as any).image ||
            (q as any).imageUrl;
          return {
            id: String(q._id),
            title: q.title || "Urban Adventure",
            category: cat,
            xp: typeof q.xpReward === "number" ? q.xpReward : 100,
            distance: "Nearby",
            difficulty: q.difficulty || "Easy",
            image: img,
            isCompleted: false,
            experienceId: q.experience?._id ? String(q.experience._id) : undefined,
            experienceName: q.experience?.name || undefined,
          };
        });
        setQuests(mapped);
      } else if (!questRes) {
        setErrorMessage("Could not connect to DineQuest.");
      }
    } catch (error) {
      console.error("Home data loading error:", error);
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

  // Featured quest selection: first real backend quest
  const featuredQuestData: (FeaturedQuestData & { experienceId?: string; experienceName?: string }) | null = quests.length > 0
    ? {
        id: quests[0].id,
        title: quests[0].title,
        category: quests[0].category,
        xp: quests[0].xp,
        distance: quests[0].distance || "Nearby",
        difficulty: quests[0].difficulty || "Easy",
        description: "Discover one of your city's handpicked venues and earn rewards.",
        image: quests[0].image,
        experienceId: quests[0].experienceId,
        experienceName: quests[0].experienceName,
      }
    : null;

  // Filter nearby quests by category
  const filteredNearby = quests.filter((q) => {
    if (selectedCategory === "All") return true;
    const catLower = q.category.toLowerCase();
    const selLower = selectedCategory.toLowerCase();
    if (selLower === "cafés" || selLower === "cafe") {
      return catLower.includes("cafe") || catLower.includes("coffee");
    }
    if (selLower === "food") {
      return catLower.includes("food") || catLower.includes("dining") || catLower.includes("restaurant");
    }
    if (selLower === "culture") {
      return catLower.includes("culture") || catLower.includes("heritage") || catLower.includes("monument");
    }
    if (selLower === "outdoors") {
      return catLower.includes("outdoor") || catLower.includes("park") || catLower.includes("nature") || catLower.includes("sport");
    }
    return catLower.includes(selLower);
  });

  const openQuest = (questItem: {
    id: string;
    title: string;
    category: string;
    xp: number | string;
    distance?: string;
    image?: any;
    experienceId?: string;
    experienceName?: string;
  }) => {
    router.push({
      pathname: "/quest-details",
      params: {
        id: questItem.id,
        title: questItem.title,
        category: questItem.category,
        xp: String(questItem.xp),
        distance: questItem.distance || "Nearby",
        icon: "⭐",
        ...(questItem.experienceId ? { experienceId: questItem.experienceId } : {}),
        ...(questItem.experienceName ? { experienceName: questItem.experienceName } : {}),
        ...(typeof questItem.image === "string" ? { image: questItem.image } : {}),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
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
              <Ionicons name="location-sharp" size={13} color={Colors.accentPrimary} />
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
              style={({ pressed }) => [styles.avatarBtn, pressed && styles.pressed]}
            >
              <Ionicons name="person" size={16} color={Colors.textPrimary} />
            </Pressable>
          </View>
        </View>

        {/* ===================================================
            B. FEATURED / TODAY'S ADVENTURE (FEATURED QUEST HERO)
        =================================================== */}
        <View style={styles.heroSection}>
          <Text style={styles.sectionEyebrow}>{getFeaturedSectionTitle()}</Text>
          {loading ? (
            <View style={styles.heroStandbyCard}>
              <ActivityIndicator size="small" color={Colors.accentPrimary} />
              <Text style={styles.heroStandbyText}>Discovering adventures...</Text>
            </View>
          ) : featuredQuestData ? (
            <FeaturedQuestCard
              quest={featuredQuestData}
              onPress={() => openQuest(featuredQuestData)}
            />
          ) : errorMessage ? (
            <View style={styles.heroStandbyCard}>
              <Ionicons name="cloud-offline-outline" size={30} color={Colors.textTertiary} />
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
              <Ionicons name="compass-outline" size={32} color={Colors.textTertiary} />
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
                <Text style={styles.statMiniValue}>{totalXP.toLocaleString()} XP</Text>
                <Text style={styles.statMiniLabel}>TOTAL SCORE</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statMini}>
                <Text style={styles.statMiniValue}>{completedQuests}</Text>
                <Text style={styles.statMiniLabel}>QUESTS COMPLETED</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statMini}>
                <Text style={styles.statMiniValue}>{currentStreak} {currentStreak === 1 ? "Day" : "Days"}</Text>
                <Text style={styles.statMiniLabel}>STREAK</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ===================================================
            D. CATEGORIES RAIL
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
            {CATEGORIES.map((cat) => (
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
            E. DISCOVER NEARBY QUESTS
        =================================================== */}
        <View style={styles.nearbySection}>
          <SectionHeader
            title="Discover Nearby"
            subtitle={`${filteredNearby.length} ${filteredNearby.length === 1 ? "adventure" : "adventures"} waiting near you`}
            badge={filteredNearby.length > 0 ? filteredNearby.length : undefined}
            actionLabel="EXPLORE MAP"
            onActionPress={() => router.push("/(tabs)/explore")}
          />

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={Colors.accentPrimary} />
              <Text style={styles.loadingText}>Discovering nearby adventures...</Text>
            </View>
          ) : filteredNearby.length > 0 ? (
            <View style={styles.questStack}>
              {filteredNearby.map((q) => (
                <QuestCard
                  key={q.id}
                  quest={q}
                  onPress={() => openQuest(q)}
                  style={styles.questCardSpacing}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="compass-outline" size={32} color={Colors.textTertiary} />
              <Text style={styles.emptyTitle}>NO QUESTS IN THIS CATEGORY</Text>
              <Text style={styles.emptySubtitle}>
                Try selecting another category or browse the full city map.
              </Text>
              <Pressable
                onPress={() => setSelectedCategory("All")}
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