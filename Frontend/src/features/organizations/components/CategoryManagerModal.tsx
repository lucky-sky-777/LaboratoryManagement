import { useMemo, useState } from "react";
import { EquipmentCategoryApi } from "../api/EquipmentCategoryApi";
import type {
  EquipmentCategoryResponse,
  LaboratoryResponse,
} from "../types/OrganizationType";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Icon,
  IconButton,
  Modal,
  Select,
  TextField,
} from "../../../components/ui";

interface CategoryManagerModalProps {
  isOpen: boolean;
  organizationId: number;
  labs: LaboratoryResponse[];
  categories: EquipmentCategoryResponse[];
  defaultLabId?: number | null;
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

export function CategoryManagerModal({
  isOpen,
  organizationId,
  labs,
  categories,
  defaultLabId,
  onClose,
  onUpdated,
  onShowToast,
}: CategoryManagerModalProps) {
  const manageableLabs = useMemo(
    () => labs.filter((l) => l.can_manage),
    [labs]
  );

  const [selectedLabId, setSelectedLabId] = useState<string>(() => {
    if (defaultLabId && manageableLabs.some((l) => l.id === defaultLabId)) {
      return String(defaultLabId);
    }
    return manageableLabs[0] ? String(manageableLabs[0].id) : "";
  });

  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [categoryToDelete, setCategoryToDelete] =
    useState<EquipmentCategoryResponse | null>(null);
  const [busy, setBusy] = useState(false);

  const labCategories = useMemo(
    () =>
      categories.filter(
        (c) => selectedLabId && c.laboratory_id === Number(selectedLabId)
      ),
    [categories, selectedLabId]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLabId || !newName.trim()) return;
    setBusy(true);
    try {
      const res = await EquipmentCategoryApi.create(
        organizationId,
        Number(selectedLabId),
        { name: newName.trim() }
      );
      if (res.success) {
        onShowToast(`Đã thêm danh mục "${newName.trim()}"!`);
        setNewName("");
        await onUpdated();
      } else {
        onShowToast(res.message || "Tạo danh mục thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Tạo danh mục thất bại.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (categoryId: number) => {
    if (!selectedLabId || !editingName.trim()) return;
    setBusy(true);
    try {
      const res = await EquipmentCategoryApi.update(
        organizationId,
        Number(selectedLabId),
        categoryId,
        { name: editingName.trim() }
      );
      if (res.success) {
        onShowToast("Đã cập nhật tên danh mục!");
        setEditingId(null);
        setEditingName("");
        await onUpdated();
      } else {
        onShowToast(res.message || "Cập nhật danh mục thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Cập nhật danh mục thất bại.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedLabId || !categoryToDelete) return;
    setBusy(true);
    try {
      const res = await EquipmentCategoryApi.delete(
        organizationId,
        Number(selectedLabId),
        categoryToDelete.id
      );
      if (res.success) {
        onShowToast(`Đã xóa danh mục "${categoryToDelete.name}".`, "info");
        setCategoryToDelete(null);
        await onUpdated();
      } else {
        onShowToast(res.message || "Xóa danh mục thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Xóa danh mục thất bại.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Quản lý danh mục thiết bị"
      subtitle="Danh mục phân loại được quản lý riêng theo từng phòng thí nghiệm"
      icon="category"
      iconTone="brand"
      maxWidthClass="max-w-lg"
      footer={
        <Button variant="outlined" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      <div className="space-y-4">
        {manageableLabs.length === 0 ? (
          <EmptyState
            icon="science"
            title="Chưa có phòng thí nghiệm nào"
            description="Bạn cần quản lý ít nhất một phòng thí nghiệm để tạo danh mục thiết bị."
            className="border-0 py-6"
          />
        ) : (
          <>
            <Select
              label="Chọn phòng thí nghiệm"
              value={selectedLabId}
              onChange={(e) => {
                setSelectedLabId(e.target.value);
                setEditingId(null);
              }}
              options={manageableLabs.map((l) => ({
                value: String(l.id),
                label: l.name,
              }))}
            />

            <form
              onSubmit={handleCreate}
              className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end"
            >
              <div className="flex-1">
                <TextField
                  label="Tên danh mục mới"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="VD: Kính hiển vi, Dụng cụ thủy tinh…"
                  leadingIcon="category"
                  disabled={busy}
                />
              </div>
              <Button
                type="submit"
                variant="filled"
                icon="add"
                loading={busy}
                disabled={busy || !newName.trim()}
              >
                Thêm
              </Button>
            </form>

            <div className="space-y-2 pt-2 border-t border-[var(--color-border)]">
              <div className="text-xs font-semibold text-[var(--color-ink-secondary)]">
                Danh mục hiện có ({labCategories.length})
              </div>
              {labCategories.length > 0 ? (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {labCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2.5"
                    >
                      {editingId === cat.id ? (
                        <div className="flex flex-1 items-center gap-2">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="flex-1 h-8 rounded-lg border border-[var(--color-brand)] bg-[var(--color-surface)] px-2.5 text-xs text-[var(--color-ink)] focus:outline-none"
                          />
                          <Button
                            variant="filled"
                            size="sm"
                            disabled={busy || !editingName.trim()}
                            onClick={() => handleSaveEdit(cat.id)}
                          >
                            Lưu
                          </Button>
                          <Button
                            variant="text"
                            size="sm"
                            onClick={() => setEditingId(null)}
                          >
                            Hủy
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2 min-w-0">
                            <Icon
                              name="category"
                              size={15}
                              className="text-[var(--color-brand)] shrink-0"
                            />
                            <span className="text-xs font-semibold text-[var(--color-ink)] truncate">
                              {cat.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <IconButton
                              icon="edit"
                              size="sm"
                              disabled={busy}
                              onClick={() => {
                                setEditingId(cat.id);
                                setEditingName(cat.name);
                              }}
                              ariaLabel="Sửa danh mục"
                              title="Đổi tên danh mục"
                            />
                            <IconButton
                              icon="delete"
                              size="sm"
                              disabled={busy}
                              onClick={() => setCategoryToDelete(cat)}
                              ariaLabel="Xóa danh mục"
                              title="Xóa danh mục"
                              className="text-[var(--color-danger-ink)] hover:bg-[var(--color-danger-bg)]"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--color-ink-muted)] py-3 text-center">
                  Phòng này chưa có danh mục thiết bị nào.
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>

    <ConfirmDialog
      isOpen={Boolean(categoryToDelete)}
      onClose={() => setCategoryToDelete(null)}
      onConfirm={handleConfirmDelete}
      title="Xác nhận xóa danh mục"
      description={`Bạn có chắc chắn muốn xóa danh mục "${
        categoryToDelete?.name || ""
      }"?\nCác thiết bị thuộc danh mục này sẽ không bị xóa và chuyển sang Không phân loại.`}
      confirmLabel="Xóa danh mục"
      tone="danger"
      loading={busy}
    />
    </>
  );
}
