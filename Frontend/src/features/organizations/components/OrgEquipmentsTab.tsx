import { useMemo, useState } from "react";
import { SearchField, SegmentedControl, UICard } from "@/components/lg";
import { EquipmentApi } from "../api/EquipmentApi";
import { CategoryManagerModal } from "./CategoryManagerModal";
import { CreateEquipmentModal } from "./CreateEquipmentModal";
import { EditEquipmentModal } from "./EditEquipmentModal";
import { EquipmentDetailModal } from "./EquipmentDetailModal";
import { EquipmentQrModal } from "./EquipmentQrModal";
import { EquipmentQrScannerModal } from "./EquipmentQrScannerModal";
import { BorrowEquipmentModal } from "./BorrowEquipmentModal";
import { AuditHistoryModal } from "./AuditHistoryModal";
import { OrgBorrowsTab } from "./OrgBorrowsTab";
import type {
  EquipmentBorrowResponse,
  EquipmentCategoryResponse,
  EquipmentResponse,
  EquipmentStatus,
  LaboratoryResponse,
} from "../types/OrganizationType";
import type { UserProfile } from "../../auth/types/AuthType";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  Icon,
  IconButton,
  Select,
  Spinner,
  type BadgeTone,
} from "../../../components/ui";

interface OrgEquipmentsTabProps {
  organizationId: number;
  labs: LaboratoryResponse[];
  categories: EquipmentCategoryResponse[];
  equipments: EquipmentResponse[];
  loading: boolean;
  error: string | null;
  borrows: EquipmentBorrowResponse[];
  loadingBorrows: boolean;
  borrowsError: string | null;
  currentUser: UserProfile | null;
  canManageAnyBorrow: boolean;
  subView?: "list" | "borrows";
  onSubViewChange?: (subView: "list" | "borrows") => void;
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
  equipments,
  loading,
  error,
  borrows,
  loadingBorrows,
  borrowsError,
  currentUser,
  canManageAnyBorrow,
  subView,
  onSubViewChange,
  selectedLabIdFilter,
  onLabIdFilterChange,
  onRefresh,
  onRefreshBorrows,
  onBorrowCreated,
  onShowToast,
}: OrgEquipmentsTabProps) {
  const [internalSubView, setInternalSubView] = useState<"list" | "borrows">(
    "list"
  );
  const activeSubView = subView ?? internalSubView;
  const setSubView = (next: "list" | "borrows") => {
    setInternalSubView(next);
    onSubViewChange?.(next);
  };

  const activeBorrowsCount = useMemo(
    () =>
      borrows.filter(
        (b) =>
          b.status === "PENDING" ||
          b.status === "HANDED_OVER" ||
          b.status === "OVERDUE"
      ).length,
    [borrows]
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<EquipmentStatus | "ALL">(
    "ALL"
  );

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

  // QR scanner modal
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);

  const canManageAnyLab = useMemo(
    () => labs.some((l) => l.can_manage),
    [labs]
  );

  const availableCategories = useMemo(() => {
    if (!selectedLabIdFilter) return categories;
    return categories.filter((c) => c.laboratory_id === selectedLabIdFilter);
  }, [categories, selectedLabIdFilter]);

  const stats = useMemo(() => {
    const total = equipments.length;
    const available = equipments.filter((e) => e.status === "AVAILABLE").length;
    const borrowed = equipments.filter(
      (e) => e.status === "BORROWED" || e.borrowed_quantity > 0
    ).length;
    const unavailable = equipments.filter(
      (e) =>
        e.status === "MAINTENANCE" ||
        e.status === "BROKEN" ||
        e.maintenance_quantity > 0 ||
        e.broken_quantity > 0
    ).length;
    return { total, available, borrowed, unavailable };
  }, [equipments]);

  const filteredEquipments = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return equipments.filter((eq) => {
      if (selectedLabIdFilter && eq.laboratory_id !== selectedLabIdFilter) {
        return false;
      }
      if (
        categoryFilter !== "ALL" &&
        String(eq.category_id ?? "") !== categoryFilter
      ) {
        return false;
      }
      if (statusFilter !== "ALL") {
        if (statusFilter === "MAINTENANCE") {
          if (eq.status !== "MAINTENANCE" && eq.maintenance_quantity <= 0) {
            return false;
          }
        } else if (statusFilter === "BROKEN") {
          if (eq.status !== "BROKEN" && eq.broken_quantity <= 0) {
            return false;
          }
        } else if (statusFilter === "BORROWED") {
          if (eq.status !== "BORROWED" && eq.borrowed_quantity <= 0) {
            return false;
          }
        } else if (eq.status !== statusFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        eq.name.toLowerCase().includes(q) ||
        (eq.description || "").toLowerCase().includes(q) ||
        eq.qr_code.toLowerCase().includes(q) ||
        eq.laboratory_name.toLowerCase().includes(q)
      );
    });
  }, [
    equipments,
    selectedLabIdFilter,
    categoryFilter,
    statusFilter,
    searchQuery,
  ]);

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
    <div className="space-y-app-gap">
      {/* Sub-view Switcher: Danh sách thiết bị | Mượn thiết bị */}
      <SegmentedControl<"list" | "borrows">
        aria-label="Chế độ xem thiết bị"
        size="sm"
        value={activeSubView}
        onChange={setSubView}
        options={[
          {
            value: "list",
            label: `Danh sách thiết bị (${equipments.length})`,
          },
          {
            value: "borrows",
            label:
              activeBorrowsCount > 0
                ? `Mượn thiết bị (${activeBorrowsCount})`
                : "Mượn thiết bị",
          },
        ]}
      />

      {activeSubView === "borrows" ? (
        <OrgBorrowsTab
          organizationId={organizationId}
          borrows={borrows}
          loading={loadingBorrows}
          error={borrowsError}
          currentUser={currentUser}
          canManageAny={canManageAnyBorrow}
          onRefresh={onRefreshBorrows}
          onShowToast={onShowToast}
        />
      ) : (
        <>
          {/* Stats Row */}
          <div className="grid grid-cols-2 gap-app-gap xl:grid-cols-4">
            <UICard className="flex flex-col gap-1">
              <p className="text-ui-callout text-ink-2">Tổng thiết bị</p>
              <p className="text-ui-metric tabular-nums text-ink">
                {stats.total}
              </p>
            </UICard>
            <UICard className="flex flex-col gap-1">
              <p className="text-ui-callout text-ink-2">Sẵn sàng</p>
              <p className="text-ui-metric tabular-nums text-ink">
                {stats.available}
              </p>
            </UICard>
            <UICard className="flex flex-col gap-1">
              <p className="text-ui-callout text-ink-2">Đang được mượn</p>
              <p className="text-ui-metric tabular-nums text-ink">
                {stats.borrowed}
              </p>
            </UICard>
            <UICard className="flex flex-col gap-1">
              <p className="text-ui-callout text-ink-2">Bảo trì / Hư hỏng</p>
              <p className="text-ui-metric tabular-nums text-ink">
                {stats.unavailable}
              </p>
            </UICard>
          </div>

          {/* Toolbar */}
          <div className="space-y-3">
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div className="flex flex-1 flex-wrap items-center gap-2.5">
                <div className="min-w-[200px] flex-1 max-w-sm">
                  <SearchField
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="Tìm tên thiết bị, mô tả, mã QR…"
                  />
                </div>

                <Select
                  size="sm"
                  inlineLabel="Phòng:"
                  value={
                    selectedLabIdFilter ? String(selectedLabIdFilter) : "ALL"
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    onLabIdFilterChange(val === "ALL" ? null : Number(val));
                    setCategoryFilter("ALL");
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
                  onChange={(e) => setCategoryFilter(e.target.value)}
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
                  Quét / Tra cứu QR
                </Button>

                {canManageAnyLab && (
                  <>
                    <Button
                      variant="outlined"
                      size="sm"
                      icon="history"
                      onClick={() => setIsOrgHistoryOpen(true)}
                    >
                      Lịch sử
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

            <div className="flex flex-wrap items-center gap-2">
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
                  onClick={() => setStatusFilter(f.value)}
                />
              ))}
            </div>
          </div>

          {/* Equipment List */}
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
                  <Button
                    variant="outlined"
                    size="sm"
                    onClick={() => onRefresh()}
                  >
                    Thử lại
                  </Button>
                }
              />
            ) : filteredEquipments.length > 0 ? (
              <div className="divide-y divide-hairline">
                {filteredEquipments.map((eq) => {
                  const statusMeta = getStatusBadge(eq.status);
                  const borrowCheck = getBorrowEligibility(eq);

                  return (
                    <article
                      key={eq.id}
                      className="flex flex-col justify-between gap-4 p-card-ui lg:flex-row lg:items-center"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-ui-title-3 leading-snug text-ink break-words">
                            <button
                              type="button"
                              onClick={() => setDetailEquipment(eq)}
                              className="cursor-pointer text-left transition-colors hover:text-accent-strong"
                            >
                              {eq.name}
                            </button>
                          </h3>
                          <Badge tone={statusMeta.tone} icon={statusMeta.icon}>
                            {statusMeta.label}
                          </Badge>
                          <Badge tone="neutral">
                            {eq.tracking_type === "INDIVIDUAL"
                              ? "Cá thể"
                              : "Số lượng"}
                          </Badge>
                          {eq.category_name && (
                            <Badge tone="info">{eq.category_name}</Badge>
                          )}
                        </div>

                        {eq.description && (
                          <p className="line-clamp-2 text-ui-callout leading-relaxed text-ink-2">
                            {eq.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-ui-subhead text-ink-2">
                          <span className="inline-flex items-center gap-1">
                            <Icon
                              name="science"
                              size={13}
                              className="shrink-0 text-ink-3"
                            />
                            <span className="truncate">{eq.laboratory_name}</span>
                            {eq.laboratory_status === "INACTIVE" && (
                              <Badge tone="neutral">Phòng tạm ngưng</Badge>
                            )}
                          </span>

                          <span className="tabular-nums">
                            Khả dụng:{" "}
                            <span className="font-medium text-ink">
                              {eq.available_quantity} / {eq.quantity}
                            </span>
                          </span>

                          {eq.tracking_type === "QUANTITY" &&
                            (eq.borrowed_quantity > 0 ||
                              eq.maintenance_quantity > 0 ||
                              eq.broken_quantity > 0) && (
                              <span className="inline-flex flex-wrap items-center gap-1">
                                {eq.borrowed_quantity > 0 && (
                                  <Badge tone="warning">
                                    Mượn: {eq.borrowed_quantity}
                                  </Badge>
                                )}
                                {eq.maintenance_quantity > 0 && (
                                  <Badge tone="info">
                                    Bảo trì: {eq.maintenance_quantity}
                                  </Badge>
                                )}
                                {eq.broken_quantity > 0 && (
                                  <Badge tone="danger">
                                    Hư hỏng: {eq.broken_quantity}
                                  </Badge>
                                )}
                              </span>
                            )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <Button
                          variant="filled"
                          size="sm"
                          icon="swap_horiz"
                          disabled={!borrowCheck.canBorrow}
                          title={borrowCheck.reason}
                          onClick={() => setBorrowEquipment(eq)}
                        >
                          Mượn thiết bị
                        </Button>
                        <IconButton
                          icon="qr_code"
                          size="sm"
                          onClick={() => setQrEquipment(eq)}
                          ariaLabel={`Mã QR của ${eq.name}`}
                          title="Xem & in mã QR"
                        />
                        <IconButton
                          icon="visibility"
                          size="sm"
                          onClick={() => setDetailEquipment(eq)}
                          ariaLabel={`Chi tiết ${eq.name}`}
                          title="Xem chi tiết"
                        />
                        {eq.can_manage && (
                          <>
                            <IconButton
                              icon="history"
                              size="sm"
                              onClick={() => setHistoryEquipment(eq)}
                              ariaLabel={`Lịch sử ${eq.name}`}
                              title="Lịch sử thiết bị"
                            />
                            <IconButton
                              icon="edit"
                              size="sm"
                              onClick={() => setEditingEquipment(eq)}
                              ariaLabel={`Sửa ${eq.name}`}
                              title="Chỉnh sửa thiết bị"
                            />
                            <IconButton
                              icon="delete"
                              size="sm"
                              onClick={() => setEquipmentToDelete(eq)}
                              ariaLabel={`Xóa ${eq.name}`}
                              title="Xóa thiết bị"
                              className="text-danger-text hover:bg-danger/[0.12]"
                            />
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={equipments.length === 0 ? "devices" : "search_off"}
                title={
                  equipments.length === 0
                    ? "Chưa có thiết bị nào"
                    : "Không tìm thấy thiết bị phù hợp"
                }
                description={
                  equipments.length === 0
                    ? canManageAnyLab
                      ? "Hãy thêm thiết bị đầu tiên vào phòng thí nghiệm để bắt đầu quản lý và cho mượn."
                      : "Tổ chức chưa khai báo thiết bị nào."
                    : "Thử thay đổi bộ lọc phòng, danh mục, trạng thái hoặc từ khóa tìm kiếm."
                }
                actions={
                  equipments.length > 0 ? (
                    <Button
                      variant="outlined"
                      size="sm"
                      onClick={() => {
                        setSearchQuery("");
                        onLabIdFilterChange(null);
                        setCategoryFilter("ALL");
                        setStatusFilter("ALL");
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

          {/* Modals */}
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
        subtitle="100 sự kiện gần nhất trong phạm vi quản lý"
        filters={
          selectedLabIdFilter ? { lab_id: selectedLabIdFilter } : undefined
        }
        equipments={equipments}
        categories={categories}
        onClose={() => setIsOrgHistoryOpen(false)}
      />

      {/* Real QR Scanner Modal (Camera / Image / Manual) */}
      <EquipmentQrScannerModal
        isOpen={isQrScannerOpen}
        organizationId={organizationId}
        onClose={() => setIsQrScannerOpen(false)}
        onShowToast={onShowToast}
        onBorrow={(eq) => setBorrowEquipment(eq)}
        onViewDetail={(eq) => setDetailEquipment(eq)}
        onEdit={(eq) => setEditingEquipment(eq)}
        onChanged={async () => {
          await Promise.all([onRefresh(), onRefreshBorrows()]);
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
        </>
      )}
    </div>
  );
}
