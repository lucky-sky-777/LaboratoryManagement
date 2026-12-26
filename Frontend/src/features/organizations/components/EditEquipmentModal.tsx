import { validCount } from "../utils/workflow";
import { useMemo, useState } from "react";
import { EquipmentApi } from "../api/EquipmentApi";
import type {
  EquipmentCategoryResponse,
  EquipmentResponse,
  EquipmentStatus,
} from "../types/OrganizationType";
import {
  Badge,
  Button,
  ConfirmDialog,
  Icon,
  Modal,
  Select,
  TextField,
} from "../../../components/ui";

interface EditEquipmentModalProps {
  isOpen: boolean;
  organizationId: number;
  categories: EquipmentCategoryResponse[];
  equipment: EquipmentResponse;
  onClose: () => void;
  onSaved: (message: string, updated?: EquipmentResponse) => Promise<void> | void;
}

export function EditEquipmentModal({
  isOpen,
  organizationId,
  categories,
  equipment,
  onClose,
  onSaved,
}: EditEquipmentModalProps) {
  const [categoryId, setCategoryId] = useState<string>(
    equipment.category_id ? String(equipment.category_id) : ""
  );
  const [name, setName] = useState(equipment.name);
  const [description, setDescription] = useState(equipment.description ?? "");
  const [quantity, setQuantity] = useState<string>(String(equipment.quantity));
  const [status, setStatus] = useState<EquipmentStatus>(equipment.status);
  const [maintenanceQty, setMaintenanceQty] = useState<string>(
    String(equipment.maintenance_quantity ?? 0)
  );
  const [brokenQty, setBrokenQty] = useState<string>(
    String(equipment.broken_quantity ?? 0)
  );
  const [confirmReduceOpen, setConfirmReduceOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const labCategories = useMemo(
    () =>
      categories.filter((c) => c.laboratory_id === equipment.laboratory_id),
    [categories, equipment.laboratory_id]
  );

  const isIndividual = equipment.tracking_type === "INDIVIDUAL";
  const individualHeld = isIndividual && equipment.borrowed_quantity > 0;

  const parsedTotalQty = isIndividual ? 1 : Number(quantity);
  const parsedMaintQty = Number(maintenanceQty);
  const parsedBrokenQty = Number(brokenQty);
  const calculatedAvailableQty = Math.max(
    0,
    parsedTotalQty -
      equipment.borrowed_quantity -
      parsedMaintQty -
      parsedBrokenQty
  );
  const exceedsTotal =
    !isIndividual &&
    equipment.borrowed_quantity + parsedMaintQty + parsedBrokenQty >
      parsedTotalQty;

  const performUpdate = async () => {
    const trimmedName = name.trim();
    setLoading(true);
    setError(null);
    try {
      const res = await EquipmentApi.update(
        organizationId,
        equipment.laboratory_id,
        equipment.id,
        isIndividual
          ? {
              name: trimmedName,
              description: description.trim(),
              category_id: categoryId ? Number(categoryId) : undefined,
              clear_category: !categoryId,
              quantity: 1,
              status,
            }
          : {
              name: trimmedName,
              description: description.trim(),
              category_id: categoryId ? Number(categoryId) : undefined,
              clear_category: !categoryId,
              quantity: parsedTotalQty,
              maintenance_quantity: parsedMaintQty,
              broken_quantity: parsedBrokenQty,
            }
      );
      if (res.success && res.data) {
        setConfirmReduceOpen(false);
        await onSaved(`Đã cập nhật thiết bị "${res.data.name}"!`, res.data);
        onClose();
      } else {
        setConfirmReduceOpen(false);
        setError(res.message || "Cập nhật thiết bị thất bại.");
      }
    } catch (err: unknown) {
      setConfirmReduceOpen(false);
      setError(
        err instanceof Error ? err.message : "Cập nhật thiết bị thất bại."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Vui lòng nhập tên thiết bị.");
      return;
    }

    if (!isIndividual) {
      if (![quantity, maintenanceQty, brokenQty].every(validCount)) {
        setError("Số lượng phải là số nguyên không âm.");
        return;
      }
      if (parsedTotalQty < equipment.borrowed_quantity) {
        setError(
          `Tổng số lượng không được nhỏ hơn số lượng đang được mượn (${equipment.borrowed_quantity}).`
        );
        return;
      }
      if (exceedsTotal) {
        setError(
          `Tổng số đang mượn (${equipment.borrowed_quantity}) + bảo trì (${parsedMaintQty}) + hư hỏng (${parsedBrokenQty}) không được vượt quá tổng số lượng (${parsedTotalQty}).`
        );
        return;
      }
    }

    const reducesUsable = isIndividual
      ? equipment.status === "AVAILABLE" &&
        (status === "MAINTENANCE" || status === "BROKEN")
      : Math.max(0, parsedTotalQty - parsedMaintQty - parsedBrokenQty) <
        Math.max(
          0,
          equipment.quantity -
            (equipment.maintenance_quantity ?? 0) -
            (equipment.broken_quantity ?? 0)
        );

    if (reducesUsable) {
      setConfirmReduceOpen(true);
      return;
    }

    await performUpdate();
  };

  return (
    <>
    <Modal
      isOpen={isOpen}
      onClose={loading || confirmReduceOpen ? () => {} : onClose}
      title="Chỉnh sửa thiết bị"
      subtitle={`Cập nhật thông tin, số lượng và trạng thái của "${equipment.name}"`}
      icon="edit"
      iconTone="brand"
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button
            variant="filled"
            type="submit"
            form="edit-equipment-form"
            icon="check"
            loading={loading}
          >
            Lưu thay đổi
          </Button>
        </>
      }
    >
      <form
        id="edit-equipment-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        {/* Read-only context summary */}
        <div className="space-y-2 rounded-ui-control bg-canvas-subtle p-3 text-ui-callout">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-ink-2">
              Phòng thí nghiệm:{" "}
              <strong className="text-ink">{equipment.laboratory_name}</strong>
            </span>
            <Badge tone="neutral">
              {isIndividual ? "Theo dõi: Cá thể" : "Theo dõi: Theo số lượng"}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-ink-2">Mã QR:</span>
            <Badge tone="neutral" mono>
              {equipment.qr_code}
            </Badge>
          </div>
        </div>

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

        {isIndividual ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextField
              label="Số lượng"
              type="number"
              min={1}
              disabled
              value="1"
              supportingText="Thiết bị cá thể luôn có số lượng = 1"
            />

            <div className="space-y-1.5">
              <Select
                label="Trạng thái"
                disabled={loading || individualHeld}
                value={status}
                onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
                options={[
                  ...(!individualHeld
                    ? [{ value: "AVAILABLE", label: "Sẵn sàng" }]
                    : []),
                  ...(equipment.status === "BORROWED"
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
              {individualHeld && (
                <p className="text-ui-caption text-ink-2">
                  Thiết bị đang được mượn; trạng thái sẽ được cập nhật khi xác
                  nhận hoàn trả.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3 rounded-ui-control bg-canvas-subtle p-3.5">
            <TextField
              label="Tổng số lượng"
              type="number"
              min={equipment.borrowed_quantity + parsedMaintQty + parsedBrokenQty}
              disabled={loading}
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value);
                if (error) setError(null);
              }}
              supportingText={
                equipment.borrowed_quantity > 0
                  ? `Đang có ${equipment.borrowed_quantity} thiết bị được mượn`
                  : "Tổng số lượng thiết bị tại phòng"
              }
            />

            <div className="space-y-2 border-t border-hairline pt-2">
              <div className="text-ui-subhead text-ink">
                Phân bổ trạng thái theo số lượng
              </div>
              <p className="text-ui-caption text-ink-2">
                Chỉ khóa số lượng đang bảo trì/hư hỏng; các đơn vị còn lại vẫn ở
                trạng thái Sẵn sàng cho mượn.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TextField
                  label="Số lượng đang bảo trì"
                  type="number"
                  min={0}
                  max={Math.max(
                    0,
                    parsedTotalQty -
                      equipment.borrowed_quantity -
                      parsedBrokenQty
                  )}
                  disabled={loading}
                  value={maintenanceQty}
                  onChange={(e) => {
                    setMaintenanceQty(e.target.value);
                    if (error) setError(null);
                  }}
                />
                <TextField
                  label="Số lượng hư hỏng"
                  type="number"
                  min={0}
                  max={Math.max(
                    0,
                    parsedTotalQty -
                      equipment.borrowed_quantity -
                      parsedMaintQty
                  )}
                  disabled={loading}
                  value={brokenQty}
                  onChange={(e) => {
                    setBrokenQty(e.target.value);
                    if (error) setError(null);
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Badge tone="success">
                  Sẵn sàng: {calculatedAvailableQty}
                </Badge>
                <Badge tone="warning">
                  Đang mượn: {equipment.borrowed_quantity}
                </Badge>
                <Badge tone="info">Bảo trì: {parsedMaintQty}</Badge>
                <Badge tone="danger">Hư hỏng: {parsedBrokenQty}</Badge>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-ui-control bg-danger/[0.12] px-3.5 py-2.5 text-ui-callout font-medium text-danger-text"
          >
            <Icon name="error" size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <p className="text-ui-caption text-ink-2">
          Nếu giảm số thiết bị dùng được, hệ thống sẽ hủy các phiếu chưa nhận không còn đủ số lượng.
        </p>
      </form>
    </Modal>

    <ConfirmDialog
      isOpen={confirmReduceOpen}
      onClose={() => setConfirmReduceOpen(false)}
      onConfirm={() => void performUpdate()}
      title="Xác nhận giảm thiết bị khả dụng"
      description="Khi chuyển sang Bảo trì/Hư hỏng hoặc giảm số lượng dùng được, hệ thống sẽ tự động hủy các phiếu mượn chưa nhận không còn đủ số lượng."
      confirmLabel="Tiếp tục lưu"
      tone="warning"
      loading={loading}
    />
    </>
  );
}
