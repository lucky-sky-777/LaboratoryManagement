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
      aria-pressed={selected}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums select-none cursor-pointer transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-1 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none ${
        selected
          ? "bg-primary-soft text-primary-ink border border-primary/25 shadow-2xs"
          : "border border-border-strong bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink"
      } ${className}`}
      {...props}
    >
      {selected ? (
        <Icon name="check" size={14} className="text-primary" />
      ) : leadingColorDot ? (
        <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${leadingColorDot}`} />
      ) : icon ? (
        <Icon name={icon} size={14} className="text-ink-muted" />
      ) : null}
      <span>{label}</span>
    </button>
  );
}
