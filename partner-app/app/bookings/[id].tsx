import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { usePartnerAuth } from "@/context/PartnerAuthContext";
import {
  partnerApi,
  PartnerBooking,
  PartnerBookingParticipant,
  PartnerParticipantVerificationResponse,
} from "@/services/partnerApi";
import {
  partnerSocket,
  BookingParticipantVerifiedPayload,
  BookingCompletedPayload,
} from "@/services/partnerSocket";
import { BookingVerificationSuccessModal } from "@/components/BookingVerificationSuccessModal";
import { Nocturne } from "@/constants/nocturne";

export default function PartnerBookingDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = usePartnerAuth();

  const [booking, setBooking] = useState<PartnerBooking | null>(null);
  const [participants, setParticipants] = useState<PartnerBookingParticipant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Manual PIN Code Modal State
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pinCode, setPinCode] = useState("");
  const [submittingPin, setSubmittingPin] = useState(false);

  // Success Confirmation Modal
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [verificationResult, setVerificationResult] =
    useState<PartnerParticipantVerificationResponse | null>(null);

  const fetchDetails = useCallback(
    async (showLoading = false) => {
      if (!token || !id || id === "index") return;
      if (showLoading) setLoading(true);

      try {
        const data = await partnerApi.getBookingById(id, token);
        if (data.success) {
          setBooking(data.booking);
          setParticipants(data.participants || []);
        }
      } catch (err: any) {
        console.error("Error fetching booking details:", err?.message);
        Alert.alert("Error", err?.message || "Failed to load booking details.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, id]
  );

  useEffect(() => {
    let isMounted = true;
    if (!token || !id || id === "index") return;

    partnerApi
      .getBookingById(id, token)
      .then((data) => {
        if (isMounted && data.success) {
          setBooking(data.booking);
          setParticipants(data.participants || []);
        }
      })
      .catch((err) => {
        console.error("Error fetching booking details:", err?.message);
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
  }, [token, id]);

  // Real-time socket updates for this booking
  useEffect(() => {
    const unsubVerified = partnerSocket.onParticipantVerified(
      (data: BookingParticipantVerifiedPayload) => {
        if (data.bookingId === id) {
          setBooking((prev) =>
            prev
              ? {
                  ...prev,
                  verifiedCount: data.verifiedCount,
                  status: data.status,
                }
              : null
          );
          setParticipants((prev) =>
            prev.map((p) => {
              if (p.participantNumber === data.participant.participantNumber) {
                return {
                  ...p,
                  status: "VERIFIED",
                  verificationMethod: data.participant.verificationMethod as any,
                  verifiedAt: data.participant.verifiedAt,
                };
              }
              return p;
            })
          );
        }
      }
    );

    const unsubCompleted = partnerSocket.onBookingCompleted(
      (data: BookingCompletedPayload) => {
        if (data.bookingId === id) {
          setBooking((prev) =>
            prev
              ? {
                  ...prev,
                  status: "COMPLETED",
                  completedAt: data.completedAt,
                }
              : null
          );
        }
      }
    );

    return () => {
      unsubVerified();
      unsubCompleted();
    };
  }, [id]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDetails(false);
  };

  // Submit fallback 6-digit PIN
  const handleVerifyPin = async () => {
    if (submittingPin) return;
    const cleanPin = pinCode.trim();
    if (cleanPin.length !== 6) {
      Alert.alert("Invalid PIN", "Please enter a valid 6-digit participant pass code.");
      return;
    }

    if (!token) {
      Alert.alert("Session Expired", "Please sign in again.");
      router.replace("/(auth)/login");
      return;
    }

    try {
      setSubmittingPin(true);
      const result = await partnerApi.verifyParticipantPass(
        { code: cleanPin },
        token
      );

      setPinModalVisible(false);
      setPinCode("");
      setVerificationResult(result);
      setSuccessModalVisible(true);
      // Refresh current booking details
      fetchDetails(false);
    } catch (err: any) {
      console.error("PIN verification error:", err?.message);
      let title = "Verification Failed";
      let msg = err?.message || "Failed to verify member pass.";
      if (msg.toLowerCase().includes("already verified")) {
        title = "Already Verified";
        msg = "This member has already been checked in.";
      } else if (msg.toLowerCase().includes("not valid for this venue")) {
        title = "Wrong Venue";
        msg = "This pass belongs to another venue or partner.";
      }
      Alert.alert(title, msg);
    } finally {
      setSubmittingPin(false);
    }
  };

  if (loading || !booking) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Nocturne.colors.primary} />
        <Text style={styles.loadingText}>Loading booking details...</Text>
      </SafeAreaView>
    );
  }

  const isCompleted = booking.status === "COMPLETED";
  const progressPercent =
    booking.numberOfMembers > 0
      ? Math.min(
          100,
          Math.round((booking.verifiedCount / booking.numberOfMembers) * 100)
        )
      : 100;

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Text style={styles.backBtnText}>← BOOKINGS</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleRow}>
          <Text style={styles.refText}>{booking.bookingReference}</Text>
          <View
            style={[
              styles.statusPill,
              isCompleted
                ? styles.pillCompleted
                : booking.status === "PARTIAL_CHECKIN"
                ? styles.pillPartial
                : styles.pillConfirmed,
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                isCompleted
                  ? styles.textCompleted
                  : booking.status === "PARTIAL_CHECKIN"
                  ? styles.textPartial
                  : styles.textConfirmed,
              ]}
            >
              {booking.status}
            </Text>
          </View>
        </View>
      </View>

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
        {/* SUMMARY HERO CARD */}
        <View style={styles.heroCard}>
          <Text style={styles.activityCategory}>
            {booking.activity?.category || "EXPERIENCE"}
          </Text>
          <Text style={styles.activityTitle}>
            {booking.activity?.title || "Bookable Activity"}
          </Text>

          {/* Slot Metadata Grid */}
          <View style={styles.metaGrid}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>DATE</Text>
              <Text style={styles.metaValue}>
                {booking.bookingDate ? String(booking.bookingDate).split("T")[0] : ""}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>TIME SLOT</Text>
              <Text style={styles.metaValue}>
                {booking.startTime} - {booking.endTime}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>LEAD CUSTOMER</Text>
              <Text style={styles.metaValue} numberOfLines={1}>
                {booking.user?.name || "Customer"}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>PARTY SIZE</Text>
              <Text style={styles.metaValue}>
                {booking.numberOfMembers} {booking.numberOfMembers === 1 ? "Person" : "Persons"}
              </Text>
            </View>
          </View>
        </View>

        {/* ATTENDANCE PROGRESS CARD */}
        <View style={styles.attendanceCard}>
          <View style={styles.attendanceHeader}>
            <View>
              <Text style={styles.cardKicker}>CHECK-IN ATTENDANCE</Text>
              <Text style={styles.attendanceProgressText}>
                {booking.verifiedCount} of {booking.numberOfMembers} Members Verified
              </Text>
            </View>
            <Text style={styles.percentText}>{progressPercent}%</Text>
          </View>

          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${progressPercent}%`,
                  backgroundColor: isCompleted
                    ? Nocturne.colors.success
                    : Nocturne.colors.primary,
                },
              ]}
            />
          </View>

          {/* Action CTAs */}
          {!isCompleted && booking.status !== "CANCELLED" && (
            <View style={styles.ctaRow}>
              <TouchableOpacity
                style={styles.scanPassBtn}
                onPress={() =>
                  router.push({
                    pathname: "/bookings/scanner",
                    params: { bookingId: booking._id },
                  })
                }
                activeOpacity={0.85}
              >
                <Text style={styles.scanPassBtnIcon}>📷</Text>
                <Text style={styles.scanPassBtnText}>SCAN MEMBER PASS</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.codePassBtn}
                onPress={() => {
                  setPinCode("");
                  setPinModalVisible(true);
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.codePassBtnText}>ENTER PIN CODE</Text>
              </TouchableOpacity>
            </View>
          )}

          {isCompleted && (
            <View style={styles.completedNotice}>
              <Text style={styles.completedEmoji}>🎉</Text>
              <Text style={styles.completedText}>
                All members checked in! Booking marked COMPLETED.
              </Text>
            </View>
          )}
        </View>

        {/* PARTICIPANT ROSTER */}
        <View style={styles.rosterSection}>
          <View style={styles.rosterHeader}>
            <Text style={styles.rosterTitle}>Participant Roster</Text>
            <Text style={styles.rosterCount}>
              {participants.filter((p) => p.status === "VERIFIED").length} /{" "}
              {participants.length} Present
            </Text>
          </View>

          {participants.map((item) => {
            const isVerified = item.status === "VERIFIED";
            return (
              <View
                key={item._id}
                style={[
                  styles.rosterCard,
                  isVerified ? styles.rosterCardVerified : null,
                ]}
              >
                <View style={styles.rosterLeft}>
                  <View
                    style={[
                      styles.memberIndexCircle,
                      isVerified ? styles.circleVerified : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.memberIndexText,
                        isVerified ? styles.textVerifiedCircle : null,
                      ]}
                    >
                      {item.participantNumber}
                    </Text>
                  </View>

                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>{item.displayName}</Text>
                    {item.registeredUser ? (
                      <Text style={styles.memberMeta}>
                        Linked Explorer (Level {item.registeredUser.level || 1})
                      </Text>
                    ) : (
                      <Text style={styles.memberMeta}>Group Guest Pass</Text>
                    )}

                    {isVerified && item.verifiedAt && (
                      <Text style={styles.verifiedTimestamp}>
                        ✓ Checked in via{" "}
                        {item.verificationMethod === "QR_SCAN"
                          ? "QR Scan"
                          : "6-Digit PIN"}{" "}
                        at{" "}
                        {new Date(item.verifiedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Text>
                    )}
                  </View>
                </View>

                {/* Status Badge */}
                <View
                  style={[
                    styles.rosterBadge,
                    isVerified
                      ? styles.rosterBadgeVerified
                      : styles.rosterBadgePending,
                  ]}
                >
                  <Text
                    style={[
                      styles.rosterBadgeText,
                      isVerified
                        ? styles.rosterBadgeTextVerified
                        : styles.rosterBadgeTextPending,
                    ]}
                  >
                    {isVerified ? "VERIFIED" : "PENDING"}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* MANUAL 6-DIGIT PIN ENTRY MODAL */}
      <Modal
        visible={pinModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPinModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.pinModalCard}>
            <View style={styles.pinModalHeader}>
              <Text style={styles.pinModalKicker}>MANUAL ATTENDANCE</Text>
              <Text style={styles.pinModalTitle}>Enter 6-Digit Pass Code</Text>
              <Text style={styles.pinModalSub}>
                Enter the unique fallback code displayed on the member&apos;s DineQuest pass.
              </Text>
            </View>

            <TextInput
              style={styles.pinModalInput}
              placeholder="000000"
              placeholderTextColor="#44413B"
              value={pinCode}
              onChangeText={(val) => {
                const digits = val.replace(/[^0-9]/g, "");
                setPinCode(digits);
              }}
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
              editable={!submittingPin}
            />

            <View style={styles.pinModalButtons}>
              <TouchableOpacity
                style={[
                  styles.pinSubmitBtn,
                  (submittingPin || pinCode.length < 6) &&
                    styles.pinSubmitBtnDisabled,
                ]}
                onPress={handleVerifyPin}
                disabled={submittingPin || pinCode.length < 6}
                activeOpacity={0.8}
              >
                {submittingPin ? (
                  <ActivityIndicator size="small" color={Nocturne.colors.textInverse} />
                ) : (
                  <Text style={styles.pinSubmitBtnText}>CONFIRM MEMBER ATTENDANCE</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.pinCancelBtn}
                onPress={() => setPinModalVisible(false)}
                disabled={submittingPin}
                activeOpacity={0.8}
              >
                <Text style={styles.pinCancelBtnText}>CANCEL</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* VERIFICATION CELEBRATION MODAL */}
      <BookingVerificationSuccessModal
        visible={successModalVisible}
        result={verificationResult}
        onDismiss={() => {
          setSuccessModalVisible(false);
          setVerificationResult(null);
        }}
        onScanAnother={() => {
          setSuccessModalVisible(false);
          setVerificationResult(null);
          router.push({
            pathname: "/bookings/scanner",
            params: { bookingId: booking._id },
          });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Nocturne.colors.bg,
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Nocturne.colors.bg,
    padding: 20,
  },
  loadingText: {
    color: Nocturne.colors.textMuted,
    fontSize: 13,
    marginTop: 10,
  },
  topHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Nocturne.colors.border,
  },
  backBtn: {
    marginBottom: 6,
  },
  backBtnText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: Nocturne.colors.primary,
  },
  headerTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  refText: {
    fontSize: 20,
    fontWeight: "800",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    color: Nocturne.colors.textPrimary,
    letterSpacing: 1,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Nocturne.radii.xs,
    borderWidth: 1,
  },
  pillCompleted: {
    backgroundColor: Nocturne.colors.successBg,
    borderColor: Nocturne.colors.successBorder,
  },
  pillPartial: {
    backgroundColor: Nocturne.colors.pendingBg,
    borderColor: Nocturne.colors.pendingBorder,
  },
  pillConfirmed: {
    backgroundColor: "#1C1A14",
    borderColor: "#3F3A22",
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  textCompleted: {
    color: Nocturne.colors.success,
  },
  textPartial: {
    color: Nocturne.colors.highlight,
  },
  textConfirmed: {
    color: Nocturne.colors.primary,
  },
  scrollContent: {
    padding: 20,
    gap: 18,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  activityCategory: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    color: Nocturne.colors.primary,
    marginBottom: 4,
  },
  activityTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
    marginBottom: 16,
  },
  metaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Nocturne.colors.border,
  },
  metaItem: {
    width: "50%",
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    color: Nocturne.colors.textMuted,
    marginBottom: 3,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
  },
  attendanceCard: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  attendanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 12,
  },
  cardKicker: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: Nocturne.colors.textMuted,
    marginBottom: 2,
  },
  attendanceProgressText: {
    fontSize: 16,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  percentText: {
    fontSize: 20,
    fontWeight: "900",
    color: Nocturne.colors.highlight,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Nocturne.colors.surfaceElevated,
    overflow: "hidden",
    marginBottom: 18,
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  ctaRow: {
    flexDirection: "row",
    gap: 10,
  },
  scanPassBtn: {
    flex: 1.3,
    backgroundColor: Nocturne.colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: Nocturne.radii.md,
    gap: 6,
  },
  scanPassBtnIcon: {
    fontSize: 14,
  },
  scanPassBtnText: {
    fontSize: 11,
    fontWeight: "800",
    color: Nocturne.colors.textInverse,
    letterSpacing: 0.5,
  },
  codePassBtn: {
    flex: 1,
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: Nocturne.radii.md,
  },
  codePassBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
    letterSpacing: 0.5,
  },
  completedNotice: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Nocturne.colors.successBg,
    borderWidth: 1,
    borderColor: Nocturne.colors.successBorder,
    padding: 12,
    borderRadius: Nocturne.radii.md,
    gap: 10,
  },
  completedEmoji: {
    fontSize: 20,
  },
  completedText: {
    fontSize: 12,
    fontWeight: "700",
    color: Nocturne.colors.success,
    flex: 1,
  },
  rosterSection: {
    marginTop: 4,
  },
  rosterHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  rosterTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  rosterCount: {
    fontSize: 12,
    fontWeight: "700",
    color: Nocturne.colors.textMuted,
  },
  rosterCard: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  rosterCardVerified: {
    borderColor: Nocturne.colors.successBorder,
    backgroundColor: "#101612",
  },
  rosterLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },
  memberIndexCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Nocturne.colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  circleVerified: {
    backgroundColor: Nocturne.colors.successBg,
    borderColor: Nocturne.colors.success,
  },
  memberIndexText: {
    fontSize: 12,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  textVerifiedCircle: {
    color: Nocturne.colors.success,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 14,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
  },
  memberMeta: {
    fontSize: 11,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  verifiedTimestamp: {
    fontSize: 11,
    fontWeight: "600",
    color: Nocturne.colors.success,
    marginTop: 4,
  },
  rosterBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Nocturne.radii.xs,
    borderWidth: 1,
  },
  rosterBadgeVerified: {
    backgroundColor: Nocturne.colors.successBg,
    borderColor: Nocturne.colors.successBorder,
  },
  rosterBadgePending: {
    backgroundColor: Nocturne.colors.pendingBg,
    borderColor: Nocturne.colors.pendingBorder,
  },
  rosterBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  rosterBadgeTextVerified: {
    color: Nocturne.colors.success,
  },
  rosterBadgeTextPending: {
    color: Nocturne.colors.highlight,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Nocturne.colors.overlay,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  pinModalCard: {
    width: "100%",
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.xl,
    padding: 24,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
  },
  pinModalHeader: {
    alignItems: "center",
    marginBottom: 20,
  },
  pinModalKicker: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: Nocturne.colors.primary,
    marginBottom: 4,
  },
  pinModalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
    marginBottom: 4,
  },
  pinModalSub: {
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    textAlign: "center",
    lineHeight: 16,
    paddingHorizontal: 10,
  },
  pinModalInput: {
    backgroundColor: Nocturne.colors.bg,
    borderWidth: 1.5,
    borderColor: Nocturne.colors.primary,
    borderRadius: Nocturne.radii.md,
    height: 60,
    fontSize: 28,
    fontWeight: "800",
    color: Nocturne.colors.primary,
    textAlign: "center",
    letterSpacing: 8,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    marginBottom: 20,
  },
  pinModalButtons: {
    gap: 10,
  },
  pinSubmitBtn: {
    backgroundColor: Nocturne.colors.primary,
    height: 48,
    borderRadius: Nocturne.radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  pinSubmitBtnDisabled: {
    opacity: 0.4,
  },
  pinSubmitBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: Nocturne.colors.textInverse,
    letterSpacing: 0.8,
  },
  pinCancelBtn: {
    height: 42,
    borderRadius: Nocturne.radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  pinCancelBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: Nocturne.colors.textMuted,
  },
});
