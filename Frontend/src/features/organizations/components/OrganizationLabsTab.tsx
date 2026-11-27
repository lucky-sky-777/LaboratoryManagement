import { useMemo, useState } from "react";
import { LaboratoryApi } from "../api/LaboratoryApi";
import { LaboratoryFormModal } from "./LaboratoryFormModal";
import type {
  LaboratoryResponse,
  LaboratoryStatus,
} from "../types/OrganizationType";
import {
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
  loading: boolean;
  error: string | null;
  canManage: boolean;
  onRefresh: () => Promise<void> | void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

export function OrganizationLabsTab({
  organizationId,
  labs,
  loading,
  error,
  canManage,
  onRefresh,
  onShowToast,
}: OrganizationLabsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<LaboratoryStatus | "ALL">(
    "ALL"
  );

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLab, setEditingLab] = useState<LaboratoryResponse | null>(null);
  const [labToDelete, setLabToDelete] = useState<LaboratoryResponse | null>(
    null
  );
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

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
    setEditingLab(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (lab: LaboratoryResponse) => {
    setEditingLab(lab);
    setIsFormOpen(true);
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

        {canManage && (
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

                  <p className="text-xs text-[var(--color-ink-secondary)] leading-relaxed line-clamp-3 min-h-[3.25rem]">
                    {lab.description ||
                      "Chưa có mô tả cho phòng thí nghiệm này."}
                  </p>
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

                  {canManage && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <Button
                        variant="outlined"
                        size="sm"
                        loading={isToggling}
                        disabled={isBusy}
                        onClick={() => handleToggleStatus(lab)}
                      >
                        {isActive ? "Tạm ngưng" : "Kích hoạt"}
                      </Button>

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
                      </div>
                    </div>
                  )}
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
              ? canManage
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
            ) : canManage ? (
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

      {/* Create / Edit Modal */}
      {isFormOpen && (
        <LaboratoryFormModal
          key={editingLab ? `edit-${editingLab.id}` : "create"}
          isOpen={isFormOpen}
          organizationId={organizationId}
          laboratory={editingLab}
          onClose={() => {
            setIsFormOpen(false);
            setEditingLab(null);
          }}
          onSaved={handleSaved}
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
    </div>
  );
}
