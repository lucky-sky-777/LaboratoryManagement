import type React from "react";
import { Icon } from "./Icon";

export interface EmptyStateProps {
  icon?: string;
  tone?: "neutral" | "brand" | "danger";
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon = "inbox",
  tone = "neutral",
  title,
  description,
  actions,
  className = "",
}: EmptyStateProps) {
  const iconBoxClasses =
    tone === "danger"
      ? "bg-[var(--color-danger-bg)] text-[var(--color-danger-ink)] border-[var(--color-danger-border)]"
      : tone === "brand"
      ? "bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-success-border)]"
      : "bg-[var(--color-surface-subtle)] text-[var(--color-ink-muted)] border-[var(--color-border)]";

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-6 py-12 text-center ${className}`}
    >
      <div
        className={`mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl border ${iconBoxClasses}`}
      >
        <Icon name={icon} size={22} />
      </div>
      <h3 className="text-sm font-semibold text-[var(--color-ink)]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-xs sm:text-sm text-[var(--color-ink-muted)] leading-relaxed">
          {description}
        </p>
      )}
      {actions && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actions}
        </div>
      )}
    </div>
  );
}
