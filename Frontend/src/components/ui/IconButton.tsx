import type React from "react";
import { Icon } from "./Icon";

export type IconButtonVariant = "standard" | "tonal" | "filled" | "outlined";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  variant?: IconButtonVariant;
  size?: "sm" | "md" | "lg" | number;
  iconSize?: number;
  title?: string;
  ariaLabel?: string;
}

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  standard: "text-muted-foreground hover:bg-muted hover:text-foreground active:bg-muted-hover",
  tonal: "bg-primary-soft text-on-primary-soft hover:bg-primary-soft-hover",
  filled: "bg-primary text-on-primary hover:bg-primary-hover shadow-xs",
  outlined: "border border-border-strong bg-card text-foreground hover:bg-muted",
};

const SIZE_PX_MAP: Record<"sm" | "md" | "lg", number> = {
  sm: 32,
  md: 40,
  lg: 44,
};

/**
 * Circular/compact icon-only button with explicit size mapping and accessible focus rings.
 */
export function IconButton({
  icon,
  variant = "standard",
  size = "md",
  iconSize,
  title,
  ariaLabel,
  disabled,
  className = "",
  type = "button",
  style,
  ...props
}: IconButtonProps) {
  const numericSize = typeof size === "number" ? size : SIZE_PX_MAP[size];
  const resolvedIconSize =
    iconSize ?? (numericSize <= 34 ? 17 : numericSize >= 44 ? 22 : 20);
  const resolvedLabel = ariaLabel || props["aria-label"] || title;

  const baseClasses =
    "inline-flex items-center justify-center rounded-xl transition-all duration-150 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 shrink-0";

  return (
    <button
      type={type}
      disabled={disabled}
      title={title || resolvedLabel}
      aria-label={resolvedLabel}
      className={`${baseClasses} ${VARIANT_CLASSES[variant]} ${className}`}
      style={{ width: `${numericSize}px`, height: `${numericSize}px`, ...style }}
      {...props}
    >
      <Icon name={icon} size={resolvedIconSize} />
    </button>
  );
}
