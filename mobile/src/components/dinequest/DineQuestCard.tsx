import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
} from '../../constants/tokens';

export type CardVariant = 'default' | 'elevated' | 'interactive' | 'accent' | 'reward';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg' | 'xl';

export interface DineQuestCardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  padding?: CardPadding;
  radius?: keyof typeof Radii;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityRole?: 'none' | 'button';
  accessibilityLabel?: string;
}

export const DineQuestCard: React.FC<DineQuestCardProps> = ({
  children,
  variant = 'default',
  padding = 'lg',
  radius = 'md',
  onPress,
  style,
  testID,
  accessibilityRole,
  accessibilityLabel,
}) => {
  const paddingStyles = {
    none: styles.padNone,
    sm: styles.padSm,
    md: styles.padMd,
    lg: styles.padLg,
    xl: styles.padXl,
  }[padding];

  const radiusStyle = {
    borderRadius: Radii[radius],
  };

  const cardVariantStyle = styles[variant];

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole={accessibilityRole || 'button'}
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          styles.base,
          radiusStyle,
          cardVariantStyle,
          paddingStyles,
          pressed && styles.pressed,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View
      testID={testID}
      accessibilityRole={accessibilityRole || 'none'}
      accessibilityLabel={accessibilityLabel}
      style={[styles.base, radiusStyle, cardVariantStyle, paddingStyles, style]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    borderWidth: Borders.hairline,
  },
  // Padding
  padNone: {
    padding: 0,
  },
  padSm: {
    padding: Spacing.sm,
  },
  padMd: {
    padding: Spacing.md,
  },
  padLg: {
    padding: Spacing.lg,
  },
  padXl: {
    padding: Spacing.xl,
  },
  // Variants
  default: {
    backgroundColor: Colors.surfaceCard,
    borderColor: Colors.borderSubtle,
    ...Elevation.card,
  },
  elevated: {
    backgroundColor: Colors.surfaceElevated,
    borderColor: Colors.borderStrong,
    ...Elevation.dropdown,
  },
  interactive: {
    backgroundColor: Colors.surfaceCard,
    borderColor: Colors.borderSubtle,
    ...Elevation.card,
  },
  accent: {
    backgroundColor: Colors.surfaceCard,
    borderColor: Colors.borderAccent,
    ...Elevation.glowLime,
  },
  reward: {
    backgroundColor: Colors.surfaceCard,
    borderColor: Colors.borderReward,
    ...Elevation.glowAmber,
  },
  pressed: {
    backgroundColor: Colors.surfaceInteractive,
    borderColor: Colors.borderStrong,
    transform: [{ scale: 0.99 }],
  },
});

