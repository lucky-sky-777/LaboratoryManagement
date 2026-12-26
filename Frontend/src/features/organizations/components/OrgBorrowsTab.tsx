import { allows, getCancelBlockReason, useWorkflowTime, invalidateWorkflow, validCount } from "../utils/workflow";
import { useState } from "react";
import { formatDateTimeSetting } from "../../../utils/dateFormat";
import { SearchField, SegmentedControl, UICard } from "@/components/lg";
import { EquipmentBorrowApi } from "../api/EquipmentBorrowApi";
import { RejectReasonModal } from "./RejectReasonModal";
import {
  getBorrowStatusMeta,
  type EquipmentBorrowResponse,
  type EquipmentBorrowStatus,
  type EquipmentStatus,
  type Page,
} from "../types/OrganizationType";
import type { UserProfile } from "../../auth/types/AuthType";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  Modal,
  Pagination,
  Select,
  Spinner,
  TextField,
} from "../../../components/ui";
import { getSystemSettings } from "../../settings/systemSettings";

interface OrgBorrowsTabProps {
  organizationId: number;
  borrowsPage: Page<EquipmentBorrowResponse>;
  scopeFilter: "ALL" | "MINE";
  onScopeFilterChange: (scope: "ALL" | "MINE") => void;
  statusFilter: EquipmentBorrowStatus | "ALL";
  onStatusFilterChange: (status: EquipmentBorrowStatus | "ALL") => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  loading: boolean;
  error: string | null;
  currentUser: UserProfile | null;
  canManageAny: boolean;
  onRefresh: () => Promise<void> | void;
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

export function OrgBorrowsTab({
  organizationId,
  borrowsPage,
  scopeFilter,
  onScopeFilterChange,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
  onPageChange,
  onPageSizeChange,
  loading,
  error,
  currentUser,
  canManageAny,
  onRefresh,
  onShowToast,
}: OrgBorrowsTabProps) {
  const [actingId, setActingId] = useState<number | null>(null);
  const filteredBorrows = borrowsPage.content;
  const nowMs = useWorkflowTime(filteredBorrows, onRefresh);

  const [rejectTarget, setRejectTarget] =
    useState<EquipmentBorrowResponse | null>(null);
  const [cancelTarget, setCancelTarget] =
    useState<EquipmentBorrowResponse | null>(null);

  const [returnTarget, setReturnTarget] =
    useState<EquipmentBorrowResponse | null>(null);
  const [returnedStatus, setReturnedStatus] =
    useState<EquipmentStatus>("AVAILABLE");
  const [returnMaintQty, setReturnMaintQty] = useState<string>("0");
  const [returnBrokenQty, setReturnBrokenQty] = useState<string>("0");

  const runAction = async (
    borrowId: number,
    fn: () => Promise<{ success: boolean; message?: string }>,
    successMsg: string
  ): Promise<boolean> => {
    if (actingId !== null) return false;
    setActingId(borrowId);
    try {
      const res = await fn();
      invalidateWorkflow(organizationId);
      if (res.success) {
        onShowToast(successMsg);
        await onRefresh();
        return true;
      } else {
        onShowToast(res.message || "Thao tác thất bại.", "error");
        return false;
      }
    } catch (err: unknown) {
      if (err && typeof err === "object" && "status" in err && err.status === 409) {
        await onRefresh();
      }
      onShowToast(
        err instanceof Error ? err.message : "Thao tác thất bại.",
        "error"
      );
      return false;
    } finally {
      setActingId(null);
    }
  };

  const requestCancel = (b: EquipmentBorrowResponse) => {
    if (!allows(b, "CANCEL", nowMs)) return;
    const isOwn = currentUser !== null && b.creator_user_id === currentUser.id;
    if (!isOwn || getSystemSettings().confirmBeforeCancel) {
      setCancelTarget(b);
    } else {
      void runAction(
        b.id,
        () => EquipmentBorrowApi.cancel(organizationId, b.id),
        "Đã hủy yêu cầu mượn thiết bị."
      );
    }
  };

  const renderBorrowActions = (
    b: EquipmentBorrowResponse,
    isActing: boolean,
    canManage: boolean,
    canCancel: boolean,
    isWindowExpired: boolean
  ) => {
    const isOwn = currentUser !== null && b.creator_user_id === currentUser.id;
    const cancelBlockReason = getCancelBlockReason(b, nowMs, isOwn);

    return (
    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
      {canManage && b.status === "PENDING" && (
        <>
          <Button
            variant="outlined"
            size="sm"
            disabled={actingId !== null || !allows(b, "REJECT", nowMs)}
            onClick={() => setRejectTarget(b)}
          >
            Từ chối
          </Button>
          <Button
            variant="filled"
            size="sm"
            icon="check"
            loading={isActing}
            disabled={actingId !== null || !allows(b, "APPROVE", nowMs)}
            title={
              isWindowExpired ? "Yêu cầu đã qua hạn trả dự kiến" : undefined
            }
            onClick={() =>
              runAction(
                b.id,
                () => EquipmentBorrowApi.approve(organizationId, b.id),
                "Đã phê duyệt yêu cầu mượn thiết bị!"
              )
            }
          >
            Duyệt
          </Button>
        </>
      )}

      {canManage && b.status === "APPROVED" && (
        <Button
          variant="filled"
          size="sm"
          icon="hand_over"
          loading={isActing}
          disabled={actingId !== null || !allows(b, "HAND_OVER", nowMs)}
          title={
            isWindowExpired
              ? "Yêu cầu đã qua hạn trả dự kiến"
              : undefined
          }
          onClick={() =>
            runAction(
              b.id,
              () => EquipmentBorrowApi.handOver(organizationId, b.id),
              "Đã xác nhận bàn giao thiết bị!"
            )
          }
        >
          Bàn giao
        </Button>
      )}

      {canManage &&
        allows(b, "RETURN", nowMs) && (
          <Button
            variant="filled"
            size="sm"
            icon="assignment_return"
            loading={isActing}
            disabled={actingId !== null}
            onClick={() => {
              setReturnTarget(b);
              setReturnedStatus("AVAILABLE");
              setReturnMaintQty("0");
              setReturnBrokenQty("0");
            }}
          >
            Xác nhận trả
          </Button>
        )}

      <Button
        variant="danger-text"
        size="sm"
        icon="close"
        loading={isActing && canCancel}
        disabled={!canCancel || actingId !== null}
        title={cancelBlockReason ?? undefined}
        onClick={() => requestCancel(b)}
      >
        Hủy
      </Button>
    </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="space-y-2.5">
        <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
          <div className="max-w-md flex-1">
            <SearchField
              value={searchQuery}
              onChange={onSearchChange}
              placeholder="Tìm theo tên thiết bị, phòng lab, người mượn…"
            />
          </div>

          {canManageAny && (
            <SegmentedControl<"ALL" | "MINE">
              aria-label="Phạm vi phiếu mượn thiết bị"
              size="sm"
              value={scopeFilter}
              onChange={onScopeFilterChange}
              options={[
                { value: "ALL", label: "Tất cả" },
                { value: "MINE", label: "Phiếu của tôi" },
              ]}
            />
          )}
        </div>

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
      </div>

      {/* Borrow Table / List */}
      <div className="space-y-3">
        <Pagination
          page={borrowsPage.number}
          totalPages={borrowsPage.totalPages}
          totalElements={borrowsPage.totalElements}
          pageSize={borrowsPage.size}
          disabled={loading}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          itemLabel="phiếu mượn"
        />
        <UICard padded={false}>
        {loading ? (
          <div className="flex flex-col items-center justify-center space-y-3 py-16 text-ink-2">
            <Spinner size="lg" className="text-accent-strong" />
            <p className="text-ui-body font-medium">
              Đang tải danh sách mượn/trả…
            </p>
          </div>
        ) : error ? (
          <EmptyState
            icon="error"
            tone="danger"
            title="Không thể tải danh sách mượn/trả"
            description={error}
            actions={
              <Button variant="outlined" size="sm" onClick={() => onRefresh()}>
                Thử lại
              </Button>
            }
          />
        ) : filteredBorrows.length > 0 ? (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block lg-table__scroll">
              <table className="lg-table">
                <caption className="sr-only">
                  Danh sách phiếu mượn thiết bị của tổ chức
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Thiết bị / Phòng</th>
                    <th scope="col">Người mượn</th>
                    <th scope="col" data-align="end">
                      SL
                    </th>
                    <th scope="col">Thời gian</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col" data-align="end">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBorrows.map((b) => {
                    const badge = getBorrowStatusMeta(b.status);
                    const isActing = actingId === b.id;
                    const canManage = Boolean(b.can_manage);
                    const canCancel = allows(b, "CANCEL", nowMs);
                    const isWindowExpired =
                      new Date(b.end_at).getTime() <= nowMs;

                    return (
                      <tr key={b.id}>
                        <td className="!whitespace-normal py-3 max-w-xs">
                          <div className="font-medium text-ink">
                            {b.equipment_name}
                          </div>
                          <div className="text-ui-caption text-ink-2">
                            {b.laboratory_name}
                          </div>
                          {b.status === "REJECTED" && b.reject_reason && (
                            <div className="mt-1 text-ui-caption text-danger-text">
                              Từ chối: {b.reject_reason}
                            </div>
                          )}
                          {(b.status === "PENDING" || b.status === "APPROVED") &&
                            isWindowExpired && (
                              <div className="mt-1 text-ui-caption text-warning-text">
                                Đã qua hạn trả dự kiến
                              </div>
                            )}
                        </td>
                        <td>
                          <span className="font-medium text-ink">
                            {b.creator_display_name || b.creator_username}
                          </span>
                        </td>
                        <td data-align="end" className="tabular-nums font-medium">
                          {b.quantity}
                        </td>
                        <td className="tabular-nums text-ui-callout text-ink-2">
                          <div>
                            {formatDateTimeSetting(b.start_at)} →{" "}
                            {formatDateTimeSetting(b.end_at)}
                          </div>
                          {(b.handed_over_at || b.returned_at) && (
                            <div className="mt-0.5 text-ui-caption text-ink-3">
                              {b.handed_over_at &&
                                `Giao: ${formatDateTimeSetting(b.handed_over_at)} `}
                              {b.returned_at &&
                                `· Trả: ${formatDateTimeSetting(b.returned_at)}`}
                            </div>
                          )}
                        </td>
                        <td>
                          <Badge tone={badge.tone} icon={badge.icon}>
                            {badge.label}
                          </Badge>
                          {b.cancel_reason && <span className="text-ui-caption text-ink-2">{b.cancel_reason}</span>}
                        </td>
                        <td data-align="end">
                          {renderBorrowActions(
                            b,
                            isActing,
                            canManage,
                            canCancel,
                            isWindowExpired
                          )}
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
                const isActing = actingId === b.id;
                const canManage = Boolean(b.can_manage);
                const canCancel = allows(b, "CANCEL", nowMs);
                const isWindowExpired = new Date(b.end_at).getTime() <= nowMs;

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
                    <div className="flex flex-wrap items-center gap-2 text-ui-caption text-ink-2">
                      <Badge tone="neutral">SL: {b.quantity}</Badge>
                      <span>{b.laboratory_name}</span>
                      <span>·</span>
                      <span>{b.creator_display_name || b.creator_username}</span>
                    </div>
                    <div className="text-ui-caption tabular-nums text-ink-2">
                      {formatDateTimeSetting(b.start_at)} →{" "}
                      {formatDateTimeSetting(b.end_at)}
                    </div>
                    {b.status === "REJECTED" && b.reject_reason && (
                      <p className="text-ui-caption text-danger-text">
                        Lý do từ chối: {b.reject_reason}
                      </p>
                    )}
                    <div className="flex justify-end pt-1">
                      {renderBorrowActions(
                        b,
                        isActing,
                        canManage,
                        canCancel,
                        isWindowExpired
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
            title="Chưa có yêu cầu mượn thiết bị nào"
            description="Thành viên có thể vào mục Thiết bị để đăng ký mượn thiết bị từ các phòng thí nghiệm."
          />
        )}
        </UICard>
      </div>

      {/* Reject Modal */}
      <RejectReasonModal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Từ chối yêu cầu mượn thiết bị"
        subtitle={rejectTarget?.equipment_name}
        placeholder="Nhập lý do từ chối yêu cầu mượn thiết bị…"
        loading={rejectTarget !== null && actingId === rejectTarget.id}
        disabled={
          !rejectTarget ||
          !allows(rejectTarget, "REJECT", nowMs) ||
          (actingId !== null && actingId !== rejectTarget.id)
        }
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          const ok = await runAction(
            rejectTarget.id,
            () =>
              EquipmentBorrowApi.reject(
                organizationId,
                rejectTarget.id,
                reason
              ),
            "Đã từ chối yêu cầu mượn thiết bị."
          );
          if (ok) {
            setRejectTarget(null);
          }
        }}
      />

      {/* Return Modal */}
      <Modal
        isOpen={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        title="Xác nhận hoàn trả thiết bị"
        subtitle={returnTarget?.equipment_name}
        icon="assignment_return"
        iconTone="brand"
        maxWidthClass="max-w-md"
        footer={(() => {
          const isQuantityBorrow =
            returnTarget?.equipment_tracking_type === "QUANTITY";
          const mQty = Number(returnMaintQty);
          const bQty = Number(returnBrokenQty);
          const invalidBreakdown =
            isQuantityBorrow &&
            returnTarget !== null &&
            (!validCount(returnMaintQty) || !validCount(returnBrokenQty) || mQty + bQty > returnTarget.quantity);

          return (
            <>
              <Button variant="text" onClick={() => setReturnTarget(null)}>
                Hủy
              </Button>
              <Button
                variant="filled"
                icon="check"
                disabled={invalidBreakdown || actingId !== null}
                loading={returnTarget !== null && actingId === returnTarget.id}
                onClick={async () => {
                  if (!returnTarget) return;
                  const id = returnTarget.id;
                  const payload = isQuantityBorrow
                    ? {
                        maintenance_quantity: mQty,
                        broken_quantity: bQty,
                      }
                    : returnedStatus;
                  setReturnTarget(null);
                  await runAction(
                    id,
                    () =>
                      EquipmentBorrowApi.returnEquipment(
                        organizationId,
                        id,
                        payload
                      ),
                    "Đã xác nhận hoàn trả thiết bị!"
                  );
                }}
              >
                Xác nhận hoàn trả
              </Button>
            </>
          );
        })()}
      >
        <div className="space-y-3">
          <p className="text-ui-callout text-ink-2">
            Xác nhận đã nhận lại{" "}
            <strong className="text-ink">{returnTarget?.quantity}</strong> thiết
            bị{" "}
            <strong className="text-ink">{returnTarget?.equipment_name}</strong>{" "}
            từ{" "}
            <strong className="text-ink">
              {returnTarget?.creator_display_name ||
                returnTarget?.creator_username}
            </strong>
            .
          </p>
          {returnTarget?.equipment_tracking_type === "QUANTITY" ? (
            (() => {
              const mQty = Number(returnMaintQty);
              const bQty = Number(returnBrokenQty);
              const goodQty = Math.max(0, returnTarget.quantity - mQty - bQty);
              const invalid = (!validCount(returnMaintQty) || !validCount(returnBrokenQty) || mQty + bQty > returnTarget.quantity);

              return (
                <div className="space-y-3 rounded-ui-control bg-canvas-subtle p-3">
                  <div className="grid grid-cols-2 gap-3">
                    <TextField
                      label="Số lượng cần bảo trì"
                      type="number"
                      min={0}
                      max={returnTarget.quantity}
                      value={returnMaintQty}
                      onChange={(e) => setReturnMaintQty(e.target.value)}
                    />
                    <TextField
                      label="Số lượng hư hỏng"
                      type="number"
                      min={0}
                      max={returnTarget.quantity}
                      value={returnBrokenQty}
                      onChange={(e) => setReturnBrokenQty(e.target.value)}
                    />
                  </div>
                  {invalid ? (
                    <p className="text-ui-callout text-danger-text">
                      Nhập số nguyên không âm, tổng không vượt quá{" "}
                      {returnTarget.quantity}.
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="success">Bình thường: {goodQty}</Badge>
                      <Badge tone="info">Bảo trì: {mQty}</Badge>
                      <Badge tone="danger">Hư hỏng: {bQty}</Badge>
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            <Select
              label="Tình trạng thiết bị sau khi trả"
              value={returnedStatus}
              onChange={(e) =>
                setReturnedStatus(e.target.value as EquipmentStatus)
              }
              options={[
                {
                  value: "AVAILABLE",
                  label: "Bình thường · Sẵn sàng sử dụng",
                },
                { value: "MAINTENANCE", label: "Cần bảo trì" },
                { value: "BROKEN", label: "Hư hỏng" },
              ]}
            />
          )}
        </div>
      </Modal>

      {/* Cancel Modal */}
      <ConfirmDialog
        isOpen={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        onConfirm={async () => {
          if (!cancelTarget) return;
          const ok = await runAction(
            cancelTarget.id,
            () => EquipmentBorrowApi.cancel(organizationId, cancelTarget.id),
            "Đã hủy yêu cầu mượn thiết bị."
          );
          if (ok) {
            setCancelTarget(null);
          }
        }}
        title="Xác nhận hủy phiếu mượn thiết bị"
        description={
          cancelTarget
            ? currentUser && cancelTarget.creator_user_id === currentUser.id
              ? `Bạn có chắc chắn muốn hủy phiếu mượn "${cancelTarget.equipment_name}" (SL: ${cancelTarget.quantity})?`
              : `Bạn có chắc chắn muốn hủy phiếu mượn "${
                  cancelTarget.equipment_name
                }" (SL: ${cancelTarget.quantity}) của ${
                  cancelTarget.creator_display_name ||
                  cancelTarget.creator_username
                }?`
            : ""
        }
        confirmLabel="Hủy phiếu"
        tone={
          cancelTarget &&
          currentUser &&
          cancelTarget.creator_user_id === currentUser.id
            ? "warning"
            : "danger"
        }
        loading={cancelTarget !== null && actingId === cancelTarget.id}
      />
    </div>
  );
}
