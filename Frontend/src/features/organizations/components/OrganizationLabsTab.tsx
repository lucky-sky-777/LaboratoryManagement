import { useMemo, useState } from "react";
import { SearchField, UICard } from "@/components/lg";
import { LaboratoryApi } from "../api/LaboratoryApi";
import { CreateLaboratoryModal } from "./CreateLaboratoryModal";
import { EditLaboratoryModal } from "./EditLaboratoryModal";
import { LabManagersModal } from "./LabManagersModal";
import { BookLaboratoryModal } from "./BookLaboratoryModal";
import type {
  LaboratoryResponse,
  LaboratoryStatus,
  OrganizationUserResponse,
} from "../types/OrganizationType";
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  Icon,
  IconButton,
  Spinner,
} from "../../../components/ui";

interface OrganizationLabsTabProps {
  organizationId: number;
  labs: LaboratoryResponse[];
  members: OrganizationUserResponse[];
  loading: boolean;
  error: string | null;
  canManageOrg: boolean;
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
  onRefresh,
  onRefreshBookings,
  onOpenEquipments,
  onShowToast,
}: OrganizationLabsTabProps) {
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

  const [toSuspend, setToSuspend] = useState<LaboratoryResponse | null>(null);
  const handleToggleStatus = async (lab: LaboratoryResponse, confirmed = false) => {
    if (lab.status === "ACTIVE" && !confirmed) {
      setToSuspend(lab);
      return;
    }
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
      setToSuspend(null);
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
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
          <div className="max-w-sm flex-1">
            <SearchField
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Tìm tên phòng, vị trí hoặc mô tả…"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <FilterChip
              label={`Tất cả (${stats.total})`}
              selected={statusFilter === "ALL"}
              onClick={() => setStatusFilter("ALL")}
            />
            <FilterChip
              label={`Hoạt động (${stats.active})`}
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
              <Button variant="outlined" size="sm" onClick={() => onRefresh()}>
                Thử lại
              </Button>
            }
          />
        ) : filteredLabs.length > 0 ? (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block lg-table__scroll">
              <table className="lg-table">
                <caption className="sr-only">
                  Danh sách phòng thí nghiệm trong tổ chức
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Phòng thí nghiệm</th>
                    <th scope="col">Vị trí</th>
                    <th scope="col">Phụ trách</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col" data-align="end">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLabs.map((lab) => {
                    const isActive = lab.status === "ACTIVE";
                    const isToggling = togglingId === lab.id;
                    const isDeleting = deletingId === lab.id;
                    const isBusy = isToggling || isDeleting;
                    const canEditLab = Boolean(canManageOrg || lab.can_manage);
                    const managers = lab.managers ?? [];

                    return (
                      <tr key={lab.id}>
                        <td className="!whitespace-normal py-3 max-w-xs">
                          <div className="flex items-center gap-2">
                            <Icon
                              name="science"
                              size={16}
                              className="shrink-0 text-ink-3"
                            />
                            <span className="font-medium text-ink">
                              {lab.name}
                            </span>
                          </div>
                          {lab.description && (
                            <p className="mt-0.5 line-clamp-1 text-ui-caption text-ink-2">
                              {lab.description}
                            </p>
                          )}
                        </td>
                        <td className="!whitespace-normal py-3 text-ui-callout text-ink-2">
                          {lab.location || (
                            <span className="text-ink-3">Chưa cập nhật</span>
                          )}
                        </td>
                        <td className="!whitespace-normal py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {managers.length > 0 ? (
                              <>
                                {managers.slice(0, 2).map((mgr) => (
                                  <span
                                    key={mgr.id}
                                    className="inline-flex items-center gap-1 rounded bg-canvas-subtle px-1.5 py-0.5 text-ui-caption text-ink"
                                  >
                                    <Avatar
                                      src={mgr.avatar_url}
                                      name={mgr.display_name || mgr.username}
                                      size="xs"
                                    />
                                    <span className="max-w-[90px] truncate">
                                      {mgr.display_name || mgr.username}
                                    </span>
                                  </span>
                                ))}
                                {managers.length > 2 && (
                                  <span className="text-ui-caption text-ink-2">
                                    +{managers.length - 2}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-ui-caption text-ink-3">
                                Quản lý tổ chức
                              </span>
                            )}
                            {canManageOrg && (
                              <button
                                type="button"
                                onClick={() => setManagingLabId(lab.id)}
                                className="cursor-pointer text-ui-caption font-medium text-accent-strong hover:underline"
                              >
                                Phân công
                              </button>
                            )}
                          </div>
                        </td>
                        <td>
                          <Badge
                            tone={isActive ? "success" : "neutral"}
                            icon={isActive ? "check_circle" : "error"}
                          >
                            {isActive ? "Hoạt động" : "Tạm ngưng"}
                          </Badge>
                        </td>
                        <td data-align="end">
                          <div className="inline-flex items-center gap-1">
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
                              Đặt phòng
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
                                  variant="text"
                                  size="sm"
                                  loading={isToggling}
                                  disabled={isBusy}
                                  onClick={() => handleToggleStatus(lab)}
                                >
                                  {isActive ? "Ngưng" : "Mở"}
                                </Button>
                                <IconButton
                                  icon="edit"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => handleOpenEdit(lab)}
                                  ariaLabel={`Sửa ${lab.name}`}
                                  title="Chỉnh sửa phòng"
                                />
                                {canManageOrg && (
                                  <IconButton
                                    icon="delete"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() => setLabToDelete(lab)}
                                    ariaLabel={`Xóa ${lab.name}`}
                                    title="Xóa phòng"
                                    className="text-danger-text hover:bg-danger/[0.12]"
                                  />
                                )}
                              </>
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
              {filteredLabs.map((lab) => {
                const isActive = lab.status === "ACTIVE";
                const isToggling = togglingId === lab.id;
                const isDeleting = deletingId === lab.id;
                const isBusy = isToggling || isDeleting;
                const canEditLab = Boolean(canManageOrg || lab.can_manage);
                const managers = lab.managers ?? [];

                return (
                  <article key={lab.id} className="space-y-3 p-card-ui">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Icon
                            name="science"
                            size={17}
                            className="shrink-0 text-ink-2"
                          />
                          <h3 className="text-ui-headline text-ink">
                            {lab.name}
                          </h3>
                        </div>
                        <Badge
                          tone={isActive ? "success" : "neutral"}
                          icon={isActive ? "check_circle" : "error"}
                        >
                          {isActive ? "Hoạt động" : "Tạm ngưng"}
                        </Badge>
                      </div>

                      {lab.location && (
                        <div className="flex items-center gap-1 text-ui-caption text-ink-2">
                          <Icon name="pin" size={12} className="text-ink-3" />
                          <span>{lab.location}</span>
                        </div>
                      )}

                      {lab.description && (
                        <p className="line-clamp-2 text-ui-callout text-ink-2">
                          {lab.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 text-ui-caption text-ink-2">
                        <span>Phụ trách:</span>
                        {managers.length > 0 ? (
                          managers
                            .slice(0, 2)
                            .map((m) => m.display_name || m.username)
                            .join(", ")
                        ) : (
                          <span>Quản lý tổ chức</span>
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
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="filled"
                        size="sm"
                        icon="calendar_today"
                        disabled={!isActive || isBusy}
                        onClick={() => setBookingLab(lab)}
                      >
                        Đặt phòng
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
                          <IconButton
                            icon="edit"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleOpenEdit(lab)}
                            ariaLabel={`Sửa ${lab.name}`}
                          />
                          {canManageOrg && (
                            <IconButton
                              icon="delete"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => setLabToDelete(lab)}
                              ariaLabel={`Xóa ${lab.name}`}
                              className="text-danger-text hover:bg-danger/[0.12]"
                            />
                          )}
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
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

      <ConfirmDialog
        isOpen={Boolean(toSuspend)}
        onClose={() => setToSuspend(null)}
        onConfirm={() => { if (toSuspend) void handleToggleStatus(toSuspend, true); }}
        title="Tạm ngưng phòng thí nghiệm"
        description="Các phiếu đặt phòng và mượn thiết bị chưa nhận sẽ bị hủy. Người đang sử dụng vẫn có thể trả phòng và thiết bị."
        confirmLabel="Tạm ngưng"
        tone="danger"
        loading={togglingId !== null}
      />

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
    </div>
  );
}
