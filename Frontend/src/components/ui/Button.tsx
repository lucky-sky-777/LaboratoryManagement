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
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold select-none cursor-pointer transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none";

  let sizeClasses = "text-sm px-4 py-2 min-h-[40px]";
  if (size === "sm") {
    sizeClasses = "text-xs px-3 py-1.5 min-h-[34px]";
  } else if (size === "lg") {
    sizeClasses = "text-sm sm:text-base px-5 py-2.5 min-h-[46px]";
  }

  let variantClasses = "";

  switch (variant) {
    case "filled":
      variantClasses =
        "bg-primary text-white shadow-xs hover:bg-primary-hover hover:shadow-sm";
      break;
    case "tonal":
      variantClasses =
        "bg-primary-soft text-primary-ink border border-primary/15 hover:bg-[#d5eedf]";
      break;
    case "outlined":
      variantClasses =
        "border border-border-strong bg-surface text-ink hover:bg-surface-subtle hover:border-ink-muted/60 shadow-2xs";
      break;
    case "text":
      variantClasses =
        "text-primary hover:bg-primary/8";
      if (size === "md") sizeClasses = "text-sm px-3 py-2 min-h-[40px]";
      break;
    case "danger":
      variantClasses =
        "bg-danger text-white shadow-xs hover:bg-danger-hover hover:shadow-sm focus-visible:ring-danger/40";
      break;
    case "danger-text":
      variantClasses =
        "text-danger hover:bg-danger-soft/70 focus-visible:ring-danger/40";
      if (size === "md") sizeClasses = "text-sm px-3 py-2 min-h-[40px]";
      break;
  }

  const renderIcon = (iconItem: React.ReactNode) => {
    if (!iconItem) return null;
    if (typeof iconItem === "string") {
      return <Icon name={iconItem} size={size === "sm" ? 15 : 18} />;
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

      {children && <span className="leading-none">{children}</span>}

      {!loading && trailingIcon && renderIcon(trailingIcon)}
    </button>
  );
}
