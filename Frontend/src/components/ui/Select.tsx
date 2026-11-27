import React, { useId } from "react";
import { Icon } from "./Icon";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  label?: string;
  inlineLabel?: string;
  leadingIcon?: string;
  options?: SelectOption[];
  size?: "sm" | "md";
  wrapperClassName?: string;
}

export function Select({
  label,
  inlineLabel,
  leadingIcon,
  options,
  size = "md",
  className = "",
  wrapperClassName = "",
  id,
  children,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const heightClass = size === "sm" ? "h-8 text-xs" : "h-9.5 text-sm";

  return (
    <div className={wrapperClassName}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-semibold text-[var(--color-ink)] mb-1.5"
        >
          {label}
        </label>
      )}
      <div
        className={`relative inline-flex w-full items-center rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface)] transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)] hover:border-[var(--color-ink-muted)] focus-within:border-[var(--color-brand)] focus-within:ring-2 focus-within:ring-[var(--color-brand)]/20 ${heightClass}`}
      >
        {leadingIcon && (
          <Icon
            name={leadingIcon}
            size={15}
            className="ml-2.5 text-[var(--color-ink-muted)] pointer-events-none shrink-0"
          />
        )}
        {inlineLabel && (
          <span className="pl-2.5 text-xs font-medium text-[var(--color-ink-muted)] whitespace-nowrap pointer-events-none select-none">
            {inlineLabel}
          </span>
        )}
        <select
          id={selectId}
          className={`w-full h-full appearance-none bg-transparent ${
            inlineLabel || leadingIcon ? "pl-2" : "pl-3"
          } pr-8 font-medium text-[var(--color-ink)] focus:outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
            size === "sm" ? "text-xs" : "text-sm"
          } ${className}`}
          {...props}
        >
          {options
            ? options.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  disabled={opt.disabled}
                >
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <Icon
          name="expand_more"
          size={15}
          className="pointer-events-none absolute right-2.5 text-[var(--color-ink-muted)]"
        />
      </div>
    </div>
  );
}
