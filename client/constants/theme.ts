import { Platform } from "react-native";

const primaryBlue = "#1E3A8A";
const primaryRed = "#DC2626";
const successGreen = "#16A34A";
const warningOrange = "#F59E0B";

export const Colors = {
  light: {
    text: "#0F172A",
    textSecondary: "#64748B",
    textTertiary: "#94A3B8",
    buttonText: "#FFFFFF",
    tabIconDefault: "#64748B",
    tabIconSelected: primaryBlue,
    link: primaryBlue,
    primary: primaryBlue,
    secondary: primaryRed,
    success: successGreen,
    warning: warningOrange,
    live: primaryRed,
    backgroundRoot: "#FFFFFF",
    backgroundDefault: "#F1F5F9",
    backgroundSecondary: "#E2E8F0",
    backgroundTertiary: "#CBD5E1",
    border: "#E2E8F0",
    cardBorder: "#E2E8F0",
    rankGold: "#F59E0B",
    rankSilver: "#9CA3AF",
    rankBronze: "#D97706",
  },
  dark: {
    text: "#F8FAFC",
    textSecondary: "#94A3B8",
    textTertiary: "#64748B",
    buttonText: "#FFFFFF",
    tabIconDefault: "#64748B",
    tabIconSelected: "#60A5FA",
    link: "#60A5FA",
    primary: "#3B82F6",
    secondary: "#EF4444",
    success: "#22C55E",
    warning: "#FBBF24",
    live: "#EF4444",
    backgroundRoot: "#0F172A",
    backgroundDefault: "#1E293B",
    backgroundSecondary: "#334155",
    backgroundTertiary: "#475569",
    border: "#334155",
    cardBorder: "#334155",
    rankGold: "#FBBF24",
    rankSilver: "#9CA3AF",
    rankBronze: "#F59E0B",
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
  "5xl": 48,
  inputHeight: 48,
  buttonHeight: 52,
};

export const BorderRadius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  "2xl": 32,
  "3xl": 40,
  full: 9999,
};

export const Typography = {
  h1: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: "700" as const,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: "700" as const,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "600" as const,
  },
  h4: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "600" as const,
  },
  body: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "400" as const,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400" as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "400" as const,
  },
  overline: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "500" as const,
    letterSpacing: 1.2,
    textTransform: "uppercase" as const,
  },
  link: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "400" as const,
  },
  tabular: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "600" as const,
    fontVariant: ["tabular-nums" as const],
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded:
      "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
