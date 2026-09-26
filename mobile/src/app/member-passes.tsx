import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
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
import { DineQuestButton, QRCodeView } from "../components/dinequest";
import {
  BookingDetail,
  cancelBooking,
  fetchBookingById,
  getSessionCredentials,
  ParticipantCredential,
} from "../services/booking";

export default function MemberPassesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ bookingId?: string }>();
  const bookingId = String(params.bookingId || "");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [participants, setParticipants] = useState<ParticipantCredential[]>([]);
  const [activeMemberIndex, setActiveMemberIndex] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Poll timer reference
  const pollIntervalRef = useRef<any>(null);
  const isInitialLoadRef = useRef(true);

  // Load booking and participants
  const loadBookingData = useCallback(
    async (isBackground = false) => {
      if (!bookingId) {
        setErrorMessage("Booking identifier missing.");
        setLoading(false);
        return;
      }

      try {
        if (!isBackground && isInitialLoadRef.current) {
          setLoading(true);
        }

        const res = await fetchBookingById(bookingId);

        if (res && res.booking) {
          setBooking(res.booking);
          isInitialLoadRef.current = false;

          // Merge backend participant status with in-memory session credentials (if available)
          const sessionCreds = getSessionCredentials(bookingId) || [];
          const backendParts = Array.isArray(res.participants)
            ? res.participants
            : [];

          const merged: ParticipantCredential[] = backendParts.map((bp) => {
            const matchedCred = sessionCreds.find(
              (c) => c.participantNumber === bp.participantNumber
            );

            return {
              ...bp,
              qrSecret: matchedCred?.qrSecret || bp.qrSecret,
              pin: matchedCred?.pin || bp.pin,
            };
          });

          setParticipants(merged);
          setErrorMessage(null);
        }
      } catch (err: any) {
        if (!isBackground) {
          console.warn("Could not load booking details:", err?.message || err);
          setErrorMessage(
            err.message || "Unable to load booking details. Please try again."
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [bookingId]
  );

  // Initial fetch and safe polling setup
  useEffect(() => {
    loadBookingData();

    // Safe periodic status polling every 5 seconds to observe partner check-in
    pollIntervalRef.current = setInterval(() => {
      loadBookingData(true);
    }, 5000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [loadBookingData]);

  // Handle pass sharing
  const handleSharePass = async (part: ParticipantCredential) => {
    if (!booking) return;

    try {
      const activityName = booking.activity?.title || "DineQuest Experience";
      const venueName = booking.experience?.name || "Partner Venue";
      const memberName = part.displayName || `Member #${part.participantNumber}`;
      const passPin = part.pin ? `\nPass PIN: ${part.pin}` : "";

      const shareMessage =
        `🎟️ DineQuest Member Pass\n` +
        `Activity: ${activityName}\n` +
        `Venue: ${venueName}\n` +
        `Date: ${booking.bookingDate} (${booking.startTime} – ${booking.endTime})\n` +
        `Member: ${memberName}${passPin}\n\n` +
        `Present this pass or 6-digit PIN upon arrival at the venue for atomic check-in.`;

      await Share.share({
        title: `DineQuest Pass - ${activityName}`,
        message: shareMessage,
      });
    } catch (err) {
      console.error("Error sharing pass:", err);
    }
  };

  // Handle cancellation
  const handleCancelBooking = () => {
    if (!booking) return;

    Alert.alert(
      "Cancel Reservation?",
      "Are you sure you want to cancel this booking? This will release your time slot for other explorers.",
      [
        { text: "Keep Booking", style: "cancel" },
        {
          text: "Yes, Cancel",
          style: "destructive",
          onPress: async () => {
            try {
              setCancelling(true);
              const res = await cancelBooking(bookingId, "Explorer cancelled via app");
              Alert.alert(
                "Booking Cancelled",
                res.message || "Your booking has been cancelled and slot released."
              );
              loadBookingData();
            } catch (err: any) {
              Alert.alert(
                "Cancellation Failed",
                err.message || "Could not cancel booking. Please try again."
              );
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  };

  const activeParticipant = participants[activeMemberIndex] || participants[0];

  // Verified attendance calculations
  const totalCount = booking?.numberOfMembers || participants.length || 1;
  const verifiedCount =
    typeof booking?.verifiedCount === "number"
      ? booking.verifiedCount
      : participants.filter((p) => p.status === "VERIFIED").length;
  const progressPercent = Math.min(100, Math.round((verifiedCount / totalCount) * 100));
  const isFullyCompleted = booking?.status === "COMPLETED" || verifiedCount === totalCount;
  const isCancelled = booking?.status === "CANCELLED";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Top Header */}
      <View style={styles.topNav}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/my-bookings" as any);
            }
          }}
          style={({ pressed }) => [
            styles.backBtn,
            pressed && { opacity: 0.7 },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
          <Text style={styles.backBtnText}>MY BOOKINGS</Text>
        </Pressable>

        <TouchableOpacity
          style={styles.refreshIconBtn}
          onPress={() => loadBookingData()}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh-outline" size={18} color={Colors.accentPrimary} />
          <Text style={styles.refreshBtnText}>SYNC</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadBookingData();
            }}
            tintColor={Colors.accentPrimary}
          />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.accentPrimary} />
            <Text style={styles.loadingText}>Loading member passes...</Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={28} color={Colors.accentDanger} />
            <Text style={styles.errorTitle}>Error Loading Passes</Text>
            <Text style={styles.errorSubtitle}>{errorMessage}</Text>
            <DineQuestButton
              label="RETRY"
              variant="secondary"
              size="sm"
              onPress={() => loadBookingData()}
              style={{ marginTop: Spacing.md }}
            />
          </View>
        ) : !booking ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>Booking Not Found</Text>
          </View>
        ) : (
          <>
            {/* Header Booking Meta */}
            <View style={styles.headerBlock}>
              <View style={styles.referenceRow}>
                <Text style={styles.referenceText}>
                  {booking.bookingReference}
                </Text>
                <View
                  style={[
                    styles.statusPill,
                    isFullyCompleted && styles.statusPillCompleted,
                    isCancelled && styles.statusPillCancelled,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      isFullyCompleted && styles.statusTextCompleted,
                      isCancelled && styles.statusTextCancelled,
                    ]}
                  >
                    {booking.status}
                  </Text>
                </View>
              </View>

              <Text style={styles.activityTitle}>
                {booking.activity?.title || "Bookable Activity"}
              </Text>
              <Text style={styles.venueLocation}>
                {booking.experience?.name} · {booking.bookingDate ? booking.bookingDate.split("T")[0] : ""} ({booking.startTime} – {booking.endTime})
              </Text>
            </View>

            {/* Attendance Progress Card */}
            <View style={styles.attendanceCard}>
              <View style={styles.attendanceHeaderRow}>
                <Text style={styles.attendanceTitle}>CHECK-IN ATTENDANCE</Text>
                <Text
                  style={[
                    styles.attendanceProgressText,
                    isFullyCompleted && { color: Colors.accentSuccess },
                  ]}
                >
                  {verifiedCount} of {totalCount} Checked In ({progressPercent}%)
                </Text>
              </View>

              <View style={styles.progressBarBg}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${progressPercent}%` },
                    isFullyCompleted && { backgroundColor: Colors.accentSuccess },
                  ]}
                />
              </View>

              {isFullyCompleted ? (
                <View style={styles.completedAlert}>
                  <Ionicons name="sparkles" size={16} color={Colors.accentSuccess} />
                  <Text style={styles.completedAlertText}>
                    All members verified! Booking marked COMPLETED.
                  </Text>
                </View>
              ) : isCancelled ? (
                <View style={styles.cancelledAlert}>
                  <Ionicons name="close-circle" size={16} color={Colors.accentDanger} />
                  <Text style={styles.cancelledAlertText}>
                    This booking has been cancelled.
                  </Text>
                </View>
              ) : (
                <Text style={styles.attendanceSub}>
                  Present individual passes to venue staff upon arrival.
                </Text>
              )}
            </View>

            {/* Member Selector Tabs */}
            <View style={styles.memberTabsSection}>
              <Text style={styles.sectionEyebrow}>SELECT MEMBER PASS</Text>
              <View style={styles.memberTabsStrip}>
                {participants.map((p, idx) => {
                  const isSelected = idx === activeMemberIndex;
                  const isVerified = p.status === "VERIFIED";

                  return (
                    <Pressable
                      key={`tab-${p.participantNumber}-${idx}`}
                      style={({ pressed }) => [
                        styles.memberTab,
                        isSelected && styles.memberTabActive,
                        isVerified && styles.memberTabVerified,
                        pressed && { opacity: 0.8 },
                      ]}
                      onPress={() => setActiveMemberIndex(idx)}
                    >
                      <View style={styles.tabBadgeRow}>
                        <Text
                          style={[
                            styles.tabNum,
                            isSelected && styles.tabNumActive,
                            isVerified && styles.tabNumVerified,
                          ]}
                        >
                          #{p.participantNumber}
                        </Text>
                        {isVerified ? (
                          <Ionicons
                            name="checkmark-circle"
                            size={12}
                            color={Colors.accentSuccess}
                          />
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.tabName,
                          isSelected && styles.tabNameActive,
                          isVerified && styles.tabNameVerified,
                        ]}
                        numberOfLines={1}
                      >
                        {p.participantNumber === 1
                          ? "Mudassir"
                          : p.displayName || `Guest ${p.participantNumber}`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Active Member Pass Card */}
            {activeParticipant && (
              <View style={styles.passCard}>
                {/* Pass Card Top Bar */}
                <View style={styles.passTopRow}>
                  <View>
                    <Text style={styles.passEyebrow}>
                      MEMBER #{activeParticipant.participantNumber} PASS
                    </Text>
                    <Text style={styles.passMemberName}>
                      {activeParticipant.displayName}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.passStatusBadge,
                      activeParticipant.status === "VERIFIED" &&
                        styles.passStatusBadgeVerified,
                      isCancelled && styles.passStatusBadgeCancelled,
                    ]}
                  >
                    <Text
                      style={[
                        styles.passStatusText,
                        activeParticipant.status === "VERIFIED" &&
                          styles.passStatusTextVerified,
                        isCancelled && styles.passStatusTextCancelled,
                      ]}
                    >
                      {activeParticipant.status === "VERIFIED"
                        ? "✓ VERIFIED"
                        : activeParticipant.status}
                    </Text>
                  </View>
                </View>

                {/* Verification Timestamp note if already verified */}
                {activeParticipant.status === "VERIFIED" ? (
                  <View style={styles.verifiedNoticeBox}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={Colors.accentSuccess}
                    />
                    <Text style={styles.verifiedNoticeText}>
                      Checked in{" "}
                      {activeParticipant.verificationMethod === "PIN_ENTRY"
                        ? "via 6-Digit PIN"
                        : "via QR Code"}{" "}
                      {activeParticipant.verifiedAt
                        ? `at ${new Date(activeParticipant.verifiedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                        : "successfully"}
                    </Text>
                  </View>
                ) : null}

                {/* QR Code Section */}
                <View style={styles.qrContainer}>
                  {activeParticipant.qrSecret ? (
                    <QRCodeView
                      value={activeParticipant.qrSecret}
                      size={200}
                      padding={16}
                      color="#0B0B0A"
                      backgroundColor="#FFFFFF"
                    />
                  ) : (
                    <View style={styles.qrFallbackPlaceholder}>
                      <Ionicons
                        name="shield-checkmark-outline"
                        size={36}
                        color={Colors.textTertiary}
                      />
                      <Text style={styles.qrFallbackNotice}>
                        QR pass was secured upon booking creation.
                      </Text>
                      <Text style={styles.qrFallbackSub}>
                        Present your 6-digit PIN code below to staff.
                      </Text>
                    </View>
                  )}
                  <Text style={styles.qrInstructionText}>
                    Show this single-use QR pass to staff upon arrival
                  </Text>
                </View>

                {/* Fallback 6-Digit PIN Code Box */}
                <View style={styles.pinSection}>
                  <Text style={styles.pinLabel}>UNIQUE 6-DIGIT FALLBACK PIN</Text>
                  <View style={styles.pinBox}>
                    <Text style={styles.pinValue}>
                      {activeParticipant.pin
                        ? activeParticipant.pin.split("").join("  ")
                        : "• • • • • •"}
                    </Text>
                  </View>
                  <Text style={styles.pinSubtext}>
                    Give this 6-digit code to venue staff if camera scanner is unavailable.
                  </Text>
                </View>

                {/* Share Action */}
                <View style={styles.passActionRow}>
                  <TouchableOpacity
                    style={styles.shareBtn}
                    onPress={() => handleSharePass(activeParticipant)}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name="share-outline"
                      size={18}
                      color={Colors.accentPrimary}
                    />
                    <Text style={styles.shareBtnText}>SHARE THIS PASS</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Cancellation Option for Eligible Bookings */}
            {!isCancelled && !isFullyCompleted ? (
              <View style={styles.cancelSection}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={handleCancelBooking}
                  disabled={cancelling}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="close-circle-outline"
                    size={16}
                    color={Colors.accentDanger}
                  />
                  <Text style={styles.cancelBtnText}>
                    {cancelling ? "Cancelling..." : "Cancel Reservation"}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </>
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
  refreshIconBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  refreshBtnText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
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
  headerBlock: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  referenceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  referenceText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  statusPill: {
    backgroundColor: "rgba(245, 185, 66, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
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
  },
  venueLocation: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    marginTop: 2,
  },
  attendanceCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  attendanceHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  attendanceTitle: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  attendanceProgressText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
  },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.surfaceElevated,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: Colors.accentReward,
  },
  completedAlert: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  completedAlertText: {
    color: Colors.accentSuccess,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.semiBold,
  },
  cancelledAlert: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  cancelledAlertText: {
    color: Colors.accentDanger,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  attendanceSub: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    marginTop: Spacing.xs,
  },
  memberTabsSection: {
    marginBottom: Spacing.md,
  },
  sectionEyebrow: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: Spacing.sm,
  },
  memberTabsStrip: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  memberTab: {
    flex: 1,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.sm,
    alignItems: "center",
  },
  memberTabActive: {
    borderColor: Colors.accentPrimary,
    borderWidth: Borders.medium,
    backgroundColor: Colors.surfaceElevated,
  },
  memberTabVerified: {
    borderColor: "rgba(52, 211, 153, 0.4)",
  },
  tabBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  tabNum: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  tabNumActive: {
    color: Colors.accentPrimary,
  },
  tabNumVerified: {
    color: Colors.accentSuccess,
  },
  tabName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.semiBold,
  },
  tabNameActive: {
    color: Colors.accentPrimary,
  },
  tabNameVerified: {
    color: Colors.accentSuccess,
  },
  passCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.xl,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
    alignItems: "center",
    marginBottom: Spacing.lg,
    ...Elevation.card,
  },
  passTopRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  passEyebrow: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  passMemberName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    marginTop: 2,
  },
  passStatusBadge: {
    backgroundColor: "rgba(245, 185, 66, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.sm,
  },
  passStatusBadgeVerified: {
    backgroundColor: "rgba(52, 211, 153, 0.15)",
  },
  passStatusBadgeCancelled: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
  },
  passStatusText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  passStatusTextVerified: {
    color: Colors.accentSuccess,
  },
  passStatusTextCancelled: {
    color: Colors.accentDanger,
  },
  verifiedNoticeBox: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(52, 211, 153, 0.1)",
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    marginBottom: Spacing.md,
  },
  verifiedNoticeText: {
    color: Colors.accentSuccess,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  qrContainer: {
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  qrFallbackPlaceholder: {
    width: 200,
    height: 200,
    borderRadius: 16,
    backgroundColor: Colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  qrFallbackNotice: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
    marginTop: Spacing.sm,
    fontWeight: Typography.weights.medium,
  },
  qrFallbackSub: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.meta,
    textAlign: "center",
    marginTop: 4,
  },
  qrInstructionText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    marginTop: Spacing.md,
    textAlign: "center",
  },
  pinSection: {
    width: "100%",
    alignItems: "center",
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
    borderTopWidth: Borders.hairline,
    borderTopColor: Colors.borderSubtle,
    paddingTop: Spacing.md,
  },
  pinLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: Spacing.xs,
  },
  pinBox: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    marginVertical: 4,
  },
  pinValue: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.h2,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: Typography.letterSpacing.widest,
  },
  pinSubtext: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    textAlign: "center",
    marginTop: 4,
    paddingHorizontal: Spacing.lg,
  },
  passActionRow: {
    width: "100%",
    paddingTop: Spacing.sm,
  },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    backgroundColor: Colors.surfaceElevated,
    paddingVertical: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  shareBtnText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  cancelSection: {
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  cancelBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  cancelBtnText: {
    color: Colors.accentDanger,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
});
