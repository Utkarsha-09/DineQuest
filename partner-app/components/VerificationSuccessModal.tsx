import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { VerificationResult } from "@/services/partnerApi";
import { Nocturne } from "@/constants/nocturne";

interface VerificationSuccessModalProps {
  visible: boolean;
  result: VerificationResult | null;
  onDismiss: () => void;
  onScanAnother: () => void;
}

export const VerificationSuccessModal: React.FC<VerificationSuccessModalProps> = ({
  visible,
  result,
  onDismiss,
  onScanAnother,
}) => {
  if (!result) return null;

  const participantName = result.participant?.name || "Explorer";
  const questTitle = result.quest?.title || "Active Quest";
  const totalXPEarned = result.reward?.totalXPEarned ?? 100;
  const explorerLevel = result.reward?.level;
  const explorerTotalXP = result.reward?.totalXP;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Success Badge Icon */}
          <View style={styles.iconCircle}>
            <Text style={styles.celebrateEmoji}>⚡</Text>
          </View>

          <Text style={styles.title}>Quest Verified!</Text>
          <Text style={styles.subtitle}>
            Visit successfully confirmed & rewards deposited atomically.
          </Text>

          {/* Details Card */}
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>CUSTOMER</Text>
              <Text style={styles.detailValue}>{participantName}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>QUEST COMPLETED</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {questTitle}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>REWARD AWARDED</Text>
              <Text style={styles.rewardValue}>+{totalXPEarned} XP</Text>
            </View>

            {explorerLevel !== undefined && (
              <>
                <View style={styles.divider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>EXPLORER LEVEL</Text>
                  <Text style={styles.detailValue}>
                    Level {explorerLevel} {explorerTotalXP ? `(${explorerTotalXP} Total XP)` : ""}
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Action Buttons */}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={onDismiss}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>BACK TO DASHBOARD</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={onScanAnother}
            activeOpacity={0.8}
          >
            <Text style={styles.secondaryButtonText}>VERIFY ANOTHER VISIT</Text>
          </TouchableOpacity>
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
    paddingHorizontal: 24,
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
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 2,
    borderColor: Nocturne.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  celebrateEmoji: {
    fontSize: 28,
  },
  title: {
    ...Nocturne.typography.title1,
    fontSize: 22,
    marginBottom: 4,
    textAlign: "center",
  },
  subtitle: {
    ...Nocturne.typography.body,
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  detailsCard: {
    width: "100%",
    backgroundColor: Nocturne.colors.bg,
    borderRadius: Nocturne.radii.md,
    padding: 16,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  detailLabel: {
    ...Nocturne.typography.caption,
    fontSize: 10,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
    maxWidth: "60%",
    textAlign: "right",
  },
  rewardValue: {
    fontSize: 15,
    fontWeight: "900",
    color: Nocturne.colors.highlight,
  },
  divider: {
    height: 1,
    backgroundColor: Nocturne.colors.border,
    marginVertical: 10,
  },
  primaryButton: {
    width: "100%",
    height: 48,
    borderRadius: Nocturne.radii.md,
    backgroundColor: Nocturne.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  primaryButtonText: {
    color: Nocturne.colors.textInverse,
    fontSize: 13,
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
  },
  secondaryButtonText: {
    color: Nocturne.colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});
