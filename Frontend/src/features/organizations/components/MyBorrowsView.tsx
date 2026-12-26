import { allows, getCancelBlockReason, useWorkflowTime, invalidateWorkflow } from "../utils/workflow";
import { useState } from "react";
import { SearchField, UICard } from "@/components/lg";
import { EquipmentBorrowApi } from "../api/EquipmentBorrowApi";
import {
  getBorrowStatusMeta,
  type EquipmentBorrowResponse,
  type EquipmentBorrowStatus,
  type Page,
} from "../types/OrganizationType";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  PageHeader,
  Pagination,
  Spinner,
} from "../../../components/ui";
import { getSystemSettings } from "../../settings/systemSettings";
import { formatDateTimeSetting } from "../../../utils/dateFormat";

interface MyBorrowsViewProps {
  borrowsPage: Page<EquipmentBorrowResponse>;
  isLoading: boolean;
  statusFilter: EquipmentBorrowStatus | "ALL";
  onStatusFilterChange: (status: EquipmentBorrowStatus | "ALL") => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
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
  { value: "EXPIRED", label: "Hết hạn" },
  { value: "OVERDUE", label: "Quá hạn" },
  { value: "RETURNED", label: "Đã trả" },
  { value: "REJECTED", label: "Từ chối" },
  { value: "CANCELLED", label: "Đã hủy" },
];

export function MyBorrowsView({
  borrowsPage,
  isLoading,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
  onPageChange,
  onPageSizeChange,
  onBack,
  onRefresh,
  onOpenOrgBorrows,
  onShowToast,
}: MyBorrowsViewProps) {
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [confirmTarget, setConfirmTarget] =
    useState<EquipmentBorrowResponse | null>(null);
  const filteredBorrows = borrowsPage.content;
  const nowMs = useWorkflowTime(filteredBorrows, onRefresh);

  const requestCancel = (b: EquipmentBorrowResponse) => {
    if (!allows(b, "CANCEL", nowMs)) return;
    if (getSystemSettings().confirmBeforeCancel) {
      setConfirmTarget(b);
    } else {
      void handleCancel(b);
    }
  };

  const handleCancel = async (b: EquipmentBorrowResponse) => {
    setCancellingId(b.id);
    try {
      const res = await EquipmentBorrowApi.cancel(b.organization_id, b.id);
      if (res.success) {
        onShowToast(
          `Đã hủy yêu cầu mượn thiết bị "${b.equipment_name}".`,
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
        title="Phiếu mượn thiết bị"
        description="Theo dõi toàn bộ phiếu mượn thiết bị của bạn trên các tổ chức"
        actions={
          <Button
            variant="outlined"
            size="sm"
            icon="arrow_back"
            onClick={onBack}
          >
            Tổng quan
          </Button>
        }
      />

      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((f) => (
              <FilterChip
                key={f.value}
                label={f.label}
                selected={statusFilter === f.value}
                onClick={() => onStatusFilterChange(f.value)}
              />
            ))}
          </div>

          <div className="w-full sm:w-64">
            <SearchField
              value={searchQuery}
              onChange={onSearchChange}
              placeholder="Tìm thiết bị, phòng, tổ chức…"
            />
          </div>
        </div>

        <Pagination
          page={borrowsPage.number}
          totalPages={borrowsPage.totalPages}
          totalElements={borrowsPage.totalElements}
          pageSize={borrowsPage.size}
          disabled={isLoading}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          itemLabel="phiếu mượn"
        />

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
                      const canCancel = allows(b, "CANCEL", nowMs);
                      const cancelBlockReason = getCancelBlockReason(b, nowMs, true);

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
                              className="cursor-pointer text-left font-medium text-accent-strong hover:underline"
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
                              {formatDateTimeSetting(b.start_at)}
                            </div>
                            <div className="text-ui-caption text-ink-3">
                              Hạn: {formatDateTimeSetting(b.end_at)}
                            </div>
                          </td>
                          <td>
                            <Badge tone={badge.tone} icon={badge.icon}>
                              {badge.label}
                            </Badge>
                          {b.cancel_reason && <span className="text-ui-caption text-ink-2">{b.cancel_reason}</span>}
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
                              <Button
                                variant="danger-text"
                                size="sm"
                                icon="close"
                                loading={cancellingId === b.id}
                                disabled={!canCancel || cancellingId === b.id}
                                title={cancelBlockReason ?? undefined}
                                onClick={() => requestCancel(b)}
                              >
                                Hủy
                              </Button>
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
                  const canCancel = allows(b, "CANCEL", nowMs);
                  const cancelBlockReason = getCancelBlockReason(b, nowMs, true);

                  return (
                    <div key={b.id} className="space-y-2.5 p-card-ui">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-ui-headline text-ink">
                          {b.equipment_name}
                        </span>
                        <Badge tone={badge.tone} icon={badge.icon}>
                          {badge.label}
                        </Badge>
                          {b.cancel_reason && <span className="text-ui-caption text-ink-2">{b.cancel_reason}</span>}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-ui-callout text-ink-2">
                        <Badge tone="neutral">SL: {b.quantity}</Badge>
                        <span>{b.organization_name}</span>
                        <span>·</span>
                        <span>{b.laboratory_name}</span>
                      </div>
                      <div className="text-ui-caption tabular-nums text-ink-2">
                        Từ: {formatDateTimeSetting(b.start_at)} · Hạn:{" "}
                        {formatDateTimeSetting(b.end_at)}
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
                        <Button
                          variant="danger-text"
                          size="sm"
                          icon="close"
                          loading={cancellingId === b.id}
                          disabled={!canCancel || cancellingId === b.id}
                          title={cancelBlockReason ?? undefined}
                          onClick={() => requestCancel(b)}
                        >
                          Hủy
                        </Button>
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

      <ConfirmDialog
        isOpen={confirmTarget !== null}
        onClose={() => setConfirmTarget(null)}
        onConfirm={async () => {
          if (!confirmTarget) return;
          await handleCancel(confirmTarget);
          setConfirmTarget(null);
        }}
        title="Hủy phiếu mượn thiết bị?"
        description={
          confirmTarget
            ? `Bạn có chắc chắn muốn hủy yêu cầu mượn "${confirmTarget.equipment_name}"?`
            : ""
        }
        confirmLabel="Hủy phiếu"
        tone="warning"
        loading={confirmTarget !== null && cancellingId === confirmTarget.id}
      />
    </div>
  );
}
