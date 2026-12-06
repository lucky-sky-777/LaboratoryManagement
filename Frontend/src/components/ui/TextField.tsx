import React, { useId } from "react";
import { Icon } from "./Icon";

export interface TextFieldProps {
  label?: string;
  error?: string;
  supportingText?: string;
  leadingIcon?: string;
  icon?: string;
  trailingElement?: React.ReactNode;
  multiline?: boolean;
  rows?: number;
  value?: string | number;
  onChange?: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => void;
  onInput?: (
    e: React.FormEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => void;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  className?: string;
  id?: string;
  name?: string;
  autoFocus?: boolean;
  autoComplete?: string;
  spellCheck?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
}

export function TextField({
  label,
  error,
  supportingText,
  leadingIcon,
  icon,
  trailingElement,
  multiline = false,
  rows = 3,
  value,
  onChange,
  onInput,
  type = "text",
  placeholder,
  disabled = false,
  required = false,
  maxLength,
  min,
  max,
  className = "",
  id,
  name,
  autoFocus,
  autoComplete,
  spellCheck,
  inputMode,
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const supportId = `${inputId}-support`;
  const effectiveLeadingIcon = leadingIcon || icon;
  const hasError = Boolean(error);

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-[var(--color-ink)] mb-1.5"
        >
          {label}{" "}
          {required && !label.includes("*") && (
            <span className="text-[var(--color-danger-ink)]" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div
        className={`relative flex items-center rounded-lg border transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-out)] ${
          disabled
            ? "border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-[var(--color-ink-muted)] cursor-not-allowed"
            : hasError
            ? "border-[var(--color-danger)] bg-[var(--color-surface)] ring-2 ring-[var(--color-danger)]/15"
            : "border-[var(--color-border-strong)] bg-[var(--color-surface)] hover:border-[var(--color-ink-muted)] focus-within:border-[var(--color-brand)] focus-within:ring-2 focus-within:ring-[var(--color-brand)]/20"
        }`}
      >
        {effectiveLeadingIcon && (
          <div
            className={`flex items-center pl-3 text-[var(--color-ink-muted)] pointer-events-none shrink-0 ${
              multiline ? "self-start pt-2.5" : ""
            }`}
          >
            <Icon name={effectiveLeadingIcon} size={17} />
          </div>
        )}

        {multiline ? (
          <textarea
            id={inputId}
            name={name}
            rows={rows}
            value={value}
            onChange={onChange}
            onInput={onInput}
            placeholder={placeholder}
            disabled={disabled}
            required={required}
            maxLength={maxLength}
            autoFocus={autoFocus}
            aria-invalid={hasError}
            aria-describedby={
              hasError ? errorId : supportingText ? supportId : undefined
            }
            className={`w-full bg-transparent ${
              effectiveLeadingIcon ? "pl-2.5" : "pl-3"
            } pr-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:outline-none resize-y min-h-[76px] disabled:cursor-not-allowed`}
          />
        ) : (
          <input
            id={inputId}
            name={name}
            type={type}
            value={value}
            onChange={onChange}
            onInput={onInput}
            placeholder={placeholder}
            disabled={disabled}
            required={required}
            maxLength={maxLength}
            min={min}
            max={max}
            autoFocus={autoFocus}
            autoComplete={autoComplete}
            spellCheck={spellCheck}
            inputMode={inputMode}
            aria-invalid={hasError}
            aria-describedby={
              hasError ? errorId : supportingText ? supportId : undefined
            }
            className={`w-full h-10 bg-transparent ${
              effectiveLeadingIcon ? "pl-2.5" : "pl-3"
            } ${
              trailingElement ? "pr-1" : "pr-3"
            } text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:outline-none disabled:cursor-not-allowed`}
          />
        )}

        {trailingElement && (
          <div className="pr-1.5 flex items-center shrink-0">
            {trailingElement}
          </div>
        )}
      </div>

      {hasError ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 text-xs text-[var(--color-danger-ink)] flex items-center gap-1.5 font-medium"
        >
          <Icon
            name="error"
            size={14}
            className="text-[var(--color-danger-ink)] shrink-0"
          />
          <span>{error}</span>
        </p>
      ) : supportingText ? (
        <p
          id={supportId}
          className="mt-1.5 text-[11px] text-[var(--color-ink-muted)]"
        >
          {supportingText}
        </p>
      ) : null}
    </div>
  );
}
