import { useEffect, useMemo, useState } from "react";
import { LaboratoryBookingApi } from "../api/LaboratoryBookingApi";
import {
  getBookingStatusMeta,
  type LaboratoryBookingResponse,
  type LaboratoryBookingStatus,
} from "../types/OrganizationType";
import {
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Spinner,
} from "../../../components/ui";

interface MyBookingsViewProps {
  bookings: LaboratoryBookingResponse[];
  isLoading: boolean;
  onBack: () => void;
  onRefresh: () => Promise<void> | void;
  onOpenOrgBookings: (orgId: number) => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

const STATUS_FILTERS: Array<{
  value: LaboratoryBookingStatus | "ALL";
  label: string;
}> = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "IN_USE", label: "Đang sử dụng" },
  { value: "COMPLETED", label: "Đã trả phòng" },
  { value: "REJECTED", label: "Từ chối" },
  { value: "CANCELLED", label: "Đã hủy" },
  { value: "EXPIRED", label: "Hết hạn" },
];

export function MyBookingsView({
  bookings,
  isLoading,
  onBack,
  onRefresh,
  onOpenOrgBookings,
  onShowToast,
}: MyBookingsViewProps) {
  const [statusFilter, setStatusFilter] = useState<
    LaboratoryBookingStatus | "ALL"
  >("ALL");
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const filteredBookings = useMemo(() => {
    if (statusFilter === "ALL") return bookings;
    return bookings.filter((b) => b.status === statusFilter);
  }, [bookings, statusFilter]);

  const handleCancel = async (b: LaboratoryBookingResponse) => {
    setCancellingId(b.id);
    try {
      const res = await LaboratoryBookingApi.cancel(b.organization_id, b.id);
      if (res.success) {
        onShowToast(
          `Đã hủy yêu cầu mượn phòng "${b.laboratory_name}".`,
          "info"
        );
        await onRefresh();
      } else {
        onShowToast(res.message || "Hủy yêu cầu thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Hủy yêu cầu thất bại.",
        "error"
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-ink)]">
            Phiếu mượn phòng của tôi
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Theo dõi toàn bộ yêu cầu mượn, nhận phòng và trả phòng thí nghiệm tại các tổ chức
          </p>
        </div>
        <Button variant="outlined" size="sm" icon="arrow_back" onClick={onBack}>
          Về danh sách tổ chức
        </Button>
      </div>

      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((f) => {
            const count =
              f.value === "ALL"
                ? bookings.length
                : bookings.filter((b) => b.status === f.value).length;
            return (
              <FilterChip
                key={f.value}
                label={`${f.label} (${count})`}
                selected={statusFilter === f.value}
                onClick={() => setStatusFilter(f.value)}
              />
            );
          })}
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-[var(--color-ink-muted)] space-y-2">
            <Spinner size="md" className="text-[var(--color-brand)]" />
            <span className="text-xs">Đang tải phiếu mượn phòng…</span>
          </div>
        ) : filteredBookings.length > 0 ? (
          <div className="space-y-3">
            {filteredBookings.map((b) => {
              const badge = getBookingStatusMeta(b.status);
              const canCancel =
                b.status === "PENDING" ||
                (b.status === "APPROVED" &&
                  new Date(b.start_at).getTime() > nowMs);

              return (
                <div
                  key={b.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-4"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[var(--color-ink)]">
                        {b.laboratory_name}
                      </span>
                      {b.laboratory_location && (
                        <Badge tone="neutral">{b.laboratory_location}</Badge>
                      )}
                      <Badge tone={badge.tone} icon={badge.icon}>
                        {badge.label}
                      </Badge>
                    </div>
                    <div className="text-xs text-[var(--color-ink-secondary)]">
                      Tổ chức:{" "}
                      <button
                        type="button"
                        onClick={() => onOpenOrgBookings(b.organization_id)}
                        className="font-semibold text-[var(--color-brand)] hover:underline cursor-pointer"
                      >
                        {b.organization_name}
                      </button>
                    </div>
                    <div className="text-[11px] text-[var(--color-ink-muted)] tabular-nums">
                      Từ:{" "}
                      {new Date(b.start_at).toLocaleString("vi-VN", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}{" "}
                      · Đến:{" "}
                      {new Date(b.end_at).toLocaleString("vi-VN", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </div>
                    {b.status === "REJECTED" && b.reject_reason && (
                      <p className="text-xs text-[var(--color-danger-ink)]">
                        Lý do từ chối: {b.reject_reason}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <Button
                      variant="outlined"
                      size="sm"
                      onClick={() => onOpenOrgBookings(b.organization_id)}
                    >
                      Mở tổ chức
                    </Button>
                    {canCancel && (
                      <Button
                        variant="danger-text"
                        size="sm"
                        icon="close"
                        loading={cancellingId === b.id}
                        disabled={cancellingId === b.id}
                        onClick={() => handleCancel(b)}
                      >
                        Hủy
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon="calendar_today"
            title="Bạn chưa có phiếu mượn phòng nào"
            description="Hãy chọn một tổ chức và đăng ký mượn phòng trong tab Phòng thí nghiệm."
            className="border-0 py-10"
          />
        )}
      </div>
    </div>
  );
}
