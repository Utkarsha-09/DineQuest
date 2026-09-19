/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        nocturne: {
          bg: "#0D0D0C",
          surface: "#151514",
          card: "#1D1C19",
          border: "#2A2925",
          text: "#F5F1E8",
          muted: "#B8B3A8",
          dim: "#77736A",
          amber: "#F6B94A",
          amberLight: "#FFE0A3",
          amberDark: "#D99B26",
          green: "#22C55E",
          greenDark: "#132E1B",
          red: "#EF4444",
          redDark: "#2D1515",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
