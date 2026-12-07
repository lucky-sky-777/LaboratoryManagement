import { useEffect, useMemo, useState } from "react";
import { UICard } from "@/components/lg";
import { EquipmentBorrowApi } from "../api/EquipmentBorrowApi";
import {
  getBorrowStatusMeta,
  type EquipmentBorrowResponse,
  type EquipmentBorrowStatus,
} from "../types/OrganizationType";
import {
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Spinner,
} from "../../../components/ui";

interface MyBorrowsViewProps {
  borrows: EquipmentBorrowResponse[];
  isLoading: boolean;
  onBack: () => void;
  onRefresh: () => Promise<void> | void;
  onOpenOrgBorrows: (orgId: number) => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

const STATUS_FILTERS: Array<{
  value: EquipmentBorrowStatus | "ALL";
  label: string;
}> = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "HANDED_OVER", label: "Đang mượn" },
  { value: "OVERDUE", label: "Quá hạn" },
  { value: "RETURNED", label: "Đã trả" },
  { value: "REJECTED", label: "Từ chối" },
  { value: "CANCELLED", label: "Đã hủy" },
];

export function MyBorrowsView({
  borrows,
  isLoading,
  onBack,
  onRefresh,
  onOpenOrgBorrows,
  onShowToast,
}: MyBorrowsViewProps) {
  const [statusFilter, setStatusFilter] = useState<
    EquipmentBorrowStatus | "ALL"
  >("ALL");
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const filteredBorrows = useMemo(() => {
    if (statusFilter === "ALL") return borrows;
    return borrows.filter((b) => b.status === statusFilter);
  }, [borrows, statusFilter]);

  const handleCancel = async (b: EquipmentBorrowResponse) => {
    setCancellingId(b.id);
    try {
      const res = await EquipmentBorrowApi.cancel(b.organization_id, b.id);
      if (res.success) {
        onShowToast(`Đã hủy yêu cầu mượn thiết bị "${b.equipment_name}".`, "info");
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
            Phiếu mượn thiết bị của tôi
          </h1>
          <p className="mt-1 text-ui-callout text-ink-2">
            Theo dõi toàn bộ yêu cầu mượn, bàn giao và hoàn trả thiết bị tại các tổ chức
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
                ? borrows.length
                : borrows.filter((b) => b.status === f.value).length;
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
                Đang tải phiếu mượn thiết bị…
              </span>
            </div>
          ) : filteredBorrows.length > 0 ? (
            <div className="divide-y divide-hairline">
              {filteredBorrows.map((b) => {
                const badge = getBorrowStatusMeta(b.status);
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
                          {b.equipment_name}
                        </span>
                        <Badge tone="neutral">SL: {b.quantity}</Badge>
                        <Badge tone={badge.tone} icon={badge.icon}>
                          {badge.label}
                        </Badge>
                      </div>
                      <div className="text-ui-callout text-ink-2">
                        Tổ chức:{" "}
                        <button
                          type="button"
                          onClick={() => onOpenOrgBorrows(b.organization_id)}
                          className="cursor-pointer font-medium text-accent-strong hover:underline"
                        >
                          {b.organization_name}
                        </button>{" "}
                        · Phòng:{" "}
                        <span className="font-medium text-ink">
                          {b.laboratory_name}
                        </span>
                      </div>
                      <div className="text-ui-subhead tabular-nums text-ink-2">
                        Từ:{" "}
                        {new Date(b.start_at).toLocaleString("vi-VN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}{" "}
                        · Hạn trả:{" "}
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
                        onClick={() => onOpenOrgBorrows(b.organization_id)}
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
              icon="swap_horiz"
              title="Bạn chưa có phiếu mượn thiết bị nào"
              description="Hãy chọn một tổ chức và đăng ký mượn thiết bị trong tab Thiết bị."
            />
          )}
        </UICard>
      </div>
    </div>
  );
}
