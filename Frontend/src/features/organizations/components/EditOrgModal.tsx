import { useState } from "react";
import { OrganizationApi } from "../api/OrganizationApi";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import type {
  OrganizationItemDTO,
  OrganizationPrivacy,
} from "../types/OrganizationType";
import {
  Button,
  ConfirmDialog,
  Icon,
  Modal,
  TextField,
} from "../../../components/ui";

interface EditOrgModalProps {
  isOpen: boolean;
  onClose: () => void;
  organization: OrganizationItemDTO | null;
  onShowToast: (message: string) => void;
  onOrgUpdated: () => void;
  onOrgDeleted?: (orgId: number) => void;
}

export function EditOrgModal({
  isOpen,
  onClose,
  organization,
  onShowToast,
  onOrgUpdated,
  onOrgDeleted,
}: EditOrgModalProps) {
  const [trackedOrgId, setTrackedOrgId] = useState<number | null>(
    organization?.id ?? null
  );
  const [name, setName] = useState(organization?.name || "");
  const [description, setDescription] = useState(organization?.description || "");
  const [privacy, setPrivacy] = useState<OrganizationPrivacy>(
    organization?.privacy || "PRIVATE"
  );

  if ((organization?.id ?? null) !== trackedOrgId) {
    setTrackedOrgId(organization?.id ?? null);
    setName(organization?.name || "");
    setDescription(organization?.description || "");
    setPrivacy(organization?.privacy || "PRIVATE");
  }

  const [loading, setLoading] = useState(false);
  const [confirmMode, setConfirmMode] = useState<"delete" | "leave" | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  if (!organization) return null;

  const isOwner = organization.user_role === "OWNER";

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    try {
      const res = await OrganizationApi.update(organization.id, {
        name: name.trim(),
        description: description.trim(),
        privacy,
      });

      if (res.success) {
        onShowToast(`Đã cập nhật thông tin tổ chức "${name.trim()}".`);
        onOrgUpdated();
        onClose();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Cập nhật tổ chức thất bại.";
      onShowToast(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmedAction = async () => {
    if (!confirmMode) return;
    setConfirmLoading(true);
    try {
      if (confirmMode === "delete") {
        const res = await OrganizationApi.delete(organization.id);
        if (res.success) {
          onShowToast(`Đã xóa tổ chức "${organization.name}".`);
          setConfirmMode(null);
          onOrgDeleted?.(organization.id);
          onClose();
        }
      } else {
        const res = await OrganizationUserApi.leaveOrganization(organization.id);
        if (res.success) {
          onShowToast(`Bạn đã rời khỏi tổ chức "${organization.name}".`);
          setConfirmMode(null);
          onOrgDeleted?.(organization.id);
          onClose();
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : confirmMode === "delete"
          ? "Xóa tổ chức thất bại."
          : "Rời tổ chức thất bại.";
      onShowToast(msg);
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Cấu hình tổ chức"
        description={`Mã tham gia: [${organization.code}]`}
        headerIcon="settings"
        headerIconClassName="bg-surface-subtle text-ink-secondary"
        size="md"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            {isOwner ? (
              <Button
                variant="danger-text"
                size="sm"
                onClick={() => setConfirmMode("delete")}
                disabled={loading}
              >
                Xóa tổ chức
              </Button>
            ) : (
              <Button
                variant="text"
                size="sm"
                onClick={() => setConfirmMode("leave")}
                disabled={loading}
                className="text-warning hover:bg-warning-soft/50"
              >
                Rời tổ chức
              </Button>
            )}

            <div className="flex items-center gap-2">
              <Button variant="text" size="sm" onClick={onClose} disabled={loading}>
                Đóng
              </Button>
              <Button
                variant="filled"
                size="sm"
                type="submit"
                form="edit-org-form"
                loading={loading}
              >
                {loading ? "Đang lưu…" : "Lưu thay đổi"}
              </Button>
            </div>
          </div>
        }
      >
        <form id="edit-org-form" onSubmit={handleUpdate} className="space-y-4">
          <TextField
            label="Tên tổ chức"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            leadingIcon="domain"
          />

          <TextField
            multiline
            rows={3}
            label="Mô tả"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            leadingIcon="description"
          />

          <div>
            <span className="block text-xs font-semibold text-ink mb-2">
              Chế độ hiển thị
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors select-none ${
                  privacy === "PRIVATE"
                    ? "border-primary bg-primary-soft/50 text-primary-ink ring-1 ring-primary"
                    : "border-border-strong bg-surface hover:bg-surface-subtle text-ink"
                }`}
              >
                <input
                  type="radio"
                  name="edit-privacy"
                  checked={privacy === "PRIVATE"}
                  onChange={() => setPrivacy("PRIVATE")}
                  className="mt-0.5 h-4 w-4 accent-primary cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Icon name="lock" size={15} className="text-warning" />
                    <span>Riêng tư</span>
                  </div>
                  <div className="text-[11px] text-ink-muted mt-0.5">
                    Cần phê duyệt khi xin gia nhập.
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors select-none ${
                  privacy === "PUBLIC"
                    ? "border-primary bg-primary-soft/50 text-primary-ink ring-1 ring-primary"
                    : "border-border-strong bg-surface hover:bg-surface-subtle text-ink"
                }`}
              >
                <input
                  type="radio"
                  name="edit-privacy"
                  checked={privacy === "PUBLIC"}
                  onChange={() => setPrivacy("PUBLIC")}
                  className="mt-0.5 h-4 w-4 accent-primary cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Icon name="public" size={15} className="text-primary" />
                    <span>Công khai</span>
                  </div>
                  <div className="text-[11px] text-ink-muted mt-0.5">
                    Ai có mã cũng được vào ngay.
                  </div>
                </div>
              </label>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmMode !== null}
        onClose={() => setConfirmMode(null)}
        onConfirm={handleConfirmedAction}
        loading={confirmLoading}
        variant={confirmMode === "delete" ? "danger" : "warning"}
        title={
          confirmMode === "delete"
            ? "Xác nhận xóa tổ chức"
            : "Xác nhận rời khỏi tổ chức"
        }
        description={
          confirmMode === "delete"
            ? `Bạn có chắc chắn muốn xóa tổ chức "${organization.name}"? Tất cả dữ liệu liên quan sẽ bị xóa và hành động này không thể hoàn tác.`
            : `Bạn có chắc chắn muốn rời khỏi tổ chức "${organization.name}"?`
        }
        confirmLabel={confirmMode === "delete" ? "Xóa tổ chức" : "Rời tổ chức"}
      />
    </>
  );
}
