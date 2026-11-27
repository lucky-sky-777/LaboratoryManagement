import { Modal } from "./Modal";
import { Button } from "./Button";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "primary";
  loading?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Xác nhận",
  cancelLabel = "Hủy",
  variant = "danger",
  loading = false,
}: ConfirmDialogProps) {
  const iconConfig = {
    danger: {
      icon: "alert_triangle",
      iconClass: "bg-danger-soft text-danger",
      btnVariant: "danger" as const,
    },
    warning: {
      icon: "alert_triangle",
      iconClass: "bg-warning-soft text-warning",
      btnVariant: "filled" as const,
    },
    primary: {
      icon: "info",
      iconClass: "bg-primary-soft text-primary",
      btnVariant: "filled" as const,
    },
  }[variant];

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title={title}
      headerIcon={iconConfig.icon}
      headerIconClassName={iconConfig.iconClass}
      size="sm"
      closeOnBackdrop={!loading}
      closeOnEscape={!loading}
      footer={
        <>
          <Button variant="outlined" size="sm" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={iconConfig.btnVariant}
            size="sm"
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-line">
        {description}
      </p>
    </Modal>
  );
}
