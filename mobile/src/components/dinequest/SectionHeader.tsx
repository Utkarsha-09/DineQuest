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
  Colors,
  Radii,
  Spacing,
  Typography,
} from '../../constants/tokens';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string | number;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  badge,
  actionLabel,
  onActionPress,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.textGroup}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{title.toUpperCase()}</Text>

          {badge !== undefined && (
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          )}
        </View>

        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>

      {actionLabel && onActionPress && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onActionPress}
          style={({ pressed }) => [styles.actionButton, pressed && styles.actionPressed]}
        >
          <Text style={styles.actionText}>{actionLabel.toUpperCase()}</Text>
          <Ionicons
            name="arrow-forward"
            size={12}
            color={Colors.accentPrimary}
            style={styles.actionIcon}
          />
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  textGroup: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  badgePill: {
    backgroundColor: Colors.surfaceInteractive,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 1,
    borderRadius: Radii.full,
  },
  badgeText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    marginTop: Spacing.xxs,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingLeft: Spacing.sm,
  },
  actionPressed: {
    opacity: 0.7,
  },
  actionText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  actionIcon: {
    marginLeft: Spacing.xxs,
  },
});

