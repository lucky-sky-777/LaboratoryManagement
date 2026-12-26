import { useState } from "react";
import { cn } from "@/lib/cn";
import { LaboratoryApi } from "../api/LaboratoryApi";
import type {
  LaboratoryResponse,
  LaboratoryStatus,
} from "../types/OrganizationType";
import {
  Button,
  ConfirmDialog,
  Icon,
  Modal,
  TextField,
} from "../../../components/ui";

interface EditLaboratoryModalProps {
  isOpen: boolean;
  organizationId: number;
  laboratory: LaboratoryResponse;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function EditLaboratoryModal({
  isOpen,
  organizationId,
  laboratory,
  onClose,
  onSaved,
}: EditLaboratoryModalProps) {
  const [name, setName] = useState(laboratory.name);
  const [location, setLocation] = useState(laboratory.location ?? "");
  const [description, setDescription] = useState(laboratory.description ?? "");
  const [status, setStatus] = useState<LaboratoryStatus>(laboratory.status);
  const [confirmSuspendOpen, setConfirmSuspendOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performUpdate = async () => {
    const trimmedName = name.trim();
    setLoading(true);
    setError(null);
    try {
      const res = await LaboratoryApi.update(organizationId, laboratory.id, {
        name: trimmedName,
        location: location.trim(),
        description: description.trim(),
        status,
      });
      if (res.success && res.data) {
        setConfirmSuspendOpen(false);
        onSaved(`Đã cập nhật phòng thí nghiệm "${res.data.name}"!`);
        onClose();
      } else {
        setConfirmSuspendOpen(false);
        setError(res.message || "Cập nhật phòng thí nghiệm thất bại.");
      }
    } catch (err: unknown) {
      setConfirmSuspendOpen(false);
      setError(
        err instanceof Error
          ? err.message
          : "Cập nhật phòng thí nghiệm thất bại."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Vui lòng nhập tên phòng thí nghiệm.");
      return;
    }

    if (laboratory.status === "ACTIVE" && status === "INACTIVE") {
      setConfirmSuspendOpen(true);
      return;
    }

    await performUpdate();
  };

  return (
    <>
    <Modal
      isOpen={isOpen}
      onClose={loading || confirmSuspendOpen ? () => {} : onClose}
      title="Chỉnh sửa phòng thí nghiệm"
      subtitle="Cập nhật thông tin, vị trí và trạng thái hoạt động"
      icon="science"
      iconTone="brand"
      titleId="edit-lab-modal-title"
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button
            variant="filled"
            type="submit"
            form="edit-lab-form"
            icon="check"
            loading={loading}
          >
            Lưu thay đổi
          </Button>
        </>
      }
    >
      <form id="edit-lab-form" onSubmit={handleSubmit} className="space-y-4">
        <TextField
          id="edit-lab-name-input"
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
          id="edit-lab-location-input"
          label="Vị trí phòng"
          placeholder="Ví dụ: Tòa nhà B, Tầng 3, Phòng 302…"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          leadingIcon="pin"
          disabled={loading}
        />

        <TextField
          id="edit-lab-description-input"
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
          <span className="mb-2 block text-ui-subhead text-ink">
            Trạng thái hoạt động
          </span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label
              className={cn(
                "flex cursor-pointer select-none items-start gap-3 rounded-ui-control p-3 transition-colors duration-fast",
                status === "ACTIVE"
                  ? "bg-accent/[0.08] ring-1 ring-inset ring-accent-strong"
                  : "bg-canvas-subtle hover:bg-ink/[0.05]"
              )}
            >
              <input
                type="radio"
                name="edit-lab-status"
                value="ACTIVE"
                checked={status === "ACTIVE"}
                onChange={() => setStatus("ACTIVE")}
                disabled={loading}
                className="mt-0.5 size-4 cursor-pointer accent-accent-fill"
              />
              <div>
                <div className="flex items-center gap-1.5 text-ui-headline text-ink">
                  <Icon
                    name="check_circle"
                    size={15}
                    className="text-success-text"
                  />
                  <span>Đang hoạt động</span>
                </div>
                <div className="mt-0.5 text-ui-subhead text-ink-2">
                  Sẵn sàng tiếp nhận đăng ký & thiết bị
                </div>
              </div>
            </label>

            <label
              className={cn(
                "flex cursor-pointer select-none items-start gap-3 rounded-ui-control p-3 transition-colors duration-fast",
                status === "INACTIVE"
                  ? "bg-accent/[0.08] ring-1 ring-inset ring-accent-strong"
                  : "bg-canvas-subtle hover:bg-ink/[0.05]"
              )}
            >
              <input
                type="radio"
                name="edit-lab-status"
                value="INACTIVE"
                checked={status === "INACTIVE"}
                onChange={() => setStatus("INACTIVE")}
                disabled={loading}
                className="mt-0.5 size-4 cursor-pointer accent-accent-fill"
              />
              <div>
                <div className="flex items-center gap-1.5 text-ui-headline text-ink">
                  <Icon
                    name="error"
                    size={15}
                    className="text-warning-text"
                  />
                  <span>Tạm ngưng</span>
                </div>
                <div className="mt-0.5 text-ui-subhead text-ink-2">
                  Tạm đóng để bảo trì hoặc kiểm kê
                </div>
              </div>
            </label>
          </div>

          {laboratory.status === "ACTIVE" && status === "INACTIVE" && (
            <div
              role="note"
              className="mt-2.5 flex items-start gap-2 rounded-ui-control bg-warning/[0.12] px-3.5 py-2.5 text-ui-caption text-warning-text"
            >
              <Icon name="warning" size={15} className="mt-0.5 shrink-0" />
              <span>
                Khi chuyển sang Tạm ngưng, các phiếu đặt phòng và mượn thiết bị
                chưa nhận sẽ bị hủy. Người đang sử dụng vẫn có thể trả phòng và
                thiết bị.
              </span>
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-ui-control bg-danger/[0.12] px-3.5 py-2.5 text-ui-callout font-medium text-danger-text"
          >
            <Icon name="error" size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>
    </Modal>

    <ConfirmDialog
      isOpen={confirmSuspendOpen}
      onClose={() => setConfirmSuspendOpen(false)}
      onConfirm={() => void performUpdate()}
      title="Xác nhận tạm ngưng phòng thí nghiệm"
      description={`Bạn có chắc chắn muốn tạm ngưng phòng "${laboratory.name}"?\nCác phiếu đặt phòng và mượn thiết bị chưa nhận sẽ bị hủy. Người đang sử dụng vẫn có thể trả phòng và thiết bị.`}
      confirmLabel="Tạm ngưng"
      tone="danger"
      loading={loading}
    />
    </>
  );
}
