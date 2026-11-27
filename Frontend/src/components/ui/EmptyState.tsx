import type React from "react";
import { Icon } from "./Icon";

export interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  variant?: "default" | "error";
  className?: string;
}

export function EmptyState({
  icon = "inbox",
  title,
  description,
  action,
  secondaryAction,
  variant = "default",
  className = "",
}: EmptyStateProps) {
  const isError = variant === "error";

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border ${
        isError
          ? "border-danger/25 bg-surface"
          : "border-dashed border-border-strong bg-surface"
      } px-6 py-12 text-center ${className}`}
    >
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-xl mb-3.5 ${
          isError
            ? "bg-danger-soft text-danger"
            : "bg-primary-soft text-primary"
        }`}
      >
        <Icon name={icon} size={24} />
      </div>
      <h3 className="text-sm sm:text-base font-bold text-ink text-balance">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 text-xs sm:text-sm text-ink-muted max-w-md leading-relaxed text-pretty">
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {secondaryAction}
          {action}
        </div>
      )}
    </div>
  );
}
