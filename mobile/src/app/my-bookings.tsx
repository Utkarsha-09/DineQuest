import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from "../constants/tokens";
import { DineQuestButton } from "../components/dinequest";
import { BookingDetail, fetchMyBookings } from "../services/booking";

const STATUS_FILTERS = ["ALL", "CONFIRMED", "COMPLETED", "CANCELLED"] as const;

export default function MyBookingsScreen() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] =
    useState<(typeof STATUS_FILTERS)[number]>("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bookings, setBookings] = useState<BookingDetail[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadBookings = useCallback(
    async (isPullToRefresh = false) => {
      try {
        if (isPullToRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setErrorMessage(null);

        const filterParam = activeFilter === "ALL" ? undefined : activeFilter;
        const res = await fetchMyBookings({ status: filterParam });

        if (res && Array.isArray(res.bookings)) {
          setBookings(res.bookings);
        } else {
          setBookings([]);
        }
      } catch (err: any) {
        console.error("Failed to load user bookings:", err);
        setErrorMessage(
          err.message || "Unable to load your bookings. Please try again."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeFilter]
  );

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Header */}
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

        <Text style={styles.screenTitle}>My Bookings & Passes</Text>

        <View style={{ width: 40 }} />
      </View>

      {/* Filter Chips */}
      <View style={styles.filterSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterStrip}
        >
          {STATUS_FILTERS.map((filt) => {
            const isActive = activeFilter === filt;
            return (
              <TouchableOpacity
                key={filt}
                style={[
                  styles.filterChip,
                  isActive && styles.filterChipActive,
                ]}
                onPress={() => setActiveFilter(filt)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isActive && styles.filterChipTextActive,
                  ]}
                >
                  {filt === "ALL"
                    ? "All Bookings"
                    : filt.charAt(0) + filt.slice(1).toLowerCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadBookings(true)}
            tintColor={Colors.accentPrimary}
          />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.accentPrimary} />
            <Text style={styles.loadingText}>Loading your reservations...</Text>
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
              label="RETRY"
              variant="secondary"
              size="sm"
              onPress={() => loadBookings()}
              style={{ marginTop: Spacing.md }}
            />
          </View>
        ) : bookings.length === 0 ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconCircle}>
              <Ionicons
                name="calendar-outline"
                size={32}
                color={Colors.textTertiary}
              />
            </View>
            <Text style={styles.emptyTitle}>No reservations found</Text>
            <Text style={styles.emptySubtitle}>
              {activeFilter === "ALL"
                ? "You haven't booked any activities yet. Discover turfs, resorts, and adventure parks across the city."
                : `You don't have any ${activeFilter.toLowerCase()} reservations.`}
            </Text>
            <DineQuestButton
              label="EXPLORE VENUES →"
              variant="primary"
              size="md"
              onPress={() => router.push("/(tabs)/explore")}
              style={{ marginTop: Spacing.lg }}
            />
          </View>
        ) : (
          <View style={styles.bookingList}>
            {bookings.map((b) => {
              const isCompleted = b.status === "COMPLETED";
              const isCancelled = b.status === "CANCELLED";
              const isPartial = b.status === "PARTIAL_CHECKIN";

              const verifiedCount = b.verifiedCount || 0;
              const totalCount = b.numberOfMembers || 1;
              const percent = Math.min(
                100,
                Math.round((verifiedCount / totalCount) * 100)
              );

              return (
                <TouchableOpacity
                  key={b._id}
                  style={styles.bookingCard}
                  onPress={() =>
                    router.push({
                      pathname: "/member-passes" as any,
                      params: { bookingId: b._id },
                    })
                  }
                  activeOpacity={0.8}
                >
                  {/* Top Row: Category & Status */}
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.categoryBadge}>
                      <Text style={styles.categoryBadgeText}>
                        {(b.activity?.category || "ACTIVITY").toUpperCase()}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusPill,
                        isCompleted && styles.statusPillCompleted,
                        isCancelled && styles.statusPillCancelled,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusPillText,
                          isCompleted && styles.statusTextCompleted,
                          isCancelled && styles.statusTextCancelled,
                        ]}
                      >
                        {isCompleted
                          ? "COMPLETED"
                          : isCancelled
                          ? "CANCELLED"
                          : isPartial
                          ? "PARTIAL CHECK-IN"
                          : "CONFIRMED"}
                      </Text>
                    </View>
                  </View>

                  {/* Title & Venue */}
                  <Text style={styles.activityTitle}>
                    {b.activity?.title || "Bookable Activity"}
                  </Text>
                  <Text style={styles.venueName}>
                    {b.experience?.name} · {b.experience?.city || "Aurangabad"}
                  </Text>

                  {/* Meta Strip */}
                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <Ionicons
                        name="calendar-outline"
                        size={12}
                        color={Colors.accentPrimary}
                      />
                      <Text style={styles.metaItemText}>
                        {b.bookingDate ? b.bookingDate.split("T")[0] : ""}
                      </Text>
                    </View>

                    <View style={styles.metaItem}>
                      <Ionicons
                        name="time-outline"
                        size={12}
                        color={Colors.accentPrimary}
                      />
                      <Text style={styles.metaItemText}>
                        {b.startTime} – {b.endTime}
                      </Text>
                    </View>

                    <View style={styles.metaItem}>
                      <Ionicons
                        name="people-outline"
                        size={12}
                        color={Colors.textSecondary}
                      />
                      <Text style={styles.metaItemText}>
                        {b.numberOfMembers} Members
                      </Text>
                    </View>
                  </View>

                  {/* Attendance Progress Bar */}
                  <View style={styles.attendanceSection}>
                    <View style={styles.attendanceHeader}>
                      <Text style={styles.attendanceLabel}>
                        CHECK-IN ATTENDANCE
                      </Text>
                      <Text
                        style={[
                          styles.attendanceValue,
                          isCompleted && { color: Colors.accentSuccess },
                        ]}
                      >
                        {verifiedCount} of {totalCount} Verified
                      </Text>
                    </View>

                    <View style={styles.progressBarBg}>
                      <View
                        style={[
                          styles.progressBarFill,
                          { width: `${percent}%` },
                          isCompleted && {
                            backgroundColor: Colors.accentSuccess,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  {/* Bottom Footer Row */}
                  <View style={styles.cardFooter}>
                    <View>
                      <Text style={styles.refLabel}>REF CODE</Text>
                      <Text style={styles.refValue}>{b.bookingReference}</Text>
                    </View>

                    <View style={styles.openPassBtn}>
                      <Text style={styles.openPassBtnText}>VIEW PASSES →</Text>
                    </View>
                  </View>
                </TouchableOpacity>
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
  },
  backBtnText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.semiBold,
  },
  screenTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
  },
  filterSection: {
    paddingVertical: Spacing.sm,
    borderBottomWidth: Borders.hairline,
    borderBottomColor: Colors.borderSubtle,
  },
  filterStrip: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  filterChip: {
    backgroundColor: Colors.surfaceCard,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  filterChipActive: {
    backgroundColor: Colors.surfaceElevated,
    borderColor: Colors.accentPrimary,
  },
  filterChipText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
  },
  filterChipTextActive: {
    color: Colors.accentPrimary,
    fontWeight: Typography.weights.bold,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.huge,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.huge,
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
    marginVertical: Spacing.xl,
  },
  errorTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
  },
  errorSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
    marginTop: 4,
  },
  emptyBox: {
    backgroundColor: Colors.surfaceCard,
    padding: Spacing.xxl,
    borderRadius: Radii.xl,
    alignItems: "center",
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    marginVertical: Spacing.xl,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    textAlign: "center",
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
    marginTop: Spacing.xs,
    lineHeight: 18,
    paddingHorizontal: Spacing.md,
  },
  bookingList: {
    gap: Spacing.md,
  },
  bookingCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
    ...Elevation.card,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  categoryBadge: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  categoryBadgeText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.normal,
  },
  statusPill: {
    backgroundColor: "rgba(245, 185, 66, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
  },
  statusPillCompleted: {
    backgroundColor: "rgba(52, 211, 153, 0.15)",
  },
  statusPillCancelled: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
  },
  statusPillText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  statusTextCompleted: {
    color: Colors.accentSuccess,
  },
  statusTextCancelled: {
    color: Colors.accentDanger,
  },
  activityTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h2,
    fontWeight: Typography.weights.bold,
    marginTop: 2,
  },
  venueName: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    marginTop: 2,
    marginBottom: Spacing.md,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
  },
  metaItemText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
  },
  attendanceSection: {
    marginBottom: Spacing.md,
    borderTopWidth: Borders.hairline,
    borderTopColor: Colors.borderSubtle,
    paddingTop: Spacing.sm,
  },
  attendanceHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  attendanceLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  attendanceValue: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
  },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.surfaceElevated,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: Colors.accentReward,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: Borders.hairline,
    borderTopColor: Colors.borderSubtle,
    paddingTop: Spacing.sm,
  },
  refLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  refValue: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.normal,
  },
  openPassBtn: {
    flexDirection: "row",
    alignItems: "center",
  },
  openPassBtnText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
  },
});
