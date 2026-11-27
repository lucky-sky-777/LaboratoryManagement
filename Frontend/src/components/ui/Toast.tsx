import { Icon } from "./Icon";
import { IconButton } from "./IconButton";

export type ToastType = "success" | "error" | "info";

export interface ToastProps {
  message: string;
  type?: ToastType;
  onDismiss?: () => void;
}

export function Toast({ message, type = "info", onDismiss }: ToastProps) {
  const iconName =
    type === "error" ? "error" : type === "success" ? "check_circle" : "info";

  const iconColor =
    type === "error"
      ? "text-[#FCA5A5]"
      : type === "success"
      ? "text-[#6EE7B7]"
      : "text-[#93C5FD]";

  return (
    <div
      role="status"
      aria-live="polite"
      className="toast-panel fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-2.5rem)] sm:max-w-md items-center gap-3 rounded-xl border border-white/10 bg-[#18211C] px-4 py-3 text-sm font-medium text-[#F4F7F5] shadow-lg"
    >
      <Icon name={iconName} size={18} className={`shrink-0 ${iconColor}`} />
      <span className="flex-1 min-w-0 leading-snug break-words">{message}</span>
      {onDismiss && (
        <IconButton
          icon="close"
          size="sm"
          onClick={onDismiss}
          ariaLabel="Đóng thông báo"
          className="text-white/70 hover:text-white hover:bg-white/10"
        />
      )}
    </div>
  );
}
