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
  id?: string;
  name?: string;
  autoFocus?: boolean;
  autoComplete?: string;
}

/**
 * Accessible form input / textarea primitive with auto-linked labels and validation states.
 */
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
  id,
  name,
  autoFocus,
  autoComplete,
}: TextFieldProps) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const helperId = `${fieldId}-helper`;
  const effectiveLeadingIcon = leadingIcon || icon;
  const hasError = Boolean(error);
  const hasHelper = hasError || Boolean(supportingText);

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-xs font-semibold text-foreground mb-1.5"
        >
          {label} {required && <span className="text-destructive">*</span>}
        </label>
      )}

      <div
        className={`relative flex items-center rounded-xl border transition-all duration-150 ${
          disabled
            ? "border-border bg-muted text-subtle-foreground cursor-not-allowed"
            : hasError
            ? "border-destructive bg-card ring-2 ring-destructive/15"
            : "border-border-strong bg-card hover:border-slate-400 focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/20"
        }`}
      >
        {effectiveLeadingIcon && (
          <div className="pl-3.5 pr-1 flex items-center text-subtle-foreground pointer-events-none shrink-0">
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
            aria-invalid={hasError || undefined}
            aria-describedby={hasHelper ? helperId : undefined}
            className="w-full bg-transparent px-3.5 py-2.5 text-sm text-foreground placeholder:text-subtle-foreground focus:outline-none resize-none disabled:cursor-not-allowed"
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
            aria-invalid={hasError || undefined}
            aria-describedby={hasHelper ? helperId : undefined}
            className="w-full bg-transparent px-3.5 py-2.5 text-sm text-foreground placeholder:text-subtle-foreground focus:outline-none disabled:cursor-not-allowed"
          />
        )}

        {trailingElement && (
          <div className="pr-2 flex items-center shrink-0">
            {trailingElement}
          </div>
        )}
      </div>

      {hasError ? (
        <p id={helperId} className="mt-1.5 text-xs text-destructive flex items-center gap-1 font-medium">
          <Icon name="error" size={14} className="text-destructive" />
          <span>{error}</span>
        </p>
      ) : supportingText ? (
        <p id={helperId} className="mt-1.5 text-xs text-subtle-foreground">
          {supportingText}
        </p>
      ) : null}
    </div>
  );
}
