import { useState } from "react";
import { LaboratoryApi } from "../api/LaboratoryApi";
import { Button, Icon, Modal, TextField } from "../../../components/ui";

interface CreateLaboratoryModalProps {
  isOpen: boolean;
  organizationId: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function CreateLaboratoryModal({
  isOpen,
  organizationId,
  onClose,
  onSaved,
}: CreateLaboratoryModalProps) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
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
      const res = await LaboratoryApi.create(organizationId, {
        name: trimmedName,
        location: location.trim() || undefined,
        description: description.trim() || undefined,
      });
      if (res.success && res.data) {
        onSaved(`Đã thêm phòng thí nghiệm "${res.data.name}"!`);
        onClose();
      } else {
        setError(res.message || "Tạo phòng thí nghiệm thất bại.");
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Tạo phòng thí nghiệm thất bại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title="Thêm phòng thí nghiệm mới"
      subtitle="Phòng thí nghiệm mới mặc định ở trạng thái Đang hoạt động"
      icon="science"
      iconTone="brand"
      titleId="create-lab-modal-title"
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button
            variant="filled"
            type="submit"
            form="create-lab-form"
            icon="add"
            loading={loading}
          >
            Tạo phòng thí nghiệm
          </Button>
        </>
      }
    >
      <form id="create-lab-form" onSubmit={handleSubmit} className="space-y-4">
        <TextField
          id="create-lab-name-input"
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
          id="create-lab-location-input"
          label="Vị trí phòng"
          placeholder="Ví dụ: Tòa nhà B, Tầng 3, Phòng 302…"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          leadingIcon="pin"
          disabled={loading}
        />

        <TextField
          id="create-lab-description-input"
          multiline
          rows={3}
          label="Mô tả"
          placeholder="Mô tả chức năng, hướng nghiên cứu hoặc quy định sử dụng phòng…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          leadingIcon="description"
          disabled={loading}
        />

        <div className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--color-ink-secondary)]">
          <Icon
            name="info"
            size={15}
            className="shrink-0 text-[var(--color-brand)]"
          />
          <span>
            Trạng thái ban đầu là <strong>Đang hoạt động</strong>. Bạn có thể
            chuyển sang Tạm ngưng trong phần chỉnh sửa sau khi tạo.
          </span>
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
