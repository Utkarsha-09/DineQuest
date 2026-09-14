/**
 * DineQuest UI Design System — Tokens
 * Night Mode / Urban Premium (v2.0)
 *
 * Authoritative tokens for colors, typography, spacing, radii, borders,
 * elevations, opacity, and animation timing.
 */

export const Colors = {
  // 1. Surface Hierarchy (Obsidian & Graphite)
  canvas: '#0A0B0D',
  surfaceElevated: '#121418',
  surfaceCard: '#1A1D23',
  surfaceInteractive: '#242830',
  surfaceInteractiveHover: '#2E333D',
  surfaceScrim: 'rgba(10, 11, 13, 0.72)',
  surfaceTranslucent: 'rgba(18, 20, 24, 0.85)',

  // 2. Primary Brand Accent — Electric Lime
  accentPrimary: '#D4FF00',
  accentPrimaryPressed: '#B8DE00',
  accentPrimaryMuted: 'rgba(212, 255, 0, 0.15)',
  accentPrimaryGlow: 'rgba(212, 255, 0, 0.25)',

  // 3. Progression & Reward Accent — Telemetry Amber
  accentReward: '#FFB800',
  accentRewardPressed: '#E5A600',
  accentRewardMuted: 'rgba(255, 184, 0, 0.15)',
  accentRewardGlow: 'rgba(255, 184, 0, 0.28)',

  // 4. Tactical Status Accents
  accentDanger: '#FF334B',
  accentDangerMuted: 'rgba(255, 51, 75, 0.15)',
  accentSuccess: '#00E599',
  accentSuccessMuted: 'rgba(0, 229, 153, 0.15)',
  accentInfo: '#00B4D8',
  accentInfoMuted: 'rgba(0, 180, 216, 0.15)',

  // 5. Typography Hierarchy
  textPrimary: '#F4F4F2',       // Warm White (AAA Contrast)
  textSecondary: '#A0A4AB',     // Neutral Silver
  textTertiary: '#636773',      // Slate Graphite
  textInverse: '#0A0B0D',       // Dark Charcoal for Lime/White buttons
  textAccent: '#D4FF00',        // Lime emphasis
  textReward: '#FFB800',        // Amber emphasis
  textDanger: '#FF334B',

  // 6. Structural Borders & Dividers
  borderSubtle: '#232730',
  borderStrong: '#363C4A',
  borderAccent: '#D4FF00',
  borderReward: '#FFB800',
  borderDanger: '#FF334B',
} as const;

export const Typography = {
  sizes: {
    display: 36,
    h1: 28,
    h2: 22,
    h3: 18,
    h4: 15,
    bodyLg: 16,
    body: 14,
    bodySm: 12,
    button: 14,
    buttonSm: 12,
    meta: 11,
    stat: 28,
    statSm: 18,
    micro: 9,
  },
  lineHeights: {
    display: 42,
    h1: 34,
    h2: 28,
    h3: 24,
    h4: 20,
    bodyLg: 24,
    body: 20,
    bodySm: 17,
    button: 18,
    meta: 15,
    stat: 32,
    statSm: 22,
    micro: 12,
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
    tightest: -0.8,
    tight: -0.5,
    snug: -0.2,
    normal: 0,
    wide: 0.5,
    wider: 1.0,
    widest: 1.5,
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
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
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
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 3,
  },
  dropdown: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 6,
  },
  modal: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.75,
    shadowRadius: 32,
    elevation: 12,
  },
  glowLime: {
    shadowColor: '#D4FF00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  glowAmber: {
    shadowColor: '#FFB800',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
} as const;

export const Opacity = {
  disabled: 0.4,
  pressed: 0.85,
  muted: 0.65,
  translucent: 0.85,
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

