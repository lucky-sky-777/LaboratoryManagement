import React, { useEffect, useId } from "react";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  icon?: string;
  iconTone?: "brand" | "info" | "warning" | "danger" | "neutral";
  maxWidthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  titleId?: string;
}

const ICON_TONES: Record<NonNullable<ModalProps["iconTone"]>, string> = {
  brand: "bg-[var(--color-brand-soft)] text-[var(--color-brand)]",
  info: "bg-[var(--color-info-bg)] text-[var(--color-info-ink)]",
  warning: "bg-[var(--color-warning-bg)] text-[var(--color-warning-ink)]",
  danger: "bg-[var(--color-danger-bg)] text-[var(--color-danger-ink)]",
  neutral: "bg-[var(--color-surface-subtle)] text-[var(--color-ink-secondary)]",
};

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  iconTone = "brand",
  maxWidthClass = "max-w-lg",
  children,
  footer,
  titleId,
}: ModalProps) {
  const generatedTitleId = useId();
  const resolvedTitleId = titleId || generatedTitleId;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111814]/45 backdrop-blur-[2px] overscroll-contain"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={resolvedTitleId}
    >
      <div
        className={`modal-panel w-full ${maxWidthClass} flex flex-col max-h-[90dvh] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl overflow-hidden`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ICON_TONES[iconTone]}`}
              >
                <Icon name={icon} size={19} />
              </div>
            )}
            <div className="min-w-0">
              <h2
                id={resolvedTitleId}
                className="text-base font-semibold text-[var(--color-ink)] leading-snug"
              >
                {title}
              </h2>
              {subtitle && (
                <div className="mt-0.5 text-xs text-[var(--color-ink-muted)] truncate">
                  {subtitle}
                </div>
              )}
            </div>
          </div>

          <IconButton
            icon="close"
            size="sm"
            onClick={onClose}
            ariaLabel="Đóng hộp thoại"
          />
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5">
          {children}
        </div>

        {/* Optional Footer */}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-5 py-3.5 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
