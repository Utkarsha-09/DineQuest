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
  Radii,
  Spacing,
  Typography,
} from '../../constants/tokens';

export interface FilterChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  count?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const FilterChip: React.FC<FilterChipProps> = ({
  label,
  selected = false,
  onPress,
  icon,
  count,
  style,
  testID,
}) => {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`Filter: ${label}${selected ? ', active' : ''}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.chipSelected : styles.chipUnselected,
        pressed && (selected ? styles.chipSelectedPressed : styles.chipUnselectedPressed),
        style,
      ]}
    >
      {icon && (
        <Ionicons
          name={icon}
          size={14}
          color={selected ? Colors.textInverse : Colors.textSecondary}
          style={styles.icon}
        />
      )}

      <Text
        style={[
          styles.label,
          selected ? styles.labelSelected : styles.labelUnselected,
        ]}
      >
        {label}
      </Text>

      {count !== undefined && (
        <View style={[styles.countBadge, selected ? styles.countSelected : styles.countUnselected]}>
          <Text
            style={[
              styles.countText,
              selected ? styles.countTextSelected : styles.countTextUnselected,
            ]}
          >
            {count}
          </Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  chip: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
  },
  chipSelected: {
    backgroundColor: Colors.accentPrimary,
    borderColor: Colors.accentPrimary,
  },
  chipSelectedPressed: {
    backgroundColor: Colors.accentPrimaryPressed,
    transform: [{ scale: 0.98 }],
  },
  chipUnselected: {
    backgroundColor: Colors.surfaceInteractive,
    borderColor: Colors.borderSubtle,
  },
  chipUnselectedPressed: {
    backgroundColor: Colors.surfaceInteractiveHover,
    borderColor: Colors.borderStrong,
  },
  icon: {
    marginRight: Spacing.xs,
  },
  label: {
    fontSize: Typography.sizes.buttonSm,
    letterSpacing: Typography.letterSpacing.wide,
  },
  labelSelected: {
    color: Colors.textInverse,
    fontWeight: Typography.weights.extraBold,
  },
  labelUnselected: {
    color: Colors.textSecondary,
    fontWeight: Typography.weights.bold,
  },
  countBadge: {
    marginLeft: Spacing.xs,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
    borderRadius: Radii.full,
  },
  countSelected: {
    backgroundColor: 'rgba(10, 11, 13, 0.2)',
  },
  countUnselected: {
    backgroundColor: Colors.surfaceCard,
  },
  countText: {
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
  },
  countTextSelected: {
    color: Colors.textInverse,
  },
  countTextUnselected: {
    color: Colors.textSecondary,
  },
});

