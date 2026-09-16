import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography, Borders, Opacity } from '../../constants/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface DineQuestButtonProps {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

export const DineQuestButton: React.FC<DineQuestButtonProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  onPress,
  style,
  textStyle,
  accessibilityLabel,
  testID,
}) => {
  const isInteractive = !disabled && !loading;

  const sizeStyles = {
    sm: styles.sizeSm,
    md: styles.sizeMd,
    lg: styles.sizeLg,
  }[size];

  const textSizeStyles = {
    sm: styles.textSm,
    md: styles.textMd,
    lg: styles.textLg,
  }[size];

  const iconSizes = {
    sm: 14,
    md: 18,
    lg: 20,
  }[size];

  const variantStyles: Record<ButtonVariant, ViewStyle> = {
    primary: styles.primary,
    secondary: styles.secondary,
    ghost: styles.ghost,
    danger: styles.danger,
  };

  const variantPressedStyles: Record<ButtonVariant, ViewStyle> = {
    primary: styles.primaryPressed,
    secondary: styles.secondaryPressed,
    ghost: styles.ghostPressed,
    danger: styles.dangerPressed,
  };

  const variantTextStyles: Record<ButtonVariant, TextStyle> = {
    primary: styles.text_primary,
    secondary: styles.text_secondary,
    ghost: styles.text_ghost,
    danger: styles.text_danger,
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: !isInteractive, busy: loading }}
      disabled={!isInteractive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        sizeStyles,
        variantStyles[variant],
        disabled && styles.disabled,
        pressed && isInteractive && variantPressedStyles[variant],
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={
            variant === 'primary'
              ? Colors.textInverse
              : variant === 'danger'
              ? Colors.accentDanger
              : Colors.accentPrimary
          }
        />
      ) : (
        <View style={styles.contentRow}>
          {icon && iconPosition === 'left' && (
            <Ionicons
              name={icon}
              size={iconSizes}
              color={
                variant === 'primary'
                  ? Colors.textInverse
                  : variant === 'danger'
                  ? Colors.accentDanger
                  : variant === 'ghost'
                  ? Colors.textSecondary
                  : Colors.textPrimary
              }
              style={styles.iconLeft}
            />
          )}

          <Text
            style={[
              styles.baseText,
              textSizeStyles,
              variantTextStyles[variant],
              disabled && styles.textDisabled,
              textStyle,
            ]}
          >
            {label}
          </Text>

          {icon && iconPosition === 'right' && (
            <Ionicons
              name={icon}
              size={iconSizes}
              color={
                variant === 'primary'
                  ? Colors.textInverse
                  : variant === 'danger'
                  ? Colors.accentDanger
                  : variant === 'ghost'
                  ? Colors.textSecondary
                  : Colors.textPrimary
              }
              style={styles.iconRight}
            />
          )}
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Sizes
  sizeSm: {
    minHeight: 38,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  sizeMd: {
    minHeight: 46,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  sizeLg: {
    minHeight: 52,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  // Variants
  primary: {
    backgroundColor: Colors.accentPrimary,
    borderWidth: 0,
  },
  primaryPressed: {
    backgroundColor: Colors.accentPrimaryPressed,
    transform: [{ scale: 0.985 }],
  },
  secondary: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
  },
  secondaryPressed: {
    backgroundColor: Colors.surfaceInteractiveHover,
    borderColor: Colors.borderStrong,
    transform: [{ scale: 0.985 }],
  },
  ghost: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  ghostPressed: {
    backgroundColor: Colors.surfaceElevated,
  },
  danger: {
    backgroundColor: Colors.accentDangerMuted,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderDanger,
  },
  dangerPressed: {
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
  },
  disabled: {
    opacity: Opacity.disabled,
  },
  // Typography
  baseText: {
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.normal,
    textAlign: 'center',
  },
  textSm: {
    fontSize: Typography.sizes.buttonSm,
  },
  textMd: {
    fontSize: Typography.sizes.button,
  },
  textLg: {
    fontSize: Typography.sizes.bodyLg,
  },
  text_primary: {
    color: Colors.textInverse,
  },
  text_secondary: {
    color: Colors.textPrimary,
  },
  text_ghost: {
    color: Colors.textSecondary,
  },
  text_danger: {
    color: Colors.accentDanger,
  },
  textDisabled: {
    color: Colors.textTertiary,
  },
  iconLeft: {
    marginRight: Spacing.sm,
  },
  iconRight: {
    marginLeft: Spacing.sm,
  },
});
