import { useState } from "react";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import type {
  OrganizationItemDTO,
  OrganizationRole,
  OrganizationUserResponse,
} from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";
import { Button, IconButton, Icon, Divider } from "../../../components/ui";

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
  badgeClass: string;
  description: string;
  permissions: string[];
}

const ASSIGNABLE_ROLES: RoleOption[] = [
  {
    role: "MEMBER",
    title: "Thành viên",
    badgeClass: "bg-[#ecefe9] text-[#414942]",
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
    badgeClass: "bg-[#c0e9f8] text-[#001f27]",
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
    badgeClass: "bg-[#d2f6dc] text-[#00210d]",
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

  if (!isOpen || !member) return null;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-[#c1c9be]/50 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c1c9be]/30 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#d2f6dc] text-[#0f6d3d] font-bold">
              <Icon name="shield_person" size={22} className="text-[#0f6d3d]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#191c19]">
                Phân quyền thành viên
              </h2>
              <p className="text-xs text-[#717971]">
                Chỉ định vai trò và phạm vi quyền hạn trong tổ chức
              </p>
            </div>
          </div>
          <IconButton icon="close" onClick={onClose} ariaLabel="Đóng" />
        </div>

        {/* Member Profile Summary */}
        <div className="border-b border-[#c1c9be]/20 bg-[#f8faf8] px-6 py-3.5">
          <div className="flex items-center gap-3">
            {member.avatar_url ? (
              <img
                src={member.avatar_url}
                alt={member.display_name || member.username}
                className="h-10 w-10 rounded-full object-cover shrink-0 border border-[#c1c9be]/50"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#191c19] text-xs font-bold text-white shadow-xs">
                {memberInitials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold text-[#191c19]">
                  {member.display_name || member.username}
                </span>
                <span className="text-xs text-[#717971] font-normal">
                  (@{member.username})
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-[#717971]">
                <span className="truncate">{member.email || "Không có email"}</span>
                <span>•</span>
                <span>
                  Hiện tại:{" "}
                  <strong className="text-[#191c19]">
                    {getRoleLabel(currentRole)}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Roles List */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#717971]">
            Chọn vai trò phân quyền
          </label>

          <div className="space-y-2.5">
            {ASSIGNABLE_ROLES.map((opt) => {
              const isSelected = selectedRole === opt.role;
              return (
                <div
                  key={opt.role}
                  onClick={() => setSelectedRole(opt.role)}
                  className={`group relative cursor-pointer rounded-2xl border p-3.5 transition-all duration-150 select-none ${
                    isSelected
                      ? "border-[#0f6d3d] bg-[#d2f6dc]/30 ring-1 ring-[#0f6d3d]"
                      : "border-[#c1c9be]/50 bg-white hover:bg-[#ecefe9]/40"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="memberRole"
                      checked={isSelected}
                      onChange={() => setSelectedRole(opt.role)}
                      className="mt-1 h-4 w-4 accent-[#0f6d3d] cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#191c19]">
                          {opt.title}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${opt.badgeClass}`}
                        >
                          {getRoleLabel(opt.role)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#414942]">
                        {opt.description}
                      </p>

                      {/* Permissions list */}
                      <div className="mt-2.5 space-y-1">
                        <div className="text-[11px] font-semibold text-[#717971]">
                          Quyền hạn bao gồm:
                        </div>
                        <ul className="space-y-1">
                          {opt.permissions.map((p, idx) => (
                            <li
                              key={idx}
                              className="flex items-center gap-1.5 text-[11px] text-[#414942]"
                            >
                              <Icon
                                name="check"
                                size={14}
                                className={isSelected ? "text-[#0f6d3d]" : "text-[#717971]"}
                              />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* System note */}
          <div className="rounded-2xl border border-[#875200]/30 bg-[#ffdf99]/30 p-3 text-xs text-[#261900] flex items-start gap-2 mt-3">
            <Icon name="info" size={18} className="text-[#875200] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Lưu ý:</span> Chỉ Chủ sở hữu mới
              có quyền phân quyền này. Mọi thay đổi vai trò sẽ có hiệu lực ngay
              lập tức khi lưu.
            </div>
          </div>
        </div>

        {/* Footer */}
        <Divider />
        <div className="flex items-center justify-end gap-2.5 px-6 py-4">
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
      </div>
    </div>
  );
}
