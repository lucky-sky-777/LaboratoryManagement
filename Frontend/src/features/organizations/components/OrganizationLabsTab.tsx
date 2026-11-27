import { useMemo, useState } from "react";
import { LaboratoryApi } from "../api/LaboratoryApi";
import { LaboratoryFormModal } from "./LaboratoryFormModal";
import type {
  LaboratoryResponse,
  LaboratoryStatus,
} from "../types/OrganizationType";
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Icon,
  Spinner,
  StatCard,
} from "../../../components/ui";

interface OrganizationLabsTabProps {
  organizationId: number;
  labs: LaboratoryResponse[];
  loading: boolean;
  error: string | null;
  canManage: boolean;
  onRefresh: () => Promise<void> | void;
  onShowToast: (message: string) => void;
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
        onShowToast(res.message || "Cập nhật trạng thái thất bại.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Cập nhật trạng thái thất bại.";
      onShowToast(msg);
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (lab: LaboratoryResponse) => {
    if (
      !window.confirm(
        `XÁC NHẬN XÓA PHÒNG THÍ NGHIỆM:\nBạn có chắc chắn muốn xóa phòng thí nghiệm "${lab.name}"?\nHành động này không thể hoàn tác.`
      )
    ) {
      return;
    }

    setDeletingId(lab.id);
    try {
      const res = await LaboratoryApi.delete(organizationId, lab.id);
      if (res.success) {
        onShowToast(`Đã xóa phòng thí nghiệm "${lab.name}".`);
        await onRefresh();
      } else {
        onShowToast(res.message || "Xóa phòng thí nghiệm thất bại.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Xóa phòng thí nghiệm thất bại.";
      onShowToast(msg);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Tổng số phòng thí nghiệm"
          value={stats.total}
          icon="science"
          iconTone="primary"
        />
        <StatCard
          label="Đang hoạt động"
          value={stats.active}
          icon="check_circle"
          iconTone="success"
          valueClassName="text-success"
        />
        <StatCard
          label="Tạm ngưng"
          value={stats.inactive}
          icon="error"
          iconTone="neutral"
          valueClassName="text-muted-foreground"
        />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs">
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <div className="pointer-events-none absolute left-3.5 top-2.5 text-subtle-foreground">
              <Icon name="search" size={17} />
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Tìm phòng thí nghiệm theo tên, vị trí hoặc mô tả"
              placeholder="Tìm theo tên, vị trí hoặc mô tả phòng..."
              className="w-full h-9 rounded-xl border border-border bg-muted/70 pl-10 pr-4 text-xs text-foreground placeholder:text-subtle-foreground hover:border-border-strong focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 transition-all duration-150"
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
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card py-16 text-subtle-foreground space-y-3"
        >
          <Spinner size="lg" className="text-primary" />
          <p className="text-xs font-medium">
            Đang tải danh sách phòng thí nghiệm...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-4">
          <div className="max-w-md mx-auto">
            <Alert
              variant="error"
              title="Không thể tải danh sách phòng thí nghiệm"
              className="text-left"
            >
              {error}
            </Alert>
          </div>
          <Button variant="outlined" size="sm" onClick={() => onRefresh()}>
            Thử lại
          </Button>
        </div>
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
                className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-2xs hover:border-primary/30 hover:shadow-sm transition-all duration-150"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                        <Icon name="science" size={20} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-foreground leading-snug break-words">
                          {lab.name}
                        </h3>
                        {lab.location ? (
                          <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                            <Icon
                              name="pin"
                              size={13}
                              className="shrink-0 text-primary"
                            />
                            <span className="truncate">{lab.location}</span>
                          </div>
                        ) : (
                          <div className="mt-1 text-xs text-subtle-foreground">
                            Chưa cập nhật vị trí
                          </div>
                        )}
                      </div>
                    </div>

                    <Badge
                      variant={isActive ? "success" : "neutral"}
                      icon={isActive ? "check_circle" : "error"}
                    >
                      {isActive ? "Hoạt động" : "Tạm ngưng"}
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 min-h-[3.25rem]">
                    {lab.description ||
                      "Chưa có mô tả cho phòng thí nghiệm này."}
                  </p>
                </div>

                {/* Metadata & Actions */}
                <div className="mt-4 pt-3 border-t border-border space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-subtle-foreground">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Icon name="person" size={13} />
                      <span className="truncate">
                        {lab.creator_display_name ||
                          lab.creator_username ||
                          "Quản lý"}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0">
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

                      <div className="flex items-center gap-1.5">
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
                          onClick={() => handleDelete(lab)}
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
          iconTone="primary"
          title={
            labs.length === 0
              ? "Chưa có phòng thí nghiệm nào"
              : "Không tìm thấy phòng thí nghiệm phù hợp"
          }
          description={
            labs.length === 0
              ? canManage
                ? "Tổ chức chưa có phòng thí nghiệm trực thuộc. Hãy tạo phòng thí nghiệm đầu tiên để bắt đầu quản lý thiết bị và lịch sử dụng."
                : "Tổ chức hiện chưa có phòng thí nghiệm nào được khai báo."
              : "Không có phòng thí nghiệm nào khớp với từ khóa hoặc bộ lọc trạng thái hiện tại."
          }
          action={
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
    </div>
  );
}
