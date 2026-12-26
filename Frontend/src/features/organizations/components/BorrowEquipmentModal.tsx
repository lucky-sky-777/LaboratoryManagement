import { useEffect, useState } from "react";
import { EquipmentBorrowApi } from "../api/EquipmentBorrowApi";
import { validCount, invalidateWorkflow } from "../utils/workflow";
import { getSystemSettings } from "../../settings/systemSettings";
import type { Availability, EquipmentResponse } from "../types/OrganizationType";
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
  const [quantity, setQuantity] = useState("1");
  const [startAt, setStartAt] = useState(() => {
    const { defaultStartOffsetMinutes } = getSystemSettings();
    return toLocalDateTimeInput(
      new Date(Date.now() + defaultStartOffsetMinutes * 60 * 1000)
    );
  });
  const [endAt, setEndAt] = useState(() => {
    const { defaultStartOffsetMinutes, defaultBorrowDurationHours } =
      getSystemSettings();
    return toLocalDateTimeInput(
      new Date(
        Date.now() +
          defaultStartOffsetMinutes * 60 * 1000 +
          defaultBorrowDurationHours * 60 * 60 * 1000
      )
    );
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: Availability }>();
  const equipmentId = equipment?.id;
  const key = [organizationId, equipmentId, startAt, endAt, attempt].join("/");
  const availability = result?.key === key ? result.data : undefined;
  const limit = availability?.available_in_window ?? 0;
  const start = Date.parse(startAt);
  const end = Date.parse(endAt);
  const validRange = end > start && Number.isFinite(start) && Number.isFinite(end);
  useEffect(() => {
    if (!isOpen || !equipmentId || !validRange) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await EquipmentBorrowApi.availability(organizationId, equipmentId,
          new Date(start).toISOString(), new Date(end).toISOString(), controller.signal);
        if (!controller.signal.aborted) setResult({ key, data: response.data ?? undefined });
      } catch {
        if (!controller.signal.aborted) setResult({ key });
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, equipmentId, validRange, organizationId, start, end, key]);

  if (!equipment) return null;

  const isIndividual = equipment.tracking_type === "INDIVIDUAL";
  const isBorrowable =
    equipment.laboratory_status === "ACTIVE" &&
    equipment.status === "AVAILABLE" &&
    availability?.can_request === true;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (loading) return;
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
    if ((!isIndividual && !validCount(quantity)) || qty <= 0) {
      setError("Số lượng mượn phải lớn hơn 0.");
      return;
    }
    if (qty > limit) {
      setError(
        `Số lượng mượn vượt quá số lượng khả dụng trong khung giờ (${limit}).`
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
        invalidateWorkflow(organizationId);
        await onCreated();
        onClose();
      } else {
        setError(res.message || "Gửi yêu cầu mượn thiết bị thất bại.");
      }
    } catch (err: unknown) {
      setAttempt(v => v + 1);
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
            disabled={loading || !isBorrowable}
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
        <div className="space-y-1.5 rounded-ui-control bg-canvas-subtle p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-ui-headline text-ink">{equipment.name}</span>
            <Badge tone="info">
              {isIndividual
                ? "Cá thể"
                : `Khả dụng: ${availability?.available_now ?? equipment.available_quantity}/${equipment.quantity}`}
            </Badge>
          </div>
          {equipment.category_name && (
            <div className="text-ui-subhead text-ink-2">
              Danh mục: {equipment.category_name}
            </div>
          )}
        </div>

        <div role="status" className="text-ui-callout text-ink-2">
          {!validRange ? "Hạn trả phải sau thời điểm bắt đầu." :
            result?.key !== key ? "Đang kiểm tra số lượng…" :
            !availability ? <>Không thể kiểm tra số lượng. Kiểm tra lại giờ bắt đầu và hạn trả.{" "}
              <Button type="button" variant="text" onClick={() => setAttempt(v => v + 1)}>Thử lại</Button></> :
            <>Hiện có {availability.available_now} · Trong khung giờ đã chọn còn {limit}
              {!availability.can_request && <p>Không thể đăng ký trong khung giờ này.</p>}</>}
        </div>
        <TextField
          label="Số lượng mượn"
          type="number"
          min={1}
          max={isIndividual ? 1 : Math.max(1, limit)}
          disabled={isIndividual || loading}
          value={isIndividual ? "1" : quantity}
          onChange={(e) => setQuantity(e.target.value)}
          supportingText={
            isIndividual
              ? "Thiết bị cá thể mượn theo từng chiếc (SL = 1)."
              : "Chỉ nhập số nguyên dương trong giới hạn của khung giờ."
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-ui-subhead text-ink">
              Thời điểm bắt đầu mượn{" "}
              <span className="text-danger-text" aria-hidden="true">
                *
              </span>
            </label>
            <input
              type="datetime-local"
              required
              disabled={loading}
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              className="lg-ui-input w-full cursor-pointer tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-ui-subhead text-ink">
              Hạn trả thiết bị{" "}
              <span className="text-danger-text" aria-hidden="true">
                *
              </span>
            </label>
            <input
              type="datetime-local"
              required
              disabled={loading}
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
              className="lg-ui-input w-full cursor-pointer tabular-nums"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-ui-control bg-danger/[0.12] px-3.5 py-2.5 text-ui-callout font-medium text-danger-text"
          >
            <Icon name="error" size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>
    </Modal>
  );
}
