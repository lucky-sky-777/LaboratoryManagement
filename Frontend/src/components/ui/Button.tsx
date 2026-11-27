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
  // Base button styling: rounded-full, standard typography, state layers
  const baseClasses =
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-150 select-none cursor-pointer focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98]";

  let sizeClasses = "text-sm px-5 py-2.5 min-h-[40px]";
  if (size === "sm") {
    sizeClasses = "text-xs px-3.5 py-1.5 min-h-[32px]";
  } else if (size === "lg") {
    sizeClasses = "text-base px-6 py-3 min-h-[48px]";
  }

  let variantClasses = "";

  switch (variant) {
    case "filled":
      variantClasses =
        "bg-[#0f6d3d] text-white shadow-xs hover:bg-[#0c5931] hover:shadow-sm";
      break;
    case "tonal":
      variantClasses =
        "bg-[#d2f6dc] text-[#00210d] hover:bg-[#bfeecb]";
      break;
    case "outlined":
      variantClasses =
        "border border-[#717971] bg-white text-[#191c19] hover:bg-[#0f6d3d]/8";
      break;
    case "text":
      variantClasses =
        "text-[#0f6d3d] hover:bg-[#0f6d3d]/8";
      if (size === "md") sizeClasses = "text-sm px-3.5 py-2 min-h-[40px]";
      break;
    case "danger":
      variantClasses =
        "bg-[#ba1a1a] text-white shadow-xs hover:bg-[#931313] hover:shadow-sm";
      break;
    case "danger-text":
      variantClasses =
        "text-[#ba1a1a] hover:bg-[#ba1a1a]/8";
      if (size === "md") sizeClasses = "text-sm px-3.5 py-2 min-h-[40px]";
      break;
  }

  const renderIcon = (iconItem: React.ReactNode) => {
    if (!iconItem) return null;
    if (typeof iconItem === "string") {
      return <Icon name={iconItem} size={size === "sm" ? 16 : 18} />;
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
