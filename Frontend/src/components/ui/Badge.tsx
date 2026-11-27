import type React from "react";
import { Icon } from "./Icon";

export type BadgeVariant =
  | "neutral"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: "sm" | "md";
  icon?: string;
  dot?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-surface-subtle text-ink-secondary border-border",
  primary: "bg-primary-soft text-primary-ink border-primary/20",
  success: "bg-success-soft text-success-ink border-success/20",
  warning: "bg-warning-soft text-warning-ink border-warning/25",
  danger: "bg-danger-soft text-danger-ink border-danger/20",
  info: "bg-info-soft text-info-ink border-info/20",
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-ink-muted",
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

export function Badge({
  children,
  variant = "neutral",
  size = "sm",
  icon,
  dot = false,
  className = "",
}: BadgeProps) {
  const sizeClass =
    size === "sm"
      ? "px-2 py-0.5 text-[11px] gap-1"
      : "px-2.5 py-1 text-xs gap-1.5";

  return (
    <span
      className={`inline-flex items-center rounded-full border font-semibold whitespace-nowrap shrink-0 leading-tight ${VARIANT_CLASSES[variant]} ${sizeClass} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full shrink-0 ${DOT_CLASSES[variant]}`}
          aria-hidden="true"
        />
      )}
      {icon && <Icon name={icon} size={size === "sm" ? 12 : 14} />}
      <span>{children}</span>
    </span>
  );
}
