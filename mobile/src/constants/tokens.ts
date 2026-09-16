/**
 * DineQuest UI Design System — Tokens
 * Night Luxe (V2.0)
 * "Explore. Dine. Discover. Level Up."
 *
 * Authoritative tokens for colors, typography, spacing, radii, borders,
 * elevations, opacity, and animation timing.
 */

export const Colors = {
  // 1. Surface Hierarchy (Night Luxe Warm Charcoal & Obsidian)
  canvas: '#0B0B0A',
  bgSecondary: '#111110',
  surfaceCard: '#171715',
  surfaceElevated: '#1E1E1B',
  surfaceInteractive: '#1E1E1B',
  surfaceInteractiveHover: '#262622',
  surfaceScrim: 'rgba(11, 11, 10, 0.78)',
  surfaceTranslucent: 'rgba(17, 17, 16, 0.88)',

  // 2. Primary Brand Accent — DineQuest Lime (Restrained 5% signal)
  accentPrimary: '#CFFF3F',
  accentPrimaryPressed: '#B5E62A',
  accentPrimaryMuted: 'rgba(207, 255, 63, 0.12)',
  accentPrimaryGlow: 'rgba(207, 255, 63, 0.20)',

  // 3. Progression & Reward Accent — Quest Gold
  accentReward: '#F5B942',
  accentRewardPressed: '#E0A32E',
  accentRewardMuted: 'rgba(245, 185, 66, 0.14)',
  accentRewardGlow: 'rgba(245, 185, 66, 0.24)',

  // 4. Cultural & Botanical Warm Accents
  accentOlive: '#747A42',
  accentWarm: '#D8A45E',

  // 5. Semantic Status Accents
  accentDanger: '#EF4444',
  accentDangerMuted: 'rgba(239, 68, 68, 0.15)',
  accentSuccess: '#34D399',
  accentSuccessMuted: 'rgba(52, 211, 153, 0.15)',
  accentInfo: '#38BDF8',
  accentInfoMuted: 'rgba(56, 189, 248, 0.15)',

  // 6. Typography Colors
  textPrimary: '#F5F1E8',       // Warm White (AAA Contrast)
  textSecondary: '#B2AEA4',     // Warm Linen / Silver
  textTertiary: '#77756F',      // Warm Stone / Muted
  textMuted: '#77756F',         // Alias for textTertiary
  textInverse: '#0B0B0A',       // Dark Charcoal for Lime/Gold CTAs
  textAccent: '#CFFF3F',        // Lime emphasis
  textReward: '#F5B942',        // Gold emphasis
  textDanger: '#EF4444',

  // 7. Structural Borders & Dividers (Subtle, refined 1px)
  borderSubtle: '#262622',
  borderStrong: '#3D3D36',
  borderAccent: '#CFFF3F',
  borderReward: '#F5B942',
  borderDanger: '#EF4444',
} as const;

export const Typography = {
  sizes: {
    display: 34,
    h1: 26,
    h2: 20,
    h3: 16,
    h4: 14,
    bodyLg: 16,
    body: 14,
    bodySm: 13,
    button: 14,
    buttonSm: 12,
    meta: 11,
    stat: 28,
    statSm: 18,
    micro: 10,
  },
  lineHeights: {
    display: 40,
    h1: 32,
    h2: 26,
    h3: 22,
    h4: 20,
    bodyLg: 24,
    body: 20,
    bodySm: 18,
    button: 18,
    meta: 14,
    stat: 32,
    statSm: 22,
    micro: 13,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
    extraBold: '800' as const,
    black: '900' as const,
  },
  letterSpacing: {
    tightest: -0.6,
    tight: -0.4,
    snug: -0.2,
    normal: 0,
    wide: 0.4,
    wider: 0.8,
    widest: 1.2,
  },
} as const;

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const Radii = {
  none: 0,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  full: 9999,
} as const;

export const Borders = {
  hairline: 1,
  medium: 2,
  thick: 3,
} as const;

export const Elevation = {
  none: {},
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 2,
  },
  dropdown: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 4,
  },
  modal: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 8,
  },
  glowLime: {
    shadowColor: '#CFFF3F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  glowAmber: {
    shadowColor: '#F5B942',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 2,
  },
} as const;

export const Opacity = {
  disabled: 0.4,
  pressed: 0.85,
  muted: 0.65,
  translucent: 0.88,
} as const;

export const Timing = {
  quick: 150,
  normal: 250,
  enter: 400,
} as const;

export const Tokens = {
  colors: Colors,
  typography: Typography,
  spacing: Spacing,
  radii: Radii,
  borders: Borders,
  elevation: Elevation,
  opacity: Opacity,
  timing: Timing,
} as const;

export type TokensType = typeof Tokens;
