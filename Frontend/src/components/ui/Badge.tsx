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
  variant?: BadgeVariant;
  icon?: string;
  dot?: boolean;
  className?: string;
  title?: string;
  children: React.ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-muted text-muted-foreground border border-border",
  primary: "bg-primary-soft text-on-primary-soft border border-primary/15",
  success: "bg-success-soft text-on-success-soft border border-success/20",
  warning: "bg-warning-soft text-on-warning-soft border border-warning/20",
  danger: "bg-destructive-soft text-on-destructive-soft border border-destructive/20",
  info: "bg-info-soft text-on-info-soft border border-sky-300/40",
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-subtle-foreground",
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  info: "bg-sky-600",
};

/**
 * Semantic status/role badge pill.
 */
export function Badge({
  variant = "neutral",
  icon,
  dot = false,
  className = "",
  title,
  children,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-tight whitespace-nowrap ${BADGE_CLASSES[variant]} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${DOT_CLASSES[variant]}`} />}
      {icon && <Icon name={icon} size={13} />}
      <span>{children}</span>
    </span>
  );
}
