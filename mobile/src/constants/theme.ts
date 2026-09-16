import '@/global.css';
import { Platform } from 'react-native';
import {
  Colors as TokenColors,
  Typography as TokenTypography,
  Spacing as TokenSpacing,
  Radii as TokenRadii,
  Borders as TokenBorders,
  Elevation as TokenElevation,
  Opacity as TokenOpacity,
  Timing as TokenTiming,
  Tokens,
} from './tokens';

export {
  TokenColors,
  TokenTypography,
  TokenSpacing,
  TokenRadii,
  TokenBorders,
  TokenElevation,
  TokenOpacity,
  TokenTiming,
  Tokens,
};

/**
 * Backward-compatible Colors export aligned with Night Luxe (V2).
 */
export const Colors = {
  light: {
    text: '#0B0B0A',
    background: '#F5F1E8',
    backgroundElement: '#E8E4DB',
    backgroundSelected: '#DAD5CB',
    textSecondary: '#77756F',
    tint: '#CFFF3F',
  },
  dark: {
    text: TokenColors.textPrimary,
    background: TokenColors.canvas,
    backgroundElement: TokenColors.surfaceElevated,
    backgroundSelected: TokenColors.surfaceCard,
    textSecondary: TokenColors.textSecondary,
    tint: TokenColors.accentPrimary,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: TokenSpacing.xxs,
  one: TokenSpacing.xs,
  two: TokenSpacing.sm,
  three: TokenSpacing.lg,
  four: TokenSpacing.xxl,
  five: TokenSpacing.xxxl,
  six: 64,
  ...TokenSpacing,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
