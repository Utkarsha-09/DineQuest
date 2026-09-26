import React, { useCallback, useEffect, useState } from "react";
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
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from "../constants/tokens";
import {
  DineQuestButton,
  PhotoPlate,
  SectionHeader,
} from "../components/dinequest";
import {
  BookableActivityItem,
  fetchExperienceActivities,
} from "../services/booking";

export default function ExperienceActivitiesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    experienceId?: string;
    experienceName?: string;
    category?: string;
    address?: string;
    city?: string;
  }>();

  const experienceId = String(params.experienceId || "");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activities, setActivities] = useState<BookableActivityItem[]>([]);
  const [experienceMeta, setExperienceMeta] = useState<{
    name: string;
    category: string;
    address: string;
    city: string;
    bookingNotice?: string;
  }>({
    name: params.experienceName || "Venue Activities",
    category: params.category || "Experience",
    address: params.address || "",
    city: params.city || "Aurangabad",
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadActivities = useCallback(async (isRefresh = false) => {
    if (!experienceId) {
      setErrorMessage("Experience identifier is missing.");
      setLoading(false);
      return;
    }

    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);

      const res = await fetchExperienceActivities(experienceId);

      if (res && res.activities) {
        setActivities(res.activities);
      }
      if (res && res.experience) {
        setExperienceMeta({
          name: res.experience.name || experienceMeta.name,
          category: res.experience.category || experienceMeta.category,
          address: res.experience.address || experienceMeta.address,
          city: res.experience.city || experienceMeta.city,
          bookingNotice: res.experience.bookingNotice,
        });
      }
    } catch (err: any) {
      console.error("Failed to load experience activities:", err);
      setErrorMessage(
        err.message || "Unable to load activities for this venue."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [experienceId]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const formatPriceSuffix = (pricingType?: string) => {
    switch (pricingType) {
      case "PER_PERSON":
        return "/ person";
      case "PER_HOUR":
        return "/ hour";
      default:
        return "/ slot";
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Top Navigation */}
      <View style={styles.topNav}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.backBtn,
            pressed && { opacity: 0.7 },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
          <Text style={styles.backBtnText}>BACK</Text>
        </Pressable>

        <View style={styles.categoryPill}>
          <Text style={styles.categoryPillText}>
            {experienceMeta.category.toUpperCase()}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadActivities(true)}
            tintColor={Colors.accentPrimary}
          />
        }
      >
        {/* Header Block */}
        <View style={styles.headerBlock}>
          <Text style={styles.eyebrowText}>BOOKABLE EXPERIENCES</Text>
          <Text style={styles.venueTitle}>{experienceMeta.name}</Text>
          <View style={styles.locationRow}>
            <Ionicons
              name="location-sharp"
              size={14}
              color={Colors.accentPrimary}
            />
            <Text style={styles.locationText}>
              {experienceMeta.address ? `${experienceMeta.address}, ` : ""}
              {experienceMeta.city}
            </Text>
          </View>
        </View>

        {/* Booking Notice if any */}
        {experienceMeta.bookingNotice ? (
          <View style={styles.noticeBox}>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color={Colors.accentReward}
            />
            <Text style={styles.noticeText}>
              {experienceMeta.bookingNotice}
            </Text>
          </View>
        ) : null}

        {/* Section Header */}
        <View style={styles.sectionHeaderRow}>
          <SectionHeader
            title="Available Activities"
            subtitle="Select an activity to view schedule and reserve your slot"
            badge={activities.length > 0 ? activities.length : undefined}
          />
        </View>

        {/* Loading Spinner */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.accentPrimary} />
            <Text style={styles.loadingText}>Loading activities...</Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.errorBox}>
            <Ionicons
              name="alert-circle-outline"
              size={28}
              color={Colors.accentDanger}
            />
            <Text style={styles.errorTitle}>Connection Problem</Text>
            <Text style={styles.errorSubtitle}>{errorMessage}</Text>
            <DineQuestButton
              label="TRY AGAIN"
              variant="secondary"
              size="sm"
              onPress={() => loadActivities()}
              style={{ marginTop: Spacing.md }}
            />
          </View>
        ) : activities.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="calendar-outline"
              size={36}
              color={Colors.textTertiary}
            />
            <Text style={styles.emptyTitle}>
              This experience isn't accepting bookings right now.
            </Text>
            <Text style={styles.emptySubtitle}>
              Please check back soon or explore our outdoor and daily quests.
            </Text>
            <DineQuestButton
              label="EXPLORE QUESTS"
              variant="secondary"
              size="md"
              onPress={() => router.push("/(tabs)/explore")}
              style={{ marginTop: Spacing.lg }}
            />
          </View>
        ) : (
          <View style={styles.activityList}>
            {activities.map((act) => {
              const priceText = `₹${act.pricing?.basePrice?.toLocaleString() || 0}`;
              const suffix = formatPriceSuffix(act.pricing?.pricingType);

              return (
                <View key={act._id} style={styles.activityCard}>
                  {/* Photo or Category Plate */}
                  {act.imageUrl ? (
                    <PhotoPlate
                      source={act.imageUrl}
                      category={act.category}
                      height={140}
                      radius="md"
                      scrim="bottom"
                    />
                  ) : null}

                  <View style={styles.cardBody}>
                    <View style={styles.badgeRow}>
                      <View style={styles.typeBadge}>
                        <Text style={styles.typeBadgeText}>
                          {act.category.toUpperCase()}
                        </Text>
                      </View>

                      {act.associatedQuest ? (
                        <View style={styles.questBadge}>
                          <Ionicons
                            name="sparkles"
                            size={11}
                            color={Colors.accentReward}
                          />
                          <Text style={styles.questBadgeText}>
                            +{act.associatedQuest.xpReward} XP QUEST
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <Text style={styles.activityTitle}>{act.title}</Text>
                    {act.description ? (
                      <Text style={styles.activityDescription} numberOfLines={2}>
                        {act.description}
                      </Text>
                    ) : null}

                    {/* Metadata Chips */}
                    <View style={styles.metaChipRow}>
                      <View style={styles.metaChip}>
                        <Ionicons
                          name="time-outline"
                          size={13}
                          color={Colors.textSecondary}
                        />
                        <Text style={styles.metaChipText}>
                          {act.slotDurationMinutes} min
                        </Text>
                      </View>

                      <View style={styles.metaChip}>
                        <Ionicons
                          name="people-outline"
                          size={13}
                          color={Colors.textSecondary}
                        />
                        <Text style={styles.metaChipText}>
                          {act.minMembers === act.maxMembers
                            ? `${act.maxMembers} Members`
                            : `${act.minMembers}–${act.maxMembers} Members`}
                        </Text>
                      </View>
                    </View>

                    {/* Pricing & CTA */}
                    <View style={styles.pricingAndCtaRow}>
                      <View style={styles.priceColumn}>
                        <Text style={styles.priceLabel}>PRICE</Text>
                        <View style={styles.priceValueRow}>
                          <Text style={styles.priceAmount}>{priceText}</Text>
                          <Text style={styles.priceSuffix}> {suffix}</Text>
                        </View>
                      </View>

                      <DineQuestButton
                        label="BOOK NOW →"
                        variant="primary"
                        size="md"
                        onPress={() =>
                          router.push({
                            pathname: "/book-activity" as any,
                            params: {
                              activityId: act._id,
                              experienceId,
                              experienceName: experienceMeta.name,
                              activityTitle: act.title,
                              category: act.category,
                              basePrice: String(act.pricing?.basePrice || 0),
                              pricingType: act.pricing?.pricingType || "PER_SLOT",
                              minMembers: String(act.minMembers || 1),
                              maxMembers: String(act.maxMembers || 10),
                              slotDurationMinutes: String(
                                act.slotDurationMinutes || 60
                              ),
                            },
                          })
                        }
                        style={styles.bookCtaBtn}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  topNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.xs,
  },
  backBtnText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.semiBold,
    letterSpacing: Typography.letterSpacing.snug,
  },
  categoryPill: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  categoryPillText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.huge,
  },
  headerBlock: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  eyebrowText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: 4,
  },
  venueTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
  },
  locationText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: "rgba(245, 185, 66, 0.08)",
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: "rgba(245, 185, 66, 0.25)",
    marginBottom: Spacing.md,
  },
  noticeText: {
    flex: 1,
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
  },
  sectionHeaderRow: {
    marginVertical: Spacing.sm,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxxl,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    marginTop: Spacing.md,
  },
  errorBox: {
    backgroundColor: Colors.surfaceCard,
    padding: Spacing.xl,
    borderRadius: Radii.lg,
    alignItems: "center",
    borderWidth: Borders.hairline,
    borderColor: Colors.borderDanger,
    marginVertical: Spacing.lg,
  },
  errorTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    marginTop: Spacing.sm,
  },
  errorSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
    marginTop: 4,
  },
  emptyBox: {
    backgroundColor: Colors.surfaceCard,
    padding: Spacing.xl,
    borderRadius: Radii.lg,
    alignItems: "center",
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    marginVertical: Spacing.lg,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.semiBold,
    textAlign: "center",
    marginTop: Spacing.md,
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
    marginTop: Spacing.xs,
  },
  activityList: {
    gap: Spacing.lg,
  },
  activityCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    overflow: "hidden",
    ...Elevation.card,
  },
  cardBody: {
    padding: Spacing.lg,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  typeBadge: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  typeBadgeText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.normal,
  },
  questBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(245, 185, 66, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  questBadgeText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  activityTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h2,
    fontWeight: Typography.weights.bold,
    marginBottom: 4,
  },
  activityDescription: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  metaChipRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  metaChipText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
  },
  pricingAndCtaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: Borders.hairline,
    borderTopColor: Colors.borderSubtle,
    paddingTop: Spacing.md,
  },
  priceColumn: {
    justifyContent: "center",
  },
  priceLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  priceValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 2,
  },
  priceAmount: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.h2,
    fontWeight: Typography.weights.bold,
  },
  priceSuffix: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
  },
  bookCtaBtn: {
    minWidth: 130,
  },
});
