import { useMemo, useState } from "react";
import { SearchField, SegmentedControl, UICard } from "@/components/lg";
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
    <div className="space-y-app-gap">
      {/* Sub-view Switcher: Danh sách phòng | Mượn phòng */}
      <SegmentedControl<"list" | "bookings">
        aria-label="Chế độ xem phòng thí nghiệm"
        size="sm"
        value={activeSubView}
        onChange={setSubView}
        options={[
          { value: "list", label: `Danh sách phòng (${labs.length})` },
          {
            value: "bookings",
            label:
              activeBookingsCount > 0
                ? `Mượn phòng (${activeBookingsCount})`
                : "Mượn phòng",
          },
        ]}
      />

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
          {/* Stats Row */}
          <div className="grid grid-cols-1 gap-app-gap sm:grid-cols-3">
            <UICard className="flex flex-col gap-1">
              <p className="text-ui-callout text-ink-2">
                Tổng số phòng thí nghiệm
              </p>
              <p className="text-ui-metric tabular-nums text-ink">
                {stats.total}
              </p>
            </UICard>
            <UICard className="flex flex-col gap-1">
              <p className="text-ui-callout text-ink-2">Đang hoạt động</p>
              <p className="text-ui-metric tabular-nums text-ink">
                {stats.active}
              </p>
            </UICard>
            <UICard className="flex flex-col gap-1">
              <p className="text-ui-callout text-ink-2">Tạm ngưng</p>
              <p className="text-ui-metric tabular-nums text-ink">
                {stats.inactive}
              </p>
            </UICard>
          </div>

          {/* Toolbar */}
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-1 flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <div className="flex-1 max-w-md">
                <SearchField
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Tìm theo tên, vị trí hoặc mô tả phòng…"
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
          <UICard padded={false}>
            {loading ? (
              <div className="flex flex-col items-center justify-center space-y-3 py-16 text-ink-2">
                <Spinner size="lg" className="text-accent-strong" />
                <p className="text-ui-body font-medium">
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
                  <Button
                    variant="outlined"
                    size="sm"
                    onClick={() => onRefresh()}
                  >
                    Thử lại
                  </Button>
                }
              />
            ) : filteredLabs.length > 0 ? (
              <div className="divide-y divide-hairline">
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
                      className="flex flex-col justify-between gap-4 p-card-ui lg:flex-row lg:items-center"
                    >
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Icon
                            name="science"
                            size={18}
                            className="shrink-0 text-ink-2"
                          />
                          <h3 className="text-ui-title-3 leading-snug text-ink break-words">
                            {lab.name}
                          </h3>
                          <Badge
                            tone={isActive ? "success" : "neutral"}
                            icon={isActive ? "check_circle" : "error"}
                          >
                            {isActive ? "Hoạt động" : "Tạm ngưng"}
                          </Badge>
                          {lab.location ? (
                            <span className="inline-flex min-w-0 items-center gap-1 text-ui-subhead text-ink-2">
                              <Icon
                                name="pin"
                                size={13}
                                className="shrink-0 text-ink-3"
                              />
                              <span className="truncate">{lab.location}</span>
                            </span>
                          ) : (
                            <span className="text-ui-subhead text-ink-3">
                              Chưa cập nhật vị trí
                            </span>
                          )}
                        </div>

                        {lab.description && (
                          <p className="line-clamp-2 text-ui-callout leading-relaxed text-ink-2">
                            {lab.description}
                          </p>
                        )}

                        {/* Assigned Lab Managers & Metadata */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-ui-subhead text-ink-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium">
                              Phụ trách ({managers.length}):
                            </span>
                            {managers.length > 0 ? (
                              <>
                                {managers.slice(0, 3).map((mgr) => (
                                  <span
                                    key={mgr.id}
                                    className="inline-flex items-center gap-1 rounded-pill bg-ink/[0.05] px-2 py-0.5 text-ui-caption text-ink"
                                  >
                                    <Avatar
                                      src={mgr.avatar_url}
                                      name={mgr.display_name || mgr.username}
                                      size="xs"
                                    />
                                    <span className="max-w-[110px] truncate">
                                      {mgr.display_name || mgr.username}
                                    </span>
                                  </span>
                                ))}
                                {managers.length > 3 && (
                                  <span>+{managers.length - 3}</span>
                                )}
                              </>
                            ) : (
                              <span>Quản lý tổ chức phụ trách chung</span>
                            )}
                            {canManageOrg && (
                              <button
                                type="button"
                                onClick={() => setManagingLabId(lab.id)}
                                className="ml-1 cursor-pointer font-medium text-accent-strong hover:underline"
                              >
                                Phân công
                              </button>
                            )}
                          </div>

                          <span aria-hidden="true">·</span>

                          <span className="inline-flex min-w-0 items-center gap-1 truncate">
                            <Icon name="person" size={13} className="shrink-0" />
                            <span className="truncate">
                              {lab.creator_display_name ||
                                lab.creator_username ||
                                "Quản lý"}
                            </span>
                          </span>

                          <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
                            <Icon name="calendar_today" size={13} />
                            <span>
                              {new Date(lab.created_at).toLocaleDateString(
                                "vi-VN"
                              )}
                            </span>
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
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
                            variant="outlined"
                            size="sm"
                            icon="devices"
                            onClick={() => onOpenEquipments(lab.id)}
                          >
                            Thiết bị
                          </Button>
                        )}
                        {canEditLab && (
                          <>
                            <Button
                              variant="outlined"
                              size="sm"
                              loading={isToggling}
                              disabled={isBusy}
                              onClick={() => handleToggleStatus(lab)}
                            >
                              {isActive ? "Tạm ngưng" : "Kích hoạt"}
                            </Button>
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
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={labs.length === 0 ? "science" : "search_off"}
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
          </UICard>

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
