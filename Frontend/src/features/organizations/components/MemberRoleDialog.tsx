import { useState } from "react";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import type {
  OrganizationItemDTO,
  OrganizationRole,
  OrganizationUserResponse,
} from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";
import {
  Avatar,
  Badge,
  Button,
  Icon,
  Modal,
  type BadgeTone,
} from "../../../components/ui";

interface MemberRoleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  organization: OrganizationItemDTO;
  member: OrganizationUserResponse | null;
  onRoleUpdated: () => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

interface RoleOption {
  role: OrganizationRole;
  title: string;
  tone: BadgeTone;
  description: string;
  permissions: string[];
}

const ASSIGNABLE_ROLES: RoleOption[] = [
  {
    role: "MEMBER",
    title: "Thành viên",
    tone: "neutral",
    description: "Thành viên thông thường trong tổ chức.",
    permissions: [
      "Xem danh sách phòng thí nghiệm và thiết bị",
      "Xem danh sách các thành viên trong tổ chức",
      "Gửi yêu cầu mượn thiết bị hoặc đăng ký phòng thí nghiệm",
    ],
  },
  {
    role: "LABORATORY_MANAGER",
    title: "Quản lý phòng lab",
    tone: "info",
    description: "Phụ trách quản trị các phòng thí nghiệm và trang thiết bị.",
    permissions: [
      "Tất cả quyền hạn của Thành viên",
      "Cấu hình và cập nhật thông tin phòng thí nghiệm",
      "Quản lý danh mục thiết bị, duyệt mượn trả và bảo trì thiết bị",
    ],
  },
  {
    role: "ORGANIZATION_MANAGER",
    title: "Quản lý tổ chức",
    tone: "brand",
    description: "Hỗ trợ Chủ sở hữu quản trị vận hành tổ chức.",
    permissions: [
      "Tất cả quyền hạn của Quản lý phòng lab",
      "Kiểm duyệt và phê duyệt / từ chối các yêu cầu gia nhập",
      "Thêm mới và quản lý thành viên thông thường",
      "Cập nhật thông tin và cài đặt chung của tổ chức",
    ],
  },
];

export function MemberRoleDialog({
  isOpen,
  onClose,
  organization,
  member,
  onRoleUpdated,
  onShowToast,
}: MemberRoleDialogProps) {
  const [selectedRole, setSelectedRole] = useState<OrganizationRole>(
    member?.role || "MEMBER"
  );
  const [isLoading, setIsLoading] = useState(false);

  if (!member) return null;

  const currentRole = member.role;
  const isOwner = organization.user_role === "OWNER";
  const visibleRoles = isOwner
    ? ASSIGNABLE_ROLES
    : ASSIGNABLE_ROLES.filter((opt) => opt.role !== "ORGANIZATION_MANAGER");
  const isUnchanged = selectedRole === currentRole;
  const displayName = member.display_name || member.username;

  const handleSave = async () => {
    if (isUnchanged) {
      onClose();
      return;
    }

    setIsLoading(true);
    try {
      const res = await OrganizationUserApi.updateRole(
        organization.id,
        member.user_id,
        selectedRole
      );

      if (res.success) {
        onShowToast(
          `Đã phân quyền thành công: "${displayName}" hiện là ${getRoleLabel(
            selectedRole
          )}.`
        );
        onRoleUpdated();
        onClose();
      } else {
        onShowToast(res.message || "Cập nhật phân quyền thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Cập nhật phân quyền thất bại.";
      onShowToast(msg, "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isLoading ? () => {} : onClose}
      title="Phân quyền thành viên"
      subtitle="Chỉ định vai trò và phạm vi quyền hạn trong tổ chức"
      icon="shield_person"
      iconTone="brand"
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={isLoading}>
            Hủy
          </Button>
          <Button
            variant="filled"
            icon="check"
            onClick={handleSave}
            loading={isLoading}
            disabled={isUnchanged}
          >
            Xác nhận phân quyền
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Member Summary */}
        <div className="flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3.5">
          <Avatar
            src={member.avatar_url}
            name={displayName}
            size="md"
            bgClassName="bg-[#18211C] text-white"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-[var(--color-ink)]">
                {displayName}
              </span>
              <span className="text-xs text-[var(--color-ink-muted)]">
                @{member.username}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-muted)]">
              <span className="truncate overflow-wrap-anywhere">
                {member.email || "Không có email"}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Hiện tại:{" "}
                <strong className="text-[var(--color-ink-secondary)]">
                  {getRoleLabel(currentRole)}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Role Selector */}
        <div className="space-y-2.5">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Chọn vai trò phân quyền
          </span>

          {visibleRoles.map((opt) => {
            const isSelected = selectedRole === opt.role;
            return (
              <label
                key={opt.role}
                className={`block cursor-pointer rounded-xl border p-3.5 transition-colors duration-150 select-none ${
                  isSelected
                    ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)]/50"
                    : "border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="memberRole"
                    checked={isSelected}
                    onChange={() => setSelectedRole(opt.role)}
                    className="mt-0.5 h-4 w-4 accent-[var(--color-brand)] cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[var(--color-ink)]">
                        {opt.title}
                      </span>
                      <Badge tone={opt.tone}>{getRoleLabel(opt.role)}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-[var(--color-ink-secondary)]">
                      {opt.description}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {opt.permissions.map((p, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-1.5 text-[11px] text-[var(--color-ink-secondary)]"
                        >
                          <Icon
                            name="check"
                            size={13}
                            className={`mt-0.5 shrink-0 ${
                              isSelected
                                ? "text-[var(--color-brand)]"
                                : "text-[var(--color-ink-muted)]"
                            }`}
                          />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        {/* System Note */}
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-3 text-xs text-[var(--color-warning-ink)]">
          <Icon name="info" size={16} className="shrink-0 mt-0.5" />
          <div>
            <strong>Lưu ý:</strong> Chỉ Chủ sở hữu mới có quyền bổ nhiệm hoặc miễn nhiệm Quản lý tổ chức.
            Mọi thay đổi vai trò sẽ có hiệu lực ngay sau khi lưu.
          </div>
        </div>
      </div>
    </Modal>
  );
}
