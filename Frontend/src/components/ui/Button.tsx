import type React from "react";
import { Icon } from "./Icon";
import { Spinner } from "./Spinner";

export type ButtonVariant =
  | "filled"
  | "tonal"
  | "outlined"
  | "text"
  | "danger"
  | "danger-text";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  loading?: boolean;
  children?: React.ReactNode;
}

export function Button({
  variant = "filled",
  size = "md",
  icon,
  trailingIcon,
  loading = false,
  disabled,
  children,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  const baseClasses =
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium select-none cursor-pointer transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.97]";

  let sizeClasses = "text-sm px-4 py-2 min-h-[38px]";
  if (size === "sm") {
    sizeClasses = "text-xs px-3 py-1.5 min-h-[32px]";
  } else if (size === "lg") {
    sizeClasses = "text-sm px-5 py-2.5 min-h-[44px]";
  }

  let variantClasses = "";
  switch (variant) {
    case "filled":
      variantClasses =
        "bg-[var(--color-brand)] text-white shadow-2xs hover:bg-[var(--color-brand-hover)] active:bg-[var(--color-brand-active)]";
      break;
    case "tonal":
      variantClasses =
        "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] hover:bg-[var(--color-brand-soft-hover)]";
      break;
    case "outlined":
      variantClasses =
        "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] hover:border-[var(--color-ink-muted)]";
      break;
    case "text":
      variantClasses =
        "text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]";
      if (size === "md") sizeClasses = "text-sm px-3 py-2 min-h-[38px]";
      break;
    case "danger":
      variantClasses =
        "bg-[var(--color-danger)] text-white shadow-2xs hover:bg-[var(--color-danger-hover)] focus-visible:ring-[var(--color-danger)]/40";
      break;
    case "danger-text":
      variantClasses =
        "text-[var(--color-danger-ink)] hover:bg-[var(--color-danger-bg)] focus-visible:ring-[var(--color-danger)]/40";
      if (size === "md") sizeClasses = "text-sm px-3 py-2 min-h-[38px]";
      break;
  }

  const renderIcon = (iconItem: React.ReactNode) => {
    if (!iconItem) return null;
    if (typeof iconItem === "string") {
      return <Icon name={iconItem} size={size === "sm" ? 15 : 17} />;
    }
    return iconItem;
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${baseClasses} ${variantClasses} ${sizeClasses} ${className}`}
      {...props}
    >
      {loading ? (
        <Spinner size={size === "sm" ? "sm" : "md"} />
      ) : icon ? (
        renderIcon(icon)
      ) : null}

      {children && <span className="leading-none whitespace-nowrap">{children}</span>}

      {!loading && trailingIcon && renderIcon(trailingIcon)}
    </button>
  );
}
