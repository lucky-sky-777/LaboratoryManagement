import { useState } from "react";
import { SearchField, UICard } from "@/components/lg";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Icon,
  IconButton,
  Select,
  Spinner,
  TextField,
  type BadgeTone,
} from "../../../components/ui";
import type { UserProfile } from "../../auth/types/AuthType";
import type {
  OrganizationRole,
  OrganizationUserResponse,
} from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";

interface OrgMembersTabProps {
  organizationId: number;
  members: OrganizationUserResponse[];
  filteredMembers: OrganizationUserResponse[];
  stats: { total: number; managers: number; regular: number };
  loading: boolean;
  error: string | null;
  currentUser: UserProfile | null;
  isOwner: boolean;
  isOrgManager: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  roleFilter: OrganizationRole | "ALL";
  onRoleFilterChange: (role: OrganizationRole | "ALL") => void;
  transferLoading: boolean;
  deletingUserId: number | null;
  onRetry: () => void;
  onMemberAdded: () => Promise<void> | void;
  onOpenRoleDialog: (member: OrganizationUserResponse) => void;
  onRequestTransferOwnership: (member: OrganizationUserResponse) => void;
  onRequestRemoveMember: (member: OrganizationUserResponse) => void;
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

export function OrgMembersTab({
  organizationId,
  filteredMembers,
  stats,
  loading,
  error,
  currentUser,
  isOwner,
  isOrgManager,
  searchQuery,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  transferLoading,
  deletingUserId,
  onRetry,
  onMemberAdded,
  onOpenRoleDialog,
  onRequestTransferOwnership,
  onRequestRemoveMember,
  onShowToast,
}: OrgMembersTabProps) {
  const canManageMembers = isOwner || isOrgManager;
  const [showAddForm, setShowAddForm] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [addRole, setAddRole] = useState<OrganizationRole>("MEMBER");
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = identifier.trim();
    if (!trimmed) {
      setAddError("Vui lòng nhập username hoặc email.");
      return;
    }
    setAddLoading(true);
    setAddError(null);
    try {
      const res = await OrganizationUserApi.addMember(organizationId, {
        identifier: trimmed,
        role: addRole,
      });
      if (res.success && res.data) {
        onShowToast(
          `Đã thêm "${res.data.display_name || res.data.username}" vào tổ chức!`
        );
        setIdentifier("");
        setAddRole("MEMBER");
        setShowAddForm(false);
        await onMemberAdded();
      } else {
        setAddError(res.message || "Thêm thành viên thất bại.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Thêm thành viên thất bại.";
      setAddError(msg);
    } finally {
      setAddLoading(false);
    }
  };

  return (
    <div className="space-y-app-gap">
      {/* Stats Row */}
      <div className="grid grid-cols-1 gap-app-gap sm:grid-cols-3">
        <UICard className="flex flex-col gap-1">
          <p className="text-ui-callout text-ink-2">Tổng số thành viên</p>
          <p className="text-ui-metric tabular-nums text-ink">{stats.total}</p>
        </UICard>
        <UICard className="flex flex-col gap-1">
          <p className="text-ui-callout text-ink-2">Chủ sở hữu & Quản lý</p>
          <p className="text-ui-metric tabular-nums text-ink">
            {stats.managers}
          </p>
        </UICard>
        <UICard className="flex flex-col gap-1">
          <p className="text-ui-callout text-ink-2">Thành viên thường</p>
          <p className="text-ui-metric tabular-nums text-ink">
            {stats.regular}
          </p>
        </UICard>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="w-full max-w-md flex-1">
          <SearchField
            value={searchQuery}
            onChange={onSearchChange}
            placeholder="Tìm theo tên, username hoặc email…"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            size="sm"
            inlineLabel="Vai trò:"
            aria-label="Lọc theo vai trò thành viên"
            value={roleFilter}
            onChange={(e) =>
              onRoleFilterChange(e.target.value as OrganizationRole | "ALL")
            }
            options={[
              { value: "ALL", label: "Tất cả vai trò" },
              { value: "OWNER", label: "Chủ sở hữu" },
              { value: "ORGANIZATION_MANAGER", label: "Quản lý tổ chức" },
              { value: "LABORATORY_MANAGER", label: "Quản lý phòng lab" },
              { value: "MEMBER", label: "Thành viên" },
            ]}
          />

          {canManageMembers && (
            <Button
              variant={showAddForm ? "outlined" : "filled"}
              size="sm"
              icon={showAddForm ? "close" : "person_add"}
              onClick={() => {
                setShowAddForm((prev) => !prev);
                setAddError(null);
              }}
            >
              {showAddForm ? "Đóng" : "Thêm thành viên"}
            </Button>
          )}
        </div>
      </div>

      {/* Add Member Form */}
      {canManageMembers && showAddForm && (
        <UICard>
          <form onSubmit={handleAddMember} className="space-y-3">
            <div className="flex items-center gap-2 text-ui-headline text-ink">
              <Icon name="person_add" size={16} className="text-accent-strong" />
              <span>Thêm thành viên trực tiếp vào tổ chức</span>
            </div>
            <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[1fr_220px_auto]">
              <TextField
                label="Tên đăng nhập hoặc Email"
                required
                spellCheck={false}
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (addError) setAddError(null);
                }}
                error={addError || undefined}
                placeholder="VD: user123 hoặc user@example.com…"
                leadingIcon="person"
              />
              <Select
                label="Vai trò"
                value={addRole}
                onChange={(e) =>
                  setAddRole(e.target.value as OrganizationRole)
                }
                options={[
                  { value: "MEMBER", label: "Thành viên" },
                  { value: "LABORATORY_MANAGER", label: "Quản lý phòng lab" },
                  ...(isOwner
                    ? [
                        {
                          value: "ORGANIZATION_MANAGER",
                          label: "Quản lý tổ chức",
                        },
                      ]
                    : []),
                ]}
              />
              <div className="flex justify-end sm:pt-6">
                <Button
                  type="submit"
                  variant="filled"
                  icon="check"
                  loading={addLoading}
                  disabled={addLoading || !identifier.trim()}
                >
                  Thêm ngay
                </Button>
              </div>
            </div>
          </form>
        </UICard>
      )}

      {/* Members Table */}
      <UICard padded={false} className="overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center space-y-3 py-16 text-ink-2">
            <Spinner size="lg" className="text-accent-strong" />
            <p className="text-ui-body font-medium">
              Đang tải danh sách thành viên…
            </p>
          </div>
        ) : error ? (
          <div className="space-y-3 p-8 text-center">
            <div className="mx-auto max-w-md rounded-ui-control bg-danger/[0.12] p-4 text-ui-callout text-danger-text">
              {error}
            </div>
            <Button variant="outlined" size="sm" onClick={onRetry}>
              Thử tải lại
            </Button>
          </div>
        ) : filteredMembers.length === 0 ? (
          <EmptyState
            icon="group_off"
            title="Không tìm thấy thành viên nào phù hợp"
            description="Thử thay đổi bộ lọc vai trò hoặc từ khóa tìm kiếm."
          />
        ) : (
          <div className="lg-table__scroll">
            <table className="lg-table">
              <thead>
                <tr>
                  <th>Thành viên</th>
                  <th>Vai trò</th>
                  <th>Ngày tham gia</th>
                  <th data-align="end">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((m) => {
                  const isCurrentUserMember = currentUser?.id === m.user_id;
                  const isMemberOwner = m.role === "OWNER";
                  const isMemberOrgManager =
                    m.role === "ORGANIZATION_MANAGER";

                  const canAssignPermissions =
                    !isMemberOwner &&
                    !isCurrentUserMember &&
                    (isOwner || (isOrgManager && !isMemberOrgManager));
                  const canTransferOwnership = isOwner && !isMemberOwner;
                  const canRemove =
                    !isMemberOwner &&
                    !isCurrentUserMember &&
                    (isOwner || (isOrgManager && !isMemberOrgManager));

                  const displayName = m.display_name || m.username;
                  const formattedJoinedDate = m.joined_at
                    ? new Date(m.joined_at).toLocaleDateString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })
                    : "—";

                  return (
                    <tr key={m.id}>
                      <td className="max-w-[320px] !py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar
                            src={m.avatar_url}
                            name={displayName}
                            size="md"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span className="truncate font-medium text-ink">
                                {displayName}
                              </span>
                              {isCurrentUserMember && (
                                <Badge tone="info">Bạn</Badge>
                              )}
                            </div>
                            <div className="truncate text-ui-subhead text-ink-2 overflow-wrap-anywhere">
                              @{m.username}
                              {m.email ? ` · ${m.email}` : ""}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td>
                        <Badge tone={getRoleTone(m.role)}>
                          {getRoleLabel(m.role)}
                        </Badge>
                      </td>

                      <td className="text-ui-callout tabular-nums text-ink-2">
                        {formattedJoinedDate}
                      </td>

                      <td data-align="end">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canAssignPermissions && (
                            <Button
                              variant="outlined"
                              size="sm"
                              icon="shield_person"
                              onClick={() => onOpenRoleDialog(m)}
                            >
                              Phân quyền
                            </Button>
                          )}

                          {canTransferOwnership && (
                            <IconButton
                              icon="move_up"
                              size="sm"
                              disabled={transferLoading}
                              onClick={() => onRequestTransferOwnership(m)}
                              ariaLabel="Chuyển quyền Chủ sở hữu"
                              title="Chuyển quyền Chủ sở hữu"
                              className="text-warning-text hover:bg-warning/[0.12]"
                            />
                          )}

                          {canRemove && (
                            <IconButton
                              icon="delete"
                              size="sm"
                              disabled={deletingUserId === m.user_id}
                              onClick={() => onRequestRemoveMember(m)}
                              ariaLabel="Xóa thành viên"
                              title="Xóa thành viên"
                              className="text-danger-text hover:bg-danger/[0.12]"
                            />
                          )}

                          {!canAssignPermissions && !canRemove && (
                            <span className="text-ui-subhead text-ink-2">
                              {isMemberOwner ? "Chủ sở hữu" : "Chỉ xem"}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </UICard>
    </div>
  );
}
