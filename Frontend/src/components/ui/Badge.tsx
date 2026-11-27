import type React from "react";
import { Icon } from "./Icon";

export type BadgeTone =
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral";

export interface BadgeProps {
  tone?: BadgeTone;
  icon?: string;
  mono?: boolean;
  children: React.ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  brand:
    "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] border-[var(--color-success-border)]",
  success:
    "bg-[var(--color-success-bg)] text-[var(--color-success-ink)] border-[var(--color-success-border)]",
  warning:
    "bg-[var(--color-warning-bg)] text-[var(--color-warning-ink)] border-[var(--color-warning-border)]",
  danger:
    "bg-[var(--color-danger-bg)] text-[var(--color-danger-ink)] border-[var(--color-danger-border)]",
  info:
    "bg-[var(--color-info-bg)] text-[var(--color-info-ink)] border-[var(--color-info-border)]",
  neutral:
    "bg-[var(--color-surface-subtle)] text-[var(--color-ink-secondary)] border-[var(--color-border)]",
};

export function Badge({
  tone = "neutral",
  icon,
  mono = false,
  children,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-4 whitespace-nowrap shrink-0 ${
        mono ? "font-mono tracking-wider" : ""
      } ${TONE_CLASSES[tone]} ${className}`}
    >
      {icon && <Icon name={icon} size={12} />}
      <span>{children}</span>
    </span>
  );
}
