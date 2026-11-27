import type React from "react";
import { Icon } from "./Icon";

export type IconButtonVariant = "standard" | "tonal" | "filled" | "outlined";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  variant?: IconButtonVariant;
  size?: "sm" | "md" | "lg" | number | string;
  iconSize?: number;
  title?: string;
  ariaLabel?: string;
}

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
  const baseClasses =
    "inline-flex items-center justify-center rounded-lg transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 focus-visible:ring-offset-1 disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.95] shrink-0";

  let variantClasses = "";
  switch (variant) {
    case "standard":
      variantClasses =
        "text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] active:bg-[var(--color-surface-hover)]";
      break;
    case "tonal":
      variantClasses =
        "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] hover:bg-[var(--color-brand-soft-hover)]";
      break;
    case "filled":
      variantClasses =
        "bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-hover)] shadow-2xs";
      break;
    case "outlined":
      variantClasses =
        "border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]";
      break;
  }

  let resolvedSizePx: string;
  let resolvedIconSize = iconSize ?? 18;
  if (typeof size === "number") {
    resolvedSizePx = `${size}px`;
  } else if (size === "sm") {
    resolvedSizePx = "32px";
    resolvedIconSize = iconSize ?? 16;
  } else if (size === "md") {
    resolvedSizePx = "38px";
    resolvedIconSize = iconSize ?? 19;
  } else if (size === "lg") {
    resolvedSizePx = "44px";
    resolvedIconSize = iconSize ?? 20;
  } else {
    resolvedSizePx = size;
  }

  const resolvedLabel = ariaLabel || props["aria-label"] || title;

  return (
    <button
      type={type}
      disabled={disabled}
      title={title || resolvedLabel}
      aria-label={resolvedLabel}
      className={`${baseClasses} ${variantClasses} ${className}`}
      style={{ width: resolvedSizePx, height: resolvedSizePx, ...style }}
      {...props}
    >
      <Icon name={icon} size={resolvedIconSize} />
    </button>
  );
}
