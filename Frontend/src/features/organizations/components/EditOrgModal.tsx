import { useState } from "react";
import { OrganizationApi } from "../api/OrganizationApi";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import type {
  OrganizationItemDTO,
  OrganizationPrivacy,
} from "../types/OrganizationType";
import { Button, IconButton, Icon, TextField, Divider } from "../../../components/ui";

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
  const [description, setDescription] = useState(organization?.description || "");
  const [privacy, setPrivacy] = useState<OrganizationPrivacy>(organization?.privacy || "PRIVATE");
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [leaveLoading, setLeaveLoading] = useState(false);

  if (!isOpen || !organization) return null;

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
      const msg = err instanceof Error ? err.message : "Cập nhật tổ chức thất bại.";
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
    if (!window.confirm(`Bạn có chắc chắn muốn rời khỏi tổ chức "${organization.name}"?`)) {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-[#c1c9be]/50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c1c9be]/30 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ecefe9] text-[#414942]">
              <Icon name="settings" size={22} className="text-[#414942]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#191c19]">Cấu hình tổ chức</h2>
              <p className="text-xs text-[#717971]">
                Mã: <span className="font-mono font-bold text-[#414942]">[{organization.code}]</span>
              </p>
            </div>
          </div>
          <IconButton icon="close" onClick={onClose} ariaLabel="Đóng" />
        </div>

        {/* Content */}
        <form onSubmit={handleUpdate} className="p-6 space-y-4">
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
            <label className="block text-xs font-semibold text-[#191c19] mb-2">Chế độ hiển thị</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                onClick={() => setPrivacy("PRIVATE")}
                className={`flex items-center gap-3 rounded-2xl border p-3.5 cursor-pointer transition select-none ${
                  privacy === "PRIVATE"
                    ? "border-[#0f6d3d] bg-[#d2f6dc]/30 text-[#00210d] ring-1 ring-[#0f6d3d]"
                    : "border-[#c1c9be]/60 hover:bg-[#ecefe9]/50 text-[#191c19]"
                }`}
              >
                <input
                  type="radio"
                  name="edit-privacy"
                  checked={privacy === "PRIVATE"}
                  onChange={() => setPrivacy("PRIVATE")}
                  className="h-4 w-4 accent-[#0f6d3d] cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Icon name="lock" size={16} className="text-[#875200]" />
                    <span>Riêng tư</span>
                  </div>
                  <div className="text-[10px] text-[#717971]">Cần phê duyệt khi xin gia nhập</div>
                </div>
              </label>

              <label
                onClick={() => setPrivacy("PUBLIC")}
                className={`flex items-center gap-3 rounded-2xl border p-3.5 cursor-pointer transition select-none ${
                  privacy === "PUBLIC"
                    ? "border-[#0f6d3d] bg-[#d2f6dc]/30 text-[#00210d] ring-1 ring-[#0f6d3d]"
                    : "border-[#c1c9be]/60 hover:bg-[#ecefe9]/50 text-[#191c19]"
                }`}
              >
                <input
                  type="radio"
                  name="edit-privacy"
                  checked={privacy === "PUBLIC"}
                  onChange={() => setPrivacy("PUBLIC")}
                  className="h-4 w-4 accent-[#0f6d3d] cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Icon name="public" size={16} className="text-[#0f6d3d]" />
                    <span>Công khai</span>
                  </div>
                  <div className="text-[10px] text-[#717971]">Ai có mã cũng được vào ngay</div>
                </div>
              </label>
            </div>
          </div>

          {/* Action buttons */}
          <Divider />
          <div className="flex items-center justify-between pt-1">
            {isOwner ? (
              <Button
                variant="danger-text"
                loading={deleteLoading}
                onClick={handleDelete}
              >
                Xóa tổ chức
              </Button>
            ) : (
              <Button
                variant="text"
                loading={leaveLoading}
                onClick={handleLeave}
                className="text-[#875200]"
              >
                Rời tổ chức
              </Button>
            )}

            <div className="flex gap-2">
              <Button variant="text" onClick={onClose}>
                Đóng
              </Button>
              <Button variant="filled" type="submit" loading={loading}>
                Lưu thay đổi
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
