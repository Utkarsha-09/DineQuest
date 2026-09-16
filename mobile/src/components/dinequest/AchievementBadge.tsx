import React from 'react';
import {
  Pressable,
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

export interface AchievementBadgeData {
  id?: string;
  name: string;
  description?: string;
  icon?: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface AchievementBadgeProps {
  badge: AchievementBadgeData;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

export const AchievementBadge: React.FC<AchievementBadgeProps> = ({
  badge,
  onPress,
  style,
  compact = false,
}) => {
  const isUnlocked = badge.unlocked;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Badge: ${badge.name}, ${isUnlocked ? 'Unlocked' : 'Locked'}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        isUnlocked ? styles.unlockedContainer : styles.lockedContainer,
        compact && styles.compactContainer,
        pressed && onPress && styles.pressed,
        style,
      ]}
    >
      {/* Icon Badge Center */}
      <View
        style={[
          styles.iconBox,
          isUnlocked ? styles.iconBoxUnlocked : styles.iconBoxLocked,
        ]}
      >
        <Text style={styles.badgeEmoji}>
          {badge.icon || (isUnlocked ? '🏆' : '🔒')}
        </Text>
      </View>

      {/* Text Info */}
      <View style={styles.infoCol}>
        <View style={styles.titleRow}>
          <Text
            style={[
              styles.name,
              isUnlocked ? styles.nameUnlocked : styles.nameLocked,
            ]}
            numberOfLines={1}
          >
            {badge.name}
          </Text>

          {isUnlocked ? (
            <View style={styles.checkPill}>
              <Ionicons name="checkmark" size={12} color={Colors.accentSuccess} />
            </View>
          ) : (
            <View style={styles.lockPill}>
              <Ionicons name="lock-closed" size={10} color={Colors.textTertiary} />
            </View>
          )}
        </View>

        {badge.description && !compact && (
          <Text style={styles.description} numberOfLines={2}>
            {badge.description}
          </Text>
        )}

        {badge.unlockedAt && isUnlocked && !compact && (
          <Text style={styles.unlockedDate}>
            UNLOCKED {new Date(badge.unlockedAt).toLocaleDateString()}
          </Text>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    padding: Spacing.md,
  },
  compactContainer: {
    padding: Spacing.sm,
  },
  unlockedContainer: {
    backgroundColor: Colors.surfaceCard,
    borderColor: 'rgba(245, 185, 66, 0.35)',
    ...Elevation.card,
  },
  lockedContainer: {
    backgroundColor: Colors.surfaceElevated,
    borderColor: Colors.borderSubtle,
    opacity: 0.6,
  },
  pressed: {
    backgroundColor: Colors.surfaceInteractiveHover,
    transform: [{ scale: 0.99 }],
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  iconBoxUnlocked: {
    backgroundColor: 'rgba(245, 185, 66, 0.14)',
    borderWidth: Borders.hairline,
    borderColor: 'rgba(245, 185, 66, 0.4)',
  },
  iconBoxLocked: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  badgeEmoji: {
    fontSize: 24,
  },
  infoCol: {
    flex: 1,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
    flex: 1,
    marginRight: Spacing.xs,
  },
  nameUnlocked: {
    color: Colors.textPrimary,
  },
  nameLocked: {
    color: Colors.textTertiary,
  },
  checkPill: {
    width: 20,
    height: 20,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(0, 229, 153, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockPill: {
    width: 20,
    height: 20,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  description: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
    marginTop: Spacing.xxs,
  },
  unlockedDate: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
    marginTop: Spacing.xs,
  },
});

