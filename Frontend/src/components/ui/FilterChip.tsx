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
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 min-h-[32px] text-xs font-medium tabular-nums select-none cursor-pointer transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 focus-visible:ring-offset-1 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none ${
        selected
          ? "border border-[var(--color-brand)]/35 bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
          : "border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:border-[var(--color-border-strong)]"
      } ${className}`}
      {...props}
    >
      {leadingColorDot ? (
        <span
          className={`h-2.5 w-2.5 rounded-full shrink-0 ${leadingColorDot}`}
        />
      ) : selected ? (
        <Icon name="check" size={14} className="text-[var(--color-brand)]" />
      ) : icon ? (
        <Icon name={icon} size={14} className="text-[var(--color-ink-muted)]" />
      ) : null}
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}
