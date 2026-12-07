import { useEffect, useState } from "react";
import type {
  EquipmentResponse,
  EquipmentStatus,
} from "../types/OrganizationType";
import {
  buildEquipmentQrUrl,
  generateQrDataUrl,
} from "../utils/qrCodeUtils";
import {
  Badge,
  Button,
  Icon,
  Modal,
  Spinner,
  type BadgeTone,
} from "../../../components/ui";

interface EquipmentDetailModalProps {
  isOpen: boolean;
  equipment: EquipmentResponse | null;
  onClose: () => void;
  onBorrow?: (eq: EquipmentResponse) => void;
  onOpenQr?: (eq: EquipmentResponse) => void;
  onEdit?: (eq: EquipmentResponse) => void;
  onViewHistory?: (eq: EquipmentResponse) => void;
  onDelete?: (eq: EquipmentResponse) => void;
}

function getStatusBadge(status: EquipmentStatus): {
  label: string;
  tone: BadgeTone;
  icon: string;
} {
  switch (status) {
    case "AVAILABLE":
      return { label: "Sẵn sàng", tone: "success", icon: "check_circle" };
    case "BORROWED":
      return { label: "Đang mượn", tone: "warning", icon: "swap_horiz" };
    case "MAINTENANCE":
      return { label: "Bảo trì", tone: "info", icon: "sliders" };
    case "BROKEN":
      return { label: "Hư hỏng", tone: "danger", icon: "error" };
  }
}

export function EquipmentDetailModal({
  isOpen,
  equipment,
  onClose,
  onBorrow,
  onOpenQr,
  onEdit,
  onViewHistory,
  onDelete,
}: EquipmentDetailModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    if (!isOpen || !equipment?.qr_code) return;
    let active = true;
    generateQrDataUrl(buildEquipmentQrUrl(equipment.qr_code), 180)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [isOpen, equipment?.qr_code]);

  if (!equipment) return null;

  const statusMeta = getStatusBadge(equipment.status);
  const canBorrow =
    equipment.laboratory_status === "ACTIVE" &&
    equipment.status === "AVAILABLE" &&
    equipment.available_quantity > 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={equipment.name}
      subtitle={`${equipment.laboratory_name}${
        equipment.category_name ? ` · ${equipment.category_name}` : ""
      }`}
      icon="devices"
      iconTone="brand"
      maxWidthClass="max-w-lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {equipment.can_manage && onDelete && (
              <Button
                variant="danger-text"
                size="sm"
                icon="delete"
                onClick={() => {
                  onClose();
                  onDelete(equipment);
                }}
              >
                Xóa
              </Button>
            )}
            {equipment.can_manage && onViewHistory && (
              <Button
                variant="text"
                size="sm"
                icon="history"
                onClick={() => {
                  onClose();
                  onViewHistory(equipment);
                }}
              >
                Lịch sử
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {equipment.can_manage && onEdit && (
              <Button
                variant="outlined"
                size="sm"
                icon="edit"
                onClick={() => {
                  onClose();
                  onEdit(equipment);
                }}
              >
                Chỉnh sửa
              </Button>
            )}
            {onBorrow && (
              <Button
                variant="filled"
                size="sm"
                icon="swap_horiz"
                disabled={!canBorrow}
                onClick={() => {
                  onClose();
                  onBorrow(equipment);
                }}
              >
                Mượn thiết bị
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={statusMeta.tone} icon={statusMeta.icon}>
            {statusMeta.label}
          </Badge>
          <Badge tone="neutral">
            {equipment.tracking_type === "INDIVIDUAL"
              ? "Theo dõi: Cá thể"
              : "Theo dõi: Theo số lượng"}
          </Badge>
          {equipment.category_name && (
            <Badge tone="info">{equipment.category_name}</Badge>
          )}
          {equipment.laboratory_status === "INACTIVE" && (
            <Badge tone="neutral">Phòng tạm ngưng</Badge>
          )}
        </div>

        <div
          className={`grid gap-2.5 ${
            equipment.tracking_type === "QUANTITY"
              ? "grid-cols-2 sm:grid-cols-5"
              : "grid-cols-3"
          }`}
        >
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 text-center">
            <div className="text-[11px] text-[var(--color-ink-muted)]">
              Tổng số
            </div>
            <div className="mt-0.5 text-lg font-bold tabular-nums text-[var(--color-ink)]">
              {equipment.quantity}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 text-center">
            <div className="text-[11px] text-[var(--color-ink-muted)]">
              Sẵn sàng
            </div>
            <div className="mt-0.5 text-lg font-bold tabular-nums text-[var(--color-brand)]">
              {equipment.available_quantity}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 text-center">
            <div className="text-[11px] text-[var(--color-ink-muted)]">
              Đang mượn
            </div>
            <div className="mt-0.5 text-lg font-bold tabular-nums text-[var(--color-warning-ink)]">
              {equipment.borrowed_quantity}
            </div>
          </div>
          {equipment.tracking_type === "QUANTITY" && (
            <>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 text-center">
                <div className="text-[11px] text-[var(--color-ink-muted)]">
                  Bảo trì
                </div>
                <div className="mt-0.5 text-lg font-bold tabular-nums text-[var(--color-info-ink)]">
                  {equipment.maintenance_quantity ?? 0}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 text-center">
                <div className="text-[11px] text-[var(--color-ink-muted)]">
                  Hư hỏng
                </div>
                <div className="mt-0.5 text-lg font-bold tabular-nums text-[var(--color-danger-ink)]">
                  {equipment.broken_quantity ?? 0}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3.5 space-y-1">
          <div className="text-xs font-semibold text-[var(--color-ink)]">
            Mô tả & thông số
          </div>
          <p className="text-xs text-[var(--color-ink-secondary)] leading-relaxed whitespace-pre-wrap">
            {equipment.description || "Chưa có mô tả chi tiết cho thiết bị này."}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3.5">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-white p-1.5">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR ${equipment.qr_code}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <Spinner size="sm" className="text-[var(--color-brand)]" />
            )}
          </div>
          <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
            <div className="text-xs font-semibold text-[var(--color-ink)] flex items-center justify-center sm:justify-start gap-1.5">
              <Icon
                name="qr_code"
                size={15}
                className="text-[var(--color-brand)]"
              />
              <span>Mã QR định danh thiết bị</span>
            </div>
            <div className="break-all font-mono text-[11px] text-[var(--color-ink-secondary)]">
              {equipment.qr_code}
            </div>
            {onOpenQr && (
              <Button
                variant="outlined"
                size="sm"
                icon="qr_code"
                onClick={() => {
                  onClose();
                  onOpenQr(equipment);
                }}
              >
                Mở / In tem QR
              </Button>
            )}
          </div>
        </div>

        <div className="text-[11px] text-[var(--color-ink-muted)] flex items-center justify-between">
          <span>Phòng: {equipment.laboratory_name}</span>
          <span>
            Ngày tạo:{" "}
            {new Date(equipment.created_at).toLocaleDateString("vi-VN")}
          </span>
        </div>
      </div>
    </Modal>
  );
}
