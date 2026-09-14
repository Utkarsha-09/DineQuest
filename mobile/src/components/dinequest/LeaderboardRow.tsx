import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import {
  Borders,
  Colors,
  Radii,
  Spacing,
  Typography,
} from '../../constants/tokens';

export interface LeaderboardRowProps {
  rank: number;
  name: string;
  xp: number;
  city?: string;
  avatarEmoji?: string;
  isCurrentUser?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const LeaderboardRow: React.FC<LeaderboardRowProps> = ({
  rank,
  name,
  xp,
  city,
  avatarEmoji,
  isCurrentUser = false,
  onPress,
  style,
}) => {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Rank ${rank}: ${name}, ${xp} XP`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        isCurrentUser && styles.currentUserRow,
        pressed && onPress && styles.pressed,
        style,
      ]}
    >
      {/* Rank Column */}
      <View style={styles.rankCol}>
        <Text
          style={[
            styles.rankText,
            rank <= 3 && styles.rankTopThree,
            isCurrentUser && styles.rankCurrentUser,
          ]}
        >
          #{rank}
        </Text>
      </View>

      {/* Avatar */}
      <View style={[styles.avatarBox, isCurrentUser && styles.avatarCurrentUser]}>
        <Text style={styles.avatarEmoji}>{avatarEmoji || '👤'}</Text>
      </View>

      {/* Name & City */}
      <View style={styles.nameCol}>
        <View style={styles.nameRow}>
          <Text style={[styles.nameText, isCurrentUser && styles.nameCurrentUser]} numberOfLines={1}>
            {name}
          </Text>

          {isCurrentUser && (
            <View style={styles.youBadge}>
              <Text style={styles.youText}>YOU</Text>
            </View>
          )}
        </View>

        {city && (
          <Text style={styles.cityText} numberOfLines={1}>
            {city.toUpperCase()}
          </Text>
        )}
      </View>

      {/* XP Readout */}
      <View style={styles.xpCol}>
        <Text style={styles.xpText}>{xp.toLocaleString()} XP</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    marginVertical: Spacing.xxs,
  },
  currentUserRow: {
    backgroundColor: Colors.surfaceInteractive,
    borderColor: Colors.borderAccent,
  },
  pressed: {
    backgroundColor: Colors.surfaceInteractiveHover,
  },
  rankCol: {
    width: 38,
    alignItems: 'flex-start',
  },
  rankText: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
  },
  rankTopThree: {
    color: Colors.accentReward,
  },
  rankCurrentUser: {
    color: Colors.accentPrimary,
  },
  avatarBox: {
    width: 34,
    height: 34,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  avatarCurrentUser: {
    borderColor: Colors.accentPrimary,
    backgroundColor: 'rgba(212, 255, 0, 0.12)',
  },
  avatarEmoji: {
    fontSize: 16,
  },
  nameCol: {
    flex: 1,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  nameText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
  },
  nameCurrentUser: {
    color: Colors.accentPrimary,
  },
  youBadge: {
    backgroundColor: Colors.accentPrimary,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
    borderRadius: Radii.sm,
  },
  youText: {
    color: Colors.textInverse,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },
  cityText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.semiBold,
    marginTop: 1,
  },
  xpCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  xpText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
  },
});

