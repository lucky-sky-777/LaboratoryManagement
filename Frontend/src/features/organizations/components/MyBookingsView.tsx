import { allows, useWorkflowTime, invalidateWorkflow } from "../utils/workflow";
import { useMemo, useState } from "react";
import { SearchField, SegmentedControl, UICard } from "@/components/lg";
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
  PageHeader,
  Spinner,
} from "../../../components/ui";

interface MyBookingsViewProps {
  bookings: LaboratoryBookingResponse[];
  isLoading: boolean;
  onBack: () => void;
  onSwitchTab?: (tab: "borrows" | "bookings") => void;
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
  onSwitchTab,
  onRefresh,
  onOpenOrgBookings,
  onShowToast,
}: MyBookingsViewProps) {
  const [statusFilter, setStatusFilter] = useState<
    LaboratoryBookingStatus | "ALL"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const nowMs = useWorkflowTime(bookings, onRefresh);



  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.laboratory_name.toLowerCase().includes(q) ||
        b.organization_name.toLowerCase().includes(q) ||
        (b.laboratory_location || "").toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, searchQuery]);

  const handleCancel = async (b: LaboratoryBookingResponse) => {
    setCancellingId(b.id);
    try {
      const res = await LaboratoryBookingApi.cancel(b.organization_id, b.id);
      if (res.success) {
        onShowToast(
          `Đã hủy yêu cầu mượn phòng "${b.laboratory_name}".`,
          "info"
        );
        invalidateWorkflow(b.organization_id);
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
        description="Theo dõi toàn bộ phiếu đặt phòng thí nghiệm và mượn thiết bị trên các tổ chức"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onSwitchTab && (
              <SegmentedControl<"borrows" | "bookings">
                aria-label="Chuyển loại phiếu hoạt động"
                size="sm"
                value="bookings"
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
                  ? bookings.length
                  : bookings.filter((b) => b.status === f.value).length;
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
              placeholder="Tìm phòng lab, vị trí, tổ chức…"
            />
          </div>
        </div>

        <UICard padded={false}>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center space-y-2 py-12 text-ink-2">
              <Spinner size="md" className="text-accent-strong" />
              <span className="text-ui-callout">
                Đang tải phiếu đặt phòng…
              </span>
            </div>
          ) : filteredBookings.length > 0 ? (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block lg-table__scroll">
                <table className="lg-table">
                  <caption className="sr-only">
                    Danh sách phiếu đặt phòng thí nghiệm của tôi
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Phòng thí nghiệm</th>
                      <th scope="col">Tổ chức</th>
                      <th scope="col">Thời gian sử dụng</th>
                      <th scope="col">Trạng thái</th>
                      <th scope="col" data-align="end">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((b) => {
                      const badge = getBookingStatusMeta(b.status);
                      const canCancel = allows(b, "CANCEL", nowMs);

                      return (
                        <tr key={b.id}>
                          <td className="!whitespace-normal py-2.5">
                            <div className="font-medium text-ink">
                              {b.laboratory_name}
                            </div>
                            {b.laboratory_location && (
                              <div className="text-ui-caption text-ink-2">
                                {b.laboratory_location}
                              </div>
                            )}
                            {b.status === "REJECTED" && b.reject_reason && (
                              <div className="mt-0.5 text-ui-caption text-danger-text">
                                Từ chối: {b.reject_reason}
                              </div>
                            )}
                          </td>
                          <td className="!whitespace-normal py-2.5">
                            <button
                              type="button"
                              onClick={() => onOpenOrgBookings(b.organization_id)}
                              className="cursor-pointer font-medium text-accent-strong hover:underline"
                            >
                              {b.organization_name}
                            </button>
                          </td>
                          <td className="tabular-nums text-ui-callout text-ink-2">
                            <div>
                              {new Date(b.start_at).toLocaleString("vi-VN", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                            </div>
                            <div className="text-ui-caption text-ink-3">
                              Đến:{" "}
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
                          {b.cancel_reason && <span className="text-ui-caption text-ink-2">{b.cancel_reason}</span>}
                          {b.status === "IN_USE" && Date.parse(b.end_at) <= nowMs && <Badge tone="danger">Quá giờ trả phòng</Badge>}
                          </td>
                          <td data-align="end">
                            <div className="inline-flex items-center gap-1.5">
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
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile List */}
              <div className="divide-y divide-hairline md:hidden">
                {filteredBookings.map((b) => {
                  const badge = getBookingStatusMeta(b.status);
                  const canCancel = allows(b, "CANCEL", nowMs);

                  return (
                    <div key={b.id} className="space-y-2.5 p-card-ui">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-ui-headline text-ink">
                          {b.laboratory_name}
                        </span>
                        <Badge tone={badge.tone} icon={badge.icon}>
                          {badge.label}
                        </Badge>
                          {b.cancel_reason && <span className="text-ui-caption text-ink-2">{b.cancel_reason}</span>}
                          {b.status === "IN_USE" && Date.parse(b.end_at) <= nowMs && <Badge tone="danger">Quá giờ trả phòng</Badge>}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-ui-callout text-ink-2">
                        <span>{b.organization_name}</span>
                        {b.laboratory_location && (
                          <>
                            <span>·</span>
                            <span>{b.laboratory_location}</span>
                          </>
                        )}
                      </div>
                      <div className="text-ui-caption tabular-nums text-ink-2">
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
                        <p className="text-ui-caption text-danger-text">
                          Lý do từ chối: {b.reject_reason}
                        </p>
                      )}
                      <div className="flex items-center justify-end gap-2 pt-1">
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
            </>
          ) : (
            <EmptyState
              icon="calendar_today"
              title="Không có phiếu đặt phòng nào"
              description={
                searchQuery || statusFilter !== "ALL"
                  ? "Không có phiếu đặt phòng nào khớp với bộ lọc hiện tại."
                  : "Hãy chọn một tổ chức và đăng ký đặt phòng trong mục Phòng thí nghiệm."
              }
            />
          )}
        </UICard>
      </div>
    </div>
  );
}
