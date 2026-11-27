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

/**
 * Interactive filter pill with aria-pressed state and keyboard focus ring.
 */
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
      aria-pressed={selected}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold select-none cursor-pointer transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap ${
        selected
          ? "bg-primary-soft text-on-primary-soft border border-primary/25 shadow-2xs"
          : "border border-border-strong bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
      } ${className}`}
      {...props}
    >
      {selected ? (
        <Icon name="check" size={15} className="text-primary" />
      ) : leadingColorDot ? (
        <span className={`h-3 w-3 rounded-full shrink-0 ${leadingColorDot}`} />
      ) : icon ? (
        <Icon name={icon} size={15} className="text-subtle-foreground" />
      ) : null}
      <span>{label}</span>
    </button>
  );
}
