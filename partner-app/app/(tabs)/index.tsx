import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { usePartnerAuth } from "@/context/PartnerAuthContext";
import { ActiveParticipant, partnerApi } from "@/services/partnerApi";
import { partnerSocket } from "@/services/partnerSocket";
import { ActiveParticipantCard } from "@/components/ActiveParticipantCard";
import { Nocturne } from "@/constants/nocturne";

export default function PartnerDashboardScreen() {
  const router = useRouter();
  const { partner, token } = usePartnerAuth();

  const [participants, setParticipants] = useState<ActiveParticipant[]>([]);
  const [todayBookingsCount, setTodayBookingsCount] = useState<number>(0);
  const [todayVerifiedCount, setTodayVerifiedCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isSocketLive, setIsSocketLive] = useState(partnerSocket.isConnected());

  // Fetch active participants and today's bookings from backend
  const fetchDashboardData = useCallback(
    async (showLoadingIndicator = false) => {
      if (!token) return;
      if (showLoadingIndicator) setLoading(true);

      try {
        const todayStr = new Date().toISOString().split("T")[0];
        const [participantsData, bookingsData] = await Promise.allSettled([
          partnerApi.getActiveParticipants(token),
          partnerApi.getBookings(token, { date: todayStr }),
        ]);

        if (participantsData.status === "fulfilled") {
          setParticipants(participantsData.value);
        }
        if (bookingsData.status === "fulfilled") {
          const bList = bookingsData.value?.bookings || [];
          setTodayBookingsCount(bList.length);
          const totalVerified = bList.reduce(
            (acc, b) => acc + (b.verifiedCount || 0),
            0
          );
          setTodayVerifiedCount(totalVerified);
        }
      } catch (err: any) {
        console.error("Error fetching dashboard data:", err?.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData(false);
    }, [fetchDashboardData])
  );

  // Wire up WebSocket listeners
  useEffect(() => {
    const unsubStatus = partnerSocket.onConnectionStatus((connected) => {
      setIsSocketLive(connected);
      if (connected) {
        fetchDashboardData(false);
      }
    });

    const unsubStarted = partnerSocket.onQuestStarted((newSession) => {
      setParticipants((prev) => {
        const exists = prev.some((p) => p.sessionId === newSession.sessionId);
        if (exists) return prev;
        return [newSession, ...prev];
      });
    });

    const unsubCompleted = partnerSocket.onQuestCompleted(({ sessionId }) => {
      setParticipants((prev) => prev.filter((p) => p.sessionId !== sessionId));
    });

    const unsubBookingVerified = partnerSocket.onParticipantVerified(() => {
      fetchDashboardData(false);
    });

    const unsubBookingCompleted = partnerSocket.onBookingCompleted(() => {
      fetchDashboardData(false);
    });

    return () => {
      unsubStatus();
      unsubStarted();
      unsubCompleted();
      unsubBookingVerified();
      unsubBookingCompleted();
    };
  }, [fetchDashboardData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData(false);
  };

  const handleVerifySession = (sessionId: string) => {
    router.push({
      pathname: "/(tabs)/scanner",
      params: { sessionId },
    });
  };

  const businessName = partner?.businessName || "DineQuest Venue";
  const venueCity = partner?.city || "";
  const venueCategory = partner?.category || "Dining Venue";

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
        {/* SECTION 1: VENUE HEADER & LIVE BADGE */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.kicker}>COMMAND CENTER</Text>
            <Text style={styles.businessTitle} numberOfLines={1}>
              {businessName}
            </Text>
            <Text style={styles.venueMeta}>
              {venueCategory} {venueCity ? `• ${venueCity}` : ""}
            </Text>
          </View>

          {/* LIVE NOW Status Pill */}
          <View
            style={[
              styles.liveBadge,
              isSocketLive ? styles.badgeLive : styles.badgeOffline,
            ]}
          >
            <View
              style={[
                styles.liveDot,
                isSocketLive ? styles.dotLive : styles.dotOffline,
              ]}
            />
            <Text
              style={[
                styles.liveText,
                isSocketLive ? styles.textLive : styles.textOffline,
              ]}
            >
              {isSocketLive ? "LIVE NOW" : "OFFLINE"}
            </Text>
          </View>
        </View>

        {/* SECTION 2: COMMAND METRIC BANNER */}
        <View style={styles.commandBanner}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>ACTIVE EXPLORERS IN VENUE</Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/scanner")}
              style={styles.openScannerBtn}
              activeOpacity={0.8}
            >
              <Text style={styles.openScannerText}>VERIFY CODE</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.metricRow}>
            <Text style={styles.metricCount}>{participants.length}</Text>
            <View style={styles.metricDetails}>
              <Text style={styles.metricHeadline}>
                {participants.length === 1
                  ? "1 customer currently on quest"
                  : `${participants.length} customers currently on quest`}
              </Text>
              <Text style={styles.metricSubhead}>
                {isSocketLive
                  ? "Real-time updates active via WebSocket"
                  : "Pull down to reconcile participant list"}
              </Text>
            </View>
          </View>

          {/* Quick Operational Command Strip */}
          <View style={styles.commandStrip}>
            <View style={styles.commandStat}>
              <Text style={styles.commandStatNum}>{participants.length}</Text>
              <Text style={styles.commandStatLabel}>LIVE VISITS</Text>
            </View>
            <View style={styles.commandDivider} />
            <View style={styles.commandStat}>
              <Text style={[styles.commandStatNum, { color: Nocturne.colors.success }]}>
                {isSocketLive ? "SYNCED" : "RETRY"}
              </Text>
              <Text style={styles.commandStatLabel}>FEED STATUS</Text>
            </View>
            <View style={styles.commandDivider} />
            <View style={styles.commandStat}>
              <Text style={styles.commandStatNum}>90s</Text>
              <Text style={styles.commandStatLabel}>CODE TTL</Text>
            </View>
          </View>
        </View>

        {/* SECTION: BOOKABLE EXPERIENCES & GROUP PASSES */}
        <View style={styles.bookingCard}>
          <View style={styles.bookingHeader}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.bookingKicker}>BOOKABLE EXPERIENCES</Text>
              <Text style={styles.bookingTitle}>Turfs, Resorts & Activities</Text>
            </View>
            <View style={styles.bookingCountBadge}>
              <Text style={styles.bookingCountText}>
                {todayBookingsCount} {todayBookingsCount === 1 ? "Booking" : "Bookings"} Today
                {todayVerifiedCount > 0 ? ` • ${todayVerifiedCount} Checked In` : ""}
              </Text>
            </View>
          </View>

          <Text style={styles.bookingDescription}>
            Manage scheduled group reservations & verify individual attendee QR passes or 6-digit PIN codes.
          </Text>

          <View style={styles.bookingActionsRow}>
            <TouchableOpacity
              style={styles.bookingPrimaryBtn}
              onPress={() => router.push("/bookings")}
              activeOpacity={0.85}
            >
              <Text style={styles.bookingPrimaryBtnText}>MANAGE BOOKINGS</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.bookingScannerBtn}
              onPress={() => router.push("/bookings/scanner")}
              activeOpacity={0.85}
            >
              <Text style={styles.bookingScannerBtnIcon}>📷</Text>
              <Text style={styles.bookingScannerBtnText}>SCAN PASS</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* SECTION 3: QUICK OPERATIONAL ACTIONS */}
        <View style={styles.quickActionsContainer}>
          <TouchableOpacity
            style={styles.quickActionTile}
            onPress={() => router.push("/(tabs)/scanner")}
            activeOpacity={0.8}
          >
            <Text style={styles.quickActionIcon}>📷</Text>
            <Text style={styles.quickActionTitle}>Scan QR Code</Text>
            <Text style={styles.quickActionSub}>Dynamic 90s customer pass</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionTile}
            onPress={() => router.push("/(tabs)/experiences")}
            activeOpacity={0.8}
          >
            <Text style={styles.quickActionIcon}>🏪</Text>
            <Text style={styles.quickActionTitle}>Venue Quests</Text>
            <Text style={styles.quickActionSub}>View active catalogue</Text>
          </TouchableOpacity>
        </View>

        {/* SECTION 4: ACTIVE EXPLORERS QUEUE */}
        <View style={styles.queueSection}>
          <View style={styles.queueHeader}>
            <Text style={styles.queueTitle}>Active Explorers</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{participants.length} Active</Text>
            </View>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Nocturne.colors.primary} />
              <Text style={styles.loadingText}>Syncing live venue feed...</Text>
            </View>
          ) : participants.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Text style={styles.emptyIcon}>🧭</Text>
              </View>
              <Text style={styles.emptyTitle}>No Active Explorers Right Now</Text>
              <Text style={styles.emptyText}>
                When customers begin a quest at your venue, their live session card will
                appear here automatically.
              </Text>
              <TouchableOpacity
                style={styles.emptyActionBtn}
                onPress={() => router.push("/(tabs)/scanner")}
                activeOpacity={0.85}
              >
                <Text style={styles.emptyActionText}>MANUAL CODE VERIFICATION</Text>
              </TouchableOpacity>
            </View>
          ) : (
            participants.map((item) => (
              <ActiveParticipantCard
                key={item.sessionId}
                participant={item}
                onVerify={handleVerifySession}
              />
            ))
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  headerLeft: {
    flex: 1,
    marginRight: 12,
  },
  kicker: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    color: Nocturne.colors.primary,
    marginBottom: 4,
  },
  businessTitle: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 0.3,
    color: Nocturne.colors.textPrimary,
  },
  venueMeta: {
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: Nocturne.radii.sm,
    borderWidth: 1,
    gap: 6,
  },
  badgeLive: {
    backgroundColor: Nocturne.colors.successBg,
    borderColor: Nocturne.colors.successBorder,
  },
  badgeOffline: {
    backgroundColor: Nocturne.colors.errorBg,
    borderColor: Nocturne.colors.errorBorder,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  dotLive: {
    backgroundColor: Nocturne.colors.success,
  },
  dotOffline: {
    backgroundColor: Nocturne.colors.error,
  },
  liveText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  textLive: {
    color: Nocturne.colors.success,
  },
  textOffline: {
    color: Nocturne.colors.error,
  },
  commandBanner: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 22,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 16,
  },
  metricHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: Nocturne.colors.textMuted,
  },
  openScannerBtn: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: Nocturne.radii.xs,
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  openScannerText: {
    color: Nocturne.colors.primary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  metricRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  metricCount: {
    fontSize: 52,
    fontWeight: "900",
    color: Nocturne.colors.primary,
    marginRight: 16,
    minWidth: 64,
  },
  metricDetails: {
    flex: 1,
  },
  metricHeadline: {
    color: Nocturne.colors.textPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  metricSubhead: {
    color: Nocturne.colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  commandStrip: {
    flexDirection: "row",
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Nocturne.colors.border,
    alignItems: "center",
  },
  commandStat: {
    flex: 1,
    alignItems: "center",
  },
  commandStatNum: {
    fontSize: 16,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  commandStatLabel: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  commandDivider: {
    width: 1,
    height: 24,
    backgroundColor: Nocturne.colors.border,
  },
  quickActionsContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  quickActionTile: {
    flex: 1,
    backgroundColor: Nocturne.colors.surface,
    padding: 16,
    borderRadius: Nocturne.radii.md,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  quickActionIcon: {
    fontSize: 22,
    marginBottom: 8,
  },
  quickActionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
  },
  quickActionSub: {
    fontSize: 11,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  queueSection: {
    flex: 1,
  },
  queueHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  queueTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  countBadge: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Nocturne.radii.xs,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  countBadgeText: {
    color: Nocturne.colors.highlight,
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
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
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
    textAlign: "center",
  },
  emptyText: {
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  emptyActionBtn: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: Nocturne.radii.sm,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
  },
  emptyActionText: {
    color: Nocturne.colors.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  bookingCard: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 16,
  },
  bookingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  bookingKicker: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: Nocturne.colors.primary,
    marginBottom: 2,
  },
  bookingTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  bookingCountBadge: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Nocturne.radii.xs,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
  },
  bookingCountText: {
    fontSize: 10,
    fontWeight: "700",
    color: Nocturne.colors.highlight,
  },
  bookingDescription: {
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    lineHeight: 17,
    marginBottom: 16,
  },
  bookingActionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  bookingPrimaryBtn: {
    flex: 1.4,
    backgroundColor: Nocturne.colors.primary,
    height: 42,
    borderRadius: Nocturne.radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  bookingPrimaryBtnText: {
    fontSize: 11,
    fontWeight: "800",
    color: Nocturne.colors.textInverse,
    letterSpacing: 0.8,
  },
  bookingScannerBtn: {
    flex: 1,
    backgroundColor: Nocturne.colors.surfaceElevated,
    height: 42,
    borderRadius: Nocturne.radii.md,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  bookingScannerBtnIcon: {
    fontSize: 13,
  },
  bookingScannerBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
    letterSpacing: 0.5,
  },
});