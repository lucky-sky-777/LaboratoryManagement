import React from "react";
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
  const effectiveLeadingIcon = leadingIcon || icon;
  const hasError = Boolean(error);

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-[#191c19] mb-1.5"
        >
          {label} {required && <span className="text-[#ba1a1a]">*</span>}
        </label>
      )}

      <div
        className={`relative flex items-center rounded-2xl bg-white border transition-all duration-150 ${
          disabled
            ? "border-[#c1c9be] bg-[#f0f4ef] text-[#717971] cursor-not-allowed"
            : hasError
            ? "border-[#ba1a1a] ring-2 ring-[#ba1a1a]/15"
            : "border-[#717971] hover:border-[#0f6d3d] hover:ring-1 hover:ring-[#0f6d3d]/25 focus-within:border-[#0f6d3d] focus-within:ring-2 focus-within:ring-[#0f6d3d]/20"
        }`}
      >
        {effectiveLeadingIcon && (
          <div className="pl-3.5 pr-1 flex items-center text-[#717971] pointer-events-none shrink-0">
            <Icon name={effectiveLeadingIcon} size={20} />
          </div>
        )}

        {multiline ? (
          <textarea
            id={id}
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
            className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[#191c19] placeholder:text-[#717971] focus:outline-none resize-none disabled:cursor-not-allowed"
          />
        ) : (
          <input
            id={id}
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
            className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[#191c19] placeholder:text-[#717971] focus:outline-none disabled:cursor-not-allowed"
          />
        )}

        {trailingElement && (
          <div className="pr-2 flex items-center shrink-0">
            {trailingElement}
          </div>
        )}
      </div>

      {hasError ? (
        <p className="mt-1 text-xs text-[#ba1a1a] flex items-center gap-1 font-medium">
          <Icon name="error" size={14} className="text-[#ba1a1a]" />
          <span>{error}</span>
        </p>
      ) : supportingText ? (
        <p className="mt-1 text-[11px] text-[#717971]">{supportingText}</p>
      ) : null}
    </div>
  );
}
