import { useState, type ReactNode } from "react";
import { Button, Modal, TextField } from "../../../components/ui";

export interface RejectReasonModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: ReactNode;
  placeholder?: string;
  label?: string;
  loading?: boolean;
  disabled?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void | Promise<void>;
}

interface RejectReasonModalBodyProps {
  title: string;
  subtitle?: ReactNode;
  placeholder: string;
  label: string;
  loading: boolean;
  disabled: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void | Promise<void>;
}

function RejectReasonModalBody({
  title,
  subtitle,
  placeholder,
  label,
  loading,
  disabled,
  onClose,
  onConfirm,
}: RejectReasonModalBodyProps) {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();

  const handleClose = () => {
    if (loading) return;
    onClose();
  };

  const handleConfirm = () => {
    if (!trimmed || loading || disabled) return;
    void onConfirm(trimmed);
  };

  return (
    <Modal
      isOpen
      onClose={handleClose}
      title={title}
      subtitle={subtitle}
      icon="error"
      iconTone="danger"
      maxWidthClass="max-w-md"
      footer={
        <>
          <Button variant="text" disabled={loading} onClick={handleClose}>
            Hủy
          </Button>
          <Button
            variant="danger"
            disabled={!trimmed || disabled || loading}
            loading={loading}
            onClick={handleConfirm}
          >
            Xác nhận từ chối
          </Button>
        </>
      }
    >
      <TextField
        label={label}
        multiline
        rows={3}
        autoFocus
        disabled={loading}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={placeholder}
        leadingIcon="notes"
      />
    </Modal>
  );
}

export function RejectReasonModal({
  isOpen,
  title,
  subtitle,
  placeholder = "Nhập lý do từ chối…",
  label = "Lý do từ chối (bắt buộc)",
  loading = false,
  disabled = false,
  onClose,
  onConfirm,
}: RejectReasonModalProps) {
  if (!isOpen) return null;

  return (
    <RejectReasonModalBody
      title={title}
      subtitle={subtitle}
      placeholder={placeholder}
      label={label}
      loading={loading}
      disabled={disabled}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
