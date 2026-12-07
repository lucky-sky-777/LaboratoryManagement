import { useState } from "react";
import { OrganizationApi } from "../api/OrganizationApi";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import type {
  OrganizationItemDTO,
  OrganizationPrivacy,
  OrganizationRole,
} from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";
import { formatDateVN } from "../../../utils/dateFormat";
import {
  Badge,
  Button,
  ConfirmDialog,
  Divider,
  Icon,
  TextField,
  type BadgeTone,
} from "../../../components/ui";

interface OrgSettingsTabProps {
  organization: OrganizationItemDTO;
  canManage: boolean;
  isOwner: boolean;
  onCopyCode: () => void;
  onOrgUpdated?: () => void;
  onLeftOrDeletedOrg?: (orgId: number) => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

function getRoleTone(role: OrganizationRole): BadgeTone {
  switch (role) {
    case "OWNER":
      return "warning";
    case "ORGANIZATION_MANAGER":
      return "brand";
    case "LABORATORY_MANAGER":
      return "info";
    case "MEMBER":
      return "neutral";
  }
}

export function OrgSettingsTab({
  organization,
  canManage,
  isOwner,
  onCopyCode,
  onOrgUpdated,
  onLeftOrDeletedOrg,
  onShowToast,
}: OrgSettingsTabProps) {
  const [name, setName] = useState(organization.name);
  const [description, setDescription] = useState(organization.description || "");
  const [privacy, setPrivacy] = useState<OrganizationPrivacy>(
    organization.privacy
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [confirmAction, setConfirmAction] = useState<"delete" | "leave" | null>(
    null
  );
  const [actionLoading, setActionLoading] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Vui lòng nhập tên tổ chức.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const res = await OrganizationApi.update(organization.id, {
        name: trimmedName,
        description: description.trim(),
        privacy,
      });

      if (res.success) {
        onShowToast(`Đã cập nhật thông tin tổ chức "${trimmedName}"!`);
        onOrgUpdated?.();
      } else {
        setFormError(res.message || "Cập nhật tổ chức thất bại.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Cập nhật tổ chức thất bại.";
      setFormError(msg);
      onShowToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setActionLoading(true);
    try {
      const res = await OrganizationApi.delete(organization.id);
      if (res.success) {
        onShowToast(`Đã xóa tổ chức "${organization.name}".`, "info");
        setConfirmAction(null);
        onLeftOrDeletedOrg?.(organization.id);
      } else {
        onShowToast(res.message || "Xóa tổ chức thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Xóa tổ chức thất bại.",
        "error"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmLeave = async () => {
    setActionLoading(true);
    try {
      const res = await OrganizationUserApi.leaveOrganization(organization.id);
      if (res.success) {
        onShowToast(`Bạn đã rời khỏi tổ chức "${organization.name}".`, "info");
        setConfirmAction(null);
        onLeftOrDeletedOrg?.(organization.id);
      } else {
        onShowToast(res.message || "Rời tổ chức thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Rời tổ chức thất bại.",
        "error"
      );
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      {/* Left: General Configuration */}
      <section className="lg:col-span-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="border-b border-[var(--color-border)] pb-3">
          <h2 className="text-sm font-semibold text-[var(--color-ink)]">
            Cấu hình tổ chức
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
            {canManage
              ? "Cập nhật tên, mô tả và chế độ hiển thị của tổ chức"
              : "Chỉ Chủ sở hữu hoặc Quản lý tổ chức mới có quyền chỉnh sửa cấu hình"}
          </p>
        </div>

        <form onSubmit={handleUpdate} className="space-y-4">
          <TextField
            label="Tên tổ chức"
            required
            value={name}
            disabled={!canManage || saving}
            onChange={(e) => {
              setName(e.target.value);
              if (formError) setFormError(null);
            }}
            leadingIcon="domain"
          />

          <TextField
            multiline
            rows={4}
            label="Mô tả"
            value={description}
            disabled={!canManage || saving}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả mục tiêu, lĩnh vực nghiên cứu và quy định tổ chức…"
            leadingIcon="description"
          />

          <Divider />

          <div>
            <span className="block text-xs font-semibold text-[var(--color-ink)] mb-2">
              Chế độ hiển thị
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label
                className={`flex items-start gap-3 rounded-xl border p-3 transition-colors duration-150 select-none ${
                  canManage ? "cursor-pointer" : "opacity-75 cursor-not-allowed"
                } ${
                  privacy === "PRIVATE"
                    ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)]/55 text-[var(--color-brand-ink)]"
                    : "border-[var(--color-border)] hover:bg-[var(--color-surface-subtle)] text-[var(--color-ink)]"
                }`}
              >
                <input
                  type="radio"
                  name="org-settings-privacy"
                  checked={privacy === "PRIVATE"}
                  disabled={!canManage || saving}
                  onChange={() => setPrivacy("PRIVATE")}
                  className="mt-0.5 h-4 w-4 accent-[var(--color-brand)]"
                />
                <div>
                  <div className="text-xs font-semibold flex items-center gap-1.5">
                    <Icon
                      name="lock"
                      size={15}
                      className="text-[var(--color-warning-ink)]"
                    />
                    <span>Riêng tư</span>
                  </div>
                  <div className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
                    Cần phê duyệt khi xin gia nhập
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 rounded-xl border p-3 transition-colors duration-150 select-none ${
                  canManage ? "cursor-pointer" : "opacity-75 cursor-not-allowed"
                } ${
                  privacy === "PUBLIC"
                    ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)]/55 text-[var(--color-brand-ink)]"
                    : "border-[var(--color-border)] hover:bg-[var(--color-surface-subtle)] text-[var(--color-ink)]"
                }`}
              >
                <input
                  type="radio"
                  name="org-settings-privacy"
                  checked={privacy === "PUBLIC"}
                  disabled={!canManage || saving}
                  onChange={() => setPrivacy("PUBLIC")}
                  className="mt-0.5 h-4 w-4 accent-[var(--color-brand)]"
                />
                <div>
                  <div className="text-xs font-semibold flex items-center gap-1.5">
                    <Icon
                      name="public"
                      size={15}
                      className="text-[var(--color-brand)]"
                    />
                    <span>Công khai</span>
                  </div>
                  <div className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
                    Ai có mã cũng được vào ngay
                  </div>
                </div>
              </label>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-danger-ink)]"
            >
              <Icon name="error" size={16} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {canManage && (
            <div className="flex justify-end pt-2">
              <Button
                variant="filled"
                type="submit"
                icon="check"
                loading={saving}
              >
                Lưu thay đổi
              </Button>
            </div>
          )}
        </form>
      </section>

      {/* Right Column: Identity & Danger Zone */}
      <div className="space-y-6">
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="border-b border-[var(--color-border)] pb-3 space-y-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--color-ink)]">
                Thông tin & Mã tham gia
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                Chia sẻ mã tổ chức để thành viên tìm và gửi yêu cầu tham gia
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={organization.privacy === "PUBLIC" ? "brand" : "warning"}
                icon={organization.privacy === "PUBLIC" ? "public" : "lock"}
              >
                {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
              </Badge>
              <Badge tone={getRoleTone(organization.user_role)}>
                Vai trò: {getRoleLabel(organization.user_role)}
              </Badge>
            </div>
          </div>

          <dl className="space-y-3.5 text-xs">
            <div>
              <dt className="text-[var(--color-ink-muted)] font-medium">
                Mã tổ chức
              </dt>
              <dd className="mt-1.5 flex flex-wrap items-center gap-2">
                <Badge tone="neutral" mono>
                  {organization.code}
                </Badge>
                <Button
                  variant="outlined"
                  size="sm"
                  icon="content_copy"
                  onClick={onCopyCode}
                >
                  Sao chép
                </Button>
              </dd>
            </div>

            <div>
              <dt className="text-[var(--color-ink-muted)] font-medium">
                Người tạo
              </dt>
              <dd className="mt-1 font-semibold text-[var(--color-ink)]">
                {organization.creator_display_name || "Chủ nhiệm"}
              </dd>
            </div>

            <div>
              <dt className="text-[var(--color-ink-muted)] font-medium">
                Ngày thành lập
              </dt>
              <dd className="mt-1 font-semibold text-[var(--color-ink)] tabular-nums">
                {formatDateVN(organization.created_at)}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)]/40 p-5 sm:p-6 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-danger-ink)]">
              {isOwner ? "Xóa tổ chức" : "Rời khỏi tổ chức"}
            </h2>
            <p className="text-xs text-[var(--color-ink-secondary)] mt-1 leading-relaxed">
              {isOwner
                ? "Xóa vĩnh viễn tổ chức cùng toàn bộ phòng thí nghiệm, thiết bị và lịch sử liên quan."
                : "Bạn sẽ không còn quyền truy cập các phòng thí nghiệm và thiết bị trong tổ chức này."}
            </p>
          </div>

          <div className="pt-1">
            {isOwner ? (
              <Button
                variant="danger-text"
                size="sm"
                icon="delete"
                loading={actionLoading}
                onClick={() => setConfirmAction("delete")}
              >
                Xóa tổ chức
              </Button>
            ) : (
              <Button
                variant="danger-text"
                size="sm"
                icon="logout"
                loading={actionLoading}
                onClick={() => setConfirmAction("leave")}
              >
                Rời tổ chức
              </Button>
            )}
          </div>
        </section>
      </div>

      <ConfirmDialog
        isOpen={confirmAction === "delete"}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa tổ chức"
        description={`Bạn có chắc chắn muốn xóa tổ chức "${organization.name}"?\nHành động này không thể hoàn tác.`}
        confirmLabel="Xóa tổ chức"
        tone="danger"
        loading={actionLoading}
      />

      <ConfirmDialog
        isOpen={confirmAction === "leave"}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmLeave}
        title="Rời khỏi tổ chức"
        description={`Bạn có chắc chắn muốn rời khỏi tổ chức "${organization.name}"?`}
        confirmLabel="Rời tổ chức"
        tone="warning"
        loading={actionLoading}
      />
    </div>
  );
}
