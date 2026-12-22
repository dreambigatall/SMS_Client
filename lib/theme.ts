import type { ThemeConfig } from "antd";

/**
 * Brand palette, in order of emphasis. design/tokens.css holds the same values
 * as CSS variables for ui-sdk and our own CSS; design/tokens.test.ts fails when
 * the two drift apart.
 *
 * Contrast on white: primary 6.3:1 (any text), secondary 3.4:1 (icons, focus
 * rings, large text only), tertiary 2.2:1 (decoration only). Primary text on
 * the light tint is 4.7:1.
 */
export const palette = {
  primary: "#2C5EAD",
  /** Darker primary for hover/pressed states (white text 8.6:1). */
  primaryStrong: "#234B8A",
  primaryPressed: "#1C3D72",
  secondary: "#1591DC",
  tertiary: "#4BB8FA",
  /** Light tint: selected items, icon tiles, highlights. */
  light: "#C4E2F5",
  /** Very light tint: hover backgrounds. */
  subtle: "#EEF6FC",
  /** Sidebar: tertiary at 10% on white, and 20% for hover. */
  sidebar: "#EDF8FE",
  sidebarHover: "#DBF1FE",
  surface: "#F7F9FB",
  onSurface: "#191C1E",
  onSurfaceVariant: "#45474C",
  border: "#E2E8F0",
  /** Control edges (inputs, checkboxes): 3.7:1 on white. */
  lineStrong: "#7B8794",
  error: "#B3261E",
  success: "#16794C",
  warning: "#8A5A00",
} as const;

/** Calibri where installed (Windows, Office); Carlito has the same metrics. */
export const fontFamily =
  'Calibri, var(--font-carlito, "Carlito"), "Segoe UI", ui-sans-serif, system-ui, sans-serif';

/**
 * Modular type scale: every size is 16px × 1.2ⁿ (minor third), rounded; small
 * text (13.3) rounds up, because Calibri runs small.
 * n = -2 … 7 → 11, 14, 16, 19, 23, 28, 33, 40, 48, 57.
 */
export const typeScale = {
  /** Only for small section headings (sidebar). */
  xs: 11,
  sm: 14,
  base: 16,
  lg: 19,
  xl: 23,
  "2xl": 28,
  "3xl": 33,
  "4xl": 40,
  "5xl": 48,
  "6xl": 57,
} as const;

export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: palette.primary,
    colorPrimaryHover: palette.primaryStrong,
    colorPrimaryActive: palette.primaryPressed,
    colorPrimaryBg: palette.subtle,
    colorPrimaryBgHover: palette.light,
    colorInfo: palette.secondary,
    colorLink: palette.primary,
    colorLinkHover: palette.primaryStrong,
    colorLinkActive: palette.primaryPressed,
    colorTextBase: palette.onSurface,
    // Control edges, as on the ui-sdk fields.
    colorBorder: palette.lineStrong,
    colorBorderSecondary: palette.border,
    fontFamily,
    fontSize: typeScale.base,
    fontSizeSM: typeScale.sm,
    fontSizeLG: typeScale.lg,
    fontSizeXL: typeScale.xl,
    fontSizeHeading1: typeScale["4xl"],
    fontSizeHeading2: typeScale["3xl"],
    fontSizeHeading3: typeScale["2xl"],
    fontSizeHeading4: typeScale.xl,
    fontSizeHeading5: typeScale.lg,
    // Same control heights and corners as --control-* and --corner-* in design/tokens.css.
    controlHeight: 44,
    controlHeightSM: 36,
    controlHeightLG: 52,
    controlInteractiveSize: 20,
    borderRadius: 10,
    borderRadiusSM: 6,
    borderRadiusLG: 16,
  },
  components: {
    // Pills, like the ui-sdk buttons.
    Button: {
      borderRadius: 999,
      borderRadiusSM: 999,
      borderRadiusLG: 999,
      paddingInline: 22,
      paddingInlineSM: 16,
      paddingInlineLG: 26,
      contentFontSizeLG: typeScale.base,
      primaryShadow: "none",
      defaultShadow: "none",
      dangerShadow: "none",
      fontWeight: 600,
    },
    Input: { inputFontSizeLG: typeScale.base },
    Tag: { borderRadiusSM: 999 },
    Card: { headerHeight: 64, bodyPadding: 24, headerPadding: 24 },
    Form: { itemMarginBottom: 20, verticalLabelPadding: "0 0 6px" },
    Modal: { titleFontSize: typeScale.xl },
    Pagination: { itemSize: 40, borderRadius: 999 },
    Alert: { borderRadiusLG: 10 },
    // Every table (and DataTable in components/ui): a quiet tinted header, light row
    // lines and the hover tint, as in the SkyLink admin. Rows are about 56px; size="small"
    // is for dense grids (gradebook, attendance) where seeing many rows matters more.
    Table: {
      headerBg: palette.surface,
      headerColor: palette.onSurfaceVariant,
      headerSplitColor: "transparent",
      headerSortActiveBg: palette.subtle,
      headerSortHoverBg: palette.subtle,
      borderColor: palette.border,
      rowHoverBg: palette.subtle,
      cellPaddingBlock: 16,
      cellPaddingInline: 16,
      cellPaddingBlockMD: 16,
      cellPaddingInlineMD: 16,
      cellPaddingBlockSM: 10,
      cellPaddingInlineSM: 14,
      headerBorderRadius: 0,
    },
  },
};
