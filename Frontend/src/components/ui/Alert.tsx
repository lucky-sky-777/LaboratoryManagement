import type React from "react";
import { Icon } from "./Icon";

export type AlertVariant = "info" | "success" | "warning" | "error";

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const ALERT_STYLES: Record<AlertVariant, { container: string; icon: string; iconColor: string }> = {
  info: {
    container: "bg-info-soft border-sky-300/50 text-on-info-soft",
    icon: "info",
    iconColor: "text-sky-700",
  },
  success: {
    container: "bg-success-soft border-success/30 text-on-success-soft",
    icon: "check_circle",
    iconColor: "text-success",
  },
  warning: {
    container: "bg-warning-soft border-warning/30 text-on-warning-soft",
    icon: "error",
    iconColor: "text-warning",
  },
  error: {
    container: "bg-destructive-soft border-destructive/30 text-on-destructive-soft",
    icon: "error",
    iconColor: "text-destructive",
  },
};

/**
 * Accessible status/error feedback banner.
 */
export function Alert({
  variant = "info",
  title,
  children,
  className = "",
}: AlertProps) {
  const style = ALERT_STYLES[variant];
  const role = variant === "error" || variant === "warning" ? "alert" : "status";

  return (
    <div
      role={role}
      aria-live="polite"
      className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm animate-fade-in ${style.container} ${className}`}
    >
      <Icon name={style.icon} size={18} className={`mt-0.5 shrink-0 ${style.iconColor}`} />
      <div className="flex-1 min-w-0 leading-snug">
        {title && <p className="font-semibold text-xs sm:text-sm mb-0.5">{title}</p>}
        <div className="text-xs sm:text-sm">{children}</div>
      </div>
    </div>
  );
}
