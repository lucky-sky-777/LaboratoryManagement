/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from "react";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import type {
  OrganizationItemDTO,
  OrganizationRole,
  OrganizationUserResponse,
} from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";
import type { UserProfile } from "../../auth/types/AuthType";
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Icon,
  IconButton,
  Modal,
  Spinner,
  TextField,
  type BadgeVariant,
} from "../../../components/ui";

interface MembersModalProps {
  isOpen: boolean;
  onClose: () => void;
  organization: OrganizationItemDTO | null;
  currentUser: UserProfile | null;
  onShowToast: (message: string) => void;
  onRefreshOrg?: () => void;
}

const ROLE_BADGE_VARIANT: Record<OrganizationRole, BadgeVariant> = {
  OWNER: "warning",
  ORGANIZATION_MANAGER: "primary",
  LABORATORY_MANAGER: "info",
  MEMBER: "neutral",
};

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
      const msg =
        err instanceof Error
          ? err.message
          : "Không thể tải danh sách thành viên.";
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, organization?.id]);

  if (!organization) return null;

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
      const msg =
        err instanceof Error ? err.message : "Thêm thành viên thất bại.";
      onShowToast(msg);
    } finally {
      setAddLoading(false);
    }
  };

  const handleUpdateRole = async (userId: number, role: OrganizationRole) => {
    try {
      const res = await OrganizationUserApi.updateRole(
        organization.id,
        userId,
        role
      );
      if (res.success) {
        onShowToast("Đã cập nhật vai trò thành công!");
        fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Cập nhật vai trò thất bại.";
      onShowToast(msg);
    }
  };

  const handleRemoveMember = async (userId: number, name: string) => {
    if (
      !window.confirm(`Bạn có chắc chắn muốn xóa "${name}" khỏi tổ chức?`)
    ) {
      return;
    }

    try {
      const res = await OrganizationUserApi.removeMember(
        organization.id,
        userId
      );
      if (res.success) {
        onShowToast(`Đã xóa thành viên "${name}" khỏi tổ chức.`);
        fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Xóa thành viên thất bại.";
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
      const res = await OrganizationUserApi.transferOwnership(
        organization.id,
        newOwnerId
      );
      if (res.success) {
        onShowToast(`Đã chuyển quyền chủ sở hữu cho "${name}" thành công!`);
        fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Chuyển quyền sở hữu thất bại.";
      onShowToast(msg);
    } finally {
      setTransferLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Danh sách thành viên"
      subtitle={
        <span>
          {organization.name} •{" "}
          <span className="font-mono font-medium">[{organization.code}]</span> •{" "}
          {members.length} thành viên
        </span>
      }
      icon="group"
      iconTone="info"
      size="lg"
    >
      {/* Toolbar */}
      {canManageMembers && (
        <div className="border-b border-border bg-muted/40 px-6 py-2.5 flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground">
            Thao tác thành viên
          </span>
          <Button
            variant="filled"
            size="sm"
            icon={isAddingMember ? "close" : "person_add"}
            onClick={() => setIsAddingMember((prev) => !prev)}
          >
            {isAddingMember ? "Đóng form thêm" : "Thêm thành viên"}
          </Button>
        </div>
      )}

      {/* Form Add Member */}
      {isAddingMember && (
        <form
          onSubmit={handleAddMember}
          className="border-b border-border bg-primary-soft/40 p-5 space-y-3"
        >
          <div className="text-xs font-bold text-on-primary-soft flex items-center gap-2">
            <Icon name="person_add" size={18} className="text-primary" />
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
              <label
                htmlFor="add-member-role"
                className="block text-xs font-semibold text-foreground mb-1.5"
              >
                Vai trò chỉ định
              </label>
              <select
                id="add-member-role"
                value={newRole}
                onChange={(e) =>
                  setNewRole(e.target.value as OrganizationRole)
                }
                className="w-full h-[42px] rounded-xl border border-border-strong bg-card px-3.5 text-xs font-medium text-foreground hover:border-slate-400 focus:border-primary focus:ring-2 focus:ring-ring/20 focus:outline-none transition-all duration-150"
              >
                <option value="MEMBER">Thành viên</option>
                <option value="LABORATORY_MANAGER">Quản lý phòng lab</option>
                {isOwner && (
                  <option value="ORGANIZATION_MANAGER">Quản lý tổ chức</option>
                )}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="text"
              size="sm"
              onClick={() => setIsAddingMember(false)}
            >
              Hủy
            </Button>
            <Button
              variant="filled"
              size="sm"
              type="submit"
              icon="check"
              loading={addLoading}
            >
              Xác nhận thêm
            </Button>
          </div>
        </form>
      )}

      {/* Member List */}
      <div className="p-6 space-y-3">
        {loading ? (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col items-center justify-center py-8 text-xs text-subtle-foreground gap-2"
          >
            <Spinner size="md" className="text-primary" />
            <span>Đang tải danh sách thành viên...</span>
          </div>
        ) : error ? (
          <Alert variant="error">{error}</Alert>
        ) : members.length === 0 ? (
          <EmptyState
            icon="group_off"
            iconTone="neutral"
            title="Chưa có thành viên nào"
            description="Chưa có thành viên nào trong tổ chức."
          />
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

            const joinedDateFormatted = new Date(
              m.joined_at
            ).toLocaleDateString("vi-VN", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            });

            return (
              <div
                key={m.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 transition hover:bg-muted/40"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {m.avatar_url ? (
                    <img
                      src={m.avatar_url}
                      alt={m.display_name || m.username}
                      className="h-10 w-10 rounded-full object-cover shrink-0 ring-1 ring-border"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white">
                      {(m.display_name || m.username)
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-bold text-foreground">
                        {m.display_name || m.username}
                      </span>
                      {isCurrentUserMember && (
                        <Badge variant="primary">Bạn</Badge>
                      )}
                    </div>
                    <div className="truncate text-[11px] text-subtle-foreground">
                      {m.email || m.username}
                    </div>
                    <div className="text-[10px] text-subtle-foreground mt-0.5">
                      Tham gia: {joinedDateFormatted}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {canEditRole ? (
                    <select
                      aria-label={`Vai trò của ${
                        m.display_name || m.username
                      }`}
                      value={m.role}
                      onChange={(e) =>
                        handleUpdateRole(
                          m.user_id,
                          e.target.value as OrganizationRole
                        )
                      }
                      className="rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
                    >
                      <option value="MEMBER">Thành viên</option>
                      <option value="LABORATORY_MANAGER">Quản lý lab</option>
                      {isOwner && (
                        <option value="ORGANIZATION_MANAGER">
                          Quản lý tổ chức
                        </option>
                      )}
                    </select>
                  ) : (
                    <Badge variant={ROLE_BADGE_VARIANT[m.role]}>
                      {getRoleLabel(m.role)}
                    </Badge>
                  )}

                  {isOwner && !isMemberOwner && (
                    <IconButton
                      icon="move_up"
                      size="sm"
                      disabled={transferLoading}
                      onClick={() =>
                        handleTransferOwnership(
                          m.user_id,
                          m.display_name || m.username
                        )
                      }
                      ariaLabel="Chuyển quyền Chủ sở hữu"
                      className="text-warning hover:bg-warning-soft"
                    />
                  )}

                  {canRemove && (
                    <IconButton
                      icon="delete"
                      size="sm"
                      onClick={() =>
                        handleRemoveMember(
                          m.user_id,
                          m.display_name || m.username
                        )
                      }
                      ariaLabel="Xóa thành viên"
                      className="text-destructive hover:bg-destructive-soft"
                    />
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </Modal>
  );
}
