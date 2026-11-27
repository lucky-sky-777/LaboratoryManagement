import type React from "react";
import { Icon } from "./Icon";

export interface EmptyStateProps {
  icon: string;
  iconTone?: "primary" | "neutral" | "danger";
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<"primary" | "neutral" | "danger", string> = {
  primary: "bg-primary-soft text-primary",
  neutral: "bg-muted text-subtle-foreground",
  danger: "bg-destructive-soft text-destructive",
};

/**
 * Consistent empty/error placeholder container with optional CTA.
 */
export function EmptyState({
  icon,
  iconTone = "primary",
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-card p-10 sm:p-12 text-center ${className}`}
    >
      <div
        className={`flex h-14 w-14 items-center justify-center rounded-2xl mb-4 ${TONE_CLASSES[iconTone]}`}
      >
        <Icon name={icon} size={28} />
      </div>
      <h3 className="text-base font-bold text-foreground">{title}</h3>
      {description && (
        <p className="mt-1.5 text-xs sm:text-sm text-subtle-foreground max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
