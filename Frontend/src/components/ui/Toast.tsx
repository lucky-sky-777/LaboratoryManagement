import { Icon } from "./Icon";
import { IconButton } from "./IconButton";

export type ToastVariant = "success" | "error" | "info";

export interface ToastProps {
  message: string | null;
  variant?: ToastVariant;
  onDismiss?: () => void;
}

export function Toast({ message, variant = "success", onDismiss }: ToastProps) {
  if (!message) return null;

  const iconName =
    variant === "error"
      ? "error"
      : variant === "info"
      ? "info"
      : "check_circle";

  const iconColor =
    variant === "error"
      ? "text-red-300"
      : variant === "info"
      ? "text-sky-300"
      : "text-emerald-300";

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      aria-live="polite"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-50 flex items-center justify-between gap-3 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-[var(--shadow-popover)] border border-white/10 animate-toast-in"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon name={iconName} size={18} className={`shrink-0 ${iconColor}`} />
        <span className="leading-snug break-words">{message}</span>
      </div>
      {onDismiss && (
        <IconButton
          icon="close"
          size="sm"
          onClick={onDismiss}
          ariaLabel="Đóng thông báo"
          className="text-white/70 hover:text-white hover:bg-white/10 shrink-0"
        />
      )}
    </div>
  );
}
