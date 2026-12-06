import { useState } from "react";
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
    <div className="space-y-4">
      {/* Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Tổng số thành viên
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-ink)]">
            {stats.total}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Chủ sở hữu & Quản lý
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-brand)]">
            {stats.managers}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="text-xs font-medium text-[var(--color-ink-muted)]">
            Thành viên thường
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-ink-secondary)]">
            {stats.regular}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
        <div className="relative flex-1 max-w-md">
          <Icon
            name="search"
            size={17}
            className="pointer-events-none absolute left-3 top-2.5 text-[var(--color-ink-muted)]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm theo tên, username hoặc email…"
            aria-label="Tìm thành viên"
            className="w-full h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] pl-9.5 pr-4 text-xs sm:text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20 transition-[border-color,background-color,box-shadow] duration-150"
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
        <form
          onSubmit={handleAddMember}
          className="rounded-xl border border-[var(--color-success-border)] bg-[var(--color-brand-soft)]/35 p-4 space-y-3"
        >
          <div className="text-xs font-bold text-[var(--color-brand-ink)] flex items-center gap-2">
            <Icon
              name="person_add"
              size={16}
              className="text-[var(--color-brand)]"
            />
            <span>Thêm thành viên trực tiếp vào tổ chức</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_220px_auto] gap-3 items-start">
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
              onChange={(e) => setAddRole(e.target.value as OrganizationRole)}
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
            <div className="sm:pt-6 flex justify-end">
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
      )}

      {/* Members Table */}
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xs overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-[var(--color-ink-muted)] space-y-3">
            <Spinner size="lg" className="text-[var(--color-brand)]" />
            <p className="text-sm font-medium">Đang tải danh sách thành viên…</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center space-y-3">
            <div className="rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-4 text-xs sm:text-sm text-[var(--color-danger-ink)] max-w-md mx-auto">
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
            className="border-0 py-14"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-canvas)] text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                  <th className="py-3.5 pl-5 pr-4">Thành viên</th>
                  <th className="py-3.5 px-4">Vai trò</th>
                  <th className="py-3.5 px-4">Ngày tham gia</th>
                  <th className="py-3.5 pl-4 pr-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)] text-sm">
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
                    <tr
                      key={m.id}
                      className="hover:bg-[var(--color-canvas)]/70 transition-colors duration-100"
                    >
                      <td className="py-3.5 pl-5 pr-4 max-w-[320px]">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar
                            src={m.avatar_url}
                            name={displayName}
                            size="md"
                            bgClassName="bg-[#18211C] text-white"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-semibold text-[var(--color-ink)] truncate">
                                {displayName}
                              </span>
                              {isCurrentUserMember && (
                                <Badge tone="brand">Bạn</Badge>
                              )}
                            </div>
                            <div className="text-xs text-[var(--color-ink-muted)] truncate overflow-wrap-anywhere">
                              @{m.username}
                              {m.email ? ` · ${m.email}` : ""}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge tone={getRoleTone(m.role)}>
                          {getRoleLabel(m.role)}
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[var(--color-ink-muted)] tabular-nums">
                        {formattedJoinedDate}
                      </td>

                      <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canAssignPermissions && (
                            <Button
                              variant="tonal"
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
                              className="text-[var(--color-warning-ink)] hover:bg-[var(--color-warning-bg)]"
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
                              className="text-[var(--color-danger-ink)] hover:bg-[var(--color-danger-bg)]"
                            />
                          )}

                          {!canAssignPermissions && !canRemove && (
                            <span className="text-xs text-[var(--color-ink-muted)]">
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
      </div>
    </div>
  );
}
