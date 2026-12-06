import { useState } from "react";
import { LaboratoryApi } from "../api/LaboratoryApi";
import type {
  LaboratoryResponse,
  LaboratoryStatus,
} from "../types/OrganizationType";
import { Button, Icon, Modal, TextField } from "../../../components/ui";

interface LaboratoryFormModalProps {
  isOpen: boolean;
  organizationId: number;
  laboratory: LaboratoryResponse | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function LaboratoryFormModal({
  isOpen,
  organizationId,
  laboratory,
  onClose,
  onSaved,
}: LaboratoryFormModalProps) {
  const isEditing = laboratory !== null;

  const [name, setName] = useState(laboratory?.name ?? "");
  const [location, setLocation] = useState(laboratory?.location ?? "");
  const [description, setDescription] = useState(laboratory?.description ?? "");
  const [status, setStatus] = useState<LaboratoryStatus>(
    laboratory?.status ?? "ACTIVE"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Vui lòng nhập tên phòng thí nghiệm.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (isEditing && laboratory) {
        const res = await LaboratoryApi.update(organizationId, laboratory.id, {
          name: trimmedName,
          location: location.trim(),
          description: description.trim(),
          status,
        });
        if (res.success && res.data) {
          onSaved(`Đã cập nhật phòng thí nghiệm "${res.data.name}"!`);
          onClose();
        } else {
          setError(res.message || "Cập nhật phòng thí nghiệm thất bại.");
        }
      } else {
        const res = await LaboratoryApi.create(organizationId, {
          name: trimmedName,
          location: location.trim() || undefined,
          description: description.trim() || undefined,
          status,
        });
        if (res.success && res.data) {
          onSaved(`Đã thêm phòng thí nghiệm "${res.data.name}"!`);
          onClose();
        } else {
          setError(res.message || "Tạo phòng thí nghiệm thất bại.");
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isEditing
          ? "Cập nhật phòng thí nghiệm thất bại."
          : "Tạo phòng thí nghiệm thất bại.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title={
        isEditing ? "Chỉnh sửa phòng thí nghiệm" : "Thêm phòng thí nghiệm mới"
      }
      subtitle={
        isEditing
          ? "Cập nhật thông tin, vị trí và trạng thái hoạt động"
          : "Khai báo phòng thí nghiệm trực thuộc tổ chức"
      }
      icon="science"
      iconTone="brand"
      titleId="lab-form-modal-title"
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button
            variant="filled"
            type="submit"
            form="lab-form"
            icon={isEditing ? "check" : "add"}
            loading={loading}
          >
            {isEditing ? "Lưu thay đổi" : "Tạo phòng thí nghiệm"}
          </Button>
        </>
      }
    >
      <form id="lab-form" onSubmit={handleSubmit} className="space-y-4">
        <TextField
          id="lab-name-input"
          label="Tên phòng thí nghiệm"
          placeholder="Ví dụ: Phòng thí nghiệm Hóa phân tích A1…"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          leadingIcon="science"
          disabled={loading}
        />

        <TextField
          id="lab-location-input"
          label="Vị trí phòng"
          placeholder="Ví dụ: Tòa nhà B, Tầng 3, Phòng 302…"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          leadingIcon="pin"
          disabled={loading}
        />

        <TextField
          id="lab-description-input"
          multiline
          rows={3}
          label="Mô tả"
          placeholder="Mô tả chức năng, hướng nghiên cứu hoặc quy định sử dụng phòng…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          leadingIcon="description"
          disabled={loading}
        />

        <div>
          <span className="block text-xs font-semibold text-[var(--color-ink)] mb-2">
            Trạng thái hoạt động
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label
              className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors duration-150 select-none ${
                status === "ACTIVE"
                  ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)]/55 text-[var(--color-brand-ink)]"
                  : "border-[var(--color-border)] hover:bg-[var(--color-surface-subtle)] text-[var(--color-ink)]"
              }`}
            >
              <input
                type="radio"
                name="lab-status"
                value="ACTIVE"
                checked={status === "ACTIVE"}
                onChange={() => setStatus("ACTIVE")}
                disabled={loading}
                className="mt-0.5 h-4 w-4 accent-[var(--color-brand)] cursor-pointer"
              />
              <div>
                <div className="text-xs font-semibold flex items-center gap-1.5">
                  <Icon
                    name="check_circle"
                    size={15}
                    className="text-[var(--color-brand)]"
                  />
                  <span>Đang hoạt động</span>
                </div>
                <div className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
                  Sẵn sàng tiếp nhận đăng ký & thiết bị
                </div>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors duration-150 select-none ${
                status === "INACTIVE"
                  ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)]/55 text-[var(--color-brand-ink)]"
                  : "border-[var(--color-border)] hover:bg-[var(--color-surface-subtle)] text-[var(--color-ink)]"
              }`}
            >
              <input
                type="radio"
                name="lab-status"
                value="INACTIVE"
                checked={status === "INACTIVE"}
                onChange={() => setStatus("INACTIVE")}
                disabled={loading}
                className="mt-0.5 h-4 w-4 accent-[var(--color-brand)] cursor-pointer"
              />
              <div>
                <div className="text-xs font-semibold flex items-center gap-1.5">
                  <Icon
                    name="error"
                    size={15}
                    className="text-[var(--color-warning-ink)]"
                  />
                  <span>Tạm ngưng</span>
                </div>
                <div className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
                  Tạm đóng để bảo trì hoặc kiểm kê
                </div>
              </div>
            </label>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-danger-ink)]"
          >
            <Icon name="error" size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>
    </Modal>
  );
}
