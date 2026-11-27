/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from "react";
import { OrganizationApi } from "../api/OrganizationApi";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import type {
  OrganizationItemDTO,
  OrganizationPrivacy,
} from "../types/OrganizationType";
import { Button, Icon, Modal, TextField } from "../../../components/ui";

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
  const [name, setName] = useState(organization?.name || "");
  const [description, setDescription] = useState(
    organization?.description || ""
  );
  const [privacy, setPrivacy] = useState<OrganizationPrivacy>(
    organization?.privacy || "PRIVATE"
  );
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [leaveLoading, setLeaveLoading] = useState(false);

  useEffect(() => {
    if (organization) {
      setName(organization.name || "");
      setDescription(organization.description || "");
      setPrivacy(organization.privacy || "PRIVATE");
    }
  }, [organization]);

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
        onShowToast(`Đã cập nhật thông tin tổ chức "${name.trim()}"!`);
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

  const handleDelete = async () => {
    if (
      !window.confirm(
        `XÁC NHẬN XÓA TỔ CHỨC:\nBạn có chắc chắn muốn xóa tổ chức "${organization.name}"?\nHành động này không thể hoàn tác!`
      )
    ) {
      return;
    }

    setDeleteLoading(true);
    try {
      const res = await OrganizationApi.delete(organization.id);
      if (res.success) {
        onShowToast(`Đã xóa tổ chức "${organization.name}".`);
        onOrgDeleted?.(organization.id);
        onClose();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Xóa tổ chức thất bại.";
      onShowToast(msg);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleLeave = async () => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn rời khỏi tổ chức "${organization.name}"?`
      )
    ) {
      return;
    }

    setLeaveLoading(true);
    try {
      const res = await OrganizationUserApi.leaveOrganization(organization.id);
      if (res.success) {
        onShowToast(`Bạn đã rời khỏi tổ chức "${organization.name}".`);
        onOrgDeleted?.(organization.id);
        onClose();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Rời tổ chức thất bại.";
      onShowToast(msg);
    } finally {
      setLeaveLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Cấu hình tổ chức"
      subtitle={
        <span>
          Mã:{" "}
          <span className="font-mono font-bold text-foreground">
            [{organization.code}]
          </span>
        </span>
      }
      icon="settings"
      iconTone="neutral"
      size="md"
      footer={
        <div className="flex items-center justify-between gap-2">
          {isOwner ? (
            <Button
              variant="danger-text"
              size="sm"
              loading={deleteLoading}
              onClick={handleDelete}
            >
              Xóa tổ chức
            </Button>
          ) : (
            <Button
              variant="text"
              size="sm"
              loading={leaveLoading}
              onClick={handleLeave}
              className="text-warning hover:bg-warning-soft"
            >
              Rời tổ chức
            </Button>
          )}

          <div className="flex gap-2">
            <Button variant="text" onClick={onClose}>
              Đóng
            </Button>
            <Button
              variant="filled"
              type="submit"
              form="edit-org-form"
              loading={loading}
            >
              Lưu thay đổi
            </Button>
          </div>
        </div>
      }
    >
      <form id="edit-org-form" onSubmit={handleUpdate} className="p-6 space-y-4">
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
          <label className="block text-xs font-semibold text-foreground mb-2">
            Chế độ hiển thị
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              className={`flex items-center gap-3 rounded-xl border p-3.5 cursor-pointer transition select-none focus-within:ring-2 focus-within:ring-ring ${
                privacy === "PRIVATE"
                  ? "border-primary bg-primary-soft/60 text-on-primary-soft ring-1 ring-primary"
                  : "border-border-strong hover:bg-muted/50 text-foreground"
              }`}
            >
              <input
                type="radio"
                name="edit-privacy"
                checked={privacy === "PRIVATE"}
                onChange={() => setPrivacy("PRIVATE")}
                className="h-4 w-4 accent-primary cursor-pointer"
              />
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Icon name="lock" size={15} className="text-warning" />
                  <span>Riêng tư</span>
                </div>
                <div className="text-[11px] text-subtle-foreground">
                  Cần phê duyệt khi xin gia nhập
                </div>
              </div>
            </label>

            <label
              className={`flex items-center gap-3 rounded-xl border p-3.5 cursor-pointer transition select-none focus-within:ring-2 focus-within:ring-ring ${
                privacy === "PUBLIC"
                  ? "border-primary bg-primary-soft/60 text-on-primary-soft ring-1 ring-primary"
                  : "border-border-strong hover:bg-muted/50 text-foreground"
              }`}
            >
              <input
                type="radio"
                name="edit-privacy"
                checked={privacy === "PUBLIC"}
                onChange={() => setPrivacy("PUBLIC")}
                className="h-4 w-4 accent-primary cursor-pointer"
              />
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Icon name="public" size={15} className="text-primary" />
                  <span>Công khai</span>
                </div>
                <div className="text-[11px] text-subtle-foreground">
                  Ai có mã cũng được vào ngay
                </div>
              </div>
            </label>
          </div>
        </div>
      </form>
    </Modal>
  );
}
