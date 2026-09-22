import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { usePartnerAuth } from "@/context/PartnerAuthContext";
import { partnerApi, PartnerBooking } from "@/services/partnerApi";
import {
  partnerSocket,
  BookingParticipantVerifiedPayload,
  BookingCompletedPayload,
} from "@/services/partnerSocket";
import { Nocturne } from "@/constants/nocturne";

type StatusFilter = "ALL" | "CONFIRMED" | "PARTIAL_CHECKIN" | "COMPLETED" | "CANCELLED";

export default function PartnerBookingsScreen() {
  const router = useRouter();
  const { token } = usePartnerAuth();

  // Date selection logic (Generate 7 day chips: Today, Tomorrow, +2d ... +6d)
  const todayStr = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [bookings, setBookings] = useState<PartnerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Generate date options
  const dateOptions = Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() + idx);
    const dateStr = d.toISOString().split("T")[0];
    let label = "";
    if (idx === 0) label = "Today";
    else if (idx === 1) label = "Tomorrow";
    else {
      label = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    }
    return { dateStr, label };
  });

  const fetchBookings = useCallback(
    async (showLoading = false) => {
      if (!token) return;
      if (showLoading) setLoading(true);

      try {
        const filters: any = { date: selectedDate };
        if (statusFilter !== "ALL") {
          filters.status = statusFilter;
        }

        const data = await partnerApi.getBookings(token, filters);
        setBookings(data.bookings || []);
      } catch (err: any) {
        console.error("Error fetching partner bookings:", err?.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, selectedDate, statusFilter]
  );

  useFocusEffect(
    useCallback(() => {
      fetchBookings(false);
    }, [fetchBookings])
  );

  useEffect(() => {
    let isMounted = true;
    if (!token) return;

    partnerApi
      .getBookings(token, {
        date: selectedDate,
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
      })
      .then((data) => {
        if (isMounted) {
          setBookings(data.bookings || []);
        }
      })
      .catch((err) => {
        console.error("Error fetching partner bookings:", err?.message);
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [token, selectedDate, statusFilter]);

  // Real-time socket updates
  useEffect(() => {
    const unsubVerified = partnerSocket.onParticipantVerified(
      (data: BookingParticipantVerifiedPayload) => {
        setBookings((prev) =>
          prev.map((b) => {
            if (b._id === data.bookingId) {
              return {
                ...b,
                verifiedCount: data.verifiedCount,
                status: data.status,
              };
            }
            return b;
          })
        );
      }
    );

    const unsubCompleted = partnerSocket.onBookingCompleted(
      (data: BookingCompletedPayload) => {
        setBookings((prev) =>
          prev.map((b) => {
            if (b._id === data.bookingId) {
              return {
                ...b,
                status: "COMPLETED",
                completedAt: data.completedAt,
              };
            }
            return b;
          })
        );
      }
    );

    return () => {
      unsubVerified();
      unsubCompleted();
    };
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchBookings(false);
  };

  const getStatusBadge = (status: string, verifiedCount: number, total: number) => {
    switch (status) {
      case "COMPLETED":
        return {
          label: "COMPLETED",
          bg: Nocturne.colors.successBg,
          border: Nocturne.colors.successBorder,
          text: Nocturne.colors.success,
        };
      case "PARTIAL_CHECKIN":
        return {
          label: `${verifiedCount}/${total} CHECKED IN`,
          bg: Nocturne.colors.pendingBg,
          border: Nocturne.colors.pendingBorder,
          text: Nocturne.colors.highlight,
        };
      case "CONFIRMED":
        return {
          label: "CONFIRMED",
          bg: "#1C1A14",
          border: "#3F3A22",
          text: Nocturne.colors.primary,
        };
      case "CANCELLED":
        return {
          label: "CANCELLED",
          bg: Nocturne.colors.errorBg,
          border: Nocturne.colors.errorBorder,
          text: Nocturne.colors.error,
        };
      default:
        return {
          label: status,
          bg: Nocturne.colors.surfaceElevated,
          border: Nocturne.colors.border,
          text: Nocturne.colors.textMuted,
        };
    }
  };

  const renderBookingCard = ({ item }: { item: PartnerBooking }) => {
    const badge = getStatusBadge(item.status, item.verifiedCount, item.numberOfMembers);
    const progress =
      item.numberOfMembers > 0
        ? Math.min(100, Math.round((item.verifiedCount / item.numberOfMembers) * 100))
        : 0;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() =>
          router.push({
            pathname: "/bookings/[id]",
            params: { id: item._id },
          })
        }
      >
        {/* Card Header */}
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <Text style={styles.activityCategory}>
              {item.activity?.category || "EXPERIENCE"}
            </Text>
            <Text style={styles.activityTitle} numberOfLines={1}>
              {item.activity?.title || "Bookable Activity"}
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: badge.bg, borderColor: badge.border },
            ]}
          >
            <Text style={[styles.statusText, { color: badge.text }]}>
              {badge.label}
            </Text>
          </View>
        </View>

        {/* Slot Time & Ref Row */}
        <View style={styles.slotRow}>
          <View style={styles.slotPill}>
            <Text style={styles.slotIcon}>⏰</Text>
            <Text style={styles.slotText}>
              {item.startTime} - {item.endTime}
            </Text>
          </View>
          <Text style={styles.refText}>{item.bookingReference}</Text>
        </View>

        {/* Customer & Members Row */}
        <View style={styles.customerRow}>
          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>
              {item.user?.name || "Lead Member"}
            </Text>
            {item.user?.phone && (
              <Text style={styles.customerPhone}>{item.user.phone}</Text>
            )}
          </View>
          <View style={styles.memberCountBox}>
            <Text style={styles.memberCountNum}>{item.numberOfMembers}</Text>
            <Text style={styles.memberCountLabel}>MEMBERS</Text>
          </View>
        </View>

        {/* Attendance Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Check-in Attendance</Text>
            <Text style={styles.progressValue}>
              {item.verifiedCount} of {item.numberOfMembers} Verified
            </Text>
          </View>
          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${progress}%`,
                  backgroundColor:
                    item.status === "COMPLETED"
                      ? Nocturne.colors.success
                      : item.verifiedCount > 0
                      ? Nocturne.colors.highlight
                      : Nocturne.colors.primary,
                },
              ]}
            />
          </View>
        </View>

        {/* Card Footer Quick Action */}
        <View style={styles.cardFooter}>
          <Text style={styles.footerHint}>Tap to view roster & passes</Text>
          {item.status !== "COMPLETED" && item.status !== "CANCELLED" && (
            <TouchableOpacity
              style={styles.cardVerifyBtn}
              activeOpacity={0.8}
              onPress={() =>
                router.push({
                  pathname: "/bookings/scanner",
                  params: { bookingId: item._id },
                })
              }
            >
              <Text style={styles.cardVerifyText}>SCAN PASS</Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top App Header */}
      <View style={styles.topHeader}>
        <View>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>← COMMAND CENTER</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>Bookings & Passes</Text>
          <Text style={styles.screenSubtitle}>
            Turf, Resort, Trampoline & Adventure Check-ins
          </Text>
        </View>

        <TouchableOpacity
          style={styles.scannerHeaderBtn}
          onPress={() => router.push("/bookings/scanner")}
          activeOpacity={0.85}
        >
          <Text style={styles.scannerHeaderIcon}>📷</Text>
          <Text style={styles.scannerHeaderText}>SCAN</Text>
        </TouchableOpacity>
      </View>

      {/* Date Filter Strip */}
      <View style={styles.dateStrip}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={dateOptions}
          keyExtractor={(item) => item.dateStr}
          contentContainerStyle={styles.dateListContent}
          renderItem={({ item }) => {
            const isSelected = selectedDate === item.dateStr;
            return (
              <TouchableOpacity
                style={[
                  styles.datePill,
                  isSelected && styles.datePillSelected,
                ]}
                onPress={() => setSelectedDate(item.dateStr)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.datePillText,
                    isSelected && styles.datePillTextSelected,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Status Filter Strip */}
      <View style={styles.statusStrip}>
        {(["ALL", "CONFIRMED", "PARTIAL_CHECKIN", "COMPLETED", "CANCELLED"] as StatusFilter[]).map(
          (status) => {
            const isSelected = statusFilter === status;
            const labelMap: Record<StatusFilter, string> = {
              ALL: "All",
              CONFIRMED: "Confirmed",
              PARTIAL_CHECKIN: "Partial",
              COMPLETED: "Completed",
              CANCELLED: "Cancelled",
            };
            return (
              <TouchableOpacity
                key={status}
                style={[
                  styles.statusFilterPill,
                  isSelected && styles.statusFilterPillSelected,
                ]}
                onPress={() => setStatusFilter(status)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.statusFilterText,
                    isSelected && styles.statusFilterTextSelected,
                  ]}
                >
                  {labelMap[status]}
                </Text>
              </TouchableOpacity>
            );
          }
        )}
      </View>

      {/* Bookings Feed */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Nocturne.colors.primary} />
          <Text style={styles.loadingText}>Loading venue bookings...</Text>
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item._id}
          renderItem={renderBookingCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={Nocturne.colors.primary}
              colors={[Nocturne.colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Text style={styles.emptyIcon}>📅</Text>
              </View>
              <Text style={styles.emptyTitle}>No Bookings Found</Text>
              <Text style={styles.emptySubtitle}>
                No bookings match the selected date ({selectedDate}) and status filter.
              </Text>
              <TouchableOpacity
                style={styles.emptyResetBtn}
                onPress={() => {
                  setSelectedDate(todayStr);
                  setStatusFilter("ALL");
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.emptyResetText}>RESET TO TODAY</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Nocturne.colors.bg,
  },
  topHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Nocturne.colors.border,
  },
  backButton: {
    marginBottom: 6,
  },
  backButtonText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: Nocturne.colors.primary,
  },
  screenTitle: {
    ...Nocturne.typography.title1,
    fontSize: 22,
    color: Nocturne.colors.textPrimary,
  },
  screenSubtitle: {
    ...Nocturne.typography.body,
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  scannerHeaderBtn: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Nocturne.radii.sm,
    borderWidth: 1,
    borderColor: Nocturne.colors.primary,
    gap: 6,
  },
  scannerHeaderIcon: {
    fontSize: 14,
  },
  scannerHeaderText: {
    fontSize: 11,
    fontWeight: "800",
    color: Nocturne.colors.primary,
    letterSpacing: 0.8,
  },
  dateStrip: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Nocturne.colors.border,
  },
  dateListContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  datePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Nocturne.radii.full,
    backgroundColor: Nocturne.colors.surface,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  datePillSelected: {
    backgroundColor: Nocturne.colors.primary,
    borderColor: Nocturne.colors.primary,
  },
  datePillText: {
    fontSize: 12,
    fontWeight: "700",
    color: Nocturne.colors.textSecondary,
  },
  datePillTextSelected: {
    color: Nocturne.colors.textInverse,
    fontWeight: "800",
  },
  statusStrip: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: Nocturne.colors.border,
    backgroundColor: Nocturne.colors.surface,
  },
  statusFilterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Nocturne.radii.xs,
  },
  statusFilterPillSelected: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderBottomWidth: 2,
    borderBottomColor: Nocturne.colors.primary,
  },
  statusFilterText: {
    fontSize: 11,
    fontWeight: "600",
    color: Nocturne.colors.textMuted,
  },
  statusFilterTextSelected: {
    color: Nocturne.colors.primary,
    fontWeight: "800",
  },
  listContent: {
    padding: 20,
    gap: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
  },
  loadingText: {
    color: Nocturne.colors.textMuted,
    fontSize: 13,
    marginTop: 10,
  },
  card: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  cardHeaderLeft: {
    flex: 1,
    marginRight: 10,
  },
  activityCategory: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: Nocturne.colors.primary,
    marginBottom: 2,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Nocturne.radii.xs,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  slotRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  slotPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Nocturne.colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Nocturne.radii.xs,
    gap: 4,
  },
  slotIcon: {
    fontSize: 11,
  },
  slotText: {
    fontSize: 12,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
  },
  refText: {
    fontSize: 11,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    color: Nocturne.colors.textMuted,
    letterSpacing: 0.8,
  },
  customerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Nocturne.colors.border,
    borderBottomWidth: 1,
    borderBottomColor: Nocturne.colors.border,
    marginBottom: 12,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 13,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
  },
  customerPhone: {
    fontSize: 11,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  memberCountBox: {
    alignItems: "flex-end",
  },
  memberCountNum: {
    fontSize: 16,
    fontWeight: "800",
    color: Nocturne.colors.highlight,
  },
  memberCountLabel: {
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
    color: Nocturne.colors.textMuted,
  },
  progressContainer: {
    marginBottom: 12,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: Nocturne.colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  progressValue: {
    fontSize: 11,
    fontWeight: "800",
    color: Nocturne.colors.textSecondary,
  },
  progressBarTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Nocturne.colors.surfaceElevated,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 4,
  },
  footerHint: {
    fontSize: 11,
    color: Nocturne.colors.textMuted,
    fontStyle: "italic",
  },
  cardVerifyBtn: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Nocturne.radii.xs,
    borderWidth: 1,
    borderColor: Nocturne.colors.primary,
  },
  cardVerifyText: {
    fontSize: 10,
    fontWeight: "800",
    color: Nocturne.colors.primary,
    letterSpacing: 0.8,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginTop: 20,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Nocturne.colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyIcon: {
    fontSize: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  emptyResetBtn: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: Nocturne.radii.sm,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
  },
  emptyResetText: {
    color: Nocturne.colors.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
});
