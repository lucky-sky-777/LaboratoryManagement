import { validCount } from "../utils/workflow";
import { useMemo, useState } from "react";
import { EquipmentApi } from "../api/EquipmentApi";
import type {
  EquipmentCategoryResponse,
  EquipmentTrackingType,
  LaboratoryResponse,
} from "../types/OrganizationType";
import {
  Button,
  Icon,
  Modal,
  Select,
  TextField,
} from "../../../components/ui";

interface CreateEquipmentModalProps {
  isOpen: boolean;
  organizationId: number;
  labs: LaboratoryResponse[];
  categories: EquipmentCategoryResponse[];
  defaultLabId?: number | null;
  onClose: () => void;
  onSaved: (message: string) => Promise<void> | void;
}

export function CreateEquipmentModal({
  isOpen,
  organizationId,
  labs,
  categories,
  defaultLabId,
  onClose,
  onSaved,
}: CreateEquipmentModalProps) {
  const manageableLabs = useMemo(
    () => labs.filter((l) => l.can_manage),
    [labs]
  );

  const [labId, setLabId] = useState<string>(() => {
    if (defaultLabId && manageableLabs.some((l) => l.id === defaultLabId)) {
      return String(defaultLabId);
    }
    return manageableLabs[0] ? String(manageableLabs[0].id) : "";
  });

  const [categoryId, setCategoryId] = useState<string>("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [trackingType, setTrackingType] =
    useState<EquipmentTrackingType>("INDIVIDUAL");
  const [quantity, setQuantity] = useState<string>("1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const labCategories = useMemo(
    () => categories.filter((c) => labId && c.laboratory_id === Number(labId)),
    [categories, labId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Vui lòng nhập tên thiết bị.");
      return;
    }
    if (!labId) {
      setError("Vui lòng chọn phòng thí nghiệm.");
      return;
    }

    const parsedQty =
      trackingType === "INDIVIDUAL" ? 1 : Number(quantity);
    if (trackingType !== "INDIVIDUAL" && !validCount(quantity)) {
      setError("Số lượng phải là số nguyên không âm.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await EquipmentApi.create(organizationId, Number(labId), {
        name: trimmedName,
        description: description.trim() || undefined,
        category_id: categoryId ? Number(categoryId) : undefined,
        tracking_type: trackingType,
        quantity: parsedQty,
      });
      if (res.success && res.data) {
        await onSaved(`Đã thêm thiết bị "${res.data.name}"!`);
        onClose();
      } else {
        setError(res.message || "Thêm thiết bị thất bại.");
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Thêm thiết bị thất bại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title="Thêm thiết bị mới"
      subtitle="Thiết bị mới mặc định ở trạng thái Sẵn sàng và được tạo mã QR duy nhất tự động"
      icon="devices"
      iconTone="brand"
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button
            variant="filled"
            type="submit"
            form="create-equipment-form"
            icon="add"
            loading={loading}
          >
            Thêm thiết bị
          </Button>
        </>
      }
    >
      <form
        id="create-equipment-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Phòng thí nghiệm"
            disabled={loading}
            value={labId}
            onChange={(e) => {
              setLabId(e.target.value);
              setCategoryId("");
            }}
            options={manageableLabs.map((l) => ({
              value: String(l.id),
              label: l.name,
            }))}
          />

          <Select
            label="Danh mục thiết bị"
            disabled={loading}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            options={[
              { value: "", label: "Không phân loại" },
              ...labCategories.map((c) => ({
                value: String(c.id),
                label: c.name,
              })),
            ]}
          />
        </div>

        <TextField
          label="Tên thiết bị"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          placeholder="VD: Kính hiển vi quang học Olympus CX23…"
          leadingIcon="devices"
          disabled={loading}
        />

        <TextField
          multiline
          rows={3}
          label="Mô tả & thông số"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Thông số kỹ thuật, lưu ý an toàn khi sử dụng…"
          leadingIcon="description"
          disabled={loading}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Hình thức theo dõi"
            disabled={loading}
            value={trackingType}
            onChange={(e) => {
              const next = e.target.value as EquipmentTrackingType;
              setTrackingType(next);
              if (next === "INDIVIDUAL") setQuantity("1");
            }}
            options={[
              { value: "INDIVIDUAL", label: "Cá thể" },
              { value: "QUANTITY", label: "Theo số lượng" },
            ]}
          />

          <TextField
            label="Số lượng"
            type="number"
            min={trackingType === "INDIVIDUAL" ? 1 : 0}
            disabled={trackingType === "INDIVIDUAL" || loading}
            value={trackingType === "INDIVIDUAL" ? "1" : quantity}
            onChange={(e) => setQuantity(e.target.value)}
            supportingText={
              trackingType === "INDIVIDUAL"
                ? "Thiết bị cá thể luôn có số lượng = 1"
                : "Tổng số lượng thiết bị tại phòng"
            }
          />
        </div>

        <div className="flex items-center gap-2 rounded-ui-control bg-canvas-subtle px-3.5 py-2.5 text-ui-callout text-ink-2">
          <Icon name="info" size={15} className="shrink-0 text-accent-strong" />
          <span>
            Thiết bị mới tạo mặc định có trạng thái{" "}
            <strong className="text-ink">Sẵn sàng</strong>. Nếu cần chuyển sang
            Bảo trì hoặc Hư hỏng, hãy dùng chức năng Chỉnh sửa.
          </span>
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
  );
}
