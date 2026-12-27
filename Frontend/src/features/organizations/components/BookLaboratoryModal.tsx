import { conflicts, invalidateWorkflow, useWorkflowTime } from "../utils/workflow";
import { useEffect, useMemo, useState } from "react";
import { isAbortError } from "@/lib/queryCache";
import { LaboratoryBookingApi } from "../api/LaboratoryBookingApi";
import { getSystemSettings } from "../../settings/systemSettings";
import { formatDateTimeSetting } from "../../../utils/dateFormat";
import {
  getBookingStatusMeta,
  type LaboratoryBookingResponse,
  type LaboratoryResponse,
} from "../types/OrganizationType";
import {
  Badge,
  Button,
  Icon,
  Modal,
  Select,
  Spinner,
} from "../../../components/ui";

interface BookLaboratoryModalProps {
  isOpen: boolean;
  organizationId: number;
  laboratory?: LaboratoryResponse | null;
  labs?: LaboratoryResponse[];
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

export function BookLaboratoryModal({
  isOpen,
  organizationId,
  laboratory,
  labs = [],
  onClose,
  onCreated,
  onShowToast,
}: BookLaboratoryModalProps) {
  const activeLabs = useMemo(
    () => labs.filter((l) => l.status === "ACTIVE"),
    [labs]
  );

  const [selectedLabId, setSelectedLabId] = useState<string>(() => {
    if (laboratory) return String(laboratory.id);
    return activeLabs[0] ? String(activeLabs[0].id) : "";
  });

  const targetLab = useMemo(() => {
    if (laboratory) return laboratory;
    const idNum = Number(selectedLabId);
    return labs.find((l) => l.id === idNum) ?? null;
  }, [laboratory, labs, selectedLabId]);

  const [startAt, setStartAt] = useState(() => {
    const { defaultStartOffsetMinutes } = getSystemSettings();
    const d = new Date(Date.now() + defaultStartOffsetMinutes * 60 * 1000);
    return toLocalDateTimeInput(d);
  });
  const [endAt, setEndAt] = useState(() => {
    const { defaultStartOffsetMinutes, defaultBookingDurationHours } =
      getSystemSettings();
    const d = new Date(
      Date.now() +
        defaultStartOffsetMinutes * 60 * 1000 +
        defaultBookingDurationHours * 60 * 60 * 1000
    );
    return toLocalDateTimeInput(d);
  });
  const [loadedLab, setLoadedLab] = useState<number>();
  const [scheduleError, setScheduleError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [schedule, setSchedule] = useState<LaboratoryBookingResponse[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const targetLabId = targetLab?.id ?? null;

  useEffect(() => {
    if (!isOpen || !targetLabId) return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      setLoadingSchedule(true);
      setScheduleError(false);
      setSchedule([]);
      LaboratoryBookingApi.getLaboratorySchedule(
        organizationId,
        targetLabId,
        { page: 0, size: 100 },
        controller.signal
      )
        .then((res) => {
          if (controller.signal.aborted) return;
          if (res.success && res.data) {
            setSchedule(res.data.content);
            setLoadedLab(targetLabId);
          } else {
            setScheduleError(true);
          }
        })
        .catch((err: unknown) => {
          if (isAbortError(err) || controller.signal.aborted) return;
          setScheduleError(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoadingSchedule(false);
        });
    });

    return () => {
      controller.abort();
    };
  }, [isOpen, organizationId, targetLabId, retry]);

  const isLabActive = targetLab?.status === "ACTIVE";

  const ready = !loadingSchedule && !scheduleError && loadedLab === targetLabId;
  const now = useWorkflowTime(schedule, () => setRetry(v => v + 1));
  const overlap = ready && conflicts(schedule, Date.parse(startAt), Date.parse(endAt), now);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!targetLab) {
      setError("Vui lòng chọn phòng thí nghiệm.");
      return;
    }
    if (!isLabActive) {
      setError("Phòng thí nghiệm đang tạm ngưng, không thể đăng ký sử dụng.");
      return;
    }
    if (!startAt || !endAt) {
      setError("Vui lòng chọn thời điểm bắt đầu và kết thúc.");
      return;
    }

    const startDate = new Date(startAt);
    const endDate = new Date(endAt);
    const nowMs = Date.now();

    if (startDate.getTime() < nowMs - 5 * 60 * 1000) {
      setError("Thời điểm bắt đầu không được ở trong quá khứ.");
      return;
    }
    if (endDate.getTime() <= startDate.getTime()) {
      setError("Thời điểm kết thúc phải sau thời điểm bắt đầu.");
      return;
    }
    if (endDate.getTime() <= nowMs) {
      setError("Thời điểm kết thúc phải ở trong tương lai.");
      return;
    }

    if (loading || !ready) return;
    if (conflicts(schedule, startDate.getTime(), endDate.getTime(), nowMs)) {
      setError("Khung giờ trùng lịch hoặc phòng chưa được trả.");
      return;
    }
    setLoading(true);
    try {
      const res = await LaboratoryBookingApi.create(
        organizationId,
        targetLab.id,
        {
          start_at: startDate.toISOString(),
          end_at: endDate.toISOString(),
        }
      );
      if (res.success) {
        onShowToast(
          `Đã gửi yêu cầu đăng ký mượn phòng "${targetLab.name}" thành công!`
        );
        invalidateWorkflow(organizationId);
        await onCreated();
        onClose();
      } else {
        setError(res.message || "Gửi yêu cầu đăng ký phòng thất bại.");
      }
    } catch (err: unknown) {
      setRetry(v => v + 1);
      setError(
        err instanceof Error
          ? err.message
          : "Gửi yêu cầu đăng ký phòng thất bại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title="Đăng ký mượn phòng"
      subtitle={targetLab?.location || targetLab?.name}
      icon="calendar_today"
      iconTone="brand"
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button
            variant="filled"
            type="submit"
            form="book-laboratory-form"
            icon="send"
            loading={loading}
            disabled={loading || !targetLab || !isLabActive || !ready || overlap}
          >
            Gửi yêu cầu mượn phòng
          </Button>
        </>
      }
    >
      <form
        id="book-laboratory-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        {!laboratory ? (
          <Select
            label="Phòng thí nghiệm"
            disabled={loading || activeLabs.length === 0}
            value={selectedLabId}
            onChange={(e) => {
              setSelectedLabId(e.target.value);
              if (error) setError(null);
            }}
            options={
              activeLabs.length > 0
                ? activeLabs.map((l) => ({
                    value: String(l.id),
                    label: l.location ? `${l.name} (${l.location})` : l.name,
                  }))
                : [{ value: "", label: "Không có phòng đang hoạt động" }]
            }
          />
        ) : (
          <div className="space-y-1 rounded-ui-control bg-canvas-subtle p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-ui-headline text-ink">
                {laboratory.name}
              </span>
              <Badge
                tone={laboratory.status === "ACTIVE" ? "success" : "neutral"}
                dot={laboratory.status === "ACTIVE"}
              >
                {laboratory.status === "ACTIVE" ? "Đang hoạt động" : "Tạm ngưng"}
              </Badge>
            </div>
            {laboratory.location && (
              <div className="flex items-center gap-1 text-ui-subhead text-ink-2">
                <Icon name="pin" size={13} className="text-ink-3" />
                <span>{laboratory.location}</span>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-ui-subhead text-ink">
              Bắt đầu sử dụng{" "}
              <span className="text-danger-text" aria-hidden="true">
                *
              </span>
            </label>
            <input
              type="datetime-local"
              required
              disabled={loading || !isLabActive}
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              className="lg-ui-input w-full cursor-pointer tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-ui-subhead text-ink">
              Kết thúc / Trả phòng{" "}
              <span className="text-danger-text" aria-hidden="true">
                *
              </span>
            </label>
            <input
              type="datetime-local"
              required
              disabled={loading || !isLabActive}
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
              className="lg-ui-input w-full cursor-pointer tabular-nums"
            />
          </div>
        </div>

        {/* Upcoming schedule preview for selected lab */}
        {targetLab && (
          <div className="space-y-2 rounded-ui-control bg-canvas-subtle p-3">
            <div className="flex items-center justify-between text-ui-subhead text-ink-2">
              <span>Lịch đã đăng ký / đang sử dụng</span>
              {loadingSchedule && (
                <Spinner size="sm" className="text-accent-strong" />
              )}
            </div>
            {overlap && <p role="alert" className="text-ui-callout text-danger-text">Khung giờ trùng lịch hoặc phòng chưa được trả.</p>}
            {scheduleError ? <div role="alert">Không tải được lịch phòng.{" "}
              <Button type="button" variant="text" onClick={() => setRetry(v => v + 1)}>Thử lại</Button></div>
              : ready && schedule.length === 0 ? (
              <p className="text-ui-caption text-ink-2">
                Phòng hiện chưa có lịch giữ chỗ sắp tới.
              </p>
            ) : (
              <div className="max-h-32 space-y-1.5 overflow-y-auto pr-1">
                {schedule.map((slot) => {
                  const meta = getBookingStatusMeta(slot.status);
                  return (
                    <div
                      key={slot.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-ui-control bg-surface px-2.5 py-1.5 text-ui-caption border border-hairline"
                    >
                      <span className="font-medium tabular-nums text-ink">
                        {formatDateTimeSetting(slot.start_at)} –{" "}
                        {formatDateTimeSetting(slot.end_at)}
                      </span>
                      <Badge tone={meta.tone} icon={meta.icon}>
                        {meta.label}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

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
