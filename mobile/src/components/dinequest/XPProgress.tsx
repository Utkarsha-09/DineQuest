import React from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import {
  Colors,
  Radii,
  Spacing,
  Typography,
} from '../../constants/tokens';

export interface XPProgressProps {
  currentXP: number;
  targetXP?: number;
  level?: number;
  showLabels?: boolean;
  color?: 'lime' | 'amber';
  height?: number;
  style?: StyleProp<ViewStyle>;
}

export const XPProgress: React.FC<XPProgressProps> = ({
  currentXP,
  targetXP = 500,
  level,
  showLabels = true,
  color = 'lime',
  height = 6,
  style,
}) => {
  const safeTarget = targetXP > 0 ? targetXP : 500;
  const progressPercent = Math.min(100, Math.max(0, (currentXP / safeTarget) * 100));

  const fillColor =
    color === 'amber' ? Colors.accentReward : Colors.accentPrimary;

  return (
    <View style={[styles.container, style]}>
      {/* Top Labels */}
      {showLabels && (
        <View style={styles.labelRow}>
          <Text style={styles.levelLabel}>
            {level !== undefined ? `LEVEL ${level} EXPLORER` : 'EXPERIENCE PROGRESS'}
          </Text>
          <Text style={styles.xpReadout}>
            <Text style={[styles.currentXPText, { color: fillColor }]}>
              {currentXP}
            </Text>
            <Text style={styles.targetXPText}> / {safeTarget} XP</Text>
          </Text>
        </View>
      )}

      {/* Track & Fill */}
      <View style={[styles.track, { height }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${progressPercent}%`,
              backgroundColor: fillColor,
              height,
            },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  levelLabel: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    textTransform: 'uppercase',
  },
  xpReadout: {
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },
  currentXPText: {
    fontWeight: Typography.weights.black,
  },
  targetXPText: {
    color: Colors.textTertiary,
  },
  track: {
    width: '100%',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: Radii.full,
  },
});

