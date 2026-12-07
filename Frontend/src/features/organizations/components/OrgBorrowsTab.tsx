import { useEffect, useMemo, useState } from "react";
import { SearchField, SegmentedControl, UICard } from "@/components/lg";
import { EquipmentBorrowApi } from "../api/EquipmentBorrowApi";
import {
  getBorrowStatusMeta,
  type EquipmentBorrowResponse,
  type EquipmentBorrowStatus,
  type EquipmentStatus,
} from "../types/OrganizationType";
import type { UserProfile } from "../../auth/types/AuthType";
import {
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Modal,
  Select,
  Spinner,
  TextField,
} from "../../../components/ui";

interface OrgBorrowsTabProps {
  organizationId: number;
  borrows: EquipmentBorrowResponse[];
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
  { value: "OVERDUE", label: "Quá hạn" },
  { value: "RETURNED", label: "Đã trả" },
  { value: "REJECTED", label: "Từ chối" },
  { value: "CANCELLED", label: "Đã hủy" },
];

export function OrgBorrowsTab({
  organizationId,
  borrows,
  loading,
  error,
  currentUser,
  canManageAny,
  onRefresh,
  onShowToast,
}: OrgBorrowsTabProps) {
  const [scopeFilter, setScopeFilter] = useState<"ALL" | "MINE">(
    canManageAny ? "ALL" : "MINE"
  );
  const [statusFilter, setStatusFilter] = useState<
    EquipmentBorrowStatus | "ALL"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [actingId, setActingId] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const [rejectTarget, setRejectTarget] =
    useState<EquipmentBorrowResponse | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const [returnTarget, setReturnTarget] =
    useState<EquipmentBorrowResponse | null>(null);
  const [returnedStatus, setReturnedStatus] =
    useState<EquipmentStatus>("AVAILABLE");
  const [returnMaintQty, setReturnMaintQty] = useState<string>("0");
  const [returnBrokenQty, setReturnBrokenQty] = useState<string>("0");

  const scopedBorrows = useMemo(() => {
    if (scopeFilter === "MINE" && currentUser) {
      return borrows.filter((b) => b.creator_user_id === currentUser.id);
    }
    return borrows;
  }, [borrows, scopeFilter, currentUser]);

  const filteredBorrows = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return scopedBorrows.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        b.equipment_name.toLowerCase().includes(q) ||
        b.laboratory_name.toLowerCase().includes(q) ||
        (b.creator_display_name || b.creator_username)
          .toLowerCase()
          .includes(q)
      );
    });
  }, [scopedBorrows, statusFilter, searchQuery]);

  const runAction = async (
    borrowId: number,
    fn: () => Promise<{ success: boolean; message?: string }>,
    successMsg: string
  ) => {
    setActingId(borrowId);
    try {
      const res = await fn();
      if (res.success) {
        onShowToast(successMsg);
        await onRefresh();
      } else {
        onShowToast(res.message || "Thao tác thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Thao tác thất bại.",
        "error"
      );
    } finally {
      setActingId(null);
    }
  };

  const renderBorrowActions = (
    b: EquipmentBorrowResponse,
    isActing: boolean,
    canManage: boolean,
    canCancel: boolean,
    isWindowExpired: boolean
  ) => (
    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
      {canManage && b.status === "PENDING" && (
        <>
          <Button
            variant="outlined"
            size="sm"
            disabled={isActing}
            onClick={() => {
              setRejectTarget(b);
              setRejectReason("");
            }}
          >
            Từ chối
          </Button>
          <Button
            variant="filled"
            size="sm"
            icon="check"
            loading={isActing}
            disabled={isActing || isWindowExpired}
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
          disabled={isActing || isWindowExpired}
          title={
            isWindowExpired
              ? "Yêu cầu đã qua hạn trả dự kiến, vui lòng hủy"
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
        (b.status === "HANDED_OVER" || b.status === "OVERDUE") && (
          <Button
            variant="filled"
            size="sm"
            icon="assignment_return"
            loading={isActing}
            disabled={isActing}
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

      {canCancel && (
        <Button
          variant="danger-text"
          size="sm"
          icon="close"
          loading={isActing}
          disabled={isActing}
          onClick={() =>
            runAction(
              b.id,
              () => EquipmentBorrowApi.cancel(organizationId, b.id),
              "Đã hủy yêu cầu mượn thiết bị."
            )
          }
        >
          Hủy
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="space-y-2.5">
        <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
          <div className="max-w-md flex-1">
            <SearchField
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Tìm theo tên thiết bị, phòng lab, người mượn…"
            />
          </div>

          {canManageAny && (
            <SegmentedControl<"ALL" | "MINE">
              aria-label="Phạm vi phiếu mượn thiết bị"
              size="sm"
              value={scopeFilter}
              onChange={setScopeFilter}
              options={[
                { value: "ALL", label: `Tất cả (${borrows.length})` },
                { value: "MINE", label: "Phiếu của tôi" },
              ]}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((f) => {
            const count =
              f.value === "ALL"
                ? scopedBorrows.length
                : scopedBorrows.filter((b) => b.status === f.value).length;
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
      </div>

      {/* Borrow Table / List */}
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
                    const isCreator = b.creator_user_id === currentUser?.id;
                    const canManage = Boolean(b.can_manage);
                    const creatorCanCancel =
                      isCreator &&
                      (b.status === "PENDING" ||
                        (b.status === "APPROVED" &&
                          new Date(b.start_at).getTime() > nowMs));
                    const canCancel =
                      creatorCanCancel ||
                      (canManage &&
                        (b.status === "PENDING" || b.status === "APPROVED"));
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
                            {new Date(b.start_at).toLocaleString("vi-VN", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}{" "}
                            →{" "}
                            {new Date(b.end_at).toLocaleString("vi-VN", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </div>
                          {(b.handed_over_at || b.returned_at) && (
                            <div className="mt-0.5 text-ui-caption text-ink-3">
                              {b.handed_over_at &&
                                `Giao: ${new Date(
                                  b.handed_over_at
                                ).toLocaleString("vi-VN", {
                                  dateStyle: "short",
                                  timeStyle: "short",
                                })} `}
                              {b.returned_at &&
                                `· Trả: ${new Date(
                                  b.returned_at
                                ).toLocaleString("vi-VN", {
                                  dateStyle: "short",
                                  timeStyle: "short",
                                })}`}
                            </div>
                          )}
                        </td>
                        <td>
                          <Badge tone={badge.tone} icon={badge.icon}>
                            {badge.label}
                          </Badge>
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
                const isCreator = b.creator_user_id === currentUser?.id;
                const canManage = Boolean(b.can_manage);
                const creatorCanCancel =
                  isCreator &&
                  (b.status === "PENDING" ||
                    (b.status === "APPROVED" &&
                      new Date(b.start_at).getTime() > nowMs));
                const canCancel =
                  creatorCanCancel ||
                  (canManage &&
                    (b.status === "PENDING" || b.status === "APPROVED"));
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
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-ui-caption text-ink-2">
                      <Badge tone="neutral">SL: {b.quantity}</Badge>
                      <span>{b.laboratory_name}</span>
                      <span>·</span>
                      <span>{b.creator_display_name || b.creator_username}</span>
                    </div>
                    <div className="text-ui-caption tabular-nums text-ink-2">
                      {new Date(b.start_at).toLocaleString("vi-VN", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}{" "}
                      →{" "}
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

      {/* Reject Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Từ chối yêu cầu mượn thiết bị"
        subtitle={rejectTarget?.equipment_name}
        icon="error"
        iconTone="danger"
        maxWidthClass="max-w-md"
        footer={
          <>
            <Button variant="text" onClick={() => setRejectTarget(null)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              loading={rejectTarget !== null && actingId === rejectTarget.id}
              onClick={async () => {
                if (!rejectTarget) return;
                const id = rejectTarget.id;
                setRejectTarget(null);
                await runAction(
                  id,
                  () =>
                    EquipmentBorrowApi.reject(
                      organizationId,
                      id,
                      rejectReason.trim() || undefined
                    ),
                  "Đã từ chối yêu cầu mượn thiết bị."
                );
              }}
            >
              Xác nhận từ chối
            </Button>
          </>
        }
      >
        <TextField
          label="Lý do từ chối (tùy chọn)"
          multiline
          rows={3}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Nhập lý do từ chối yêu cầu mượn thiết bị…"
          leadingIcon="notes"
        />
      </Modal>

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
          const mQty = Math.max(0, Math.floor(Number(returnMaintQty) || 0));
          const bQty = Math.max(0, Math.floor(Number(returnBrokenQty) || 0));
          const invalidBreakdown =
            isQuantityBorrow &&
            returnTarget !== null &&
            mQty + bQty > returnTarget.quantity;

          return (
            <>
              <Button variant="text" onClick={() => setReturnTarget(null)}>
                Hủy
              </Button>
              <Button
                variant="filled"
                icon="check"
                disabled={invalidBreakdown}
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
              const mQty = Math.max(
                0,
                Math.floor(Number(returnMaintQty) || 0)
              );
              const bQty = Math.max(
                0,
                Math.floor(Number(returnBrokenQty) || 0)
              );
              const goodQty = Math.max(0, returnTarget.quantity - mQty - bQty);
              const invalid = mQty + bQty > returnTarget.quantity;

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
                      Tổng số bảo trì và hư hỏng không được vượt quá{" "}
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
    </div>
  );
}
