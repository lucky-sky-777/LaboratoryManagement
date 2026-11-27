import type React from "react";
import { Icon } from "./Icon";

export type IconButtonVariant = "standard" | "tonal" | "filled" | "outlined";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  variant?: IconButtonVariant;
  size?: number | string;
  iconSize?: number;
  title?: string;
  ariaLabel?: string;
}

export function IconButton({
  icon,
  variant = "standard",
  size = 40,
  iconSize = 20,
  title,
  ariaLabel,
  disabled,
  className = "",
  type = "button",
  style,
  ...props
}: IconButtonProps) {
  const baseClasses =
    "inline-flex items-center justify-center rounded-full transition-all duration-150 select-none cursor-pointer focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 shrink-0";

  let variantClasses = "";
  switch (variant) {
    case "standard":
      variantClasses = "text-[#414942] hover:bg-[#191c19]/8 active:bg-[#191c19]/12";
      break;
    case "tonal":
      variantClasses = "bg-[#d2f6dc] text-[#00210d] hover:bg-[#bfeecb]";
      break;
    case "filled":
      variantClasses = "bg-[#0f6d3d] text-white hover:bg-[#0c5931] shadow-xs";
      break;
    case "outlined":
      variantClasses =
        "border border-[#c1c9be] text-[#414942] hover:bg-[#191c19]/8 bg-white";
      break;
  }

  const dimensionPx = typeof size === "number" ? `${size}px` : size;

  return (
    <button
      type={type}
      disabled={disabled}
      title={title || ariaLabel}
      aria-label={ariaLabel || title}
      className={`${baseClasses} ${variantClasses} ${className}`}
      style={{ width: dimensionPx, height: dimensionPx, ...style }}
      {...props}
    >
      <Icon name={icon} size={iconSize} />
    </button>
  );
}
