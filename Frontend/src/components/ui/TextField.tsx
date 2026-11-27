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
  onChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onInput?: (e: React.FormEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  maxLength?: number;
  className?: string;
  inputClassName?: string;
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
  className = "",
  inputClassName = "",
  id,
  name,
  autoFocus,
  autoComplete,
  spellCheck,
  inputMode,
}: TextFieldProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const feedbackId = `${fieldId}-feedback`;
  const effectiveLeadingIcon = leadingIcon || icon;
  const hasError = Boolean(error);

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-xs font-semibold text-ink mb-1.5"
        >
          {label}
          {required && (
            <span className="text-danger ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div
        className={`relative flex ${multiline ? "items-start" : "items-center"} rounded-xl border transition-[border-color,box-shadow,background-color] duration-150 ease-[var(--ease-out)] ${
          disabled
            ? "border-border bg-surface-subtle text-ink-muted cursor-not-allowed"
            : hasError
            ? "border-danger bg-surface ring-2 ring-danger/15"
            : "border-border-strong bg-surface hover:border-ink-muted focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
        }`}
      >
        {effectiveLeadingIcon && (
          <div
            className={`pl-3 pr-0.5 flex items-center text-ink-muted pointer-events-none shrink-0 ${
              multiline ? "pt-2.5" : ""
            }`}
          >
            <Icon name={effectiveLeadingIcon} size={18} />
          </div>
        )}

        {multiline ? (
          <textarea
            id={fieldId}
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
            spellCheck={spellCheck}
            aria-invalid={hasError || undefined}
            aria-describedby={hasError || supportingText ? feedbackId : undefined}
            className={`w-full bg-transparent px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/80 focus:outline-none resize-y min-h-[84px] disabled:cursor-not-allowed ${inputClassName}`}
          />
        ) : (
          <input
            id={fieldId}
            name={name}
            type={type}
            value={value}
            onChange={onChange}
            onInput={onInput}
            placeholder={placeholder}
            disabled={disabled}
            required={required}
            maxLength={maxLength}
            autoFocus={autoFocus}
            autoComplete={autoComplete}
            spellCheck={spellCheck}
            inputMode={inputMode}
            aria-invalid={hasError || undefined}
            aria-describedby={hasError || supportingText ? feedbackId : undefined}
            className={`w-full bg-transparent px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/80 focus:outline-none disabled:cursor-not-allowed ${inputClassName}`}
          />
        )}

        {trailingElement && (
          <div className={`pr-1.5 flex items-center shrink-0 ${multiline ? "pt-1.5" : ""}`}>
            {trailingElement}
          </div>
        )}
      </div>

      {hasError ? (
        <p
          id={feedbackId}
          role="alert"
          className="mt-1.5 text-xs text-danger flex items-center gap-1 font-medium"
        >
          <Icon name="error" size={14} className="text-danger shrink-0" />
          <span>{error}</span>
        </p>
      ) : supportingText ? (
        <p id={feedbackId} className="mt-1.5 text-[11px] text-ink-muted leading-snug">
          {supportingText}
        </p>
      ) : null}
    </div>
  );
}
