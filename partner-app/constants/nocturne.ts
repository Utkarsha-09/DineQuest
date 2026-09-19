/**
 * DineQuest Partner — NOCTURNE Design System
 *
 * Visual Character:
 * - Modern discovery/editorial UX
 * - Premium hospitality
 * - Operational business application
 * - DineQuest real-world adventure identity
 */

export const Nocturne = {
  colors: {
    // Backgrounds
    bg: "#0D0D0C",
    surface: "#151514",
    surfaceElevated: "#1D1C19",
    surfaceCard: "#181715",

    // Borders & Dividers
    border: "#2A2824",
    borderLight: "#3A3732",
    borderFocus: "#F6B94A",

    // Typography
    textPrimary: "#F5F1E8",
    textSecondary: "#B8B3A8",
    textMuted: "#77736A",
    textInverse: "#0D0D0C",

    // Primary Accents (Amber / Gold)
    primary: "#F6B94A",
    primaryDark: "#D49B30",
    primaryLight: "#F8C76D",

    // Champagne Highlight
    highlight: "#FFE0A3",

    // Status Colors
    success: "#5EE68A",
    successBg: "#122417",
    successBorder: "#1E472A",

    error: "#FF6B6B",
    errorBg: "#2A1616",
    errorBorder: "#4A1E1E",

    pending: "#FFD166",
    pendingBg: "#282110",
    pendingBorder: "#4A3D1C",

    // Overlay
    overlay: "rgba(13, 13, 12, 0.88)",
  },

  radii: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    full: 9999,
  },

  typography: {
    display: {
      fontSize: 28,
      fontWeight: "800" as const,
      letterSpacing: 0.5,
      color: "#F5F1E8",
    },
    title1: {
      fontSize: 22,
      fontWeight: "800" as const,
      letterSpacing: 0.3,
      color: "#F5F1E8",
    },
    title2: {
      fontSize: 18,
      fontWeight: "700" as const,
      letterSpacing: 0.2,
      color: "#F5F1E8",
    },
    subtitle: {
      fontSize: 14,
      fontWeight: "600" as const,
      color: "#B8B3A8",
    },
    body: {
      fontSize: 14,
      fontWeight: "400" as const,
      lineHeight: 20,
      color: "#B8B3A8",
    },
    caption: {
      fontSize: 11,
      fontWeight: "700" as const,
      letterSpacing: 1.2,
      color: "#77736A",
      textTransform: "uppercase" as const,
    },
  },
};
