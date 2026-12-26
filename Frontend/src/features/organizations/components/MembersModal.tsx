import { useState, useEffect, useCallback } from "react";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { formatDateVN } from "../../../utils/dateFormat";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import {
  createEmptyPage,
  type OrganizationItemDTO,
  type OrganizationRole,
  type OrganizationUserResponse,
  type Page,
} from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";
import type { UserProfile } from "../../auth/types/AuthType";
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Icon,
  IconButton,
  Modal,
  Pagination,
  Select,
  Spinner,
  TextField,
  type BadgeTone,
} from "../../../components/ui";

interface MembersModalProps {
  isOpen: boolean;
  onClose: () => void;
  organization: OrganizationItemDTO | null;
  currentUser: UserProfile | null;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
  onRefreshOrg?: () => void;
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

export function MembersModal({
  isOpen,
  onClose,
  organization,
  currentUser,
  onShowToast,
  onRefreshOrg,
}: MembersModalProps) {
  const [membersPage, setMembersPage] = useState<Page<OrganizationUserResponse>>(
    () => createEmptyPage(10)
  );
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery, 250);
  const orgId = organization?.id;
  const pageKey = `${isOpen}|${orgId ?? ""}|${debouncedSearch}`;
  const [pageState, setPageState] = useState({ key: pageKey, page: 0 });
  const page = pageState.key === pageKey ? pageState.page : 0;
  const setPage = useCallback(
    (nextPage: number) => setPageState({ key: pageKey, page: nextPage }),
    [pageKey]
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const members = membersPage.content;

  const [isAddingMember, setIsAddingMember] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newRole, setNewRole] = useState<OrganizationRole>("MEMBER");
  const [addLoading, setAddLoading] = useState(false);

  const [memberToRemove, setMemberToRemove] =
    useState<OrganizationUserResponse | null>(null);
  const [memberToTransfer, setMemberToTransfer] =
    useState<OrganizationUserResponse | null>(null);
  const [transferLoading, setTransferLoading] = useState(false);
  const [removeLoading, setRemoveLoading] = useState(false);

  const fetchMembers = useCallback(
    async (pageIndex = page, keyword = debouncedSearch) => {
      if (!orgId) return;
      try {
        const res = await OrganizationUserApi.getMembers(orgId, {
          keyword: keyword.trim() || undefined,
          page: pageIndex,
          size: 10,
        });
        if (res.success && res.data) {
          setMembersPage(res.data);
          setError(null);
          if (res.data.content.length === 0 && pageIndex > 0 && res.data.totalPages > 0) {
            setPage(res.data.totalPages - 1);
          }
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
    },
    [orgId, page, debouncedSearch, setPage]
  );

  useEffect(() => {
    if (!isOpen || !orgId) return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      setLoading(true);
      OrganizationUserApi.getMembers(
        orgId,
        {
          keyword: debouncedSearch.trim() || undefined,
          page,
          size: 10,
        },
        controller.signal
      )
        .then((res) => {
          if (controller.signal.aborted) return;
          if (res.success && res.data) {
            setMembersPage(res.data);
            setError(null);
          }
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          const msg =
            err instanceof Error
              ? err.message
              : "Không thể tải danh sách thành viên.";
          setError(msg);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    });

    return () => {
      controller.abort();
    };
  }, [isOpen, orgId, page, debouncedSearch]);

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
        onShowToast(
          `Đã thêm thành viên "${newUsername.trim()}" vào tổ chức!`
        );
        setNewUsername("");
        setIsAddingMember(false);
        setLoading(true);
        await fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Thêm thành viên thất bại.";
      onShowToast(msg, "error");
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
        await fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Cập nhật vai trò thất bại.";
      onShowToast(msg, "error");
    }
  };

  const handleConfirmRemove = async () => {
    if (!memberToRemove) return;
    const name = memberToRemove.display_name || memberToRemove.username;
    setRemoveLoading(true);
    try {
      const res = await OrganizationUserApi.removeMember(
        organization.id,
        memberToRemove.user_id
      );
      if (res.success) {
        onShowToast(`Đã xóa thành viên "${name}" khỏi tổ chức.`, "info");
        setMemberToRemove(null);
        await fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Xóa thành viên thất bại.";
      onShowToast(msg, "error");
    } finally {
      setRemoveLoading(false);
    }
  };

  const handleConfirmTransfer = async () => {
    if (!memberToTransfer) return;
    const name = memberToTransfer.display_name || memberToTransfer.username;
    setTransferLoading(true);
    try {
      const res = await OrganizationUserApi.transferOwnership(
        organization.id,
        memberToTransfer.user_id
      );
      if (res.success) {
        onShowToast(`Đã chuyển quyền chủ sở hữu cho "${name}" thành công!`);
        setMemberToTransfer(null);
        await fetchMembers();
        onRefreshOrg?.();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Chuyển quyền sở hữu thất bại.";
      onShowToast(msg, "error");
    } finally {
      setTransferLoading(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={memberToRemove || memberToTransfer ? () => {} : onClose}
        title="Danh sách thành viên"
        subtitle={`${organization.name} · [${organization.code}] · ${membersPage.totalElements} thành viên`}
        icon="group"
        iconTone="info"
        maxWidthClass="max-w-2xl"
        footer={
          <Button variant="outlined" onClick={onClose}>
            Đóng
          </Button>
        }
      >
        <div className="space-y-4">
          {canManageMembers && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-ui-control bg-canvas-subtle px-4 py-2.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm thành viên…"
                aria-label="Tìm thành viên"
                className="lg-ui-input h-8 max-w-xs bg-surface"
              />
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

          {isAddingMember && (
            <form
              onSubmit={handleAddMember}
              className="space-y-3 rounded-ui-control border border-hairline bg-canvas-subtle p-4"
            >
              <div className="flex items-center gap-2 text-ui-headline text-ink">
                <Icon
                  name="person_add"
                  size={16}
                  className="text-accent-strong"
                />
                <span>Thêm thành viên mới vào tổ chức</span>
              </div>
              <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
                <TextField
                  label="Tên đăng nhập"
                  required
                  spellCheck={false}
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="VD: user123…"
                  leadingIcon="person"
                />
                <Select
                  label="Vai trò chỉ định"
                  value={newRole}
                  onChange={(e) =>
                    setNewRole(e.target.value as OrganizationRole)
                  }
                  options={[
                    { value: "MEMBER", label: "Thành viên" },
                    {
                      value: "LABORATORY_MANAGER",
                      label: "Quản lý phòng lab",
                    },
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

          <Pagination
            compact
            page={membersPage.number}
            totalPages={membersPage.totalPages}
            totalElements={membersPage.totalElements}
            pageSize={membersPage.size}
            disabled={loading}
            onPageChange={setPage}
          />

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-ui-callout text-ink-2">
              <Spinner size="md" className="text-accent-strong" />
              <span>Đang tải danh sách thành viên…</span>
            </div>
          ) : error ? (
            <div className="rounded-ui-control bg-danger/[0.12] p-4 text-ui-callout text-danger-text">
              {error}
            </div>
          ) : members.length === 0 ? (
            <EmptyState
              icon="group_off"
              title="Chưa có thành viên nào trong tổ chức"
              className="py-8"
            />
          ) : (
            <div className="divide-y divide-hairline rounded-ui-control border border-hairline">
              {members.map((m) => {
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

                const displayName = m.display_name || m.username;
                const joinedDateFormatted = formatDateVN(m.joined_at);

                return (
                  <div
                    key={m.id}
                    className="flex flex-col justify-between gap-3 bg-surface p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar
                        src={m.avatar_url}
                        name={displayName}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-ui-headline text-ink">
                            {displayName}
                          </span>
                          {isCurrentUserMember && (
                            <Badge tone="brand">Bạn</Badge>
                          )}
                        </div>
                        <div className="truncate text-ui-caption text-ink-2 overflow-wrap-anywhere">
                          {m.email || m.username}
                        </div>
                        <div className="mt-0.5 text-ui-caption tabular-nums text-ink-3">
                          Tham gia: {joinedDateFormatted}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                      {canEditRole ? (
                        <Select
                          size="sm"
                          aria-label={`Vai trò của ${displayName}`}
                          value={m.role}
                          onChange={(e) =>
                            handleUpdateRole(
                              m.user_id,
                              e.target.value as OrganizationRole
                            )
                          }
                          options={[
                            { value: "MEMBER", label: "Thành viên" },
                            {
                              value: "LABORATORY_MANAGER",
                              label: "Quản lý lab",
                            },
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
                      ) : (
                        <Badge tone={getRoleTone(m.role)}>
                          {getRoleLabel(m.role)}
                        </Badge>
                      )}

                      {isOwner && !isMemberOwner && (
                        <IconButton
                          icon="move_up"
                          size="sm"
                          disabled={transferLoading}
                          onClick={() => setMemberToTransfer(m)}
                          ariaLabel="Chuyển quyền Chủ sở hữu"
                          title="Chuyển quyền Chủ sở hữu"
                          className="text-warning-text hover:bg-warning/[0.12]"
                        />
                      )}

                      {canRemove && (
                        <IconButton
                          icon="delete"
                          size="sm"
                          onClick={() => setMemberToRemove(m)}
                          ariaLabel="Xóa thành viên"
                          title="Xóa thành viên"
                          className="text-danger-text hover:bg-danger/[0.12]"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleConfirmRemove}
        title="Xóa thành viên khỏi tổ chức"
        description={`Bạn có chắc chắn muốn xóa "${
          memberToRemove?.display_name || memberToRemove?.username || ""
        }" khỏi tổ chức?`}
        confirmLabel="Xóa thành viên"
        tone="danger"
        loading={removeLoading}
      />

      <ConfirmDialog
        isOpen={Boolean(memberToTransfer)}
        onClose={() => setMemberToTransfer(null)}
        onConfirm={handleConfirmTransfer}
        title="Xác nhận chuyển quyền Chủ sở hữu"
        description={`Bạn sẽ chuyển quyền Chủ sở hữu tổ chức "${
          organization.name
        }" cho "${
          memberToTransfer?.display_name || memberToTransfer?.username || ""
        }".\nSau thao tác này, bạn sẽ trở thành Quản lý tổ chức.`}
        confirmLabel="Chuyển quyền"
        tone="warning"
        loading={transferLoading}
      />
    </>
  );
}
