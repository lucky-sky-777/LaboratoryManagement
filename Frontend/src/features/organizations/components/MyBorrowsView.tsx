import { useEffect, useMemo, useState } from "react";
import { SearchField, SegmentedControl, UICard } from "@/components/lg";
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
  PageHeader,
  Spinner,
} from "../../../components/ui";

interface MyBorrowsViewProps {
  borrows: EquipmentBorrowResponse[];
  isLoading: boolean;
  onBack: () => void;
  onSwitchTab?: (tab: "borrows" | "bookings") => void;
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
  onSwitchTab,
  onRefresh,
  onOpenOrgBorrows,
  onShowToast,
}: MyBorrowsViewProps) {
  const [statusFilter, setStatusFilter] = useState<
    EquipmentBorrowStatus | "ALL"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const filteredBorrows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return borrows.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.equipment_name.toLowerCase().includes(q) ||
        b.organization_name.toLowerCase().includes(q) ||
        b.laboratory_name.toLowerCase().includes(q)
      );
    });
  }, [borrows, statusFilter, searchQuery]);

  const handleCancel = async (b: EquipmentBorrowResponse) => {
    setCancellingId(b.id);
    try {
      const res = await EquipmentBorrowApi.cancel(b.organization_id, b.id);
      if (res.success) {
        onShowToast(
          `Đã hủy yêu cầu mượn thiết bị "${b.equipment_name}".`,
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
      <PageHeader
        title="Hoạt động của tôi"
        description="Theo dõi toàn bộ phiếu mượn thiết bị và lịch đặt phòng thí nghiệm trên các tổ chức"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onSwitchTab && (
              <SegmentedControl<"borrows" | "bookings">
                aria-label="Chuyển loại phiếu hoạt động"
                size="sm"
                value="borrows"
                onChange={(val) => onSwitchTab(val)}
                options={[
                  { value: "borrows", label: "Mượn thiết bị" },
                  { value: "bookings", label: "Đặt phòng lab" },
                ]}
              />
            )}
            <Button
              variant="outlined"
              size="sm"
              icon="arrow_back"
              onClick={onBack}
            >
              Tổng quan
            </Button>
          </div>
        }
      />

      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((f) => {
              const count =
                f.value === "ALL"
                  ? borrows.length
                  : borrows.filter((b) => b.status === f.value).length;
              if (f.value !== "ALL" && count === 0) return null;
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

          <div className="w-full sm:w-64">
            <SearchField
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Tìm thiết bị, phòng, tổ chức…"
            />
          </div>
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
            <>
              {/* Desktop Table */}
              <div className="hidden md:block lg-table__scroll">
                <table className="lg-table">
                  <caption className="sr-only">
                    Danh sách phiếu mượn thiết bị của tôi
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Thiết bị</th>
                      <th scope="col">Tổ chức / Phòng</th>
                      <th scope="col" data-align="end">
                        Số lượng
                      </th>
                      <th scope="col">Thời gian mượn</th>
                      <th scope="col">Trạng thái</th>
                      <th scope="col" data-align="end">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBorrows.map((b) => {
                      const badge = getBorrowStatusMeta(b.status);
                      const canCancel =
                        b.status === "PENDING" ||
                        (b.status === "APPROVED" &&
                          new Date(b.start_at).getTime() > nowMs);

                      return (
                        <tr key={b.id}>
                          <td className="!whitespace-normal py-2.5">
                            <div className="font-medium text-ink">
                              {b.equipment_name}
                            </div>
                            {b.status === "REJECTED" && b.reject_reason && (
                              <div className="mt-0.5 text-ui-caption text-danger-text">
                                Từ chối: {b.reject_reason}
                              </div>
                            )}
                          </td>
                          <td className="!whitespace-normal py-2.5">
                            <button
                              type="button"
                              onClick={() => onOpenOrgBorrows(b.organization_id)}
                              className="cursor-pointer font-medium text-accent-strong hover:underline"
                            >
                              {b.organization_name}
                            </button>
                            <div className="text-ui-caption text-ink-2">
                              {b.laboratory_name}
                            </div>
                          </td>
                          <td data-align="end" className="tabular-nums font-medium">
                            {b.quantity}
                          </td>
                          <td className="tabular-nums text-ui-callout text-ink-2">
                            <div>
                              {new Date(b.start_at).toLocaleString("vi-VN", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                            </div>
                            <div className="text-ui-caption text-ink-3">
                              Hạn:{" "}
                              {new Date(b.end_at).toLocaleString("vi-VN", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                            </div>
                          </td>
                          <td>
                            <Badge tone={badge.tone} icon={badge.icon}>
                              {badge.label}
                            </Badge>
                          </td>
                          <td data-align="end">
                            <div className="inline-flex items-center gap-1.5">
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
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile List */}
              <div className="divide-y divide-hairline md:hidden">
                {filteredBorrows.map((b) => {
                  const badge = getBorrowStatusMeta(b.status);
                  const canCancel =
                    b.status === "PENDING" ||
                    (b.status === "APPROVED" &&
                      new Date(b.start_at).getTime() > nowMs);

                  return (
                    <div key={b.id} className="space-y-2.5 p-card-ui">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-ui-headline text-ink">
                          {b.equipment_name}
                        </span>
                        <Badge tone={badge.tone} icon={badge.icon}>
                          {badge.label}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-ui-callout text-ink-2">
                        <Badge tone="neutral">SL: {b.quantity}</Badge>
                        <span>{b.organization_name}</span>
                        <span>·</span>
                        <span>{b.laboratory_name}</span>
                      </div>
                      <div className="text-ui-caption tabular-nums text-ink-2">
                        Từ:{" "}
                        {new Date(b.start_at).toLocaleString("vi-VN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}{" "}
                        · Hạn:{" "}
                        {new Date(b.end_at).toLocaleString("vi-VN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </div>
                      {b.status === "REJECTED" && b.reject_reason && (
                        <p className="text-ui-caption text-danger-text">
                          Lý do từ chối: {b.reject_reason}
                        </p>
                      )}
                      <div className="flex items-center justify-end gap-2 pt-1">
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
            </>
          ) : (
            <EmptyState
              icon="swap_horiz"
              title="Không có phiếu mượn thiết bị nào"
              description={
                searchQuery || statusFilter !== "ALL"
                  ? "Không có phiếu mượn nào khớp với bộ lọc hiện tại."
                  : "Hãy chọn một tổ chức và đăng ký mượn thiết bị trong mục Thiết bị."
              }
            />
          )}
        </UICard>
      </div>
    </div>
  );
}
