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

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  filled:
    "bg-primary text-on-primary shadow-xs hover:bg-primary-hover hover:shadow-sm",
  tonal:
    "bg-primary-soft text-on-primary-soft border border-primary/15 hover:bg-primary-soft-hover",
  outlined:
    "border border-border-strong bg-card text-foreground shadow-2xs hover:bg-muted",
  text: "text-primary hover:bg-primary-soft",
  danger:
    "bg-destructive text-white shadow-xs hover:bg-destructive-hover hover:shadow-sm",
  "danger-text": "text-destructive hover:bg-destructive-soft",
};

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "text-xs px-3 py-1.5 min-h-[34px] rounded-lg",
  md: "text-sm px-4 py-2 min-h-[40px] rounded-xl",
  lg: "text-sm sm:text-base px-5 py-2.5 min-h-[46px] rounded-xl",
};

/**
 * Primary interactive button primitive using LabClass semantic tokens.
 */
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
    "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98]";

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
      className={`${baseClasses} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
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
