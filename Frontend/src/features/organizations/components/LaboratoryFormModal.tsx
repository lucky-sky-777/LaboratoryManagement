import { useState } from "react";
import { LaboratoryApi } from "../api/LaboratoryApi";
import type {
  LaboratoryResponse,
  LaboratoryStatus,
} from "../types/OrganizationType";
import { Alert, Button, Icon, Modal, TextField } from "../../../components/ui";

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
  const [description, setDescription] = useState(
    laboratory?.description ?? ""
  );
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
      onClose={onClose}
      title={
        isEditing
          ? "Chỉnh sửa phòng thí nghiệm"
          : "Thêm phòng thí nghiệm mới"
      }
      subtitle={
        isEditing
          ? "Cập nhật thông tin, vị trí và trạng thái hoạt động"
          : "Khai báo phòng thí nghiệm trực thuộc tổ chức"
      }
      icon="science"
      iconTone="primary"
      size="md"
      footer={
        <div className="flex items-center justify-end gap-2">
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
        </div>
      }
    >
      <form id="lab-form" onSubmit={handleSubmit} className="p-6 space-y-4">
        <TextField
          id="lab-name-input"
          label="Tên phòng thí nghiệm"
          placeholder="Ví dụ: Phòng thí nghiệm Hóa phân tích A1"
          required
          autoFocus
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
          <label className="block text-xs font-semibold text-foreground mb-2">
            Trạng thái hoạt động
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              className={`flex items-center gap-3 rounded-xl border p-3.5 cursor-pointer transition select-none focus-within:ring-2 focus-within:ring-ring ${
                status === "ACTIVE"
                  ? "border-primary bg-primary-soft/60 text-on-primary-soft ring-1 ring-primary"
                  : "border-border-strong hover:bg-muted/50 text-foreground"
              }`}
            >
              <input
                type="radio"
                name="lab-status"
                value="ACTIVE"
                checked={status === "ACTIVE"}
                onChange={() => setStatus("ACTIVE")}
                disabled={loading}
                className="h-4 w-4 accent-primary cursor-pointer"
              />
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Icon
                    name="check_circle"
                    size={15}
                    className="text-success"
                  />
                  <span>Đang hoạt động</span>
                </div>
                <div className="text-[11px] text-subtle-foreground">
                  Sẵn sàng tiếp nhận đăng ký & thiết bị
                </div>
              </div>
            </label>

            <label
              className={`flex items-center gap-3 rounded-xl border p-3.5 cursor-pointer transition select-none focus-within:ring-2 focus-within:ring-ring ${
                status === "INACTIVE"
                  ? "border-primary bg-primary-soft/60 text-on-primary-soft ring-1 ring-primary"
                  : "border-border-strong hover:bg-muted/50 text-foreground"
              }`}
            >
              <input
                type="radio"
                name="lab-status"
                value="INACTIVE"
                checked={status === "INACTIVE"}
                onChange={() => setStatus("INACTIVE")}
                disabled={loading}
                className="h-4 w-4 accent-primary cursor-pointer"
              />
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Icon name="error" size={15} className="text-warning" />
                  <span>Tạm ngưng</span>
                </div>
                <div className="text-[11px] text-subtle-foreground">
                  Tạm đóng để bảo trì hoặc kiểm kê
                </div>
              </div>
            </label>
          </div>
        </div>

        {error && <Alert variant="error">{error}</Alert>}
      </form>
    </Modal>
  );
}
