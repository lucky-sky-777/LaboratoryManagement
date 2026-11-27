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
  type BadgeVariant,
} from "../../../components/ui";

interface MemberRoleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  organization: OrganizationItemDTO;
  member: OrganizationUserResponse | null;
  onRoleUpdated: () => void;
  onShowToast: (message: string) => void;
}

interface RoleOption {
  role: OrganizationRole;
  title: string;
  badgeVariant: BadgeVariant;
  description: string;
  permissions: string[];
}

const ASSIGNABLE_ROLES: RoleOption[] = [
  {
    role: "MEMBER",
    title: "Thành viên",
    badgeVariant: "neutral",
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
    badgeVariant: "info",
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
    badgeVariant: "primary",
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
  const [trackedMemberId, setTrackedMemberId] = useState<number | null>(
    member?.user_id ?? null
  );
  const [selectedRole, setSelectedRole] = useState<OrganizationRole>(
    member?.role || "MEMBER"
  );

  if ((member?.user_id ?? null) !== trackedMemberId) {
    setTrackedMemberId(member?.user_id ?? null);
    setSelectedRole(member?.role || "MEMBER");
  }

  const [isLoading, setIsLoading] = useState(false);

  if (!member) return null;

  const currentRole = member.role;
  const isUnchanged = selectedRole === currentRole;
  const memberName = member.display_name || member.username;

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
          `Đã phân quyền thành công: "${memberName}" hiện là ${getRoleLabel(
            selectedRole
          )}.`
        );
        onRoleUpdated();
        onClose();
      } else {
        onShowToast(res.message || "Cập nhật phân quyền thất bại.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Cập nhật phân quyền thất bại.";
      onShowToast(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isLoading ? () => {} : onClose}
      title="Phân quyền thành viên"
      description="Chỉ định vai trò và phạm vi quyền hạn trong tổ chức"
      headerIcon="shield_person"
      headerIconClassName="bg-primary-soft text-primary"
      size="md"
      closeOnBackdrop={!isLoading}
      closeOnEscape={!isLoading}
      bodyClassName="p-0"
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
            {isLoading ? "Đang lưu…" : "Xác nhận phân quyền"}
          </Button>
        </>
      }
    >
      {/* Member Profile Summary */}
      <div className="border-b border-border bg-surface-subtle/60 px-5 py-3.5 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar
            src={member.avatar_url}
            name={memberName}
            size="md"
            bgClassName="bg-ink text-white"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="truncate text-sm font-bold text-ink">
                {memberName}
              </span>
              <span className="text-xs text-ink-muted">(@{member.username})</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-ink-muted">
              <span className="[overflow-wrap:anywhere]">
                {member.email || "Không có email"}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Hiện tại:{" "}
                <strong className="text-ink">{getRoleLabel(currentRole)}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Roles List */}
      <div className="px-5 py-4 sm:px-6 space-y-3">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          Chọn vai trò phân quyền
        </span>

        <div className="space-y-2.5">
          {ASSIGNABLE_ROLES.map((opt) => {
            const isSelected = selectedRole === opt.role;
            return (
              <label
                key={opt.role}
                className={`block cursor-pointer rounded-xl border p-3.5 transition-colors select-none ${
                  isSelected
                    ? "border-primary bg-primary-soft/45 ring-1 ring-primary"
                    : "border-border-strong bg-surface hover:bg-surface-subtle/60"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="memberRole"
                    checked={isSelected}
                    onChange={() => setSelectedRole(opt.role)}
                    className="mt-1 h-4 w-4 accent-primary cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-ink">
                        {opt.title}
                      </span>
                      <Badge variant={opt.badgeVariant} size="sm">
                        {getRoleLabel(opt.role)}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {opt.description}
                    </p>

                    <div className="mt-2.5 space-y-1">
                      <div className="text-[11px] font-semibold text-ink-muted">
                        Quyền hạn bao gồm:
                      </div>
                      <ul className="space-y-1">
                        {opt.permissions.map((p, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-1.5 text-[11px] text-ink-secondary"
                          >
                            <Icon
                              name="check"
                              size={13}
                              className={`mt-0.5 shrink-0 ${
                                isSelected ? "text-primary" : "text-ink-muted"
                              }`}
                            />
                            <span>{p}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        <div className="rounded-xl border border-warning/30 bg-warning-soft/50 p-3 text-xs text-warning-ink flex items-start gap-2">
          <Icon name="info" size={16} className="text-warning shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Lưu ý:</span> Chỉ Chủ sở hữu mới có quyền phân quyền này. Mọi thay đổi vai trò sẽ có hiệu lực ngay lập tức khi lưu.
          </div>
        </div>
      </div>
    </Modal>
  );
}
