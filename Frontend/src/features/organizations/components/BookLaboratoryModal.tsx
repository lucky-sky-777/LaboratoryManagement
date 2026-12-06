import { useEffect, useMemo, useState } from "react";
import { LaboratoryBookingApi } from "../api/LaboratoryBookingApi";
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
    const d = new Date(Date.now() + 15 * 60 * 1000);
    return toLocalDateTimeInput(d);
  });
  const [endAt, setEndAt] = useState(() => {
    const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
    return toLocalDateTimeInput(d);
  });
  const [schedule, setSchedule] = useState<LaboratoryBookingResponse[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const targetLabId = targetLab?.id ?? null;

  useEffect(() => {
    if (!isOpen || !targetLabId) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setLoadingSchedule(true);
      LaboratoryBookingApi.getLaboratorySchedule(organizationId, targetLabId)
        .then((res) => {
          if (!active) return;
          if (res.success && res.data) {
            setSchedule(res.data);
          } else {
            setSchedule([]);
          }
        })
        .catch(() => {
          if (active) setSchedule([]);
        })
        .finally(() => {
          if (active) setLoadingSchedule(false);
        });
    });

    return () => {
      active = false;
    };
  }, [isOpen, organizationId, targetLabId]);

  const isLabActive = targetLab?.status === "ACTIVE";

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
        await onCreated();
        onClose();
      } else {
        setError(res.message || "Gửi yêu cầu đăng ký phòng thất bại.");
      }
    } catch (err: unknown) {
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
            disabled={!targetLab || !isLabActive}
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
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3.5 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--color-ink)]">
                {laboratory.name}
              </span>
              <Badge
                tone={laboratory.status === "ACTIVE" ? "success" : "neutral"}
              >
                {laboratory.status === "ACTIVE" ? "Đang hoạt động" : "Tạm ngưng"}
              </Badge>
            </div>
            {laboratory.location && (
              <div className="flex items-center gap-1 text-xs text-[var(--color-ink-muted)]">
                <Icon name="pin" size={13} className="text-[var(--color-brand)]" />
                <span>{laboratory.location}</span>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--color-ink)] mb-1.5">
              Bắt đầu sử dụng{" "}
              <span className="text-[var(--color-danger-ink)]">*</span>
            </label>
            <input
              type="datetime-local"
              required
              disabled={loading || !isLabActive}
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              className="w-full h-10 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs sm:text-sm text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--color-ink)] mb-1.5">
              Kết thúc / Trả phòng{" "}
              <span className="text-[var(--color-danger-ink)]">*</span>
            </label>
            <input
              type="datetime-local"
              required
              disabled={loading || !isLabActive}
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
              className="w-full h-10 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs sm:text-sm text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
            />
          </div>
        </div>

        {/* Upcoming schedule preview for selected lab */}
        {targetLab && (
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-ink-secondary)]">
              <span>Lịch đã đăng ký / đang sử dụng</span>
              {loadingSchedule && (
                <Spinner size="sm" className="text-[var(--color-brand)]" />
              )}
            </div>
            {!loadingSchedule && schedule.length === 0 ? (
              <p className="text-[11px] text-[var(--color-ink-muted)]">
                Phòng hiện chưa có lịch giữ chỗ sắp tới.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                {schedule.map((slot) => {
                  const meta = getBookingStatusMeta(slot.status);
                  return (
                    <div
                      key={slot.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="tabular-nums text-[var(--color-ink)] font-medium">
                        {new Date(slot.start_at).toLocaleString("vi-VN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}{" "}
                        –{" "}
                        {new Date(slot.end_at).toLocaleString("vi-VN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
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
