import { useCallback, useEffect, useMemo, useState } from "react";
import { isAbortError } from "@/lib/queryCache";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { EquipmentCategoryApi } from "../api/EquipmentCategoryApi";
import {
  createEmptyPage,
  type EquipmentCategoryResponse,
  type LaboratoryResponse,
  type Page,
} from "../types/OrganizationType";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Icon,
  IconButton,
  Modal,
  Pagination,
  Select,
  Skeleton,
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

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery, 250);
  const filterKey = `${selectedLabId}|${debouncedSearch}`;
  const [pageState, setPageState] = useState({ key: filterKey, page: 0 });
  const page = pageState.key === filterKey ? pageState.page : 0;
  const setPage = useCallback(
    (nextPage: number) => setPageState({ key: filterKey, page: nextPage }),
    [filterKey]
  );
  const [categoryPage, setCategoryPage] = useState<Page<EquipmentCategoryResponse>>(
    () => createEmptyPage(10)
  );
  const [loadingList, setLoadingList] = useState(false);

  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [categoryToDelete, setCategoryToDelete] =
    useState<EquipmentCategoryResponse | null>(null);
  const [busy, setBusy] = useState(false);

  const labCategories = categoryPage.content;

  const fetchCategories = useCallback(
    async (labIdStr: string, pageIndex: number, keyword: string, signal?: AbortSignal) => {
      if (!labIdStr) return;
      setLoadingList(true);
      try {
        const res = await EquipmentCategoryApi.getByLaboratory(
          organizationId,
          Number(labIdStr),
          {
            keyword: keyword.trim() || undefined,
            page: pageIndex,
            size: 10,
          },
          signal
        );
        if (!signal?.aborted && res.success && res.data) {
          setCategoryPage(res.data);
          if (res.data.content.length === 0 && pageIndex > 0 && res.data.totalPages > 0) {
            setPage(res.data.totalPages - 1);
          }
        }
      } catch (err: unknown) {
        if (!isAbortError(err) && !signal?.aborted) {
          setCategoryPage(createEmptyPage(10));
        }
      } finally {
        if (!signal?.aborted) setLoadingList(false);
      }
    },
    [organizationId, setPage]
  );

  useEffect(() => {
    if (!isOpen || !selectedLabId) return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      void fetchCategories(selectedLabId, page, debouncedSearch, controller.signal);
    });
    return () => controller.abort();
  }, [isOpen, selectedLabId, page, debouncedSearch, fetchCategories]);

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
        setPage(0);
        await Promise.all([
          fetchCategories(selectedLabId, 0, debouncedSearch),
          Promise.resolve(onUpdated()),
        ]);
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
        await Promise.all([
          fetchCategories(selectedLabId, page, debouncedSearch),
          Promise.resolve(onUpdated()),
        ]);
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
        await Promise.all([
          fetchCategories(selectedLabId, page, debouncedSearch),
          Promise.resolve(onUpdated()),
        ]);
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
      onClose={categoryToDelete || busy ? () => {} : onClose}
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

            <div className="space-y-2 border-t border-hairline pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-ui-subhead text-ink-2">
                  Danh mục hiện có ({categoryPage.totalElements})
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm danh mục…"
                  aria-label="Tìm danh mục"
                  className="lg-ui-input h-8 max-w-[180px]"
                />
              </div>
              {loadingList ? (
                <div role="status" aria-busy="true" className="space-y-2">
                  <span className="sr-only">Đang tải danh mục…</span>
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-ui-control bg-canvas-subtle px-3 py-2.5"
                    >
                      <Skeleton className="h-4 w-40" />
                      <div className="flex items-center gap-1">
                        <Skeleton className="size-7 rounded-ui-control" />
                        <Skeleton className="size-7 rounded-ui-control" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : labCategories.length > 0 ? (
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {labCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-2 rounded-ui-control bg-canvas-subtle px-3 py-2.5"
                    >
                      {editingId === cat.id ? (
                        <div className="flex flex-1 items-center gap-2">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="lg-ui-input flex-1 bg-surface"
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
                          <div className="flex min-w-0 items-center gap-2">
                            <Icon
                              name="category"
                              size={15}
                              className="shrink-0 text-ink-2"
                            />
                            <span className="truncate text-ui-headline text-ink">
                              {cat.name}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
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
                              className="text-danger-text hover:bg-danger/[0.12]"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-3 text-center text-ui-callout text-ink-2">
                  {debouncedSearch.trim()
                    ? "Không tìm thấy danh mục phù hợp."
                    : "Phòng này chưa có danh mục thiết bị nào."}
                </p>
              )}
              <Pagination
                compact
                page={categoryPage.number}
                totalPages={categoryPage.totalPages}
                totalElements={categoryPage.totalElements}
                pageSize={categoryPage.size}
                disabled={loadingList || busy}
                onPageChange={setPage}
              />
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
