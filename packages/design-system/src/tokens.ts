import { HexColorSchema } from "@flowsync/shared-types";

export const FLOWSYNC_TOKENS = {
  primary: "#3157D5",
  primaryDark: "#2444B5",
  secondary: "#15A6A0",
  background: "#F7F9FC",
  surface: "#FFFFFF",
  textPrimary: "#172033",
  textSecondary: "#667085",
  border: "#E4E8F0",
  success: "#16865B",
  warning: "#D99420",
  danger: "#D64545",
} as const;

export interface TenantThemeInput {
  brandPrimary?: string;
  brandSecondary?: string;
}

function darkenHex(hex: string, factor = 0.84): string {
  const clean = hex.slice(1);
  const r = Math.max(0, Math.floor(parseInt(clean.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.floor(parseInt(clean.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.floor(parseInt(clean.slice(4, 6), 16) * factor));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`.toUpperCase();
}

export function sanitizeHexColor(
  color: string | undefined,
  fallback: string,
): string {
  if (!color) return fallback;
  const parsed = HexColorSchema.safeParse(color);
  return parsed.success ? parsed.data.toUpperCase() : fallback;
}

export function buildTenantCssVariables(
  theme?: TenantThemeInput,
): Record<string, string> {
  const primary = sanitizeHexColor(
    theme?.brandPrimary,
    FLOWSYNC_TOKENS.primary,
  );
  const secondary = sanitizeHexColor(
    theme?.brandSecondary,
    FLOWSYNC_TOKENS.secondary,
  );

  return {
    "--fs-primary": primary,
    "--fs-primary-dark": darkenHex(primary),
    "--fs-secondary": secondary,
  };
}
