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
 * Backward-compatible Colors export aligned with Night Mode / Urban Premium.
 */
export const Colors = {
  light: {
    text: '#0A0B0D',
    background: '#F4F4F2',
    backgroundElement: '#E2E4E9',
    backgroundSelected: '#D1D5DB',
    textSecondary: '#636773',
    tint: '#D4FF00',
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
