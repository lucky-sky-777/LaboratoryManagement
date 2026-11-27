import React, { useEffect, useId } from "react";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  headerIcon?: string;
  headerIconClassName?: string;
  size?: "sm" | "md" | "lg" | "xl";
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  bodyClassName?: string;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps["size"]>, string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-3xl",
};

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  headerIcon,
  headerIconClassName = "bg-primary-soft text-primary",
  size = "md",
  children,
  footer,
  closeOnBackdrop = true,
  closeOnEscape = true,
  bodyClassName = "p-5 sm:p-6",
}: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeOnEscape, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-ink/45 backdrop-blur-[2px] animate-backdrop-in overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`w-full ${SIZE_CLASSES[size]} rounded-2xl bg-surface border border-border shadow-[var(--shadow-modal)] overflow-hidden flex flex-col max-h-[90dvh] animate-modal-in`}
      >
        {/* Sticky Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4 sm:px-6 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {headerIcon && (
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${headerIconClassName}`}
              >
                <Icon name={headerIcon} size={20} />
              </div>
            )}
            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-base sm:text-lg font-bold text-ink leading-snug text-balance"
              >
                {title}
              </h2>
              {description && (
                <p className="text-xs text-ink-muted mt-0.5 leading-snug">
                  {description}
                </p>
              )}
            </div>
          </div>
          <IconButton
            icon="close"
            size="sm"
            onClick={onClose}
            ariaLabel="Đóng hộp thoại"
            className="mt-0.5"
          />
        </div>

        {/* Scrollable Body */}
        <div className={`flex-1 overflow-y-auto overscroll-contain ${bodyClassName}`}>
          {children}
        </div>

        {/* Optional Sticky Footer */}
        {footer && (
          <div className="border-t border-border bg-surface-subtle/60 px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
