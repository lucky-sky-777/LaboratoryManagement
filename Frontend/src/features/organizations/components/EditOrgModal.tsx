import { useState } from "react";
import { cn } from "@/lib/cn";
import { OrganizationApi } from "../api/OrganizationApi";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import type {
  OrganizationItemDTO,
  OrganizationPrivacy,
} from "../types/OrganizationType";
import {
  Button,
  ConfirmDialog,
  Divider,
  Icon,
  Modal,
  TextField,
} from "../../../components/ui";

interface EditOrgModalProps {
  isOpen: boolean;
  onClose: () => void;
  organization: OrganizationItemDTO | null;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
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
  const [confirmAction, setConfirmAction] = useState<
    "delete" | "leave" | null
  >(null);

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
      onShowToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleteLoading(true);
    try {
      const res = await OrganizationApi.delete(organization.id);
      if (res.success) {
        onShowToast(`Đã xóa tổ chức "${organization.name}".`, "info");
        setConfirmAction(null);
        onOrgDeleted?.(organization.id);
        onClose();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Xóa tổ chức thất bại.";
      onShowToast(msg, "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleConfirmLeave = async () => {
    setLeaveLoading(true);
    try {
      const res = await OrganizationUserApi.leaveOrganization(organization.id);
      if (res.success) {
        onShowToast(`Bạn đã rời khỏi tổ chức "${organization.name}".`, "info");
        setConfirmAction(null);
        onOrgDeleted?.(organization.id);
        onClose();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Rời tổ chức thất bại.";
      onShowToast(msg, "error");
    } finally {
      setLeaveLoading(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={loading || Boolean(confirmAction) ? () => {} : onClose}
        title="Cấu hình tổ chức"
        subtitle={`Mã tổ chức: [${organization.code}]`}
        icon="settings"
        iconTone="neutral"
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            {isOwner ? (
              <Button
                variant="danger-text"
                loading={deleteLoading}
                onClick={() => setConfirmAction("delete")}
              >
                Xóa tổ chức
              </Button>
            ) : (
              <Button
                variant="danger-text"
                loading={leaveLoading}
                onClick={() => setConfirmAction("leave")}
              >
                Rời tổ chức
              </Button>
            )}

            <div className="flex items-center gap-2">
              <Button variant="text" onClick={onClose} disabled={loading}>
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

          <Divider />

          <div>
            <span className="mb-2 block text-ui-subhead text-ink">
              Chế độ hiển thị
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label
                className={cn(
                  "flex cursor-pointer select-none items-start gap-3 rounded-ui-control p-3 transition-colors duration-fast",
                  privacy === "PRIVATE"
                    ? "bg-accent/[0.08] ring-1 ring-inset ring-accent-strong"
                    : "bg-canvas-subtle hover:bg-ink/[0.05]"
                )}
              >
                <input
                  type="radio"
                  name="edit-privacy"
                  checked={privacy === "PRIVATE"}
                  onChange={() => setPrivacy("PRIVATE")}
                  className="mt-0.5 size-4 cursor-pointer accent-accent-fill"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-ui-headline text-ink">
                    <Icon name="lock" size={15} className="text-ink-2" />
                    <span>Riêng tư</span>
                  </div>
                  <div className="mt-0.5 text-ui-subhead text-ink-2">
                    Cần phê duyệt khi xin gia nhập
                  </div>
                </div>
              </label>

              <label
                className={cn(
                  "flex cursor-pointer select-none items-start gap-3 rounded-ui-control p-3 transition-colors duration-fast",
                  privacy === "PUBLIC"
                    ? "bg-accent/[0.08] ring-1 ring-inset ring-accent-strong"
                    : "bg-canvas-subtle hover:bg-ink/[0.05]"
                )}
              >
                <input
                  type="radio"
                  name="edit-privacy"
                  checked={privacy === "PUBLIC"}
                  onChange={() => setPrivacy("PUBLIC")}
                  className="mt-0.5 size-4 cursor-pointer accent-accent-fill"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-ui-headline text-ink">
                    <Icon name="public" size={15} className="text-ink-2" />
                    <span>Công khai</span>
                  </div>
                  <div className="mt-0.5 text-ui-subhead text-ink-2">
                    Ai có mã cũng được vào ngay
                  </div>
                </div>
              </label>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmAction === "delete"}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa tổ chức"
        description={`Bạn có chắc chắn muốn xóa tổ chức "${organization.name}"?\nHành động này không thể hoàn tác.`}
        confirmLabel="Xóa tổ chức"
        tone="danger"
        loading={deleteLoading}
      />

      <ConfirmDialog
        isOpen={confirmAction === "leave"}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmLeave}
        title="Rời khỏi tổ chức"
        description={`Bạn có chắc chắn muốn rời khỏi tổ chức "${organization.name}"?`}
        confirmLabel="Rời tổ chức"
        tone="warning"
        loading={leaveLoading}
      />
    </>
  );
}
