import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { usePartnerAuth } from "@/context/PartnerAuthContext";
import { partnerApi, VenueQuest } from "@/services/partnerApi";
import { Nocturne } from "@/constants/nocturne";

export default function PartnerVenueScreen() {
  const { partner, token } = usePartnerAuth();

  const [quests, setQuests] = useState<VenueQuest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [venueName, setVenueName] = useState(partner?.businessName || "Venue");
  const [venueAddress, setVenueAddress] = useState("");
  const [venueCategory, setVenueCategory] = useState(partner?.category || "Cafe");
  const [activeCountByQuest, setActiveCountByQuest] = useState<Record<string, number>>({});

  const loadVenueData = useCallback(async () => {
    if (!token) return;

    try {
      // 1. Fetch active participants to resolve experience ID and per-quest active counts
      const participants = await partnerApi.getActiveParticipants(token);

      const counts: Record<string, number> = {};
      let resolvedExperienceId: string | null = null;

      participants.forEach((p) => {
        if (p.experience?.id) {
          resolvedExperienceId = p.experience.id;
          if (p.experience.name) setVenueName(p.experience.name);
          if (p.experience.address) setVenueAddress(p.experience.address);
          if (p.experience.category) setVenueCategory(p.experience.category);
        }
        if (p.quest?.id) {
          counts[p.quest.id] = (counts[p.quest.id] || 0) + 1;
        }
      });

      setActiveCountByQuest(counts);

      // 2. If an experience ID is detected, fetch all configured quests for it
      if (resolvedExperienceId) {
        const venueQuests = await partnerApi.getQuestsByExperience(resolvedExperienceId);
        setQuests(venueQuests);
      } else {
        // Fallback: fetch public quests to find ones matching this city/category
        setQuests([]);
      }
    } catch (err: any) {
      console.warn("Error loading venue quests:", err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadVenueData();
    }, [loadVenueData])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadVenueData();
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Nocturne.colors.primary}
            colors={[Nocturne.colors.primary]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTag}>VENUE & QUEST CATALOGUE</Text>
          <Text style={styles.title}>Venue Overview</Text>
          <Text style={styles.subtitle}>
            Manage and view active quests configured for your establishment.
          </Text>
        </View>

        {/* Venue Profile Card */}
        <View style={styles.venueCard}>
          <View style={styles.venueHeader}>
            <View style={styles.venueIconBox}>
              <Text style={styles.venueIcon}>🏪</Text>
            </View>
            <View style={styles.venueInfo}>
              <Text style={styles.venueTitle}>{venueName}</Text>
              <Text style={styles.venueMeta}>
                {venueCategory} • {partner?.city || "Active Venue"}
              </Text>
            </View>
          </View>

          {venueAddress ? (
            <View style={styles.addressRow}>
              <Text style={styles.addressText}>📍 {venueAddress}</Text>
            </View>
          ) : null}

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{quests.length}</Text>
              <Text style={styles.statLabel}>CONFIGURED QUESTS</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>
                {Object.values(activeCountByQuest).reduce((a, b) => a + b, 0)}
              </Text>
              <Text style={styles.statLabel}>ACTIVE VISITORS</Text>
            </View>
          </View>
        </View>

        {/* Quests Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Active Quests</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{quests.length} Live</Text>
            </View>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Nocturne.colors.primary} />
              <Text style={styles.loadingText}>Loading venue quests...</Text>
            </View>
          ) : quests.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>📜</Text>
              <Text style={styles.emptyTitle}>No Quests Available Yet</Text>
              <Text style={styles.emptyText}>
                Active quests attached to this venue will be listed here. Contact
                DineQuest Admin to publish new quest experiences.
              </Text>
            </View>
          ) : (
            quests.map((quest) => {
              const inProgressCount = activeCountByQuest[quest._id] || 0;

              return (
                <View key={quest._id} style={styles.questCard}>
                  <View style={styles.questTop}>
                    <View style={styles.questHeaderLeft}>
                      <Text style={styles.questTitleText}>{quest.title}</Text>
                      <Text style={styles.questDescription}>
                        {quest.description || "Complete the venue challenge to earn XP."}
                      </Text>
                    </View>

                    <View style={styles.rewardPill}>
                      <Text style={styles.rewardPillText}>+{quest.xpReward} XP</Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.questFooter}>
                    <View style={styles.tagGroup}>
                      <View style={styles.tag}>
                        <Text style={styles.tagText}>{quest.difficulty || "Easy"}</Text>
                      </View>
                      <View style={styles.tag}>
                        <Text style={styles.tagText}>{quest.questType || "Daily"}</Text>
                      </View>
                    </View>

                    <View style={styles.activePill}>
                      <View
                        style={[
                          styles.dot,
                          {
                            backgroundColor:
                              inProgressCount > 0
                                ? Nocturne.colors.success
                                : Nocturne.colors.textMuted,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.activeText,
                          {
                            color:
                              inProgressCount > 0
                                ? Nocturne.colors.success
                                : Nocturne.colors.textMuted,
                          },
                        ]}
                      >
                        {inProgressCount === 1
                          ? "1 Explorer Active"
                          : `${inProgressCount} Explorers Active`}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Nocturne.colors.bg,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  headerTag: {
    ...Nocturne.typography.caption,
    color: Nocturne.colors.primary,
    marginBottom: 4,
  },
  title: {
    ...Nocturne.typography.title1,
    marginBottom: 4,
  },
  subtitle: {
    ...Nocturne.typography.body,
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    lineHeight: 18,
  },
  venueCard: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 24,
  },
  venueHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  venueIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Nocturne.colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
  },
  venueIcon: {
    fontSize: 24,
  },
  venueInfo: {
    flex: 1,
    marginLeft: 14,
  },
  venueTitle: {
    ...Nocturne.typography.title2,
  },
  venueMeta: {
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  addressRow: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Nocturne.colors.border,
  },
  addressText: {
    fontSize: 13,
    color: Nocturne.colors.textSecondary,
  },
  statsRow: {
    flexDirection: "row",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Nocturne.colors.border,
    alignItems: "center",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 22,
    fontWeight: "900",
    color: Nocturne.colors.primary,
  },
  statLabel: {
    ...Nocturne.typography.caption,
    fontSize: 9,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: Nocturne.colors.border,
  },
  section: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  sectionTitle: {
    ...Nocturne.typography.title2,
  },
  badge: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Nocturne.radii.sm,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
  },
  badgeText: {
    color: Nocturne.colors.primary,
    fontSize: 11,
    fontWeight: "700",
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: "center",
  },
  loadingText: {
    color: Nocturne.colors.textMuted,
    fontSize: 13,
    marginTop: 10,
  },
  emptyCard: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    textAlign: "center",
    lineHeight: 18,
  },
  questCard: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 12,
  },
  questTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  questHeaderLeft: {
    flex: 1,
    marginRight: 10,
  },
  questTitleText: {
    fontSize: 16,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
  },
  questDescription: {
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    marginTop: 4,
    lineHeight: 16,
  },
  rewardPill: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: Nocturne.radii.xs,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
  },
  rewardPillText: {
    color: Nocturne.colors.highlight,
    fontSize: 12,
    fontWeight: "800",
  },
  divider: {
    height: 1,
    backgroundColor: Nocturne.colors.border,
    marginVertical: 12,
  },
  questFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tagGroup: {
    flexDirection: "row",
    gap: 6,
  },
  tag: {
    backgroundColor: Nocturne.colors.bg,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: Nocturne.radii.xs,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  tagText: {
    color: Nocturne.colors.textSecondary,
    fontSize: 10,
    fontWeight: "600",
  },
  activePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  activeText: {
    fontSize: 11,
    fontWeight: "600",
  },
});
