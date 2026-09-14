import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useUser } from "../../context/UserContext";
import { apiRequest } from "../../services/api";
import {
  Borders,
  Colors,
  Radii,
  Spacing,
  Typography,
} from "../../constants/tokens";
import {
  FeaturedQuestCard,
  FeaturedQuestData,
  FilterChip,
  LevelBadge,
  QuestCard,
  QuestCardData,
  SectionHeader,
  XPProgress,
} from "../../components/dinequest";

const CATEGORIES = ["All", "Cafe", "Food", "Outdoor", "Sports", "Events"];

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

  // Time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "GOOD MORNING";
    if (hour < 17) return "GOOD AFTERNOON";
    return "GOOD EVENING";
  };

  // Load real quests from backend
  const loadHomeData = useCallback(async (isPullToRefresh = false) => {
    try {
      if (isPullToRefresh) {
        setRefreshing(true);
      }

      await refreshUser();

      const [xpVal, questVal, streakVal, questRes] = await Promise.all([
        AsyncStorage.getItem("@dinequest_total_xp"),
        AsyncStorage.getItem("@dinequest_completed_quests"),
        AsyncStorage.getItem("@dinequest_current_streak"),
        apiRequest("/api/quests").catch(() => null),
      ]);

      setLegacyXP(xpVal ? Number(xpVal) || 0 : 0);
      setLegacyQuests(questVal ? Number(questVal) || 0 : 0);
      setCurrentStreak(streakVal ? Number(streakVal) || 0 : 0);

      if (questRes && Array.isArray(questRes.quests)) {
        const mapped: QuestCardData[] = questRes.quests.map((q: RawQuest) => {
          const cat = q.experience?.category || q.category || "Adventure";
          return {
            id: String(q._id),
            title: q.title || "Urban Adventure",
            category: cat,
            xp: typeof q.xpReward === "number" ? q.xpReward : 100,
            distance: "Nearby",
            difficulty: q.difficulty || "Easy",
            isCompleted: false,
          };
        });
        setQuests(mapped);
      }
    } catch (error) {
      console.error("Home data loading error:", error);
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
  const explorerCity = user?.city || "Your Sector";

  // Featured quest selection: first high-XP or first available quest
  const featuredQuestData: FeaturedQuestData = quests.length > 0
    ? {
        id: quests[0].id,
        title: quests[0].title,
        category: quests[0].category,
        xp: quests[0].xp,
        distance: quests[0].distance || "Nearby",
        difficulty: quests[0].difficulty || "Medium",
        description: "Explore your sector, complete tactical challenges, and harvest rewards.",
      }
    : {
        id: "featured-fallback",
        title: "Sector Reconnaissance & Culinary Expedition",
        category: "Adventure",
        xp: 250,
        distance: "Sector Center",
        difficulty: "Medium",
        description: "Locate registered partner venues across your city to unlock badges and XP.",
      };

  // Nearby quests filtered by category
  const filteredNearby = quests.filter((q) => {
    if (selectedCategory === "All") return true;
    return q.category.toLowerCase() === selectedCategory.toLowerCase();
  });

  const openQuest = (questItem: {
    id: string;
    title: string;
    category: string;
    xp: number | string;
    distance?: string;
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
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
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
            A. TOP GREETING & STATUS BAR
        =================================================== */}
        <View style={styles.topBar}>
          <View style={styles.identityCol}>
            <View style={styles.greetingRow}>
              <Text style={styles.greetingText}>{getGreeting()}</Text>
              <View style={styles.pulseIndicator} />
            </View>
            <Text style={styles.explorerName} numberOfLines={1}>
              {explorerName}
            </Text>
          </View>

          <View style={styles.topActions}>
            {/* Streak Chip */}
            <View style={styles.streakChip}>
              <Text style={styles.streakEmoji}>🔥</Text>
              <Text style={styles.streakCount}>
                {currentStreak} {currentStreak === 1 ? "DAY" : "DAYS"}
              </Text>
            </View>

            {/* Profile Avatar Entry */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open profile dossier"
              onPress={() => router.push("/profile")}
              style={({ pressed }) => [styles.avatarBtn, pressed && styles.pressed]}
            >
              <Ionicons name="person" size={16} color={Colors.textPrimary} />
            </Pressable>
          </View>
        </View>

        {/* Location & Sector Tag */}
        <View style={styles.locationBar}>
          <View style={styles.locationTag}>
            <Ionicons name="location-sharp" size={12} color={Colors.accentPrimary} />
            <Text style={styles.locationText}>{explorerCity.toUpperCase()}</Text>
          </View>
          <Text style={styles.sectorActiveText}>SECTOR ACTIVE</Text>
        </View>

        {/* ===================================================
            B. CINEMATIC FEATURED QUEST HERO
        =================================================== */}
        <View style={styles.heroSection}>
          <FeaturedQuestCard
            quest={featuredQuestData}
            onPress={() => openQuest(featuredQuestData)}
          />
        </View>

        {/* ===================================================
            C. PROGRESSION SNAPSHOT CARD
        =================================================== */}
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

          {/* Micro Stats Row */}
          <View style={styles.statsSummaryRow}>
            <View style={styles.statMini}>
              <Text style={styles.statMiniValue}>{totalXP.toLocaleString()}</Text>
              <Text style={styles.statMiniLabel}>TOTAL XP</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statMini}>
              <Text style={styles.statMiniValue}>{completedQuests}</Text>
              <Text style={styles.statMiniLabel}>MISSIONS COMPLETED</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statMini}>
              <Text style={styles.statMiniValue}>{level}</Text>
              <Text style={styles.statMiniLabel}>EXPLORER TIER</Text>
            </View>
          </View>
        </View>

        {/* ===================================================
            D. EXPLORE CATEGORIES RAIL
        =================================================== */}
        <View style={styles.categorySection}>
          <SectionHeader
            title="Sectors & Categories"
            subtitle="Filter urban missions by venue type"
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
            E. NEARBY MISSIONS LIST
        =================================================== */}
        <View style={styles.nearbySection}>
          <SectionHeader
            title="Nearby Expeditions"
            subtitle="Adventures waiting in your radius"
            badge={filteredNearby.length}
            actionLabel="EXPLORE MAP"
            onActionPress={() => router.push("/(tabs)/explore")}
          />

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={Colors.accentPrimary} />
              <Text style={styles.loadingText}>Scanning sector telemetry...</Text>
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
              <Text style={styles.emptyTitle}>NO MISSIONS IN THIS CATEGORY</Text>
              <Text style={styles.emptySubtitle}>
                Select another category or explore the global city map.
              </Text>
              <Pressable
                onPress={() => setSelectedCategory("All")}
                style={styles.resetBtn}
              >
                <Text style={styles.resetBtnText}>SHOW ALL MISSIONS</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* ===================================================
            F. TACTICAL FOOTER QUOTE
        =================================================== */}
        <View style={styles.footer}>
          <Text style={styles.footerQuote}>
            "Turn your city into an adventure."
          </Text>
          <Text style={styles.footerBrand}>
            DINEQUEST URBAN RECONNAISSANCE SYSTEM
          </Text>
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
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  identityCol: {
    flex: 1,
    marginRight: Spacing.md,
  },
  greetingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  greetingText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  pulseIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentPrimary,
  },
  explorerName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    lineHeight: Typography.lineHeights.h1,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.snug,
    marginTop: 2,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  streakChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xxs,
    backgroundColor: Colors.surfaceCard,
    borderWidth: Borders.hairline,
    borderColor: "rgba(255, 184, 0, 0.4)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
  },
  streakEmoji: {
    fontSize: 14,
  },
  streakCount: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceInteractive,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  locationBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
    paddingBottom: Spacing.sm,
    borderBottomWidth: Borders.hairline,
    borderBottomColor: Colors.borderSubtle,
  },
  locationTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xxs,
  },
  locationText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  sectorActiveText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
  },
  heroSection: {
    marginBottom: Spacing.xl,
  },
  progressionCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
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
    letterSpacing: Typography.letterSpacing.wider,
  },
  adventureScoreValue: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.black,
    marginTop: 1,
  },
  xpTrack: {
    marginBottom: Spacing.lg,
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
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.black,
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
    height: 24,
    backgroundColor: Colors.borderSubtle,
  },
  categorySection: {
    marginBottom: Spacing.xl,
  },
  categoryRail: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingVertical: Spacing.xxs,
  },
  nearbySection: {
    marginBottom: Spacing.xl,
  },
  questStack: {
    gap: Spacing.md,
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
    maxWidth: 260,
  },
  resetBtn: {
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.surfaceInteractive,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
  },
  resetBtnText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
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