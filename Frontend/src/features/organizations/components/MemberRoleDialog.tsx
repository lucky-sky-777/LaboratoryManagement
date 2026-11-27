/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from "react";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import type {
  OrganizationItemDTO,
  OrganizationRole,
  OrganizationUserResponse,
} from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";
import {
  Alert,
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
  const [selectedRole, setSelectedRole] = useState<OrganizationRole>(
    member?.role || "MEMBER"
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (member) {
      setSelectedRole(member.role);
    }
  }, [member]);

  if (!member) return null;

  const currentRole = member.role;
  const isUnchanged = selectedRole === currentRole;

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
          `Đã phân quyền thành công: "${
            member.display_name || member.username
          }" hiện là ${getRoleLabel(selectedRole)}.`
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

  const memberInitials = (member.display_name || member.username || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Phân quyền thành viên"
      subtitle="Chỉ định vai trò và phạm vi quyền hạn trong tổ chức"
      icon="shield_person"
      iconTone="primary"
      size="md"
      footer={
        <div className="flex items-center justify-end gap-2.5">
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
        </div>
      }
    >
      {/* Member Profile Summary */}
      <div className="border-b border-border bg-muted/50 px-6 py-3.5">
        <div className="flex items-center gap-3">
          {member.avatar_url ? (
            <img
              src={member.avatar_url}
              alt={member.display_name || member.username}
              className="h-10 w-10 rounded-full object-cover shrink-0 border border-border"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white shadow-2xs">
              {memberInitials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-bold text-foreground">
                {member.display_name || member.username}
              </span>
              <span className="text-xs text-subtle-foreground font-normal">
                (@{member.username})
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-subtle-foreground">
              <span className="truncate">
                {member.email || "Không có email"}
              </span>
              <span aria-hidden="true">•</span>
              <span>
                Hiện tại:{" "}
                <strong className="text-foreground">
                  {getRoleLabel(currentRole)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Roles List */}
      <div className="px-6 py-4 space-y-3">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-subtle-foreground">
          Chọn vai trò phân quyền
        </label>

        <div className="space-y-2.5">
          {ASSIGNABLE_ROLES.map((opt) => {
            const isSelected = selectedRole === opt.role;
            return (
              <label
                key={opt.role}
                className={`block cursor-pointer rounded-xl border p-3.5 transition-all duration-150 select-none focus-within:ring-2 focus-within:ring-ring ${
                  isSelected
                    ? "border-primary bg-primary-soft/60 ring-1 ring-primary"
                    : "border-border bg-card hover:bg-muted/40"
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
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-foreground">
                        {opt.title}
                      </span>
                      <Badge variant={opt.badgeVariant}>
                        {getRoleLabel(opt.role)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {opt.description}
                    </p>

                    <div className="mt-2.5 space-y-1">
                      <div className="text-[11px] font-semibold text-subtle-foreground">
                        Quyền hạn bao gồm:
                      </div>
                      <ul className="space-y-1">
                        {opt.permissions.map((p, idx) => (
                          <li
                            key={idx}
                            className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
                          >
                            <Icon
                              name="check"
                              size={13}
                              className={
                                isSelected
                                  ? "text-primary"
                                  : "text-subtle-foreground"
                              }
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

        <Alert variant="warning" className="mt-2">
          <strong>Lưu ý:</strong> Chỉ Chủ sở hữu mới có quyền phân quyền này.
          Mọi thay đổi vai trò sẽ có hiệu lực ngay lập tức khi lưu.
        </Alert>
      </div>
    </Modal>
  );
}
