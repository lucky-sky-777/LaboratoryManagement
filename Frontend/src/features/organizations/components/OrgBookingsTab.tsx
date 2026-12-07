import { useEffect, useMemo, useState } from "react";
import { SearchField, SegmentedControl, UICard } from "@/components/lg";
import { LaboratoryBookingApi } from "../api/LaboratoryBookingApi";
import { BookLaboratoryModal } from "./BookLaboratoryModal";
import {
  getBookingStatusMeta,
  type LaboratoryBookingResponse,
  type LaboratoryBookingStatus,
  type LaboratoryResponse,
} from "../types/OrganizationType";
import type { UserProfile } from "../../auth/types/AuthType";
import {
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Modal,
  Spinner,
  TextField,
} from "../../../components/ui";

interface OrgBookingsTabProps {
  organizationId: number;
  labs: LaboratoryResponse[];
  bookings: LaboratoryBookingResponse[];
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
  bookings,
  loading,
  error,
  currentUser,
  canManageAny,
  onRefresh,
  onShowToast,
}: OrgBookingsTabProps) {
  const [scopeFilter, setScopeFilter] = useState<"ALL" | "MINE">(
    canManageAny ? "ALL" : "MINE"
  );
  const [statusFilter, setStatusFilter] = useState<
    LaboratoryBookingStatus | "ALL"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [actingId, setActingId] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);

  const [rejectTarget, setRejectTarget] =
    useState<LaboratoryBookingResponse | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const hasActiveLabs = useMemo(
    () => labs.some((l) => l.status === "ACTIVE"),
    [labs]
  );

  const scopedBookings = useMemo(() => {
    if (scopeFilter === "MINE" && currentUser) {
      return bookings.filter((b) => b.creator_user_id === currentUser.id);
    }
    return bookings;
  }, [bookings, scopeFilter, currentUser]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedBookings.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.laboratory_name.toLowerCase().includes(q) ||
        (b.laboratory_location || "").toLowerCase().includes(q) ||
        (b.creator_display_name || "").toLowerCase().includes(q) ||
        b.creator_username.toLowerCase().includes(q)
      );
    });
  }, [scopedBookings, statusFilter, searchQuery]);

  const runAction = async (
    bookingId: number,
    fn: () => Promise<{ success: boolean; message?: string }>,
    successMsg: string
  ) => {
    setActingId(bookingId);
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

  const renderBookingActions = (
    b: LaboratoryBookingResponse,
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
              isWindowExpired ? "Yêu cầu đã qua thời gian dự kiến" : undefined
            }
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
          disabled={isActing || isWindowExpired}
          title={
            isWindowExpired
              ? "Yêu cầu đã qua thời gian dự kiến, vui lòng hủy"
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

      {canManage && b.status === "IN_USE" && (
        <Button
          variant="filled"
          size="sm"
          icon="logout"
          loading={isActing}
          disabled={isActing}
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
              () => LaboratoryBookingApi.cancel(organizationId, b.id),
              "Đã hủy yêu cầu mượn phòng."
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
        <div className="flex flex-col justify-between gap-2.5 lg:flex-row lg:items-center">
          <div className="max-w-sm flex-1">
            <SearchField
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Tìm tên phòng, vị trí hoặc người đăng ký…"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManageAny && (
              <SegmentedControl<"ALL" | "MINE">
                aria-label="Phạm vi phiếu đặt phòng"
                size="sm"
                value={scopeFilter}
                onChange={setScopeFilter}
                options={[
                  { value: "ALL", label: `Tất cả (${bookings.length})` },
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
          {STATUS_FILTERS.map((f) => {
            const count =
              f.value === "ALL"
                ? scopedBookings.length
                : scopedBookings.filter((b) => b.status === f.value).length;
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

      {/* Bookings Table / List */}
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
                          {(b.started_at || b.finished_at) && (
                            <div className="mt-0.5 text-ui-caption text-ink-3">
                              {b.started_at &&
                                `Nhận: ${new Date(b.started_at).toLocaleString(
                                  "vi-VN",
                                  { dateStyle: "short", timeStyle: "short" }
                                )} `}
                              {b.finished_at &&
                                `· Trả: ${new Date(
                                  b.finished_at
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
                        {b.laboratory_name}
                      </span>
                      <Badge tone={badge.tone} icon={badge.icon}>
                        {badge.label}
                      </Badge>
                    </div>
                    <div className="text-ui-caption text-ink-2">
                      Người đăng ký:{" "}
                      <span className="font-medium text-ink">
                        {b.creator_display_name || b.creator_username}
                      </span>
                      {b.laboratory_location && ` · ${b.laboratory_location}`}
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
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Từ chối yêu cầu đặt phòng"
        subtitle={rejectTarget?.laboratory_name}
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
                    LaboratoryBookingApi.reject(
                      organizationId,
                      id,
                      rejectReason.trim() || undefined
                    ),
                  "Đã từ chối yêu cầu mượn phòng."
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
          placeholder="Nhập lý do từ chối yêu cầu đặt phòng…"
          leadingIcon="notes"
        />
      </Modal>
    </div>
  );
}
