import { useEffect, useMemo, useState } from "react";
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
  Icon,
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

  // Reject Modal
  const [rejectTarget, setRejectTarget] =
    useState<EquipmentBorrowResponse | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Return Modal
  const [returnTarget, setReturnTarget] =
    useState<EquipmentBorrowResponse | null>(null);
  const [returnedStatus, setReturnedStatus] =
    useState<EquipmentStatus>("AVAILABLE");
  const [returnMaintQty, setReturnMaintQty] = useState<string>("0");
  const [returnBrokenQty, setReturnBrokenQty] = useState<string>("0");

  const stats = useMemo(() => {
    const pending = borrows.filter((b) => b.status === "PENDING").length;
    const active = borrows.filter(
      (b) => b.status === "HANDED_OVER" || b.status === "APPROVED"
    ).length;
    const overdue = borrows.filter((b) => b.status === "OVERDUE").length;
    const returned = borrows.filter((b) => b.status === "RETURNED").length;
    return { pending, active, overdue, returned };
  }, [borrows]);

  const filteredBorrows = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return borrows.filter((b) => {
      if (scopeFilter === "MINE" && b.creator_user_id !== currentUser?.id) {
        return false;
      }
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
  }, [borrows, scopeFilter, statusFilter, searchQuery, currentUser?.id]);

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

  return (
    <div className="space-y-4">
      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Chờ xét duyệt
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-warning-ink)]">
            {stats.pending}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Đã duyệt / Đang mượn
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-brand)]">
            {stats.active}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Quá hạn trả
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-danger-ink)]">
            {stats.overdue}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Đã hoàn trả
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-ink)]">
            {stats.returned}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Icon
              name="search"
              size={17}
              className="pointer-events-none absolute left-3 top-2.5 text-[var(--color-ink-muted)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên thiết bị, phòng lab, người mượn…"
              className="w-full h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] pl-9.5 pr-4 text-xs sm:text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
            />
          </div>

          {canManageAny && (
            <div className="flex items-center gap-2">
              <FilterChip
                label="Tất cả quản lý"
                selected={scopeFilter === "ALL"}
                onClick={() => setScopeFilter("ALL")}
              />
              <FilterChip
                label="Phiếu của tôi"
                selected={scopeFilter === "MINE"}
                onClick={() => setScopeFilter("MINE")}
              />
            </div>
          )}
        </div>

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
      </div>

      {/* Borrow List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-16 text-[var(--color-ink-muted)] space-y-3">
          <Spinner size="lg" className="text-[var(--color-brand)]" />
          <p className="text-sm font-medium">Đang tải danh sách mượn/trả…</p>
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
        <div className="space-y-3">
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
              <div
                key={b.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 shadow-2xs space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[var(--color-ink)]">
                        {b.equipment_name}
                      </span>
                      <Badge tone="neutral">SL: {b.quantity}</Badge>
                      <Badge tone={badge.tone} icon={badge.icon}>
                        {badge.label}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-ink-secondary)]">
                      <span>
                        Phòng:{" "}
                        <strong className="text-[var(--color-ink)]">
                          {b.laboratory_name}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Người mượn:{" "}
                        <strong className="text-[var(--color-ink)]">
                          {b.creator_display_name || b.creator_username}
                        </strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-ink-muted)] tabular-nums">
                      <span>
                        Từ:{" "}
                        <strong className="text-[var(--color-ink-secondary)]">
                          {new Date(b.start_at).toLocaleString("vi-VN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </strong>
                      </span>
                      <span>
                        Hạn trả:{" "}
                        <strong className="text-[var(--color-ink-secondary)]">
                          {new Date(b.end_at).toLocaleString("vi-VN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </strong>
                      </span>
                      {b.handed_over_at && (
                        <span>
                          Bàn giao:{" "}
                          {new Date(b.handed_over_at).toLocaleString("vi-VN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                      )}
                      {b.returned_at && (
                        <span>
                          Đã trả:{" "}
                          {new Date(b.returned_at).toLocaleString("vi-VN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                      )}
                    </div>

                    {b.status === "REJECTED" && b.reject_reason && (
                      <div className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3 py-1.5 text-xs text-[var(--color-danger-ink)]">
                        Lý do từ chối: {b.reject_reason}
                      </div>
                    )}

                    {(b.status === "PENDING" || b.status === "APPROVED") &&
                      isWindowExpired && (
                        <div className="rounded-lg border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-3 py-1.5 text-xs text-[var(--color-warning-ink)]">
                          Yêu cầu đã qua hạn trả dự kiến nên không thể phê duyệt hoặc bàn giao.
                        </div>
                      )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                            isWindowExpired
                              ? "Yêu cầu đã qua hạn trả dự kiến"
                              : undefined
                          }
                          onClick={() =>
                            runAction(
                              b.id,
                              () =>
                                EquipmentBorrowApi.approve(
                                  organizationId,
                                  b.id
                                ),
                              "Đã phê duyệt yêu cầu mượn thiết bị!"
                            )
                          }
                        >
                          Phê duyệt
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
                            () =>
                              EquipmentBorrowApi.handOver(organizationId, b.id),
                            "Đã xác nhận bàn giao thiết bị!"
                          )
                        }
                      >
                        Bàn giao
                      </Button>
                    )}

                    {canManage &&
                      (b.status === "HANDED_OVER" ||
                        b.status === "OVERDUE") && (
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
                            () =>
                              EquipmentBorrowApi.cancel(organizationId, b.id),
                            "Đã hủy yêu cầu mượn thiết bị."
                          )
                        }
                      >
                        Hủy
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon="swap_horiz"
          title="Chưa có yêu cầu mượn thiết bị nào"
          description="Thành viên có thể vào tab Thiết bị để đăng ký mượn thiết bị từ các phòng thí nghiệm."
        />
      )}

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
        footer={
          (() => {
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
          })()
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-[var(--color-ink-secondary)]">
            Xác nhận đã nhận lại{" "}
            <strong>{returnTarget?.quantity}</strong> thiết bị{" "}
            <strong>{returnTarget?.equipment_name}</strong> từ{" "}
            <strong>
              {returnTarget?.creator_display_name ||
                returnTarget?.creator_username}
            </strong>
            .
          </p>
          {returnTarget?.equipment_tracking_type === "QUANTITY" ? (
            (() => {
              const mQty = Math.max(0, Math.floor(Number(returnMaintQty) || 0));
              const bQty = Math.max(
                0,
                Math.floor(Number(returnBrokenQty) || 0)
              );
              const goodQty = Math.max(0, returnTarget.quantity - mQty - bQty);
              const invalid = mQty + bQty > returnTarget.quantity;

              return (
                <div className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-3">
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
                    <p className="text-xs text-[var(--color-danger-ink)]">
                      Tổng số bảo trì và hư hỏng không được vượt quá{" "}
                      {returnTarget.quantity}.
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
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
