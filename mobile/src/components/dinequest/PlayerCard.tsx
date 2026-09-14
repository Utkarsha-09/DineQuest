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

export interface PlayerCardProps {
  rank: 1 | 2 | 3;
  name: string;
  xp: number;
  avatarEmoji?: string;
  isCurrentUser?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  rank,
  name,
  xp,
  avatarEmoji,
  isCurrentUser = false,
  onPress,
  style,
}) => {
  const isFirst = rank === 1;

  const rankColor =
    rank === 1 ? Colors.accentReward : rank === 2 ? '#D1D5DB' : '#CD7F32';

  const rankBadgeText = rank === 1 ? '1ST' : rank === 2 ? '2ND' : '3RD';
  const rankIcon: keyof typeof Ionicons.glyphMap =
    rank === 1 ? 'trophy' : rank === 2 ? 'ribbon' : 'medal';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Rank ${rank}: ${name}, ${xp} XP`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        isFirst && styles.firstContainer,
        isCurrentUser && styles.currentUserContainer,
        pressed && onPress && styles.pressed,
        style,
      ]}
    >
      {/* Rank Indicator Top */}
      <View style={[styles.rankPill, { borderColor: rankColor }]}>
        <Ionicons name={rankIcon} size={11} color={rankColor} />
        <Text style={[styles.rankPillText, { color: rankColor }]}>
          {rankBadgeText}
        </Text>
      </View>

      {/* Avatar Center */}
      <View style={[styles.avatarBox, { borderColor: rankColor }]}>
        <Text style={styles.avatarEmoji}>{avatarEmoji || '👤'}</Text>
      </View>

      {/* Explorer Name */}
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>

      {/* XP Readout */}
      <View style={styles.xpBox}>
        <Text style={styles.xpText}>{xp.toLocaleString()} XP</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    paddingTop: Spacing.sm,
    ...Elevation.card,
  },
  firstContainer: {
    backgroundColor: Colors.surfaceInteractive,
    borderColor: 'rgba(255, 184, 0, 0.4)',
    paddingVertical: Spacing.lg,
    transform: [{ translateY: -6 }],
    ...Elevation.glowAmber,
  },
  currentUserContainer: {
    borderColor: Colors.accentPrimary,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  rankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    marginBottom: Spacing.xs,
    backgroundColor: Colors.surfaceElevated,
  },
  rankPillText: {
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.medium,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.xs,
  },
  avatarEmoji: {
    fontSize: 20,
  },
  name: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    textAlign: 'center',
    marginTop: Spacing.xxs,
  },
  xpBox: {
    marginTop: Spacing.xs,
  },
  xpText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.extraBold,
  },
});

