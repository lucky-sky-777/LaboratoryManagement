import { useMemo, useState } from "react";
import { LaboratoryApi } from "../api/LaboratoryApi";
import { LaboratoryFormModal } from "./LaboratoryFormModal";
import type {
  LaboratoryResponse,
  LaboratoryStatus,
} from "../types/OrganizationType";
import { Button, FilterChip, Icon, Spinner } from "../../../components/ui";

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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[#c1c9be]/40 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-[#717971]">
            Tổng số phòng thí nghiệm
          </div>
          <div className="mt-1 text-2xl font-bold text-[#191c19]">
            {stats.total}
          </div>
        </div>
        <div className="rounded-2xl border border-[#c1c9be]/40 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-[#717971]">
            Đang hoạt động
          </div>
          <div className="mt-1 text-2xl font-bold text-[#166534]">
            {stats.active}
          </div>
        </div>
        <div className="rounded-2xl border border-[#c1c9be]/40 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-[#717971]">Tạm ngưng</div>
          <div className="mt-1 text-2xl font-bold text-[#414942]">
            {stats.inactive}
          </div>
        </div>
      </div>

      {/* Toolbar: Search, Status Filter Chips & Primary Action */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-3xl border border-[#c1c9be]/40 bg-white p-4 shadow-2xs">
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <div className="pointer-events-none absolute left-3.5 top-2.5 text-[#717971]">
              <Icon name="search" className="text-[18px]" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên, vị trí hoặc mô tả phòng..."
              className="w-full rounded-full border border-transparent bg-[#ecefe9] pl-10 pr-4 py-2 text-xs text-[#191c19] placeholder-[#717971] hover:border-[#0f6d3d]/30 hover:ring-1 hover:ring-[#0f6d3d]/20 focus:border-[#0f6d3d] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f6d3d]/20 transition-all duration-150"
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

      {/* Content Area: Loading / Error / Empty / Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-[#c1c9be]/40 bg-white py-16 text-[#717971] space-y-3">
          <Spinner size="lg" className="text-[#0f6d3d]" />
          <p className="text-xs font-medium">
            Đang tải danh sách phòng thí nghiệm...
          </p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-[#FEE2E2] bg-white p-10 text-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#991B1B]">
            <Icon name="error" size={24} />
          </div>
          <h3 className="text-sm font-bold text-[#191c19]">
            Không thể tải danh sách phòng thí nghiệm
          </h3>
          <p className="text-xs text-[#717971] max-w-md">{error}</p>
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
              <div
                key={lab.id}
                className="flex flex-col justify-between rounded-3xl border border-[#c1c9be]/40 bg-white p-5 shadow-2xs hover:border-[#0f6d3d]/40 transition-colors"
              >
                <div className="space-y-3">
                  {/* Card Header: Icon, Name, Status Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#0f6d3d]">
                        <Icon name="science" size={20} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[#191c19] leading-snug break-words">
                          {lab.name}
                        </h3>
                        {lab.location ? (
                          <div className="mt-1 flex items-center gap-1 text-xs text-[#647067]">
                            <Icon
                              name="pin"
                              size={14}
                              className="shrink-0 text-[#0f6d3d]"
                            />
                            <span className="truncate">{lab.location}</span>
                          </div>
                        ) : (
                          <div className="mt-1 text-xs text-[#8A948D]">
                            Chưa cập nhật vị trí
                          </div>
                        )}
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        isActive
                          ? "bg-[#DCFCE7] text-[#166534]"
                          : "bg-[#ecefe9] text-[#414942]"
                      }`}
                    >
                      <Icon
                        name={isActive ? "check_circle" : "error"}
                        size={13}
                      />
                      <span>{isActive ? "Hoạt động" : "Tạm ngưng"}</span>
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-[#414942] leading-relaxed line-clamp-3 min-h-[3.25rem]">
                    {lab.description ||
                      "Chưa có mô tả cho phòng thí nghiệm này."}
                  </p>
                </div>

                {/* Metadata & Actions */}
                <div className="mt-4 pt-3 border-t border-[#c1c9be]/30 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#717971]">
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
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#c1c9be] bg-white p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#0f6d3d] mb-3">
            <Icon
              name={labs.length === 0 ? "science" : "search_off"}
              size={28}
            />
          </div>
          <h3 className="text-base font-bold text-[#191c19]">
            {labs.length === 0
              ? "Chưa có phòng thí nghiệm nào"
              : "Không tìm thấy phòng thí nghiệm phù hợp"}
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#717971] max-w-md">
            {labs.length === 0
              ? canManage
                ? "Tổ chức chưa có phòng thí nghiệm trực thuộc. Hãy tạo phòng thí nghiệm đầu tiên để bắt đầu quản lý thiết bị và lịch sử dụng."
                : "Tổ chức hiện chưa có phòng thí nghiệm nào được khai báo."
              : "Không có phòng thí nghiệm nào khớp với từ khóa hoặc bộ lọc trạng thái hiện tại."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {labs.length > 0 ? (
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
            ) : null}
          </div>
        </div>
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
