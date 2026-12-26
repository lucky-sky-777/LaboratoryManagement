import { allows, getCancelBlockReason, useWorkflowTime, invalidateWorkflow } from "../utils/workflow";
import { useMemo, useState } from "react";
import { formatDateTimeSetting } from "../../../utils/dateFormat";
import { SearchField, SegmentedControl, UICard } from "@/components/lg";
import { LaboratoryBookingApi } from "../api/LaboratoryBookingApi";
import { BookLaboratoryModal } from "./BookLaboratoryModal";
import { RejectReasonModal } from "./RejectReasonModal";
import {
  getBookingStatusMeta,
  type LaboratoryBookingResponse,
  type LaboratoryBookingStatus,
  type LaboratoryResponse,
  type Page,
} from "../types/OrganizationType";
import type { UserProfile } from "../../auth/types/AuthType";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  Icon,
  Pagination,
  Spinner,
} from "../../../components/ui";
import { getSystemSettings } from "../../settings/systemSettings";

interface OrgBookingsTabProps {
  organizationId: number;
  labs: LaboratoryResponse[];
  bookingsPage: Page<LaboratoryBookingResponse>;
  scopeFilter: "ALL" | "MINE";
  onScopeFilterChange: (scope: "ALL" | "MINE") => void;
  statusFilter: LaboratoryBookingStatus | "ALL";
  onStatusFilterChange: (status: LaboratoryBookingStatus | "ALL") => void;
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

export function OrgBookingsTab({
  organizationId,
  labs,
  bookingsPage,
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
}: OrgBookingsTabProps) {
  const [actingId, setActingId] = useState<number | null>(null);
  const filteredBookings = bookingsPage.content;
  const nowMs = useWorkflowTime(filteredBookings, onRefresh);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);

  const [rejectTarget, setRejectTarget] =
    useState<LaboratoryBookingResponse | null>(null);
  const [cancelTarget, setCancelTarget] =
    useState<LaboratoryBookingResponse | null>(null);

  const hasActiveLabs = useMemo(
    () => labs.some((l) => l.status === "ACTIVE"),
    [labs]
  );

  const runAction = async (
    bookingId: number,
    fn: () => Promise<{ success: boolean; message?: string }>,
    successMsg: string
  ): Promise<boolean> => {
    if (actingId !== null) return false;
    setActingId(bookingId);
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

  const requestCancel = (b: LaboratoryBookingResponse) => {
    if (!allows(b, "CANCEL", nowMs)) return;
    const isOwn = currentUser !== null && b.creator_user_id === currentUser.id;
    if (!isOwn || getSystemSettings().confirmBeforeCancel) {
      setCancelTarget(b);
    } else {
      void runAction(
        b.id,
        () => LaboratoryBookingApi.cancel(organizationId, b.id),
        "Đã hủy yêu cầu mượn phòng."
      );
    }
  };

  const getApproveBlockReason = (
    b: LaboratoryBookingResponse,
    isWindowExpired: boolean
  ): string | null => {
    if (b.status !== "PENDING" || allows(b, "APPROVE", nowMs)) return null;
    if (isWindowExpired) return "Phiếu đã hết hạn sử dụng";
    if (b.laboratory_status !== "ACTIVE") return "Phòng đang tạm ngưng hoạt động";
    if (!b.allowed_actions?.includes("APPROVE")) {
      return "Xung đột lịch hoặc phòng đang có phiếu sử dụng chưa trả";
    }
    return null;
  };

  const renderBookingActions = (
    b: LaboratoryBookingResponse,
    isActing: boolean,
    canManage: boolean,
    canCancel: boolean,
    isWindowExpired: boolean
  ) => {
    const approveBlockReason = canManage
      ? getApproveBlockReason(b, isWindowExpired)
      : null;
    const isOwn = currentUser !== null && b.creator_user_id === currentUser.id;
    const cancelBlockReason = getCancelBlockReason(b, nowMs, isOwn);

    return (
    <div className="inline-flex flex-col items-end gap-1">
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
            title={approveBlockReason ?? undefined}
            onClick={() =>
              runAction(
                b.id,
                () => LaboratoryBookingApi.approve(organizationId, b.id),
                "Đã phê duyệt yêu cầu mượn phòng!"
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
          icon="login"
          loading={isActing}
          disabled={actingId !== null || !allows(b, "CHECK_IN", nowMs)}
          title={
            isWindowExpired
              ? "Yêu cầu đã qua thời gian dự kiến"
              : undefined
          }
          onClick={() =>
            runAction(
              b.id,
              () => LaboratoryBookingApi.checkIn(organizationId, b.id),
              "Đã xác nhận nhận phòng!"
            )
          }
        >
          Nhận phòng
        </Button>
      )}

      {canManage && allows(b, "CHECK_OUT", nowMs) && (
        <Button
          variant="filled"
          size="sm"
          icon="logout"
          loading={isActing}
          disabled={actingId !== null}
          onClick={() =>
            runAction(
              b.id,
              () => LaboratoryBookingApi.checkOut(organizationId, b.id),
              "Đã xác nhận trả phòng!"
            )
          }
        >
          Trả phòng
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
    {approveBlockReason && (
      <span
        className="inline-flex max-w-[260px] items-center gap-1 whitespace-normal text-right text-ui-caption text-warning-text"
        title={approveBlockReason}
      >
        <Icon name="warning" size={12} className="shrink-0" />
        <span>Không thể duyệt: {approveBlockReason}</span>
      </span>
    )}
    </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="space-y-2.5">
        <div className="flex flex-col justify-between gap-2.5 lg:flex-row lg:items-center">
          <div className="max-w-sm flex-1">
            <SearchField
              value={searchQuery}
              onChange={onSearchChange}
              placeholder="Tìm tên phòng, vị trí hoặc người đăng ký…"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManageAny && (
              <SegmentedControl<"ALL" | "MINE">
                aria-label="Phạm vi phiếu đặt phòng"
                size="sm"
                value={scopeFilter}
                onChange={onScopeFilterChange}
                options={[
                  { value: "ALL", label: "Tất cả" },
                  { value: "MINE", label: "Của tôi" },
                ]}
              />
            )}
            <Button
              variant="filled"
              size="sm"
              icon="add"
              disabled={!hasActiveLabs}
              title={
                !hasActiveLabs
                  ? "Chưa có phòng thí nghiệm đang hoạt động"
                  : undefined
              }
              onClick={() => setIsBookModalOpen(true)}
            >
              Đăng ký đặt phòng
            </Button>
          </div>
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

      {/* Bookings Table / List */}
      <div className="space-y-3">
        <Pagination
          page={bookingsPage.number}
          totalPages={bookingsPage.totalPages}
          totalElements={bookingsPage.totalElements}
          pageSize={bookingsPage.size}
          disabled={loading}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          itemLabel="phiếu đặt phòng"
        />
        <UICard padded={false}>
        {loading ? (
          <div className="flex flex-col items-center justify-center space-y-3 py-16 text-ink-2">
            <Spinner size="lg" className="text-accent-strong" />
            <p className="text-ui-body font-medium">
              Đang tải danh sách đăng ký phòng…
            </p>
          </div>
        ) : error ? (
          <EmptyState
            icon="error"
            tone="danger"
            title="Không thể tải danh sách đăng ký phòng"
            description={error}
            actions={
              <Button variant="outlined" size="sm" onClick={() => onRefresh()}>
                Thử lại
              </Button>
            }
          />
        ) : filteredBookings.length > 0 ? (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block lg-table__scroll">
              <table className="lg-table">
                <caption className="sr-only">
                  Danh sách phiếu đặt phòng thí nghiệm của tổ chức
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Phòng thí nghiệm</th>
                    <th scope="col">Người đăng ký</th>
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
                    const isActing = actingId === b.id;
                    const canManage = Boolean(b.can_manage);
                    const canCancel = allows(b, "CANCEL", nowMs);
                    const isWindowExpired =
                      new Date(b.end_at).getTime() <= nowMs;

                    return (
                      <tr key={b.id}>
                        <td className="!whitespace-normal py-3 max-w-xs">
                          <div className="font-medium text-ink">
                            {b.laboratory_name}
                          </div>
                          {b.laboratory_location && (
                            <div className="text-ui-caption text-ink-2">
                              {b.laboratory_location}
                            </div>
                          )}
                          {b.status === "REJECTED" && b.reject_reason && (
                            <div className="mt-1 text-ui-caption text-danger-text">
                              Từ chối: {b.reject_reason}
                            </div>
                          )}
                          {(b.status === "PENDING" || b.status === "APPROVED") &&
                            isWindowExpired && (
                              <div className="mt-1 text-ui-caption text-warning-text">
                                Đã qua thời gian dự kiến
                              </div>
                            )}
                        </td>
                        <td>
                          <span className="font-medium text-ink">
                            {b.creator_display_name || b.creator_username}
                          </span>
                        </td>
                        <td className="tabular-nums text-ui-callout text-ink-2">
                          <div>
                            {formatDateTimeSetting(b.start_at)} →{" "}
                            {formatDateTimeSetting(b.end_at)}
                          </div>
                          {(b.started_at || b.finished_at) && (
                            <div className="mt-0.5 text-ui-caption text-ink-3">
                              {b.started_at &&
                                `Nhận: ${formatDateTimeSetting(b.started_at)} `}
                              {b.finished_at &&
                                `· Trả: ${formatDateTimeSetting(b.finished_at)}`}
                            </div>
                          )}
                        </td>
                        <td>
                          <Badge tone={badge.tone} icon={badge.icon}>
                            {badge.label}
                          </Badge>
                          {b.cancel_reason && <span className="text-ui-caption text-ink-2">{b.cancel_reason}</span>}
                          {b.status === "IN_USE" && Date.parse(b.end_at) <= nowMs && <Badge tone="danger">Quá giờ trả phòng</Badge>}
                        </td>
                        <td data-align="end">
                          {renderBookingActions(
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
              {filteredBookings.map((b) => {
                const badge = getBookingStatusMeta(b.status);
                const isActing = actingId === b.id;
                const canManage = Boolean(b.can_manage);
                const canCancel = allows(b, "CANCEL", nowMs);
                const isWindowExpired = new Date(b.end_at).getTime() <= nowMs;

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
                    <div className="text-ui-caption text-ink-2">
                      Người đăng ký:{" "}
                      <span className="font-medium text-ink">
                        {b.creator_display_name || b.creator_username}
                      </span>
                      {b.laboratory_location && ` · ${b.laboratory_location}`}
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
                      {renderBookingActions(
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
            icon="calendar_today"
            title="Chưa có yêu cầu đặt phòng nào"
            description="Thành viên có thể đăng ký sử dụng phòng thí nghiệm theo khung giờ ngay tại đây hoặc trong mục Phòng thí nghiệm."
            actions={
              hasActiveLabs ? (
                <Button
                  variant="filled"
                  size="sm"
                  icon="add"
                  onClick={() => setIsBookModalOpen(true)}
                >
                  Đăng ký đặt phòng
                </Button>
              ) : undefined
            }
          />
        )}
        </UICard>
      </div>

      {isBookModalOpen && (
        <BookLaboratoryModal
          isOpen={isBookModalOpen}
          organizationId={organizationId}
          labs={labs}
          onClose={() => setIsBookModalOpen(false)}
          onCreated={onRefresh}
          onShowToast={onShowToast}
        />
      )}

      {/* Reject Modal */}
      <RejectReasonModal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Từ chối yêu cầu đặt phòng"
        subtitle={rejectTarget?.laboratory_name}
        placeholder="Nhập lý do từ chối yêu cầu đặt phòng…"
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
              LaboratoryBookingApi.reject(
                organizationId,
                rejectTarget.id,
                reason
              ),
            "Đã từ chối yêu cầu mượn phòng."
          );
          if (ok) {
            setRejectTarget(null);
          }
        }}
      />

      {/* Cancel Modal */}
      <ConfirmDialog
        isOpen={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        onConfirm={async () => {
          if (!cancelTarget) return;
          const ok = await runAction(
            cancelTarget.id,
            () => LaboratoryBookingApi.cancel(organizationId, cancelTarget.id),
            "Đã hủy yêu cầu mượn phòng."
          );
          if (ok) {
            setCancelTarget(null);
          }
        }}
        title="Xác nhận hủy phiếu đặt phòng"
        description={
          cancelTarget
            ? currentUser && cancelTarget.creator_user_id === currentUser.id
              ? `Bạn có chắc chắn muốn hủy phiếu đặt phòng "${cancelTarget.laboratory_name}"?`
              : `Bạn có chắc chắn muốn hủy phiếu đặt phòng "${
                  cancelTarget.laboratory_name
                }" của ${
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
