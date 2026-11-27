import type React from "react";
import { Icon } from "./Icon";

export interface FilterChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  selected?: boolean;
  icon?: string;
  leadingColorDot?: string;
  onClick?: () => void;
}

export function FilterChip({
  label,
  selected = false,
  icon,
  leadingColorDot,
  onClick,
  className = "",
  disabled,
  ...props
}: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold select-none cursor-pointer transition-all duration-150 active:scale-95 disabled:opacity-50 disabled:pointer-events-none ${
        selected
          ? "bg-[#d2f6dc] text-[#00210d] shadow-xs"
          : "border border-[#717971] bg-white text-[#414942] hover:bg-[#ecefe9]"
      } ${className}`}
      {...props}
    >
      {selected ? (
        <Icon name="check" size={16} className="text-[#00210d]" />
      ) : leadingColorDot ? (
        <span className={`h-3 w-3 rounded-full shrink-0 ${leadingColorDot}`} />
      ) : icon ? (
        <Icon name={icon} size={16} className="text-[#717971]" />
      ) : null}
      <span>{label}</span>
    </button>
  );
}
