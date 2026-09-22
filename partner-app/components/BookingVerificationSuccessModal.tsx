import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { PartnerParticipantVerificationResponse } from "@/services/partnerApi";
import { Nocturne } from "@/constants/nocturne";

interface BookingVerificationSuccessModalProps {
  visible: boolean;
  result: PartnerParticipantVerificationResponse | null;
  onDismiss: () => void;
  onScanAnother: () => void;
  onViewBooking?: (bookingId: string) => void;
}

export const BookingVerificationSuccessModal: React.FC<
  BookingVerificationSuccessModalProps
> = ({ visible, result, onDismiss, onScanAnother, onViewBooking }) => {
  if (!result) return null;

  const { booking, participant, questReward } = result;
  const isCompleted = booking.status === "COMPLETED";
  const progressPercent =
    booking.numberOfMembers > 0
      ? Math.min(
          100,
          Math.round((booking.verifiedCount / booking.numberOfMembers) * 100)
        )
      : 100;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Header Icon */}
          <View
            style={[
              styles.iconCircle,
              isCompleted ? styles.iconCircleCompleted : null,
            ]}
          >
            <Text style={styles.iconEmoji}>{isCompleted ? "🎉" : "🎟️"}</Text>
          </View>

          <Text style={styles.title}>
            {isCompleted ? "Booking Completed!" : "Member Verified!"}
          </Text>
          <Text style={styles.subtitle}>
            {isCompleted
              ? "All members checked in. Booking slot marked COMPLETED."
              : "Participant check-in successfully recorded atomically."}
          </Text>

          {/* Details Card */}
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>MEMBER</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                #{participant.participantNumber} • {participant.displayName}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>BOOKING REF</Text>
              <Text style={[styles.detailValue, styles.refText]}>
                {booking.bookingReference}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>METHOD</Text>
              <Text style={styles.methodBadge}>
                {participant.verificationMethod === "QR_SCAN"
                  ? "QR SCAN"
                  : "6-DIGIT PIN"}
              </Text>
            </View>

            <View style={styles.divider} />

            {/* Attendance Progress Row */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.detailLabel}>ATTENDANCE PROGRESS</Text>
                <Text style={styles.progressCount}>
                  {booking.verifiedCount} / {booking.numberOfMembers} Verified
                </Text>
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
            </View>

            {questReward && questReward.xpEarned > 0 && (
              <>
                <View style={styles.divider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>QUEST REWARD</Text>
                  <Text style={styles.rewardText}>
                    +{questReward.xpEarned} XP Awarded
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Actions */}
          {!isCompleted ? (
            <>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={onScanAnother}
                activeOpacity={0.8}
              >
                <Text style={styles.primaryButtonText}>SCAN NEXT MEMBER PASS</Text>
              </TouchableOpacity>

              {onViewBooking && (
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => onViewBooking(booking.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.secondaryButtonText}>
                    VIEW BOOKING ROSTER
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.ghostButton}
                onPress={onDismiss}
                activeOpacity={0.7}
              >
                <Text style={styles.ghostButtonText}>DONE / DISMISS</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {onViewBooking ? (
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() => onViewBooking(booking.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryButtonText}>
                    VIEW BOOKING DETAILS
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={onDismiss}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryButtonText}>DONE</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={onDismiss}
                activeOpacity={0.8}
              >
                <Text style={styles.secondaryButtonText}>
                  BACK TO DASHBOARD
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Nocturne.colors.overlay,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  modalCard: {
    width: "100%",
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.xl,
    padding: 24,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: Nocturne.colors.primary,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 2,
    borderColor: Nocturne.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  iconCircleCompleted: {
    borderColor: Nocturne.colors.success,
  },
  iconEmoji: {
    fontSize: 26,
  },
  title: {
    ...Nocturne.typography.title1,
    fontSize: 20,
    marginBottom: 4,
    textAlign: "center",
  },
  subtitle: {
    ...Nocturne.typography.body,
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 18,
    paddingHorizontal: 6,
  },
  detailsCard: {
    width: "100%",
    backgroundColor: Nocturne.colors.bg,
    borderRadius: Nocturne.radii.md,
    padding: 16,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 18,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  detailLabel: {
    ...Nocturne.typography.caption,
    fontSize: 10,
    color: Nocturne.colors.textMuted,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
    maxWidth: "60%",
    textAlign: "right",
  },
  refText: {
    color: Nocturne.colors.primary,
    letterSpacing: 1,
    fontFamily: "monospace",
  },
  methodBadge: {
    fontSize: 11,
    fontWeight: "800",
    color: Nocturne.colors.highlight,
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: Nocturne.colors.border,
    marginVertical: 10,
  },
  progressSection: {
    width: "100%",
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  progressCount: {
    fontSize: 12,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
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
  rewardText: {
    fontSize: 13,
    fontWeight: "800",
    color: Nocturne.colors.success,
  },
  primaryButton: {
    width: "100%",
    height: 48,
    borderRadius: Nocturne.radii.md,
    backgroundColor: Nocturne.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  primaryButtonText: {
    color: Nocturne.colors.textInverse,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  secondaryButton: {
    width: "100%",
    height: 44,
    borderRadius: Nocturne.radii.md,
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  secondaryButtonText: {
    color: Nocturne.colors.textPrimary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  ghostButton: {
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  ghostButtonText: {
    color: Nocturne.colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});

