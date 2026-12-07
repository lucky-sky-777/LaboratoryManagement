import { useMemo, useState } from "react";
import { LaboratoryApi } from "../api/LaboratoryApi";
import { CreateLaboratoryModal } from "./CreateLaboratoryModal";
import { EditLaboratoryModal } from "./EditLaboratoryModal";
import { LabManagersModal } from "./LabManagersModal";
import { BookLaboratoryModal } from "./BookLaboratoryModal";
import { OrgBookingsTab } from "./OrgBookingsTab";
import type {
  LaboratoryBookingResponse,
  LaboratoryResponse,
  LaboratoryStatus,
  OrganizationUserResponse,
} from "../types/OrganizationType";
import type { UserProfile } from "../../auth/types/AuthType";
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  Icon,
  Spinner,
} from "../../../components/ui";

interface OrganizationLabsTabProps {
  organizationId: number;
  labs: LaboratoryResponse[];
  members: OrganizationUserResponse[];
  loading: boolean;
  error: string | null;
  canManageOrg: boolean;
  bookings: LaboratoryBookingResponse[];
  loadingBookings: boolean;
  bookingsError: string | null;
  currentUser: UserProfile | null;
  canManageAnyBooking: boolean;
  subView?: "list" | "bookings";
  onSubViewChange?: (subView: "list" | "bookings") => void;
  onRefresh: () => Promise<void> | void;
  onRefreshBookings: () => Promise<void> | void;
  onOpenEquipments?: (labId: number) => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

export function OrganizationLabsTab({
  organizationId,
  labs,
  members,
  loading,
  error,
  canManageOrg,
  bookings,
  loadingBookings,
  bookingsError,
  currentUser,
  canManageAnyBooking,
  subView,
  onSubViewChange,
  onRefresh,
  onRefreshBookings,
  onOpenEquipments,
  onShowToast,
}: OrganizationLabsTabProps) {
  const [internalSubView, setInternalSubView] = useState<"list" | "bookings">(
    "list"
  );
  const activeSubView = subView ?? internalSubView;
  const setSubView = (next: "list" | "bookings") => {
    setInternalSubView(next);
    onSubViewChange?.(next);
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<LaboratoryStatus | "ALL">(
    "ALL"
  );

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingLab, setEditingLab] = useState<LaboratoryResponse | null>(null);
  const [bookingLab, setBookingLab] = useState<LaboratoryResponse | null>(null);
  const [managingLabId, setManagingLabId] = useState<number | null>(null);
  const [labToDelete, setLabToDelete] = useState<LaboratoryResponse | null>(
    null
  );
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const managingLab = useMemo(
    () => labs.find((l) => l.id === managingLabId) ?? null,
    [labs, managingLabId]
  );

  const activeBookingsCount = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.status === "PENDING" ||
          b.status === "APPROVED" ||
          b.status === "IN_USE"
      ).length,
    [bookings]
  );

  const stats = useMemo(() => {
    const total = labs.length;
    const active = labs.filter((lab) => lab.status === "ACTIVE").length;
    const inactive = labs.filter((lab) => lab.status === "INACTIVE").length;
    return { total, active, inactive };
  }, [labs]);

  const filteredLabs = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return labs.filter((lab) => {
      if (statusFilter !== "ALL" && lab.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const matchName = lab.name.toLowerCase().includes(q);
      const matchLocation = (lab.location || "").toLowerCase().includes(q);
      const matchDesc = (lab.description || "").toLowerCase().includes(q);
      return matchName || matchLocation || matchDesc;
    });
  }, [labs, statusFilter, searchQuery]);

  const handleOpenCreate = () => {
    setIsCreateOpen(true);
  };

  const handleOpenEdit = (lab: LaboratoryResponse) => {
    setEditingLab(lab);
  };

  const handleSaved = async (message: string) => {
    onShowToast(message);
    await onRefresh();
  };

  const handleToggleStatus = async (lab: LaboratoryResponse) => {
    const nextStatus: LaboratoryStatus =
      lab.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setTogglingId(lab.id);
    try {
      const res = await LaboratoryApi.updateStatus(
        organizationId,
        lab.id,
        nextStatus
      );
      if (res.success) {
        onShowToast(
          nextStatus === "ACTIVE"
            ? `Đã kích hoạt phòng thí nghiệm "${lab.name}".`
            : `Đã tạm ngưng phòng thí nghiệm "${lab.name}".`
        );
        await onRefresh();
      } else {
        onShowToast(res.message || "Cập nhật trạng thái thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Cập nhật trạng thái thất bại.";
      onShowToast(msg, "error");
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!labToDelete) return;

    setDeletingId(labToDelete.id);
    try {
      const res = await LaboratoryApi.delete(organizationId, labToDelete.id);
      if (res.success) {
        onShowToast(`Đã xóa phòng thí nghiệm "${labToDelete.name}".`, "info");
        setLabToDelete(null);
        await onRefresh();
      } else {
        onShowToast(res.message || "Xóa phòng thí nghiệm thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Xóa phòng thí nghiệm thất bại.";
      onShowToast(msg, "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-view Switcher: Danh sách phòng | Mượn phòng */}
      <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1 gap-1">
        <button
          type="button"
          onClick={() => setSubView("list")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
            activeSubView === "list"
              ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
              : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          }`}
        >
          <Icon name="science" size={15} />
          <span>Danh sách phòng</span>
          <span className="rounded-full bg-[var(--color-surface)]/80 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-none text-[var(--color-ink-secondary)]">
            {labs.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSubView("bookings")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
            activeSubView === "bookings"
              ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
              : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          }`}
        >
          <Icon name="calendar_today" size={15} />
          <span>Mượn phòng</span>
          {activeBookingsCount > 0 && (
            <span className="rounded-full bg-[var(--color-brand)] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-none text-white">
              {activeBookingsCount}
            </span>
          )}
        </button>
      </div>

      {activeSubView === "bookings" ? (
        <OrgBookingsTab
          organizationId={organizationId}
          labs={labs}
          bookings={bookings}
          loading={loadingBookings}
          error={bookingsError}
          currentUser={currentUser}
          canManageAny={canManageAnyBooking}
          onRefresh={onRefreshBookings}
          onShowToast={onShowToast}
        />
      ) : (
        <>
          {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Tổng số phòng thí nghiệm
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-ink)]">
            {stats.total}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Đang hoạt động
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-brand)]">
            {stats.active}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Tạm ngưng
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-ink-secondary)]">
            {stats.inactive}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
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
              placeholder="Tìm theo tên, vị trí hoặc mô tả phòng…"
              aria-label="Tìm kiếm phòng thí nghiệm"
              className="w-full h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] pl-9.5 pr-4 text-xs sm:text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20 transition-[border-color,background-color,box-shadow] duration-150"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FilterChip
              label={`Tất cả (${stats.total})`}
              selected={statusFilter === "ALL"}
              onClick={() => setStatusFilter("ALL")}
            />
            <FilterChip
              label={`Đang hoạt động (${stats.active})`}
              selected={statusFilter === "ACTIVE"}
              onClick={() => setStatusFilter("ACTIVE")}
            />
            <FilterChip
              label={`Tạm ngưng (${stats.inactive})`}
              selected={statusFilter === "INACTIVE"}
              onClick={() => setStatusFilter("INACTIVE")}
            />
          </div>
        </div>

        {canManageOrg && (
          <div className="shrink-0">
            <Button
              variant="filled"
              size="sm"
              icon="add"
              onClick={handleOpenCreate}
            >
              Thêm phòng thí nghiệm
            </Button>
          </div>
        )}
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-16 text-[var(--color-ink-muted)] space-y-3">
          <Spinner size="lg" className="text-[var(--color-brand)]" />
          <p className="text-sm font-medium">
            Đang tải danh sách phòng thí nghiệm…
          </p>
        </div>
      ) : error ? (
        <EmptyState
          icon="error"
          tone="danger"
          title="Không thể tải danh sách phòng thí nghiệm"
          description={error}
          actions={
            <Button variant="outlined" size="sm" onClick={() => onRefresh()}>
              Thử lại
            </Button>
          }
        />
      ) : filteredLabs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredLabs.map((lab) => {
            const isActive = lab.status === "ACTIVE";
            const isToggling = togglingId === lab.id;
            const isDeleting = deletingId === lab.id;
            const isBusy = isToggling || isDeleting;
            const canEditLab = Boolean(canManageOrg || lab.can_manage);
            const managers = lab.managers ?? [];

            return (
              <article
                key={lab.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xs transition-colors duration-150 hover:border-[var(--color-border-strong)]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
                        <Icon name="science" size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-[var(--color-ink)] leading-snug break-words">
                          {lab.name}
                        </h3>
                        {lab.location ? (
                          <div className="mt-1 flex items-center gap-1 text-xs text-[var(--color-ink-muted)] min-w-0">
                            <Icon
                              name="pin"
                              size={13}
                              className="shrink-0 text-[var(--color-brand)]"
                            />
                            <span className="truncate">{lab.location}</span>
                          </div>
                        ) : (
                          <div className="mt-1 text-xs text-[var(--color-ink-muted)]">
                            Chưa cập nhật vị trí
                          </div>
                        )}
                      </div>
                    </div>

                    <Badge
                      tone={isActive ? "success" : "neutral"}
                      icon={isActive ? "check_circle" : "error"}
                    >
                      {isActive ? "Hoạt động" : "Tạm ngưng"}
                    </Badge>
                  </div>

                  <p className="text-xs text-[var(--color-ink-secondary)] leading-relaxed line-clamp-2 min-h-[2.25rem]">
                    {lab.description ||
                      "Chưa có mô tả cho phòng thí nghiệm này."}
                  </p>

                  {/* Assigned Lab Managers */}
                  <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[var(--color-ink-muted)]">
                      <span className="font-medium">
                        Phụ trách ({managers.length})
                      </span>
                      {canManageOrg && (
                        <button
                          type="button"
                          onClick={() => setManagingLabId(lab.id)}
                          className="font-semibold text-[var(--color-brand)] hover:underline cursor-pointer"
                        >
                          Phân công
                        </button>
                      )}
                    </div>
                    {managers.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {managers.slice(0, 3).map((mgr) => (
                          <span
                            key={mgr.id}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] px-2 py-0.5 text-[11px] text-[var(--color-ink-secondary)]"
                          >
                            <Avatar
                              src={mgr.avatar_url}
                              name={mgr.display_name || mgr.username}
                              size="xs"
                            />
                            <span className="truncate max-w-[110px]">
                              {mgr.display_name || mgr.username}
                            </span>
                          </span>
                        ))}
                        {managers.length > 3 && (
                          <span className="text-[11px] text-[var(--color-ink-muted)] self-center">
                            +{managers.length - 3}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="text-[11px] text-[var(--color-ink-muted)]">
                        Quản lý tổ chức phụ trách chung
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--color-border)] space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--color-ink-muted)]">
                    <span className="inline-flex items-center gap-1 truncate min-w-0">
                      <Icon name="person" size={13} className="shrink-0" />
                      <span className="truncate">
                        {lab.creator_display_name ||
                          lab.creator_username ||
                          "Quản lý"}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
                      <Icon name="calendar_today" size={13} />
                      <span>
                        {new Date(lab.created_at).toLocaleDateString("vi-VN")}
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="filled"
                        size="sm"
                        icon="calendar_today"
                        disabled={!isActive || isBusy}
                        title={
                          !isActive
                            ? "Phòng thí nghiệm đang tạm ngưng"
                            : undefined
                        }
                        onClick={() => setBookingLab(lab)}
                      >
                        Mượn phòng
                      </Button>
                      {onOpenEquipments && (
                        <Button
                          variant="tonal"
                          size="sm"
                          icon="devices"
                          onClick={() => onOpenEquipments(lab.id)}
                        >
                          Thiết bị
                        </Button>
                      )}
                      {canEditLab && (
                        <Button
                          variant="outlined"
                          size="sm"
                          loading={isToggling}
                          disabled={isBusy}
                          onClick={() => handleToggleStatus(lab)}
                        >
                          {isActive ? "Tạm ngưng" : "Kích hoạt"}
                        </Button>
                      )}
                    </div>

                    {canEditLab && (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="text"
                          size="sm"
                          icon="edit"
                          disabled={isBusy}
                          onClick={() => handleOpenEdit(lab)}
                        >
                          Sửa
                        </Button>
                        {canManageOrg && (
                          <Button
                            variant="danger-text"
                            size="sm"
                            icon="delete"
                            loading={isDeleting}
                            disabled={isBusy}
                            onClick={() => setLabToDelete(lab)}
                          >
                            Xóa
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={labs.length === 0 ? "science" : "search_off"}
          tone={labs.length === 0 ? "brand" : "neutral"}
          title={
            labs.length === 0
              ? "Chưa có phòng thí nghiệm nào"
              : "Không tìm thấy phòng thí nghiệm phù hợp"
          }
          description={
            labs.length === 0
              ? canManageOrg
                ? "Tổ chức chưa có phòng thí nghiệm trực thuộc. Hãy tạo phòng thí nghiệm đầu tiên để bắt đầu quản lý."
                : "Tổ chức hiện chưa có phòng thí nghiệm nào được khai báo."
              : "Không có phòng thí nghiệm nào khớp với từ khóa hoặc bộ lọc trạng thái hiện tại."
          }
          actions={
            labs.length > 0 ? (
              <Button
                variant="outlined"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("ALL");
                }}
              >
                Xóa bộ lọc
              </Button>
            ) : canManageOrg ? (
              <Button
                variant="filled"
                size="sm"
                icon="add"
                onClick={handleOpenCreate}
              >
                Thêm phòng thí nghiệm đầu tiên
              </Button>
            ) : null
          }
        />
      )}

      {/* Create / Edit Modals */}
      {isCreateOpen && (
        <CreateLaboratoryModal
          isOpen={isCreateOpen}
          organizationId={organizationId}
          onClose={() => setIsCreateOpen(false)}
          onSaved={handleSaved}
        />
      )}

      {editingLab && (
        <EditLaboratoryModal
          key={`edit-${editingLab.id}`}
          isOpen={Boolean(editingLab)}
          organizationId={organizationId}
          laboratory={editingLab}
          onClose={() => setEditingLab(null)}
          onSaved={handleSaved}
        />
      )}

      {/* Assign Lab Managers Modal */}
      <LabManagersModal
        isOpen={Boolean(managingLab)}
        organizationId={organizationId}
        laboratory={managingLab}
        members={members}
        onClose={() => setManagingLabId(null)}
        onUpdated={onRefresh}
        onShowToast={onShowToast}
      />

      {bookingLab && (
        <BookLaboratoryModal
          key={`book-lab-${bookingLab.id}`}
          isOpen={Boolean(bookingLab)}
          organizationId={organizationId}
          laboratory={bookingLab}
          onClose={() => setBookingLab(null)}
          onCreated={onRefreshBookings}
          onShowToast={onShowToast}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(labToDelete)}
        onClose={() => setLabToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa phòng thí nghiệm"
        description={`Bạn có chắc chắn muốn xóa phòng thí nghiệm "${
          labToDelete?.name || ""
        }"?\nHành động này không thể hoàn tác.`}
        confirmLabel="Xóa phòng thí nghiệm"
        tone="danger"
        loading={labToDelete !== null && deletingId === labToDelete.id}
      />
        </>
      )}
    </div>
  );
}
