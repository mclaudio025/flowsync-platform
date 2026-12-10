import React from "react";
import {
  FLOWSYNC_TOKENS,
  buildTenantCssVariables,
  type TenantThemeInput,
} from "./tokens.js";

export * from "./tokens.js";

export interface FlowSyncThemeProviderProps {
  theme?: TenantThemeInput;
  children: React.ReactNode;
}

export function FlowSyncThemeProvider({
  theme,
  children,
}: FlowSyncThemeProviderProps) {
  const cssVars = buildTenantCssVariables(theme) as React.CSSProperties;
  return (
    <div style={cssVars} data-flowsync-theme="active">
      {children}
    </div>
  );
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline";
}

export function Button({
  variant = "primary",
  style,
  children,
  ...rest
}: ButtonProps) {
  const variantStyles: Record<
    NonNullable<ButtonProps["variant"]>,
    React.CSSProperties
  > = {
    primary: {
      backgroundColor: "var(--fs-primary, #3157D5)",
      color: "#FFFFFF",
      border: "1px solid transparent",
    },
    secondary: {
      backgroundColor: "var(--fs-secondary, #15A6A0)",
      color: "#FFFFFF",
      border: "1px solid transparent",
    },
    outline: {
      backgroundColor: "var(--fs-surface, #FFFFFF)",
      color: "var(--fs-text-primary, #172033)",
      border: "1px solid var(--fs-border, #E4E8F0)",
    },
  };

  return (
    <button
      {...rest}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        padding: "10px 18px",
        borderRadius: "var(--fs-radius-sm, 8px)",
        fontSize: "14px",
        fontWeight: 600,
        cursor: rest.disabled ? "not-allowed" : "pointer",
        opacity: rest.disabled ? 0.6 : 1,
        transition: "opacity 150ms ease, transform 120ms ease",
        ...variantStyles[variant],
        ...style,
      }}
    >
      {children}
    </button>
  );
}

export interface StatusBadgeProps {
  tone?: "neutral" | "success" | "warning" | "danger" | "primary";
  children: React.ReactNode;
}

export function StatusBadge({ tone = "neutral", children }: StatusBadgeProps) {
  const toneStyles: Record<
    NonNullable<StatusBadgeProps["tone"]>,
    { bg: string; fg: string }
  > = {
    neutral: { bg: "#EEF2F6", fg: FLOWSYNC_TOKENS.textSecondary },
    primary: { bg: "#EBF0FF", fg: "var(--fs-primary, #3157D5)" },
    success: { bg: "#E7F6EF", fg: FLOWSYNC_TOKENS.success },
    warning: { bg: "#FDF4E3", fg: FLOWSYNC_TOKENS.warning },
    danger: { bg: "#FDECEC", fg: FLOWSYNC_TOKENS.danger },
  };
  const colors = toneStyles[tone];

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "4px 10px",
        borderRadius: "999px",
        fontSize: "12px",
        fontWeight: 600,
        backgroundColor: colors.bg,
        color: colors.fg,
      }}
    >
      {children}
    </span>
  );
}

export interface MetricCardProps {
  label: string;
  value: string;
  hint?: string;
}

export function MetricCard({ label, value, hint }: MetricCardProps) {
  return (
    <div
      style={{
        backgroundColor: "var(--fs-surface, #FFFFFF)",
        border: "1px solid var(--fs-border, #E4E8F0)",
        borderRadius: "var(--fs-radius-md, 12px)",
        padding: "20px",
        boxShadow: "var(--fs-shadow-sm)",
      }}
    >
      <div
        style={{
          fontSize: "13px",
          fontWeight: 500,
          color: "var(--fs-text-secondary, #667085)",
          marginBottom: "8px",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: "24px",
          fontWeight: 700,
          color: "var(--fs-text-primary, #172033)",
        }}
      >
        {value}
      </div>
      {hint ? (
        <div
          style={{
            marginTop: "6px",
            fontSize: "12px",
            color: "var(--fs-text-secondary, #667085)",
          }}
        >
          {hint}
        </div>
      ) : null}
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div
      style={{
        backgroundColor: "var(--fs-surface, #FFFFFF)",
        border: "1px dashed var(--fs-border, #E4E8F0)",
        borderRadius: "var(--fs-radius-md, 12px)",
        padding: "32px 24px",
        textAlign: "center",
      }}
    >
      <h3 style={{ margin: "0 0 8px", fontSize: "16px", fontWeight: 600 }}>
        {title}
      </h3>
      <p
        style={{
          margin: "0 0 16px",
          fontSize: "14px",
          color: "var(--fs-text-secondary, #667085)",
        }}
      >
        {description}
      </p>
      {action}
    </div>
  );
}
