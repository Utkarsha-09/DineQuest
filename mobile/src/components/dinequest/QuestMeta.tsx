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

export interface QuestMetaProps {
  category?: string;
  distance?: string;
  xp?: number | string;
  difficulty?: string;
  isCompleted?: boolean;
  style?: StyleProp<ViewStyle>;
  size?: 'sm' | 'md';
}

export const QuestMeta: React.FC<QuestMetaProps> = ({
  category,
  distance,
  xp,
  difficulty,
  isCompleted,
  style,
  size = 'md',
}) => {
  const isSm = size === 'sm';

  return (
    <View style={[styles.container, style]}>
      {/* Category Pill */}
      {category && (
        <View style={[styles.pill, styles.categoryPill, isSm && styles.pillSm]}>
          <Text style={[styles.pillText, styles.categoryText, isSm && styles.textSm]}>
            {category.toUpperCase()}
          </Text>
        </View>
      )}

      {/* Difficulty Pill (optional) */}
      {difficulty && (
        <View style={[styles.pill, styles.difficultyPill, isSm && styles.pillSm]}>
          <Text style={[styles.pillText, styles.difficultyText, isSm && styles.textSm]}>
            {difficulty}
          </Text>
        </View>
      )}

      {/* Distance Pill */}
      {distance && (
        <View style={[styles.pill, styles.distancePill, isSm && styles.pillSm]}>
          <Ionicons
            name="location-sharp"
            size={isSm ? 10 : 12}
            color={Colors.accentPrimary}
            style={styles.pillIcon}
          />
          <Text style={[styles.pillText, styles.distanceText, isSm && styles.textSm]}>
            {distance}
          </Text>
        </View>
      )}

      {/* XP Reward Pill */}
      {xp !== undefined && xp !== null && (
        <View
          style={[
            styles.pill,
            isCompleted ? styles.completedPill : styles.xpPill,
            isSm && styles.pillSm,
          ]}
        >
          <Ionicons
            name={isCompleted ? 'checkmark-circle' : 'flash'}
            size={isSm ? 10 : 12}
            color={isCompleted ? Colors.accentSuccess : Colors.accentReward}
            style={styles.pillIcon}
          />
          <Text
            style={[
              styles.pillText,
              isCompleted ? styles.completedText : styles.xpText,
              isSm && styles.textSm,
            ]}
          >
            {isCompleted ? 'COMPLETED' : `+${xp} XP`}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xxs,
    borderWidth: Borders.hairline,
  },
  pillSm: {
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
  },
  pillIcon: {
    marginRight: Spacing.xxs,
  },
  pillText: {
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    fontSize: Typography.sizes.meta,
  },
  textSm: {
    fontSize: Typography.sizes.micro,
  },
  // Specific pill variations
  categoryPill: {
    backgroundColor: Colors.surfaceInteractive,
    borderColor: Colors.borderSubtle,
  },
  categoryText: {
    color: Colors.textSecondary,
  },
  difficultyPill: {
    backgroundColor: Colors.surfaceElevated,
    borderColor: Colors.borderSubtle,
  },
  difficultyText: {
    color: Colors.textTertiary,
  },
  distancePill: {
    backgroundColor: Colors.surfaceElevated,
    borderColor: Colors.borderSubtle,
  },
  distanceText: {
    color: Colors.textSecondary,
  },
  xpPill: {
    backgroundColor: 'rgba(245, 185, 66, 0.12)',
    borderColor: 'rgba(245, 185, 66, 0.35)',
  },
  xpText: {
    color: Colors.accentReward,
    fontWeight: Typography.weights.extraBold,
  },
  completedPill: {
    backgroundColor: 'rgba(52, 211, 153, 0.12)',
    borderColor: 'rgba(52, 211, 153, 0.3)',
  },
  completedText: {
    color: Colors.accentSuccess,
  },
});

