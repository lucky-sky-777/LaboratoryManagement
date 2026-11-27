import { useState, useEffect, useCallback, useId } from "react";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import type {
  OrganizationItemDTO,
  OrganizationRole,
  OrganizationUserResponse,
} from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";
import type { UserProfile } from "../../auth/types/AuthType";
import { formatDate } from "../../../utils/formatters";
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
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

type ConfirmAction =
  | { type: "remove"; userId: number; name: string }
  | { type: "transfer"; userId: number; name: string }
  | null;

function getRoleBadgeVariant(role: OrganizationRole): BadgeVariant {
  switch (role) {
    case "OWNER":
      return "warning";
    case "ORGANIZATION_MANAGER":
      return "primary";
    case "LABORATORY_MANAGER":
      return "info";
    case "MEMBER":
    default:
      return "neutral";
  }
}

export function MembersModal({
  isOpen,
  onClose,
  organization,
  currentUser,
  onShowToast,
  onRefreshOrg,
}: MembersModalProps) {
  const roleSelectId = useId();
  const [members, setMembers] = useState<OrganizationUserResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isAddingMember, setIsAddingMember] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newRole, setNewRole] = useState<OrganizationRole>("MEMBER");
  const [addLoading, setAddLoading] = useState(false);

  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const orgId = organization?.id;

  const fetchMembers = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await OrganizationUserApi.getMembers(orgId);
      if (res.success && res.data) {
        setMembers(res.data);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Không thể tải danh sách thành viên.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    if (!isOpen || !orgId) return;
    let active = true;

    OrganizationUserApi.getMembers(orgId)
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          setMembers(res.data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof Error ? err.message : "Không thể tải danh sách thành viên.";
        setError(msg);
      });

    return () => {
      active = false;
    };
  }, [isOpen, orgId]);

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
        onShowToast(`Đã thêm thành viên "${newUsername.trim()}" vào tổ chức.`);
        setNewUsername("");
        setIsAddingMember(false);
        await fetchMembers();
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
      const res = await OrganizationUserApi.updateRole(
        organization.id,
        userId,
        role
      );
      if (res.success) {
        onShowToast("Đã cập nhật vai trò thành công.");
        await fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Cập nhật vai trò thất bại.";
      onShowToast(msg);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmLoading(true);
    try {
      if (confirmAction.type === "remove") {
        const res = await OrganizationUserApi.removeMember(
          organization.id,
          confirmAction.userId
        );
        if (res.success) {
          onShowToast(`Đã xóa thành viên "${confirmAction.name}" khỏi tổ chức.`);
          setConfirmAction(null);
          await fetchMembers();
          onRefreshOrg?.();
        }
      } else {
        const res = await OrganizationUserApi.transferOwnership(
          organization.id,
          confirmAction.userId
        );
        if (res.success) {
          onShowToast(
            `Đã chuyển quyền chủ sở hữu cho "${confirmAction.name}" thành công.`
          );
          setConfirmAction(null);
          await fetchMembers();
          onRefreshOrg?.();
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Thao tác không thành công.";
      onShowToast(msg);
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Danh sách thành viên"
        description={`${organization.name} · [${organization.code}] · ${members.length} thành viên`}
        headerIcon="group"
        headerIconClassName="bg-info-soft text-info"
        size="lg"
        bodyClassName="p-0"
        footer={
          <Button variant="outlined" size="sm" onClick={onClose}>
            Đóng
          </Button>
        }
      >
        {/* Toolbar */}
        {canManageMembers && (
          <div className="border-b border-border bg-surface-subtle/60 px-5 py-3 sm:px-6 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-ink-secondary">
              Thao tác thành viên
            </span>
            <Button
              variant={isAddingMember ? "outlined" : "filled"}
              size="sm"
              icon={isAddingMember ? "close" : "person_add"}
              onClick={() => setIsAddingMember((prev) => !prev)}
            >
              {isAddingMember ? "Đóng biểu mẫu" : "Thêm thành viên"}
            </Button>
          </div>
        )}

        {/* Form Add Member */}
        {isAddingMember && (
          <form
            onSubmit={handleAddMember}
            className="border-b border-border bg-primary-soft/35 p-5 sm:px-6 space-y-3"
          >
            <div className="text-xs font-bold text-primary-ink flex items-center gap-2">
              <Icon name="person_add" size={16} className="text-primary" />
              <span>Thêm thành viên mới vào tổ chức</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <TextField
                label="Tên đăng nhập"
                required
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="VD: user123…"
                leadingIcon="person"
                spellCheck={false}
              />
              <div>
                <label
                  htmlFor={roleSelectId}
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Vai trò chỉ định
                </label>
                <select
                  id={roleSelectId}
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as OrganizationRole)}
                  className="w-full h-[42px] rounded-xl border border-border-strong bg-surface px-3 text-xs font-medium text-ink focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                >
                  <option value="MEMBER">Thành viên</option>
                  <option value="LABORATORY_MANAGER">Quản lý phòng lab</option>
                  {isOwner && (
                    <option value="ORGANIZATION_MANAGER">Quản lý tổ chức</option>
                  )}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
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
        <div className="p-5 sm:p-6 space-y-2.5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-8 text-xs text-ink-muted gap-2">
              <Spinner size="md" className="text-primary" />
              <span>Đang tải danh sách thành viên…</span>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-xl border border-danger/25 bg-danger-soft p-4 text-xs text-danger-ink"
            >
              {error}
            </div>
          ) : members.length === 0 ? (
            <EmptyState
              icon="group_off"
              title="Chưa có thành viên nào"
              description="Tổ chức hiện chưa có thành viên nào."
              className="border-0 py-8"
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

              const memberName = m.display_name || m.username;

              return (
                <div
                  key={m.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5 hover:bg-surface-subtle/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={m.avatar_url}
                      name={memberName}
                      size="md"
                      bgClassName="bg-ink text-white"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="truncate text-xs font-bold text-ink">
                          {memberName}
                        </span>
                        {isCurrentUserMember && (
                          <Badge variant="primary" size="sm">
                            Bạn
                          </Badge>
                        )}
                      </div>
                      <div className="text-[11px] text-ink-muted [overflow-wrap:anywhere]">
                        {m.email || m.username}
                      </div>
                      <div className="text-[10px] text-ink-muted mt-0.5 tabular-nums">
                        Tham gia: {formatDate(m.joined_at)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                    {canEditRole ? (
                      <select
                        aria-label={`Vai trò của ${memberName}`}
                        value={m.role}
                        onChange={(e) =>
                          handleUpdateRole(
                            m.user_id,
                            e.target.value as OrganizationRole
                          )
                        }
                        className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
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
                      <Badge variant={getRoleBadgeVariant(m.role)}>
                        {getRoleLabel(m.role)}
                      </Badge>
                    )}

                    {isOwner && !isMemberOwner && (
                      <IconButton
                        icon="move_up"
                        size="sm"
                        disabled={confirmLoading}
                        onClick={() =>
                          setConfirmAction({
                            type: "transfer",
                            userId: m.user_id,
                            name: memberName,
                          })
                        }
                        ariaLabel={`Chuyển quyền Chủ sở hữu cho ${memberName}`}
                        className="text-warning hover:bg-warning-soft/70"
                      />
                    )}

                    {canRemove && (
                      <IconButton
                        icon="delete"
                        variant="danger"
                        size="sm"
                        disabled={confirmLoading}
                            onClick={() =>
                              setConfirmAction({
                                type: "remove",
                                userId: m.user_id,
                                name: memberName,
                              })
                            }
                        ariaLabel={`Xóa thành viên ${memberName}`}
                      />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmAction}
        loading={confirmLoading}
        variant={confirmAction?.type === "remove" ? "danger" : "warning"}
        title={
          confirmAction?.type === "remove"
            ? "Xác nhận xóa thành viên"
            : "Xác nhận chuyển quyền Chủ sở hữu"
        }
        description={
          confirmAction?.type === "remove"
            ? `Bạn có chắc chắn muốn xóa "${confirmAction.name}" khỏi tổ chức "${organization.name}"?`
            : confirmAction?.type === "transfer"
            ? `Bạn sẽ chuyển quyền Chủ sở hữu tổ chức "${organization.name}" cho "${confirmAction.name}". Sau thao tác này, bạn sẽ trở thành Quản lý tổ chức.`
            : ""
        }
        confirmLabel={
          confirmAction?.type === "remove"
            ? "Xóa thành viên"
            : "Chuyển quyền sở hữu"
        }
      />
    </>
  );
}
