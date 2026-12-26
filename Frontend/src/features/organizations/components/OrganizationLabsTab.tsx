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
  Page,
} from "../types/OrganizationType";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  Icon,
  IconButton,
  Pagination,
  Spinner,
} from "../../../components/ui";

interface OrganizationLabsTabProps {
  organizationId: number;
  labsPage: Page<LaboratoryResponse>;
  totalLabsCount?: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: LaboratoryStatus | "ALL";
  onStatusFilterChange: (status: LaboratoryStatus | "ALL") => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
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
  labsPage,
  totalLabsCount,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onPageChange,
  onPageSizeChange,
  members,
  loading,
  error,
  canManageOrg,
  onRefresh,
  onRefreshBookings,
  onOpenEquipments,
  onShowToast,
}: OrganizationLabsTabProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingLab, setEditingLab] = useState<LaboratoryResponse | null>(null);
  const [bookingLab, setBookingLab] = useState<LaboratoryResponse | null>(null);
  const [managingLabId, setManagingLabId] = useState<number | null>(null);
  const [labToDelete, setLabToDelete] = useState<LaboratoryResponse | null>(
    null
  );
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const labs = labsPage.content;
  const filteredLabs = labs;
  const showEditColumn = canManageOrg || filteredLabs.some((l) => l.can_manage);
  const hasActiveFilters = Boolean(searchQuery.trim() || statusFilter !== "ALL");
  const allCount = totalLabsCount ?? labsPage.totalElements;

  const managingLab = useMemo(
    () => labs.find((l) => l.id === managingLabId) ?? null,
    [labs, managingLabId]
  );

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
              onChange={onSearchChange}
              placeholder="Tìm tên phòng, vị trí hoặc mô tả…"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <FilterChip
              label={allCount > 0 ? `Tất cả (${allCount})` : "Tất cả"}
              selected={statusFilter === "ALL"}
              onClick={() => onStatusFilterChange("ALL")}
            />
            <FilterChip
              label="Hoạt động"
              selected={statusFilter === "ACTIVE"}
              onClick={() => onStatusFilterChange("ACTIVE")}
            />
            <FilterChip
              label="Tạm ngưng"
              selected={statusFilter === "INACTIVE"}
              onClick={() => onStatusFilterChange("INACTIVE")}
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
      <div className="space-y-3">
        <Pagination
          page={labsPage.number}
          totalPages={labsPage.totalPages}
          totalElements={labsPage.totalElements}
          pageSize={labsPage.size}
          disabled={loading}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          itemLabel="phòng thí nghiệm"
        />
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
                    const isDeleting = deletingId === lab.id;
                    const isBusy = isDeleting;
                    const canEditLab = Boolean(canManageOrg || lab.can_manage);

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
                        <td>
                          <Button
                            variant="outlined"
                            size="sm"
                            icon={canManageOrg ? "shield_person" : "group"}
                            onClick={() => setManagingLabId(lab.id)}
                          >
                            {canManageOrg ? "Phân công" : "Xem quản lý"}
                          </Button>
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
                            {showEditColumn && (
                              <>
                                <IconButton
                                  icon="edit"
                                  size="sm"
                                  disabled={!canEditLab || isBusy}
                                  onClick={() => handleOpenEdit(lab)}
                                  ariaLabel={`Sửa ${lab.name}`}
                                  title={
                                    !canEditLab
                                      ? "Bạn không phụ trách phòng này"
                                      : "Chỉnh sửa phòng"
                                  }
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
                const isDeleting = deletingId === lab.id;
                const isBusy = isDeleting;
                const canEditLab = Boolean(canManageOrg || lab.can_manage);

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
                      <Button
                        variant="outlined"
                        size="sm"
                        icon={canManageOrg ? "shield_person" : "group"}
                        onClick={() => setManagingLabId(lab.id)}
                      >
                        {canManageOrg ? "Phân công" : "Xem quản lý"}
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
                      {showEditColumn && (
                        <>
                          <IconButton
                            icon="edit"
                            size="sm"
                            disabled={!canEditLab || isBusy}
                            onClick={() => handleOpenEdit(lab)}
                            ariaLabel={`Sửa ${lab.name}`}
                            title={
                              !canEditLab
                                ? "Bạn không phụ trách phòng này"
                                : "Chỉnh sửa phòng"
                            }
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
            icon={!hasActiveFilters ? "science" : "search_off"}
            title={
              !hasActiveFilters
                ? "Chưa có phòng thí nghiệm nào"
                : "Không tìm thấy phòng thí nghiệm phù hợp"
            }
            description={
              !hasActiveFilters
                ? canManageOrg
                  ? "Tổ chức chưa có phòng thí nghiệm trực thuộc. Hãy tạo phòng thí nghiệm đầu tiên để bắt đầu quản lý."
                  : "Tổ chức hiện chưa có phòng thí nghiệm nào được khai báo."
                : "Không có phòng thí nghiệm nào khớp với từ khóa hoặc bộ lọc trạng thái hiện tại."
            }
            actions={
              hasActiveFilters ? (
                <Button
                  variant="outlined"
                  size="sm"
                  onClick={() => {
                    onSearchChange("");
                    onStatusFilterChange("ALL");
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
      </div>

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
        canAssign={canManageOrg}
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
