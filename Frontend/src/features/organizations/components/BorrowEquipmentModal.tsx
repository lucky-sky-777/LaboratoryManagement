import { useState } from "react";
import { EquipmentBorrowApi } from "../api/EquipmentBorrowApi";
import type { EquipmentResponse } from "../types/OrganizationType";
import {
  Badge,
  Button,
  Icon,
  Modal,
  TextField,
} from "../../../components/ui";

interface BorrowEquipmentModalProps {
  isOpen: boolean;
  organizationId: number;
  equipment: EquipmentResponse | null;
  onClose: () => void;
  onCreated: () => Promise<void> | void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function BorrowEquipmentModal({
  isOpen,
  organizationId,
  equipment,
  onClose,
  onCreated,
  onShowToast,
}: BorrowEquipmentModalProps) {
  const now = new Date();
  const defaultStart = new Date(now.getTime() + 15 * 60 * 1000);
  const defaultEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const [quantity, setQuantity] = useState("1");
  const [startAt, setStartAt] = useState(() =>
    toLocalDateTimeInput(defaultStart)
  );
  const [endAt, setEndAt] = useState(() => toLocalDateTimeInput(defaultEnd));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!equipment) return null;

  const isIndividual = equipment.tracking_type === "INDIVIDUAL";
  const isBorrowable =
    equipment.laboratory_status === "ACTIVE" &&
    equipment.status === "AVAILABLE" &&
    equipment.available_quantity > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isBorrowable) {
      setError("Thiết bị hiện không ở trạng thái sẵn sàng để mượn.");
      return;
    }

    if (!startAt || !endAt) {
      setError("Vui lòng chọn thời gian bắt đầu và hạn trả.");
      return;
    }

    const startDate = new Date(startAt);
    const endDate = new Date(endAt);
    const startIso = startDate.toISOString();
    const endIso = endDate.toISOString();
    const nowMs = Date.now();

    if (startDate.getTime() < nowMs - 5 * 60 * 1000) {
      setError("Thời điểm bắt đầu mượn không được ở trong quá khứ.");
      return;
    }
    if (endDate.getTime() <= startDate.getTime()) {
      setError("Hạn trả phải sau thời điểm bắt đầu mượn.");
      return;
    }
    if (endDate.getTime() <= nowMs) {
      setError("Hạn trả phải ở trong tương lai.");
      return;
    }

    const qty = isIndividual ? 1 : Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError("Số lượng mượn phải lớn hơn 0.");
      return;
    }
    if (qty > equipment.available_quantity) {
      setError(
        `Số lượng mượn vượt quá số lượng khả dụng hiện tại (${equipment.available_quantity}).`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await EquipmentBorrowApi.create(
        organizationId,
        equipment.id,
        {
          quantity: qty,
          start_at: startIso,
          end_at: endIso,
        }
      );
      if (res.success) {
        onShowToast(
          `Đã gửi yêu cầu mượn thiết bị "${equipment.name}" thành công!`
        );
        await onCreated();
        onClose();
      } else {
        setError(res.message || "Gửi yêu cầu mượn thiết bị thất bại.");
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Gửi yêu cầu mượn thiết bị thất bại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title="Đăng ký mượn thiết bị"
      subtitle={equipment.laboratory_name}
      icon="swap_horiz"
      iconTone="brand"
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button
            variant="filled"
            type="submit"
            form="borrow-equipment-form"
            icon="send"
            loading={loading}
            disabled={!isBorrowable}
          >
            Gửi yêu cầu mượn thiết bị
          </Button>
        </>
      }
    >
      <form
        id="borrow-equipment-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[var(--color-ink)]">
              {equipment.name}
            </span>
            <Badge tone="info">
              {isIndividual ? "Cá thể" : `Khả dụng: ${equipment.available_quantity}/${equipment.quantity}`}
            </Badge>
          </div>
          {equipment.category_name && (
            <div className="text-xs text-[var(--color-ink-muted)]">
              Danh mục: {equipment.category_name}
            </div>
          )}
        </div>

        <TextField
          label="Số lượng mượn"
          type="number"
          min={1}
          max={isIndividual ? 1 : Math.max(1, equipment.available_quantity)}
          disabled={isIndividual || !isBorrowable || loading}
          value={isIndividual ? "1" : quantity}
          onChange={(e) => setQuantity(e.target.value)}
          supportingText={
            isIndividual
              ? "Thiết bị cá thể mượn theo từng chiếc (SL = 1)."
              : `Tổng số đang có trong phòng: ${equipment.quantity} (hiện khả dụng: ${equipment.available_quantity}).`
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--color-ink)] mb-1.5">
              Thời điểm bắt đầu mượn <span className="text-[var(--color-danger-ink)]">*</span>
            </label>
            <input
              type="datetime-local"
              required
              disabled={loading}
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              className="w-full h-10 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs sm:text-sm text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--color-ink)] mb-1.5">
              Hạn trả thiết bị <span className="text-[var(--color-danger-ink)]">*</span>
            </label>
            <input
              type="datetime-local"
              required
              disabled={loading}
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
              className="w-full h-10 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs sm:text-sm text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-danger-ink)]"
          >
            <Icon name="error" size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>
    </Modal>
  );
}
