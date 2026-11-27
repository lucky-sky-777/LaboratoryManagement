import type React from "react";
import { Icon } from "./Icon";

export type IconButtonVariant = "standard" | "tonal" | "filled" | "outlined" | "danger";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  variant?: IconButtonVariant;
  size?: "sm" | "md" | "lg" | number | string;
  iconSize?: number;
  title?: string;
  ariaLabel?: string;
}

const NAMED_SIZES: Record<"sm" | "md" | "lg", { box: number; icon: number }> = {
  sm: { box: 32, icon: 16 },
  md: { box: 36, icon: 18 },
  lg: { box: 42, icon: 20 },
};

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
  "aria-label": ariaLabelProp,
  ...props
}: IconButtonProps) {
  const baseClasses =
    "inline-flex items-center justify-center rounded-xl select-none cursor-pointer shrink-0 transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-1 active:scale-[0.95] disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none";

  let variantClasses = "";
  switch (variant) {
    case "standard":
      variantClasses = "text-ink-secondary hover:bg-ink/6 hover:text-ink active:bg-ink/10";
      break;
    case "tonal":
      variantClasses = "bg-primary-soft text-primary-ink hover:bg-[#d5eedf]";
      break;
    case "filled":
      variantClasses = "bg-primary text-white hover:bg-primary-hover shadow-xs";
      break;
    case "outlined":
      variantClasses =
        "border border-border-strong text-ink-secondary bg-surface hover:bg-surface-subtle hover:text-ink";
      break;
    case "danger":
      variantClasses =
        "text-danger hover:bg-danger-soft/70 focus-visible:ring-danger/40";
      break;
  }

  let dimensionPx: string;
  let resolvedIconSize: number;

  if (typeof size === "string" && size in NAMED_SIZES) {
    const preset = NAMED_SIZES[size as "sm" | "md" | "lg"];
    dimensionPx = `${preset.box}px`;
    resolvedIconSize = iconSize ?? preset.icon;
  } else {
    dimensionPx = typeof size === "number" ? `${size}px` : size;
    resolvedIconSize = iconSize ?? 18;
  }

  const label = ariaLabel || ariaLabelProp || title;

  return (
    <button
      type={type}
      disabled={disabled}
      title={title || label}
      aria-label={label}
      className={`${baseClasses} ${variantClasses} ${className}`}
      style={{ width: dimensionPx, height: dimensionPx, ...style }}
      {...props}
    >
      <Icon name={icon} size={resolvedIconSize} />
    </button>
  );
}
