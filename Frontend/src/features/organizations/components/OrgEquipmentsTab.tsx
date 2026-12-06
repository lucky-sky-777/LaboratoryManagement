import { useMemo, useState } from "react";
import { EquipmentApi } from "../api/EquipmentApi";
import { CategoryManagerModal } from "./CategoryManagerModal";
import { EquipmentFormModal } from "./EquipmentFormModal";
import { EquipmentQrModal } from "./EquipmentQrModal";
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
  Modal,
  Select,
  Spinner,
  TextField,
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
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] =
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

  // QR lookup modal
  const [isQrLookupOpen, setIsQrLookupOpen] = useState(false);
  const [qrLookupCode, setQrLookupCode] = useState("");
  const [qrLookupLoading, setQrLookupLoading] = useState(false);
  const [qrLookupError, setQrLookupError] = useState<string | null>(null);
  const [qrLookupResult, setQrLookupResult] =
    useState<EquipmentResponse | null>(null);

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
    const borrowed = equipments.filter((e) => e.status === "BORROWED").length;
    const unavailable = equipments.filter(
      (e) => e.status === "MAINTENANCE" || e.status === "BROKEN"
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
      if (statusFilter !== "ALL" && eq.status !== statusFilter) {
        return false;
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

  const handleQrLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = qrLookupCode.trim();
    if (!trimmed) {
      setQrLookupError("Vui lòng nhập hoặc dán mã QR.");
      return;
    }
    setQrLookupLoading(true);
    setQrLookupError(null);
    setQrLookupResult(null);
    try {
      const res = await EquipmentApi.getByQrCode(organizationId, trimmed);
      if (res.success && res.data) {
        setQrLookupResult(res.data);
      } else {
        setQrLookupError(res.message || "Không tìm thấy thiết bị với mã QR này.");
      }
    } catch (err: unknown) {
      setQrLookupError(
        err instanceof Error
          ? err.message
          : "Không tìm thấy thiết bị với mã QR này."
      );
    } finally {
      setQrLookupLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-view Switcher: Danh sách thiết bị | Mượn thiết bị */}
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
          <Icon name="devices" size={15} />
          <span>Danh sách thiết bị</span>
          <span className="rounded-full bg-[var(--color-surface)]/80 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-none text-[var(--color-ink-secondary)]">
            {equipments.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSubView("borrows")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
            activeSubView === "borrows"
              ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
              : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          }`}
        >
          <Icon name="swap_horiz" size={15} />
          <span>Mượn thiết bị</span>
          {activeBorrowsCount > 0 && (
            <span className="rounded-full bg-[var(--color-brand)] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-none text-white">
              {activeBorrowsCount}
            </span>
          )}
        </button>
      </div>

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
          {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Tổng thiết bị
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-ink)]">
            {stats.total}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Sẵn sàng
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-brand)]">
            {stats.available}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Đang được mượn
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-warning-ink)]">
            {stats.borrowed}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Bảo trì / Hư hỏng
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-danger-ink)]">
            {stats.unavailable}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Icon
                name="search"
                size={17}
                className="pointer-events-none absolute left-3 top-2.5 text-[var(--color-ink-muted)]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên thiết bị, mô tả, mã QR…"
                aria-label="Tìm thiết bị"
                className="w-full h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] pl-9.5 pr-4 text-xs sm:text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
              />
            </div>

            <Select
              size="sm"
              inlineLabel="Phòng:"
              value={selectedLabIdFilter ? String(selectedLabIdFilter) : "ALL"}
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

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="outlined"
              size="sm"
              icon="qr_code"
              onClick={() => {
                setQrLookupCode("");
                setQrLookupError(null);
                setQrLookupResult(null);
                setIsQrLookupOpen(true);
              }}
            >
              Tra cứu QR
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
                  onClick={() => {
                    setEditingEquipment(null);
                    setIsFormOpen(true);
                  }}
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

      {/* Equipment Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-16 text-[var(--color-ink-muted)] space-y-3">
          <Spinner size="lg" className="text-[var(--color-brand)]" />
          <p className="text-sm font-medium">Đang tải danh sách thiết bị…</p>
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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredEquipments.map((eq) => {
            const statusMeta = getStatusBadge(eq.status);
            const borrowCheck = getBorrowEligibility(eq);

            return (
              <article
                key={eq.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xs transition-colors duration-150 hover:border-[var(--color-border-strong)]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <Badge tone="neutral">
                          {eq.tracking_type === "INDIVIDUAL"
                            ? "Cá thể"
                            : "Số lượng"}
                        </Badge>
                        {eq.category_name && (
                          <Badge tone="info">{eq.category_name}</Badge>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-[var(--color-ink)] leading-snug break-words">
                        {eq.name}
                      </h3>
                      <div className="mt-1 flex items-center gap-1 text-xs text-[var(--color-ink-muted)]">
                        <Icon
                          name="science"
                          size={13}
                          className="text-[var(--color-brand)] shrink-0"
                        />
                        <span className="truncate">{eq.laboratory_name}</span>
                        {eq.laboratory_status === "INACTIVE" && (
                          <Badge tone="neutral">Phòng tạm ngưng</Badge>
                        )}
                      </div>
                    </div>

                    <Badge tone={statusMeta.tone} icon={statusMeta.icon}>
                      {statusMeta.label}
                    </Badge>
                  </div>

                  <p className="text-xs text-[var(--color-ink-secondary)] leading-relaxed line-clamp-2 min-h-[2.25rem]">
                    {eq.description || "Chưa có mô tả chi tiết cho thiết bị này."}
                  </p>

                  <div className="flex items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-xs">
                    <span className="text-[var(--color-ink-muted)]">
                      Khả dụng / Tổng số:
                    </span>
                    <span className="font-bold tabular-nums text-[var(--color-ink)]">
                      {eq.available_quantity} / {eq.quantity}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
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
                      title="Xem mã QR"
                    />
                  </div>

                  {eq.can_manage && (
                    <div className="flex items-center gap-0.5">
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
                        onClick={() => {
                          setEditingEquipment(eq);
                          setIsFormOpen(true);
                        }}
                        ariaLabel={`Sửa ${eq.name}`}
                        title="Chỉnh sửa thiết bị"
                      />
                      <IconButton
                        icon="delete"
                        size="sm"
                        onClick={() => setEquipmentToDelete(eq)}
                        ariaLabel={`Xóa ${eq.name}`}
                        title="Xóa thiết bị"
                        className="text-[var(--color-danger-ink)] hover:bg-[var(--color-danger-bg)]"
                      />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={equipments.length === 0 ? "devices" : "search_off"}
          tone={equipments.length === 0 ? "brand" : "neutral"}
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
                onClick={() => {
                  setEditingEquipment(null);
                  setIsFormOpen(true);
                }}
              >
                Thêm thiết bị đầu tiên
              </Button>
            ) : null
          }
        />
      )}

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

      {isFormOpen && (
        <EquipmentFormModal
          key={editingEquipment ? `eq-${editingEquipment.id}` : "eq-new"}
          isOpen={isFormOpen}
          organizationId={organizationId}
          labs={labs}
          categories={categories}
          equipment={editingEquipment}
          defaultLabId={selectedLabIdFilter}
          onClose={() => {
            setIsFormOpen(false);
            setEditingEquipment(null);
          }}
          onSaved={async (msg) => {
            onShowToast(msg);
            await onRefresh();
          }}
        />
      )}

      <EquipmentQrModal
        isOpen={Boolean(qrEquipment)}
        equipment={qrEquipment}
        onClose={() => setQrEquipment(null)}
        onShowToast={onShowToast}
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

      {/* QR Code Lookup Modal */}
      <Modal
        isOpen={isQrLookupOpen}
        onClose={() => setIsQrLookupOpen(false)}
        title="Tra cứu nhanh bằng mã QR"
        subtitle="Nhập hoặc quét chuỗi mã QR của thiết bị trong tổ chức"
        icon="qr_code"
        iconTone="brand"
        maxWidthClass="max-w-md"
        footer={
          <Button variant="outlined" onClick={() => setIsQrLookupOpen(false)}>
            Đóng
          </Button>
        }
      >
        <div className="space-y-4">
          <form onSubmit={handleQrLookup} className="flex gap-2 items-end">
            <div className="flex-1">
              <TextField
                label="Mã QR thiết bị"
                value={qrLookupCode}
                onChange={(e) => {
                  setQrLookupCode(e.target.value);
                  if (qrLookupError) setQrLookupError(null);
                }}
                placeholder="Dán mã QR UUID…"
                leadingIcon="qr_code"
              />
            </div>
            <Button
              type="submit"
              variant="filled"
              icon="search"
              loading={qrLookupLoading}
            >
              Tra cứu
            </Button>
          </form>

          {qrLookupError && (
            <div className="rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3 text-xs text-[var(--color-danger-ink)]">
              {qrLookupError}
            </div>
          )}

          {qrLookupResult && (
            <div className="rounded-xl border border-[var(--color-success-border)] bg-[var(--color-brand-soft)]/30 p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[var(--color-ink)]">
                    {qrLookupResult.name}
                  </div>
                  <div className="text-xs text-[var(--color-ink-muted)]">
                    {qrLookupResult.laboratory_name}
                    {qrLookupResult.category_name
                      ? ` · ${qrLookupResult.category_name}`
                      : ""}
                  </div>
                </div>
                <Badge tone={getStatusBadge(qrLookupResult.status).tone}>
                  {getStatusBadge(qrLookupResult.status).label}
                </Badge>
              </div>
              <div className="text-xs text-[var(--color-ink-secondary)]">
                Khả dụng:{" "}
                <strong>
                  {qrLookupResult.available_quantity} /{" "}
                  {qrLookupResult.quantity}
                </strong>
              </div>
              <div className="flex justify-end pt-1">
                {(() => {
                  const qrBorrowCheck = getBorrowEligibility(qrLookupResult);
                  return (
                    <Button
                      variant="filled"
                      size="sm"
                      icon="swap_horiz"
                      disabled={!qrBorrowCheck.canBorrow}
                      title={qrBorrowCheck.reason}
                      onClick={() => {
                        setIsQrLookupOpen(false);
                        setBorrowEquipment(qrLookupResult);
                      }}
                    >
                      Mượn thiết bị
                    </Button>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      </Modal>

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
