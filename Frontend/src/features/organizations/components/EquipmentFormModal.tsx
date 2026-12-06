import { useMemo, useState } from "react";
import { EquipmentApi } from "../api/EquipmentApi";
import type {
  EquipmentCategoryResponse,
  EquipmentResponse,
  EquipmentStatus,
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

interface EquipmentFormModalProps {
  isOpen: boolean;
  organizationId: number;
  labs: LaboratoryResponse[];
  categories: EquipmentCategoryResponse[];
  equipment: EquipmentResponse | null;
  defaultLabId?: number | null;
  onClose: () => void;
  onSaved: (message: string) => Promise<void> | void;
}

export function EquipmentFormModal({
  isOpen,
  organizationId,
  labs,
  categories,
  equipment,
  defaultLabId,
  onClose,
  onSaved,
}: EquipmentFormModalProps) {
  const isEditing = equipment !== null;

  const manageableLabs = useMemo(
    () => labs.filter((l) => l.can_manage),
    [labs]
  );

  const [labId, setLabId] = useState<string>(() => {
    if (equipment) return String(equipment.laboratory_id);
    if (defaultLabId && manageableLabs.some((l) => l.id === defaultLabId)) {
      return String(defaultLabId);
    }
    return manageableLabs[0] ? String(manageableLabs[0].id) : "";
  });

  const [categoryId, setCategoryId] = useState<string>(
    equipment?.category_id ? String(equipment.category_id) : ""
  );
  const [name, setName] = useState(equipment?.name ?? "");
  const [description, setDescription] = useState(equipment?.description ?? "");
  const [trackingType, setTrackingType] = useState<EquipmentTrackingType>(
    equipment?.tracking_type ?? "INDIVIDUAL"
  );
  const [quantity, setQuantity] = useState<string>(
    String(equipment?.quantity ?? 1)
  );
  const [status, setStatus] = useState<EquipmentStatus>(
    equipment?.status ?? "AVAILABLE"
  );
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
      trackingType === "INDIVIDUAL" ? 1 : Math.max(0, Number(quantity) || 0);

    setLoading(true);
    setError(null);
    try {
      if (isEditing && equipment) {
        const res = await EquipmentApi.update(
          organizationId,
          equipment.laboratory_id,
          equipment.id,
          {
            name: trimmedName,
            description: description.trim(),
            category_id: categoryId ? Number(categoryId) : undefined,
            clear_category: !categoryId,
            quantity: parsedQty,
            status,
          }
        );
        if (res.success && res.data) {
          await onSaved(`Đã cập nhật thiết bị "${res.data.name}"!`);
          onClose();
        } else {
          setError(res.message || "Cập nhật thiết bị thất bại.");
        }
      } else {
        const res = await EquipmentApi.create(organizationId, Number(labId), {
          name: trimmedName,
          description: description.trim() || undefined,
          category_id: categoryId ? Number(categoryId) : undefined,
          tracking_type: trackingType,
          quantity: parsedQty,
          status,
        });
        if (res.success && res.data) {
          await onSaved(`Đã thêm thiết bị "${res.data.name}"!`);
          onClose();
        } else {
          setError(res.message || "Thêm thiết bị thất bại.");
        }
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : isEditing
          ? "Cập nhật thiết bị thất bại."
          : "Thêm thiết bị thất bại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title={isEditing ? "Chỉnh sửa thiết bị" : "Thêm thiết bị mới"}
      subtitle={
        isEditing
          ? `Mã QR: ${equipment.qr_code}`
          : "Khai báo thiết bị thuộc phòng thí nghiệm; mã QR được tạo tự động"
      }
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
            form="equipment-form"
            icon={isEditing ? "check" : "add"}
            loading={loading}
          >
            {isEditing ? "Lưu thay đổi" : "Thêm thiết bị"}
          </Button>
        </>
      }
    >
      <form id="equipment-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Phòng thí nghiệm"
            disabled={isEditing || loading}
            value={labId}
            onChange={(e) => {
              setLabId(e.target.value);
              setCategoryId("");
            }}
            options={
              isEditing && equipment
                ? [
                    {
                      value: String(equipment.laboratory_id),
                      label: equipment.laboratory_name,
                    },
                  ]
                : manageableLabs.map((l) => ({
                    value: String(l.id),
                    label: l.name,
                  }))
            }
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
          <div>
            <span className="block text-xs font-semibold text-[var(--color-ink)] mb-1.5">
              Hình thức theo dõi
            </span>
            <Select
              disabled={isEditing || loading}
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
          </div>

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

        {(() => {
          const allUnitsHeld =
            isEditing &&
            equipment !== null &&
            equipment.borrowed_quantity > 0 &&
            (equipment.tracking_type === "INDIVIDUAL" ||
              equipment.borrowed_quantity >= equipment.quantity);
          const individualHeld =
            isEditing &&
            equipment !== null &&
            equipment.tracking_type === "INDIVIDUAL" &&
            equipment.borrowed_quantity > 0;

          const helperText = individualHeld
            ? "Thiết bị đang được mượn; trạng thái sẽ được cập nhật khi xác nhận hoàn trả."
            : allUnitsHeld
            ? "Toàn bộ số lượng đang được mượn; trạng thái Sẵn sàng chỉ khả dụng sau khi có thiết bị được trả."
            : null;

          return (
            <div className="space-y-1.5">
              <Select
                label="Trạng thái"
                disabled={loading || individualHeld}
                value={status}
                onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
                options={[
                  ...(!allUnitsHeld
                    ? [{ value: "AVAILABLE", label: "Sẵn sàng" }]
                    : []),
                  ...(isEditing && equipment?.status === "BORROWED"
                    ? [
                        {
                          value: "BORROWED",
                          label: "Đang được mượn",
                        },
                      ]
                    : []),
                  { value: "MAINTENANCE", label: "Đang bảo trì" },
                  { value: "BROKEN", label: "Hư hỏng" },
                ]}
              />
              {helperText && (
                <p className="text-[11px] text-[var(--color-ink-muted)]">
                  {helperText}
                </p>
              )}
            </div>
          );
        })()}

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
