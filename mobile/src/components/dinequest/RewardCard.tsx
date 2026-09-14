import React from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from '../../constants/tokens';

export interface RewardCardProps {
  xpEarned: number;
  totalXP?: number;
  level?: number;
  badgeReward?: {
    name: string;
    icon?: string;
    description?: string;
  };
  isAlreadyClaimed?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const RewardCard: React.FC<RewardCardProps> = ({
  xpEarned,
  totalXP,
  level,
  badgeReward,
  isAlreadyClaimed = false,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      {/* Victory Crest */}
      <View style={styles.crestCircle}>
        <Ionicons
          name={isAlreadyClaimed ? 'information-circle' : 'checkmark'}
          size={36}
          color={isAlreadyClaimed ? Colors.textTertiary : Colors.accentPrimary}
        />
      </View>

      {/* Label */}
      <Text style={styles.rewardLabel}>
        {isAlreadyClaimed ? 'XP ALREADY CLAIMED' : 'EXPERIENCE HARVESTED'}
      </Text>

      {/* XP Readout */}
      <Text style={[styles.xpText, isAlreadyClaimed && styles.xpClaimedText]}>
        {isAlreadyClaimed ? 'CLAIMED' : `+${xpEarned} XP`}
      </Text>

      {/* Level or Total XP subtext */}
      <Text style={styles.subMessage}>
        {isAlreadyClaimed
          ? 'You have already harvested rewards for this mission.'
          : level
          ? `Level ${level} Explorer • Keep exploring your city!`
          : totalXP
          ? `Total Explorer XP: ${totalXP.toLocaleString()}`
          : 'Keep exploring to level up!'}
      </Text>

      {/* Badge Awarded Showcase (if applicable) */}
      {badgeReward && !isAlreadyClaimed && (
        <View style={styles.badgeShowcase}>
          <View style={styles.badgeTopRow}>
            <View style={styles.badgeInsignia}>
              <Text style={styles.badgeEmoji}>{badgeReward.icon || '🏅'}</Text>
            </View>

            <View style={styles.badgeDetails}>
              <View style={styles.unlockedTag}>
                <Ionicons name="sparkles" size={10} color={Colors.textInverse} />
                <Text style={styles.unlockedTagText}>NEW BADGE UNLOCKED</Text>
              </View>
              <Text style={styles.badgeName}>{badgeReward.name}</Text>
              {badgeReward.description && (
                <Text style={styles.badgeDesc} numberOfLines={2}>
                  {badgeReward.description}
                </Text>
              )}
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.xl,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.xl,
    ...Elevation.card,
  },
  crestCircle: {
    width: 72,
    height: 72,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(212, 255, 0, 0.12)',
    borderWidth: Borders.medium,
    borderColor: Colors.accentPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  rewardLabel: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.xxs,
  },
  xpText: {
    color: Colors.accentReward,
    fontSize: 42,
    lineHeight: 48,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.tight,
    marginBottom: Spacing.xs,
  },
  xpClaimedText: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.h2,
    lineHeight: 32,
  },
  subMessage: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: 'center',
    lineHeight: Typography.lineHeights.bodySm,
    maxWidth: 280,
  },
  badgeShowcase: {
    width: '100%',
    marginTop: Spacing.lg,
    padding: Spacing.md,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: 'rgba(255, 184, 0, 0.35)',
    ...Elevation.glowAmber,
  },
  badgeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeInsignia: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 184, 0, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  badgeEmoji: {
    fontSize: 24,
  },
  badgeDetails: {
    flex: 1,
  },
  unlockedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
    alignSelf: 'flex-start',
    backgroundColor: Colors.accentReward,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
    borderRadius: Radii.sm,
    marginBottom: Spacing.xxs,
  },
  unlockedTagText: {
    color: Colors.textInverse,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },
  badgeName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
  },
  badgeDesc: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    marginTop: 2,
  },
});

