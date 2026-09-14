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
  Radii,
  Spacing,
  Typography,
} from '../../constants/tokens';

export interface LevelBadgeProps {
  level: number;
  size?: 'sm' | 'md' | 'lg';
  showTitle?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const getRankTitle = (level: number): string => {
  if (level >= 10) return 'Apex Legend';
  if (level >= 6) return 'Master Explorer';
  if (level >= 3) return 'City Pathfinder';
  return 'Urban Scout';
};

export const getRankIcon = (level: number): keyof typeof Ionicons.glyphMap => {
  if (level >= 10) return 'shield-checkmark';
  if (level >= 6) return 'ribbon';
  if (level >= 3) return 'compass';
  return 'navigate';
};

export const LevelBadge: React.FC<LevelBadgeProps> = ({
  level,
  size = 'md',
  showTitle = true,
  style,
}) => {
  const title = getRankTitle(level);
  const icon = getRankIcon(level);

  const isSm = size === 'sm';
  const isLg = size === 'lg';

  const iconSize = isSm ? 12 : isLg ? 18 : 14;

  return (
    <View
      style={[
        styles.container,
        isSm && styles.containerSm,
        isLg && styles.containerLg,
        style,
      ]}
    >
      <View style={[styles.iconBox, isSm && styles.iconBoxSm, isLg && styles.iconBoxLg]}>
        <Ionicons name={icon} size={iconSize} color={Colors.accentPrimary} />
      </View>

      <View style={styles.textColumn}>
        <Text style={[styles.levelNumber, isSm && styles.textSm, isLg && styles.textLg]}>
          LVL {level}
        </Text>

        {showTitle && (
          <Text
            style={[styles.rankTitle, isSm && styles.rankTitleSm, isLg && styles.rankTitleLg]}
            numberOfLines={1}
          >
            {title.toUpperCase()}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceInteractive,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    gap: Spacing.xs,
  },
  containerSm: {
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    gap: Spacing.xxs,
  },
  containerLg: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.lg,
    gap: Spacing.sm,
  },
  iconBox: {
    width: 24,
    height: 24,
    borderRadius: Radii.sm,
    backgroundColor: 'rgba(212, 255, 0, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxSm: {
    width: 18,
    height: 18,
  },
  iconBoxLg: {
    width: 32,
    height: 32,
    borderRadius: Radii.md,
  },
  textColumn: {
    justifyContent: 'center',
  },
  levelNumber: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
    lineHeight: 16,
  },
  rankTitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    lineHeight: 12,
  },
  textSm: {
    fontSize: Typography.sizes.meta,
    lineHeight: 12,
  },
  textLg: {
    fontSize: Typography.sizes.body,
    lineHeight: 18,
  },
  rankTitleSm: {
    fontSize: 8,
    lineHeight: 10,
  },
  rankTitleLg: {
    fontSize: Typography.sizes.meta,
    lineHeight: 14,
  },
});

