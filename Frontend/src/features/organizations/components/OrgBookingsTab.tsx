import { useEffect, useMemo, useState } from "react";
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
  Icon,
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

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Icon
              name="search"
              size={17}
              className="pointer-events-none absolute left-3 top-2.5 text-[var(--color-ink-muted)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên phòng, vị trí hoặc người đăng ký…"
              className="w-full h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] pl-9.5 pr-4 text-xs sm:text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManageAny && (
              <>
                <FilterChip
                  label={`Tất cả (${bookings.length})`}
                  selected={scopeFilter === "ALL"}
                  onClick={() => setScopeFilter("ALL")}
                />
                <FilterChip
                  label="Của tôi"
                  selected={scopeFilter === "MINE"}
                  onClick={() => setScopeFilter("MINE")}
                />
              </>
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
              Đăng ký mượn phòng
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((f) => {
            const count =
              f.value === "ALL"
                ? scopedBookings.length
                : scopedBookings.filter((b) => b.status === f.value).length;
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

      {/* List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-16 text-[var(--color-ink-muted)] space-y-3">
          <Spinner size="lg" className="text-[var(--color-brand)]" />
          <p className="text-sm font-medium">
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
        <div className="space-y-3">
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
              <div
                key={b.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 shadow-2xs space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[var(--color-ink)]">
                        {b.laboratory_name}
                      </span>
                      {b.laboratory_location && (
                        <Badge tone="neutral" icon="pin">
                          {b.laboratory_location}
                        </Badge>
                      )}
                      <Badge tone={badge.tone} icon={badge.icon}>
                        {badge.label}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-ink-secondary)]">
                      <span>
                        Người đăng ký:{" "}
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
                        Đến:{" "}
                        <strong className="text-[var(--color-ink-secondary)]">
                          {new Date(b.end_at).toLocaleString("vi-VN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </strong>
                      </span>
                      {b.started_at && (
                        <span>
                          Nhận phòng:{" "}
                          {new Date(b.started_at).toLocaleString("vi-VN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                      )}
                      {b.finished_at && (
                        <span>
                          Trả phòng:{" "}
                          {new Date(b.finished_at).toLocaleString("vi-VN", {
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
                          Yêu cầu đã qua thời gian sử dụng dự kiến nên không thể phê duyệt hoặc nhận phòng.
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
                              ? "Yêu cầu đã qua thời gian dự kiến"
                              : undefined
                          }
                          onClick={() =>
                            runAction(
                              b.id,
                              () =>
                                LaboratoryBookingApi.approve(
                                  organizationId,
                                  b.id
                                ),
                              "Đã phê duyệt yêu cầu mượn phòng!"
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
                            () =>
                              LaboratoryBookingApi.checkIn(
                                organizationId,
                                b.id
                              ),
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
                            () =>
                              LaboratoryBookingApi.checkOut(
                                organizationId,
                                b.id
                              ),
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
                            () =>
                              LaboratoryBookingApi.cancel(
                                organizationId,
                                b.id
                              ),
                            "Đã hủy yêu cầu mượn phòng."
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
          icon="calendar_today"
          title="Chưa có yêu cầu mượn phòng nào"
          description="Thành viên có thể đăng ký sử dụng phòng thí nghiệm theo khung giờ ngay tại đây hoặc trong tab Phòng thí nghiệm."
          actions={
            hasActiveLabs ? (
              <Button
                variant="filled"
                size="sm"
                icon="add"
                onClick={() => setIsBookModalOpen(true)}
              >
                Đăng ký mượn phòng
              </Button>
            ) : undefined
          }
        />
      )}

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
        title="Từ chối yêu cầu mượn phòng"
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
          placeholder="Nhập lý do từ chối yêu cầu mượn phòng…"
          leadingIcon="notes"
        />
      </Modal>
    </div>
  );
}
