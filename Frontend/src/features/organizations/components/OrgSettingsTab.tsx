import { invalidateWorkflow } from "../utils/workflow";
import { useState } from "react";
import { UICard, UICardHeader } from "@/components/lg";
import { cn } from "@/lib/cn";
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
      return "info";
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
  const [description, setDescription] = useState(
    organization.description || ""
  );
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
        invalidateWorkflow(organization.id);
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
        onShowToast(
          `Bạn đã rời khỏi tổ chức "${organization.name}".`,
          "info"
        );
        setConfirmAction(null);
        invalidateWorkflow(organization.id);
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
    <div className="grid grid-cols-1 items-start gap-app-gap lg:grid-cols-3">
      {/* Left: General Configuration */}
      <UICard className="lg:col-span-2">
        <UICardHeader
          title="Cấu hình tổ chức"
          caption={
            canManage
              ? "Cập nhật tên, mô tả và chế độ hiển thị của tổ chức"
              : "Chỉ Chủ sở hữu hoặc Quản lý tổ chức mới có quyền chỉnh sửa cấu hình"
          }
          className="border-b border-hairline pb-3"
        />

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
            <span className="mb-2 block text-ui-subhead text-ink">
              Chế độ hiển thị
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label
                className={cn(
                  "flex select-none items-start gap-3 rounded-ui-control p-3 transition-colors duration-fast",
                  canManage ? "cursor-pointer" : "cursor-not-allowed opacity-70",
                  privacy === "PRIVATE"
                    ? "bg-accent/[0.08] ring-1 ring-inset ring-accent-strong"
                    : "bg-canvas-subtle hover:bg-ink/[0.05]"
                )}
              >
                <input
                  type="radio"
                  name="org-settings-privacy"
                  checked={privacy === "PRIVATE"}
                  disabled={!canManage || saving}
                  onChange={() => setPrivacy("PRIVATE")}
                  className="mt-0.5 size-4 accent-accent-fill"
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
                  "flex select-none items-start gap-3 rounded-ui-control p-3 transition-colors duration-fast",
                  canManage ? "cursor-pointer" : "cursor-not-allowed opacity-70",
                  privacy === "PUBLIC"
                    ? "bg-accent/[0.08] ring-1 ring-inset ring-accent-strong"
                    : "bg-canvas-subtle hover:bg-ink/[0.05]"
                )}
              >
                <input
                  type="radio"
                  name="org-settings-privacy"
                  checked={privacy === "PUBLIC"}
                  disabled={!canManage || saving}
                  onChange={() => setPrivacy("PUBLIC")}
                  className="mt-0.5 size-4 accent-accent-fill"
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

          {formError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-ui-control bg-danger/[0.12] px-3.5 py-2.5 text-ui-callout font-medium text-danger-text"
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
      </UICard>

      {/* Right Column: Identity & Danger Zone */}
      <div className="space-y-app-gap">
        <UICard className="space-y-4">
          <div className="space-y-2 border-b border-hairline pb-3">
            <UICardHeader
              title="Thông tin & Mã tham gia"
              caption="Chia sẻ mã tổ chức để thành viên tìm và gửi yêu cầu tham gia"
              className="mb-0"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={organization.privacy === "PUBLIC" ? "info" : "warning"}
                icon={organization.privacy === "PUBLIC" ? "public" : "lock"}
              >
                {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
              </Badge>
              <Badge tone={getRoleTone(organization.user_role)}>
                Vai trò: {getRoleLabel(organization.user_role)}
              </Badge>
            </div>
          </div>

          <dl className="divide-y divide-hairline">
            <div className="flex items-center justify-between gap-2 py-2.5">
              <dt className="text-ui-callout text-ink-2">Mã tổ chức</dt>
              <dd className="flex items-center gap-2">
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

            <div className="flex items-center justify-between gap-2 py-2.5">
              <dt className="text-ui-callout text-ink-2">Người tạo</dt>
              <dd className="text-right text-ui-body font-medium text-ink">
                {organization.creator_display_name || "Chủ nhiệm"}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2 py-2.5">
              <dt className="text-ui-callout text-ink-2">Ngày thành lập</dt>
              <dd className="text-right text-ui-body font-medium tabular-nums text-ink">
                {formatDateVN(organization.created_at)}
              </dd>
            </div>
          </dl>
        </UICard>

        <UICard className="space-y-3 bg-danger/[0.04]">
          <div>
            <h2 className="text-ui-title-3 text-danger-text">
              {isOwner ? "Xóa tổ chức" : "Rời khỏi tổ chức"}
            </h2>
            <p className="mt-1 text-ui-callout leading-relaxed text-ink-2">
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
        </UICard>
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
        description={`Bạn có chắc chắn muốn rời khỏi tổ chức "${organization.name}"? Các phiếu chưa nhận của thành viên sẽ bị hủy. Cần trả phòng và thiết bị đang sử dụng trước.`}
        confirmLabel="Rời tổ chức"
        tone="warning"
        loading={actionLoading}
      />
    </div>
  );
}
