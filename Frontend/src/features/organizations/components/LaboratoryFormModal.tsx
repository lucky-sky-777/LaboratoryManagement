import { useState } from "react";
import { LaboratoryApi } from "../api/LaboratoryApi";
import type {
  LaboratoryResponse,
  LaboratoryStatus,
} from "../types/OrganizationType";
import {
  Button,
  Divider,
  Icon,
  IconButton,
  TextField,
} from "../../../components/ui";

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

  if (!isOpen) return null;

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lab-form-modal-title"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-[#c1c9be]/50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c1c9be]/30 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#d2f6dc] text-[#0f6d3d]">
              <Icon name="science" size={22} />
            </div>
            <div>
              <h2
                id="lab-form-modal-title"
                className="text-lg font-bold text-[#191c19]"
              >
                {isEditing
                  ? "Chỉnh sửa phòng thí nghiệm"
                  : "Thêm phòng thí nghiệm mới"}
              </h2>
              <p className="text-xs text-[#717971]">
                {isEditing
                  ? "Cập nhật thông tin, vị trí và trạng thái hoạt động"
                  : "Khai báo phòng thí nghiệm trực thuộc tổ chức"}
              </p>
            </div>
          </div>
          <IconButton icon="close" onClick={onClose} ariaLabel="Đóng" />
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <TextField
            id="lab-name-input"
            label="Tên phòng thí nghiệm"
            placeholder="Ví dụ: Phòng thí nghiệm Hóa phân tích A1"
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
            placeholder="Ví dụ: Tòa nhà B, Tầng 3, Phòng 302"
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
            placeholder="Mô tả chức năng, hướng nghiên cứu hoặc quy định sử dụng phòng..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            leadingIcon="description"
            disabled={loading}
          />

          <div>
            <label className="block text-xs font-semibold text-[#191c19] mb-2">
              Trạng thái hoạt động
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-center gap-3 rounded-2xl border p-3.5 cursor-pointer transition select-none ${
                  status === "ACTIVE"
                    ? "border-[#0f6d3d] bg-[#d2f6dc]/30 text-[#00210d] ring-1 ring-[#0f6d3d]"
                    : "border-[#c1c9be]/60 hover:bg-[#ecefe9]/50 text-[#191c19]"
                }`}
              >
                <input
                  type="radio"
                  name="lab-status"
                  value="ACTIVE"
                  checked={status === "ACTIVE"}
                  onChange={() => setStatus("ACTIVE")}
                  disabled={loading}
                  className="h-4 w-4 accent-[#0f6d3d] cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Icon
                      name="check_circle"
                      size={16}
                      className="text-[#166534]"
                    />
                    <span>Đang hoạt động</span>
                  </div>
                  <div className="text-[10px] text-[#717971]">
                    Sẵn sàng tiếp nhận đăng ký & thiết bị
                  </div>
                </div>
              </label>

              <label
                className={`flex items-center gap-3 rounded-2xl border p-3.5 cursor-pointer transition select-none ${
                  status === "INACTIVE"
                    ? "border-[#0f6d3d] bg-[#d2f6dc]/30 text-[#00210d] ring-1 ring-[#0f6d3d]"
                    : "border-[#c1c9be]/60 hover:bg-[#ecefe9]/50 text-[#191c19]"
                }`}
              >
                <input
                  type="radio"
                  name="lab-status"
                  value="INACTIVE"
                  checked={status === "INACTIVE"}
                  onChange={() => setStatus("INACTIVE")}
                  disabled={loading}
                  className="h-4 w-4 accent-[#0f6d3d] cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Icon name="error" size={16} className="text-[#92400E]" />
                    <span>Tạm ngưng</span>
                  </div>
                  <div className="text-[10px] text-[#717971]">
                    Tạm đóng để bảo trì hoặc kiểm kê
                  </div>
                </div>
              </label>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-2xl bg-[#FEE2E2] px-4 py-2.5 text-xs font-medium text-[#991B1B]">
              <Icon name="error" size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Divider />

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="text" onClick={onClose} disabled={loading}>
              Hủy
            </Button>
            <Button
              variant="filled"
              type="submit"
              icon={isEditing ? "check" : "add"}
              loading={loading}
            >
              {isEditing ? "Lưu thay đổi" : "Tạo phòng thí nghiệm"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
