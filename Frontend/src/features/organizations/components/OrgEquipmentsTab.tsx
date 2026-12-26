import { useMemo, useState } from "react";
import { SearchField, UICard } from "@/components/lg";
import { EquipmentApi } from "../api/EquipmentApi";
import { CategoryManagerModal } from "./CategoryManagerModal";
import { CreateEquipmentModal } from "./CreateEquipmentModal";
import { EditEquipmentModal } from "./EditEquipmentModal";
import { EquipmentDetailModal } from "./EquipmentDetailModal";
import { EquipmentQrModal } from "./EquipmentQrModal";
import { EquipmentQrScannerModal } from "./EquipmentQrScannerModal";
import { BorrowEquipmentModal } from "./BorrowEquipmentModal";
import { AuditHistoryModal } from "./AuditHistoryModal";
import type {
  EquipmentCategoryResponse,
  EquipmentResponse,
  EquipmentStatus,
  LaboratoryResponse,
  Page,
} from "../types/OrganizationType";
import type { UserProfile } from "../../auth/types/AuthType";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  IconButton,
  Pagination,
  Select,
  Spinner,
  type BadgeTone,
} from "../../../components/ui";

interface OrgEquipmentsTabProps {
  organizationId: number;
  labs: LaboratoryResponse[];
  categories: EquipmentCategoryResponse[];
  equipmentsPage: Page<EquipmentResponse>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (cat: string) => void;
  statusFilter: EquipmentStatus | "ALL";
  onStatusFilterChange: (status: EquipmentStatus | "ALL") => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  loading: boolean;
  error: string | null;
  currentUser: UserProfile | null;
  selectedLabIdFilter: number | null;
  onLabIdFilterChange: (labId: number | null) => void;
  onRefresh: () => Promise<void> | void;
  onRefreshBorrows: () => Promise<void> | void;
  onBorrowCreated: () => Promise<void> | void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

function getStatusBadge(status: EquipmentStatus): {
  label: string;
  tone: BadgeTone;
  icon: string;
} {
  switch (status) {
    case "AVAILABLE":
      return { label: "Sẵn sàng", tone: "success", icon: "check_circle" };
    case "BORROWED":
      return { label: "Đang mượn", tone: "warning", icon: "swap_horiz" };
    case "MAINTENANCE":
      return { label: "Bảo trì", tone: "info", icon: "sliders" };
    case "BROKEN":
      return { label: "Hư hỏng", tone: "danger", icon: "error" };
  }
}

function getBorrowEligibility(eq: EquipmentResponse): {
  canBorrow: boolean;
  reason?: string;
} {
  if (eq.laboratory_status !== "ACTIVE") {
    return { canBorrow: false, reason: "Phòng thí nghiệm đang tạm ngưng" };
  }
  if (eq.status === "MAINTENANCE") {
    return { canBorrow: false, reason: "Thiết bị đang bảo trì" };
  }
  if (eq.status === "BROKEN") {
    return { canBorrow: false, reason: "Thiết bị đang hư hỏng" };
  }
  if (eq.status === "BORROWED" || eq.available_quantity <= 0) {
    return { canBorrow: false, reason: "Thiết bị đang được mượn hết" };
  }
  return { canBorrow: true };
}

export function OrgEquipmentsTab({
  organizationId,
  labs,
  categories,
  equipmentsPage,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  onPageChange,
  onPageSizeChange,
  loading,
  error,
  selectedLabIdFilter,
  onLabIdFilterChange,
  onRefresh,
  onRefreshBorrows,
  onBorrowCreated,
  onShowToast,
}: OrgEquipmentsTabProps) {
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] =
    useState<EquipmentResponse | null>(null);
  const [detailEquipment, setDetailEquipment] =
    useState<EquipmentResponse | null>(null);
  const [qrEquipment, setQrEquipment] = useState<EquipmentResponse | null>(
    null
  );
  const [borrowEquipment, setBorrowEquipment] =
    useState<EquipmentResponse | null>(null);
  const [equipmentToDelete, setEquipmentToDelete] =
    useState<EquipmentResponse | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [historyEquipment, setHistoryEquipment] =
    useState<EquipmentResponse | null>(null);
  const [isOrgHistoryOpen, setIsOrgHistoryOpen] = useState(false);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);

  const canManageAnyLab = useMemo(
    () => labs.some((l) => l.can_manage),
    [labs]
  );

  const availableCategories = useMemo(() => {
    if (!selectedLabIdFilter) return categories;
    return categories.filter((c) => c.laboratory_id === selectedLabIdFilter);
  }, [categories, selectedLabIdFilter]);

  const equipments = equipmentsPage.content;
  const filteredEquipments = equipments;
  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      selectedLabIdFilter ||
      categoryFilter !== "ALL" ||
      statusFilter !== "ALL"
  );

  const handleConfirmDelete = async () => {
    if (!equipmentToDelete) return;
    setDeletingId(equipmentToDelete.id);
    try {
      const res = await EquipmentApi.delete(
        organizationId,
        equipmentToDelete.laboratory_id,
        equipmentToDelete.id
      );
      if (res.success) {
        onShowToast(`Đã xóa thiết bị "${equipmentToDelete.name}".`, "info");
        setEquipmentToDelete(null);
        await onRefresh();
      } else {
        onShowToast(res.message || "Xóa thiết bị thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Xóa thiết bị thất bại.",
        "error"
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="space-y-2.5">
        <div className="flex flex-col justify-between gap-2.5 lg:flex-row lg:items-center">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="min-w-[200px] max-w-xs flex-1">
              <SearchField
                value={searchQuery}
                onChange={onSearchChange}
                placeholder="Tìm tên thiết bị, mô tả, mã QR…"
              />
            </div>

            <Select
              size="sm"
              inlineLabel="Phòng:"
              value={selectedLabIdFilter ? String(selectedLabIdFilter) : "ALL"}
              onChange={(e) => {
                const val = e.target.value;
                onLabIdFilterChange(val === "ALL" ? null : Number(val));
                onCategoryFilterChange("ALL");
              }}
              options={[
                { value: "ALL", label: "Tất cả phòng" },
                ...labs.map((l) => ({
                  value: String(l.id),
                  label: l.name,
                })),
              ]}
            />

            <Select
              size="sm"
              inlineLabel="Danh mục:"
              value={categoryFilter}
              onChange={(e) => onCategoryFilterChange(e.target.value)}
              options={[
                { value: "ALL", label: "Tất cả danh mục" },
                ...availableCategories.map((c) => ({
                  value: String(c.id),
                  label: selectedLabIdFilter
                    ? c.name
                    : `${c.name} (${c.laboratory_name})`,
                })),
              ]}
            />
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              variant="outlined"
              size="sm"
              icon="qr_code"
              onClick={() => setIsQrScannerOpen(true)}
            >
              Quét QR
            </Button>

            {canManageAnyLab && (
              <>
                <Button
                  variant="outlined"
                  size="sm"
                  icon="history"
                  onClick={() => setIsOrgHistoryOpen(true)}
                >
                  Nhật ký
                </Button>
                <Button
                  variant="outlined"
                  size="sm"
                  icon="category"
                  onClick={() => setIsCategoryModalOpen(true)}
                >
                  Danh mục
                </Button>
                <Button
                  variant="filled"
                  size="sm"
                  icon="add"
                  onClick={() => setIsCreateOpen(true)}
                >
                  Thêm thiết bị
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { value: "ALL", label: "Tất cả" },
              { value: "AVAILABLE", label: "Sẵn sàng" },
              { value: "BORROWED", label: "Đang mượn" },
              { value: "MAINTENANCE", label: "Bảo trì" },
              { value: "BROKEN", label: "Hư hỏng" },
            ] as Array<{ value: EquipmentStatus | "ALL"; label: string }>
          ).map((f) => (
            <FilterChip
              key={f.value}
              label={f.label}
              selected={statusFilter === f.value}
              onClick={() => onStatusFilterChange(f.value)}
            />
          ))}
        </div>
      </div>

      {/* Inventory Table / List */}
      <div className="space-y-3">
        <Pagination
          page={equipmentsPage.number}
          totalPages={equipmentsPage.totalPages}
          totalElements={equipmentsPage.totalElements}
          pageSize={equipmentsPage.size}
          disabled={loading}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          itemLabel="thiết bị"
        />
        <UICard padded={false}>
        {loading ? (
          <div className="flex flex-col items-center justify-center space-y-3 py-16 text-ink-2">
            <Spinner size="lg" className="text-accent-strong" />
            <p className="text-ui-body font-medium">
              Đang tải danh sách thiết bị…
            </p>
          </div>
        ) : error ? (
          <EmptyState
            icon="error"
            tone="danger"
            title="Không thể tải danh sách thiết bị"
            description={error}
            actions={
              <Button variant="outlined" size="sm" onClick={() => onRefresh()}>
                Thử lại
              </Button>
            }
          />
        ) : filteredEquipments.length > 0 ? (
          <>
            {/* Desktop Inventory Table */}
            <div className="hidden md:block lg-table__scroll">
              <table className="lg-table">
                <caption className="sr-only">
                  Danh mục thiết bị trong tổ chức
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Thiết bị</th>
                    <th scope="col">Phòng / Danh mục</th>
                    <th scope="col">Loại</th>
                    <th scope="col" data-align="end">
                      Khả dụng
                    </th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col" data-align="end">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEquipments.map((eq) => {
                    const statusMeta = getStatusBadge(eq.status);
                    const borrowCheck = getBorrowEligibility(eq);

                    return (
                      <tr key={eq.id}>
                        <td className="!whitespace-normal py-3 max-w-xs">
                          <button
                            type="button"
                            onClick={() => setDetailEquipment(eq)}
                            className="cursor-pointer text-left font-medium text-ink transition-colors hover:text-accent-strong"
                          >
                            {eq.name}
                          </button>
                          {eq.description && (
                            <p className="mt-0.5 line-clamp-1 text-ui-caption text-ink-2">
                              {eq.description}
                            </p>
                          )}
                        </td>
                        <td className="!whitespace-normal py-3">
                          <div className="flex items-center gap-1.5 text-ui-callout text-ink">
                            <span className="truncate">{eq.laboratory_name}</span>
                            {eq.laboratory_status === "INACTIVE" && (
                              <Badge tone="neutral">Tạm ngưng</Badge>
                            )}
                          </div>
                          {eq.category_name && (
                            <div className="text-ui-caption text-ink-2">
                              {eq.category_name}
                            </div>
                          )}
                        </td>
                        <td>
                          <Badge tone="neutral">
                            {eq.tracking_type === "INDIVIDUAL"
                              ? "Cá thể"
                              : "Số lượng"}
                          </Badge>
                        </td>
                        <td data-align="end" className="tabular-nums">
                          <span className="font-medium text-ink">
                            {eq.available_quantity}
                          </span>
                          <span className="text-ink-3"> / {eq.quantity}</span>
                          {eq.tracking_type === "QUANTITY" &&
                            (eq.borrowed_quantity > 0 ||
                              eq.maintenance_quantity > 0 ||
                              eq.broken_quantity > 0) && (
                              <div className="mt-0.5 text-ui-caption text-ink-2">
                                {eq.borrowed_quantity > 0 &&
                                  `Mượn ${eq.borrowed_quantity} `}
                                {eq.maintenance_quantity > 0 &&
                                  `BT ${eq.maintenance_quantity} `}
                                {eq.broken_quantity > 0 &&
                                  `Hỏng ${eq.broken_quantity}`}
                              </div>
                            )}
                        </td>
                        <td>
                          <Badge tone={statusMeta.tone} icon={statusMeta.icon}>
                            {statusMeta.label}
                          </Badge>
                        </td>
                        <td data-align="end">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="filled"
                              size="sm"
                              icon="swap_horiz"
                              disabled={!borrowCheck.canBorrow}
                              title={borrowCheck.reason}
                              onClick={() => setBorrowEquipment(eq)}
                            >
                              Mượn
                            </Button>
                            <IconButton
                              icon="visibility"
                              size="sm"
                              onClick={() => setDetailEquipment(eq)}
                              ariaLabel={`Chi tiết ${eq.name}`}
                              title="Xem chi tiết (Drawer)"
                            />
                            <IconButton
                              icon="qr_code"
                              size="sm"
                              onClick={() => setQrEquipment(eq)}
                              ariaLabel={`Mã QR của ${eq.name}`}
                              title="Xem & in tem QR"
                            />
                            {canManageAnyLab && (
                              <>
                                <IconButton
                                  icon="history"
                                  size="sm"
                                  disabled={!eq.can_manage}
                                  onClick={() => setHistoryEquipment(eq)}
                                  ariaLabel={`Lịch sử ${eq.name}`}
                                  title={
                                    !eq.can_manage
                                      ? "Bạn không phụ trách phòng chứa thiết bị này"
                                      : "Lịch sử thiết bị"
                                  }
                                />
                                <IconButton
                                  icon="edit"
                                  size="sm"
                                  disabled={!eq.can_manage}
                                  onClick={() => setEditingEquipment(eq)}
                                  ariaLabel={`Sửa ${eq.name}`}
                                  title={
                                    !eq.can_manage
                                      ? "Bạn không phụ trách phòng chứa thiết bị này"
                                      : "Chỉnh sửa thiết bị"
                                  }
                                />
                                <IconButton
                                  icon="delete"
                                  size="sm"
                                  disabled={!eq.can_manage}
                                  onClick={() => setEquipmentToDelete(eq)}
                                  ariaLabel={`Xóa ${eq.name}`}
                                  title={
                                    !eq.can_manage
                                      ? "Bạn không phụ trách phòng chứa thiết bị này"
                                      : "Xóa thiết bị"
                                  }
                                  className="text-danger-text hover:bg-danger/[0.12]"
                                />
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
              {filteredEquipments.map((eq) => {
                const statusMeta = getStatusBadge(eq.status);
                const borrowCheck = getBorrowEligibility(eq);

                return (
                  <article key={eq.id} className="space-y-2.5 p-card-ui">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailEquipment(eq)}
                        className="cursor-pointer text-left text-ui-headline text-ink hover:text-accent-strong"
                      >
                        {eq.name}
                      </button>
                      <Badge tone={statusMeta.tone} icon={statusMeta.icon}>
                        {statusMeta.label}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-ui-caption text-ink-2">
                      <span>{eq.laboratory_name}</span>
                      {eq.category_name && (
                        <>
                          <span>·</span>
                          <span>{eq.category_name}</span>
                        </>
                      )}
                      <span>·</span>
                      <span className="tabular-nums font-medium text-ink">
                        Sẵn sàng {eq.available_quantity}/{eq.quantity}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <Button
                        variant="filled"
                        size="sm"
                        icon="swap_horiz"
                        disabled={!borrowCheck.canBorrow}
                        title={borrowCheck.reason}
                        onClick={() => setBorrowEquipment(eq)}
                      >
                        Mượn
                      </Button>
                      <Button
                        variant="outlined"
                        size="sm"
                        onClick={() => setDetailEquipment(eq)}
                      >
                        Chi tiết
                      </Button>
                      <IconButton
                        icon="qr_code"
                        size="sm"
                        onClick={() => setQrEquipment(eq)}
                        ariaLabel={`Mã QR của ${eq.name}`}
                      />
                      {canManageAnyLab && (
                        <>
                          <IconButton
                            icon="edit"
                            size="sm"
                            disabled={!eq.can_manage}
                            onClick={() => setEditingEquipment(eq)}
                            ariaLabel={`Sửa ${eq.name}`}
                            title={
                              !eq.can_manage
                                ? "Bạn không phụ trách phòng chứa thiết bị này"
                                : "Chỉnh sửa thiết bị"
                            }
                          />
                          <IconButton
                            icon="delete"
                            size="sm"
                            disabled={!eq.can_manage}
                            onClick={() => setEquipmentToDelete(eq)}
                            ariaLabel={`Xóa ${eq.name}`}
                            title={
                              !eq.can_manage
                                ? "Bạn không phụ trách phòng chứa thiết bị này"
                                : "Xóa thiết bị"
                            }
                            className="text-danger-text hover:bg-danger/[0.12]"
                          />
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
            icon={!hasActiveFilters ? "devices" : "search_off"}
            title={
              !hasActiveFilters
                ? "Chưa có thiết bị nào"
                : "Không tìm thấy thiết bị phù hợp"
            }
            description={
              !hasActiveFilters
                ? canManageAnyLab
                  ? "Hãy thêm thiết bị đầu tiên vào phòng thí nghiệm để bắt đầu quản lý và cho mượn."
                  : "Tổ chức chưa khai báo thiết bị nào."
                : "Thử thay đổi bộ lọc phòng, danh mục, trạng thái hoặc từ khóa tìm kiếm."
            }
            actions={
              hasActiveFilters ? (
                <Button
                  variant="outlined"
                  size="sm"
                  onClick={() => {
                    onSearchChange("");
                    onLabIdFilterChange(null);
                    onCategoryFilterChange("ALL");
                    onStatusFilterChange("ALL");
                  }}
                >
                  Xóa bộ lọc
                </Button>
              ) : canManageAnyLab ? (
                <Button
                  variant="filled"
                  size="sm"
                  icon="add"
                  onClick={() => setIsCreateOpen(true)}
                >
                  Thêm thiết bị đầu tiên
                </Button>
              ) : null
            }
          />
        )}
        </UICard>
      </div>

      {/* Modals & Drawers */}
      {isCategoryModalOpen && (
        <CategoryManagerModal
          isOpen={isCategoryModalOpen}
          organizationId={organizationId}
          labs={labs}
          categories={categories}
          defaultLabId={selectedLabIdFilter}
          onClose={() => setIsCategoryModalOpen(false)}
          onUpdated={onRefresh}
          onShowToast={onShowToast}
        />
      )}

      {isCreateOpen && (
        <CreateEquipmentModal
          isOpen={isCreateOpen}
          organizationId={organizationId}
          labs={labs}
          categories={categories}
          defaultLabId={selectedLabIdFilter}
          onClose={() => setIsCreateOpen(false)}
          onSaved={async (msg) => {
            onShowToast(msg);
            await onRefresh();
          }}
        />
      )}

      {editingEquipment && (
        <EditEquipmentModal
          key={`eq-edit-${editingEquipment.id}`}
          isOpen={Boolean(editingEquipment)}
          organizationId={organizationId}
          categories={categories}
          equipment={editingEquipment}
          onClose={() => setEditingEquipment(null)}
          onSaved={async (msg) => {
            onShowToast(msg);
            await onRefresh();
          }}
        />
      )}

      <EquipmentDetailModal
        isOpen={Boolean(detailEquipment)}
        equipment={detailEquipment}
        onClose={() => setDetailEquipment(null)}
        onBorrow={(eq) => setBorrowEquipment(eq)}
        onOpenQr={(eq) => setQrEquipment(eq)}
        onEdit={(eq) => setEditingEquipment(eq)}
        onViewHistory={(eq) => setHistoryEquipment(eq)}
        onDelete={(eq) => setEquipmentToDelete(eq)}
      />

      <EquipmentQrModal
        isOpen={Boolean(qrEquipment)}
        equipment={qrEquipment}
        onClose={() => setQrEquipment(null)}
        onShowToast={onShowToast}
        onRegenerated={async (updated) => {
          setQrEquipment(updated);
          await onRefresh();
        }}
      />

      {borrowEquipment && (
        <BorrowEquipmentModal
          key={`borrow-${borrowEquipment.id}`}
          isOpen={Boolean(borrowEquipment)}
          organizationId={organizationId}
          equipment={borrowEquipment}
          onClose={() => setBorrowEquipment(null)}
          onCreated={onBorrowCreated}
          onShowToast={onShowToast}
        />
      )}

      <AuditHistoryModal
        isOpen={Boolean(historyEquipment)}
        organizationId={organizationId}
        title={`Lịch sử thiết bị: ${historyEquipment?.name || ""}`}
        subtitle={historyEquipment?.laboratory_name}
        filters={
          historyEquipment
            ? { entity_type: "EQUIPMENT", entity_id: historyEquipment.id }
            : undefined
        }
        equipments={equipments}
        categories={categories}
        onClose={() => setHistoryEquipment(null)}
      />

      <AuditHistoryModal
        isOpen={isOrgHistoryOpen}
        organizationId={organizationId}
        title="Nhật ký hoạt động thiết bị & mượn trả"
        subtitle="Lịch sử thao tác trong phạm vi quản lý"
        filters={
          selectedLabIdFilter ? { lab_id: selectedLabIdFilter } : undefined
        }
        equipments={equipments}
        categories={categories}
        onClose={() => setIsOrgHistoryOpen(false)}
      />

      <EquipmentQrScannerModal
        isOpen={isQrScannerOpen}
        organizationId={organizationId}
        onClose={() => setIsQrScannerOpen(false)}
        onShowToast={onShowToast}
        onBorrow={(eq) => setBorrowEquipment(eq)}
        onViewDetail={(eq) => setDetailEquipment(eq)}
        onEdit={(eq) => setEditingEquipment(eq)}
        onChanged={async () => {
          await onRefreshBorrows();
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(equipmentToDelete)}
        onClose={() => setEquipmentToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa thiết bị"
        description={`Bạn có chắc chắn muốn xóa thiết bị "${
          equipmentToDelete?.name || ""
        }"?\nCác yêu cầu mượn liên quan cũng sẽ bị xóa.`}
        confirmLabel="Xóa thiết bị"
        tone="danger"
        loading={
          equipmentToDelete !== null && deletingId === equipmentToDelete.id
        }
      />
    </div>
  );
}
