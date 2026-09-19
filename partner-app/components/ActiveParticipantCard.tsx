import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ActiveParticipant } from "@/services/partnerApi";
import { Nocturne } from "@/constants/nocturne";

interface ActiveParticipantCardProps {
  participant: ActiveParticipant;
  onVerify: (sessionId: string) => void;
}

export const ActiveParticipantCard: React.FC<ActiveParticipantCardProps> = ({
  participant,
  onVerify,
}) => {
  const explorerName = participant.participant?.name || "Explorer";
  const avatarLetter = explorerName.charAt(0).toUpperCase() || "?";
  const explorerCity = participant.participant?.city || "Unknown City";
  const questTitle = participant.quest?.title || "Active Quest";
  const venueName = participant.experience?.name || "Partner Venue";
  const xpReward = participant.quest?.xpReward ?? 100;

  return (
    <View style={styles.card}>
      {/* Top Header Row */}
      <View style={styles.topRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{avatarLetter}</Text>
        </View>

        <View style={styles.participantMeta}>
          <Text style={styles.name}>{explorerName}</Text>
          <Text style={styles.city}>📍 {explorerCity}</Text>
        </View>

        <View style={styles.activeBadge}>
          <View style={styles.activeDot} />
          <Text style={styles.activeBadgeText}>ACTIVE</Text>
        </View>
      </View>

      <View style={styles.divider} />

      {/* Quest Info */}
      <View style={styles.questSection}>
        <Text style={styles.questLabel}>IN PROGRESS QUEST</Text>
        <Text style={styles.questTitle}>{questTitle}</Text>
        <Text style={styles.venueText}>Venue: {venueName}</Text>

        <View style={styles.metaRow}>
          <View style={styles.tag}>
            <Text style={styles.tagText}>Reward: +{xpReward} XP</Text>
          </View>
          <View style={styles.tag}>
            <Text style={styles.tagText}>Dynamic QR / PIN</Text>
          </View>
        </View>
      </View>

      {/* Action CTA (Amber) */}
      <TouchableOpacity
        style={styles.verifyButton}
        onPress={() => onVerify(participant.sessionId)}
        activeOpacity={0.85}
      >
        <Text style={styles.verifyButtonText}>VERIFY EXPLORER</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.md,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: Nocturne.colors.primary,
    fontSize: 17,
    fontWeight: "800",
  },
  participantMeta: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    color: Nocturne.colors.textPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  city: {
    color: Nocturne.colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  activeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Nocturne.colors.successBg,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: Nocturne.radii.xs,
    borderWidth: 1,
    borderColor: Nocturne.colors.successBorder,
    gap: 5,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Nocturne.colors.success,
  },
  activeBadgeText: {
    color: Nocturne.colors.success,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: Nocturne.colors.border,
    marginVertical: 14,
  },
  questSection: {
    marginBottom: 16,
  },
  questLabel: {
    color: Nocturne.colors.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 4,
  },
  questTitle: {
    color: Nocturne.colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
  },
  venueText: {
    color: Nocturne.colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  tag: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: Nocturne.radii.xs,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  tagText: {
    color: Nocturne.colors.highlight,
    fontSize: 11,
    fontWeight: "600",
  },
  verifyButton: {
    height: 44,
    borderRadius: Nocturne.radii.sm,
    backgroundColor: Nocturne.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  verifyButtonText: {
    color: Nocturne.colors.textInverse,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
});
