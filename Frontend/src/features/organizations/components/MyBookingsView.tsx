import { useEffect, useMemo, useState } from "react";
import { UICard } from "@/components/lg";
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
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-ui-large-title text-ink">
            Phiếu mượn phòng của tôi
          </h1>
          <p className="mt-1 text-ui-callout text-ink-2">
            Theo dõi toàn bộ yêu cầu mượn, nhận phòng và trả phòng thí nghiệm tại các tổ chức
          </p>
        </div>
        <Button variant="outlined" size="sm" icon="arrow_back" onClick={onBack}>
          Về danh sách tổ chức
        </Button>
      </div>

      <div className="space-y-app-gap">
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

        <UICard padded={false}>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center space-y-2 py-12 text-ink-2">
              <Spinner size="md" className="text-accent-strong" />
              <span className="text-ui-callout">
                Đang tải phiếu mượn phòng…
              </span>
            </div>
          ) : filteredBookings.length > 0 ? (
            <div className="divide-y divide-hairline">
              {filteredBookings.map((b) => {
                const badge = getBookingStatusMeta(b.status);
                const canCancel =
                  b.status === "PENDING" ||
                  (b.status === "APPROVED" &&
                    new Date(b.start_at).getTime() > nowMs);

                return (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between gap-4 p-card-ui sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-ui-headline text-ink">
                          {b.laboratory_name}
                        </span>
                        {b.laboratory_location && (
                          <Badge tone="neutral">{b.laboratory_location}</Badge>
                        )}
                        <Badge tone={badge.tone} icon={badge.icon}>
                          {badge.label}
                        </Badge>
                      </div>
                      <div className="text-ui-callout text-ink-2">
                        Tổ chức:{" "}
                        <button
                          type="button"
                          onClick={() => onOpenOrgBookings(b.organization_id)}
                          className="cursor-pointer font-medium text-accent-strong hover:underline"
                        >
                          {b.organization_name}
                        </button>
                      </div>
                      <div className="text-ui-subhead tabular-nums text-ink-2">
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
                        <p className="text-ui-callout text-danger-text">
                          Lý do từ chối: {b.reject_reason}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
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
            />
          )}
        </UICard>
      </div>
    </div>
  );
}
