import { useState } from "react";
import { cn } from "@/lib/cn";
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
        <div className="flex items-center gap-3 rounded-ui-control bg-canvas-subtle p-3.5">
          <Avatar src={member.avatar_url} name={displayName} size="md" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-ui-headline text-ink">
                {displayName}
              </span>
              <span className="text-ui-subhead text-ink-2">
                @{member.username}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-ui-subhead text-ink-2">
              <span className="truncate overflow-wrap-anywhere">
                {member.email || "Không có email"}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Hiện tại:{" "}
                <strong className="text-ink">
                  {getRoleLabel(currentRole)}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Role Selector */}
        <div className="space-y-2.5">
          <span className="block text-ui-subhead text-ink-2">
            Chọn vai trò phân quyền
          </span>

          {visibleRoles.map((opt) => {
            const isSelected = selectedRole === opt.role;
            return (
              <label
                key={opt.role}
                className={cn(
                  "block cursor-pointer select-none rounded-ui-control p-3.5 transition-colors duration-fast",
                  isSelected
                    ? "bg-accent/[0.08] ring-1 ring-inset ring-accent-strong"
                    : "bg-canvas-subtle hover:bg-ink/[0.05]"
                )}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="memberRole"
                    checked={isSelected}
                    onChange={() => setSelectedRole(opt.role)}
                    className="mt-0.5 size-4 cursor-pointer accent-accent-fill"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-ui-headline text-ink">
                        {opt.title}
                      </span>
                      <Badge tone={opt.tone}>{getRoleLabel(opt.role)}</Badge>
                    </div>
                    <p className="mt-1 text-ui-callout text-ink-2">
                      {opt.description}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {opt.permissions.map((p, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-1.5 text-ui-caption text-ink-2"
                        >
                          <Icon
                            name="check"
                            size={13}
                            className={cn(
                              "mt-0.5 shrink-0",
                              isSelected ? "text-accent-strong" : "text-ink-3"
                            )}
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
        <div className="flex items-start gap-2.5 rounded-ui-control bg-warning/[0.12] p-3 text-ui-callout text-warning-text">
          <Icon name="info" size={16} className="mt-0.5 shrink-0" />
          <div>
            <strong>Lưu ý:</strong> Chỉ Chủ sở hữu mới có quyền bổ nhiệm hoặc miễn nhiệm Quản lý tổ chức.
            Mọi thay đổi vai trò sẽ có hiệu lực ngay sau khi lưu.
          </div>
        </div>
      </div>
    </Modal>
  );
}
