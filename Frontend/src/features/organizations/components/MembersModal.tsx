import { useState, useEffect } from "react";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import type {
  OrganizationItemDTO,
  OrganizationRole,
  OrganizationUserResponse,
} from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";
import type { UserProfile } from "../../auth/types/AuthType";
import { Button, IconButton, Icon, TextField, Spinner } from "../../../components/ui";

interface MembersModalProps {
  isOpen: boolean;
  onClose: () => void;
  organization: OrganizationItemDTO | null;
  currentUser: UserProfile | null;
  onShowToast: (message: string) => void;
  onRefreshOrg?: () => void;
}

export function MembersModal({
  isOpen,
  onClose,
  organization,
  currentUser,
  onShowToast,
  onRefreshOrg,
}: MembersModalProps) {
  const [members, setMembers] = useState<OrganizationUserResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add member state
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newRole, setNewRole] = useState<OrganizationRole>("MEMBER");
  const [addLoading, setAddLoading] = useState(false);

  // Transfer ownership state
  const [transferLoading, setTransferLoading] = useState(false);

  const fetchMembers = async () => {
    if (!organization) return;
    setLoading(true);
    setError(null);
    try {
      const res = await OrganizationUserApi.getMembers(organization.id);
      if (res.success && res.data) {
        setMembers(res.data);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Không thể tải danh sách thành viên.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && organization) {
      fetchMembers();
      setIsAddingMember(false);
    }
  }, [isOpen, organization?.id]);

  if (!isOpen || !organization) return null;

  const currentRole = organization.user_role;
  const isOwner = currentRole === "OWNER";
  const isOrgManager = currentRole === "ORGANIZATION_MANAGER";
  const canManageMembers = isOwner || isOrgManager;

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim()) return;

    setAddLoading(true);
    try {
      const res = await OrganizationUserApi.addMember(organization.id, {
        username: newUsername.trim(),
        role: newRole,
      });

      if (res.success) {
        onShowToast(`Đã thêm thành viên "${newUsername.trim()}" vào tổ chức!`);
        setNewUsername("");
        setIsAddingMember(false);
        fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Thêm thành viên thất bại.";
      onShowToast(msg);
    } finally {
      setAddLoading(false);
    }
  };

  const handleUpdateRole = async (userId: number, role: OrganizationRole) => {
    try {
      const res = await OrganizationUserApi.updateRole(organization.id, userId, role);
      if (res.success) {
        onShowToast("Đã cập nhật vai trò thành công!");
        fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Cập nhật vai trò thất bại.";
      onShowToast(msg);
    }
  };

  const handleRemoveMember = async (userId: number, name: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa "${name}" khỏi tổ chức?`)) return;

    try {
      const res = await OrganizationUserApi.removeMember(organization.id, userId);
      if (res.success) {
        onShowToast(`Đã xóa thành viên "${name}" khỏi tổ chức.`);
        fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Xóa thành viên thất bại.";
      onShowToast(msg);
    }
  };

  const handleTransferOwnership = async (newOwnerId: number, name: string) => {
    if (
      !window.confirm(
        `XÁC NHẬN CHUYỂN QUYỀN SỞ HỮU:\nBạn sẽ chuyển quyền Chủ sở hữu tổ chức "${organization.name}" cho "${name}".\nSau thao tác này, bạn sẽ trở thành Quản lý tổ chức.`
      )
    ) {
      return;
    }

    setTransferLoading(true);
    try {
      const res = await OrganizationUserApi.transferOwnership(organization.id, newOwnerId);
      if (res.success) {
        onShowToast(`Đã chuyển quyền chủ sở hữu cho "${name}" thành công!`);
        fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Chuyển quyền sở hữu thất bại.";
      onShowToast(msg);
    } finally {
      setTransferLoading(false);
    }
  };

  const getRoleBadgeClass = (role: OrganizationRole) => {
    switch (role) {
      case "OWNER":
        return "bg-[#ffdf99] text-[#261900]";
      case "ORGANIZATION_MANAGER":
        return "bg-[#d2f6dc] text-[#00210d]";
      case "LABORATORY_MANAGER":
        return "bg-[#c0e9f8] text-[#001f27]";
      case "MEMBER":
        return "bg-[#ecefe9] text-[#414942]";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-[#c1c9be]/50 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c1c9be]/30 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#c0e9f8] text-[#001f27] font-bold">
              <Icon name="group" size={22} className="text-[#001f27]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#191c19]">Danh sách thành viên</h2>
              <p className="text-xs text-[#717971]">
                {organization.name} • <span className="font-mono font-medium">[{organization.code}]</span> • {members.length} thành viên
              </p>
            </div>
          </div>
          <IconButton icon="close" onClick={onClose} ariaLabel="Đóng" />
        </div>

        {/* Toolbar: Add member toggle */}
        {canManageMembers && (
          <div className="border-b border-[#c1c9be]/20 bg-[#f8faf8] px-6 py-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#414942]">Thao tác thành viên</span>
            <Button
              variant="filled"
              icon={isAddingMember ? "close" : "person_add"}
              onClick={() => setIsAddingMember((prev) => !prev)}
            >
              {isAddingMember ? "Đóng form thêm" : "Thêm thành viên"}
            </Button>
          </div>
        )}

        {/* Form Add Member */}
        {isAddingMember && (
          <form onSubmit={handleAddMember} className="border-b border-[#c1c9be]/30 bg-[#d2f6dc]/20 p-5 space-y-3">
            <div className="text-xs font-bold text-[#00210d] flex items-center gap-2">
              <Icon name="person_add" size={18} className="text-[#0f6d3d]" />
              <span>Thêm thành viên mới vào tổ chức</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <TextField
                label="Tên đăng nhập"
                required
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="VD: user123"
                leadingIcon="person"
              />
              <div>
                <label className="block text-[11px] font-semibold text-[#191c19] mb-1.5">Vai trò chỉ định</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as OrganizationRole)}
                  className="w-full h-11 rounded-2xl border border-[#717971] bg-white px-3.5 text-xs text-[#191c19] hover:border-[#0f6d3d] hover:ring-1 hover:ring-[#0f6d3d]/25 focus:border-[#0f6d3d] focus:ring-2 focus:ring-[#0f6d3d]/20 focus:outline-none transition-all duration-150"
                >
                  <option value="MEMBER">Thành viên</option>
                  <option value="LABORATORY_MANAGER">Quản lý phòng lab</option>
                  {isOwner && <option value="ORGANIZATION_MANAGER">Quản lý tổ chức</option>}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="text" onClick={() => setIsAddingMember(false)}>
                Hủy
              </Button>
              <Button variant="filled" type="submit" icon="check" loading={addLoading}>
                Xác nhận thêm
              </Button>
            </div>
          </form>
        )}

        {/* Member List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-8 text-xs text-[#717971] gap-2">
              <Spinner size="md" className="text-[#0f6d3d]" />
              <span>Đang tải danh sách thành viên...</span>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-[#ba1a1a]/40 bg-[#ffdad6] p-4 text-xs text-[#410002]">{error}</div>
          ) : members.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#717971]">Chưa có thành viên nào trong tổ chức.</div>
          ) : (
            members.map((m) => {
              const isCurrentUserMember = currentUser?.id === m.user_id;
              const isMemberOwner = m.role === "OWNER";
              const isMemberOrgManager = m.role === "ORGANIZATION_MANAGER";

              const canEditRole =
                !isMemberOwner &&
                (isOwner || (isOrgManager && !isMemberOrgManager));

              const canRemove =
                !isMemberOwner &&
                !isCurrentUserMember &&
                (isOwner || (isOrgManager && !isMemberOrgManager));

              const joinedDateFormatted = new Date(m.joined_at).toLocaleDateString("vi-VN", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              });

              return (
                <div
                  key={m.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#c1c9be]/40 bg-[#ffffff] p-3.5 transition hover:bg-[#f2f5ef]"
                >
                  {/* User info */}
                  <div className="flex items-center gap-3 min-w-0">
                    {m.avatar_url ? (
                      <img
                        src={m.avatar_url}
                        alt={m.display_name || m.username}
                        className="h-10 w-10 rounded-full object-cover shrink-0 ring-1 ring-[#c1c9be]/50"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#191c19] text-xs font-bold text-white">
                        {(m.display_name || m.username).slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-bold text-[#191c19]">
                          {m.display_name || m.username}
                        </span>
                        {isCurrentUserMember && (
                          <span className="rounded-full bg-[#d2f6dc] px-2 py-0.5 text-[10px] font-semibold text-[#00210d]">
                            Bạn
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[11px] text-[#717971]">{m.email || m.username}</div>
                      <div className="text-[10px] text-[#717971] mt-0.5">Tham gia: {joinedDateFormatted}</div>
                    </div>
                  </div>

                  {/* Actions & Role Badge */}
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    {canEditRole ? (
                      <select
                        value={m.role}
                        onChange={(e) => handleUpdateRole(m.user_id, e.target.value as OrganizationRole)}
                        className={`rounded-full border border-transparent px-3 py-1.5 text-xs font-semibold ${getRoleBadgeClass(
                          m.role
                        )} focus:outline-none cursor-pointer`}
                      >
                        <option value="MEMBER">Thành viên</option>
                        <option value="LABORATORY_MANAGER">Quản lý lab</option>
                        {isOwner && <option value="ORGANIZATION_MANAGER">Quản lý tổ chức</option>}
                      </select>
                    ) : (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getRoleBadgeClass(m.role)}`}
                      >
                        {getRoleLabel(m.role)}
                      </span>
                    )}

                    {isOwner && !isMemberOwner && (
                      <IconButton
                        icon="move_up"
                        disabled={transferLoading}
                        onClick={() => handleTransferOwnership(m.user_id, m.display_name || m.username)}
                        ariaLabel="Chuyển quyền Chủ sở hữu"
                        style={{ color: "#875200" }}
                      />
                    )}

                    {canRemove && (
                      <IconButton
                        icon="delete"
                        onClick={() => handleRemoveMember(m.user_id, m.display_name || m.username)}
                        ariaLabel="Xóa thành viên"
                        style={{ color: "#ba1a1a" }}
                      />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
