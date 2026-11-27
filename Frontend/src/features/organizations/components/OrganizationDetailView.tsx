/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useMemo, useCallback, useId } from "react";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import { OrganizationJoinRequestApi } from "../api/OrganizationJoinRequestApi";
import { OrganizationInviteApi } from "../api/OrganizationInviteApi";
import { LaboratoryApi } from "../api/LaboratoryApi";
import { MemberRoleDialog } from "./MemberRoleDialog";
import { OrganizationLabsTab } from "./OrganizationLabsTab";
import type {
  InviteStatus,
  LaboratoryResponse,
  OrganizationInviteResponse,
  OrganizationItemDTO,
  OrganizationRole,
  OrganizationUserResponse,
} from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";
import type { OrganizationJoinRequestEntity } from "../../home/types/organization";
import type { UserProfile } from "../../auth/types/AuthType";
import { formatDate, formatDateTime, formatNumber } from "../../../utils/formatters";
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  Icon,
  IconButton,
  Spinner,
  TextField,
  type BadgeVariant,
} from "../../../components/ui";

export type OrganizationDetailTab = "overview" | "labs" | "members" | "requests" | "invites";

interface OrganizationDetailViewProps {
  organization: OrganizationItemDTO;
  currentUser: UserProfile | null;
  activeTab?: OrganizationDetailTab;
  onTabChange?: (tab: OrganizationDetailTab) => void;
  onBack: () => void;
  onShowToast: (message: string) => void;
  onRefreshOrg?: () => void;
  onEditOrg?: (org: OrganizationItemDTO) => void;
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

function getInviteStatusBadge(status: InviteStatus): {
  label: string;
  icon: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case "PENDING":
      return { label: "Chờ phản hồi", icon: "info", variant: "warning" };
    case "APPROVED":
      return { label: "Đã chấp nhận", icon: "check_circle", variant: "success" };
    case "REJECTED":
      return { label: "Đã từ chối", icon: "close", variant: "danger" };
    case "CANCELLED":
      return { label: "Đã hủy", icon: "error", variant: "neutral" };
  }
}

export function OrganizationDetailView({
  organization,
  currentUser,
  activeTab: controlledTab,
  onTabChange,
  onBack,
  onShowToast,
  onRefreshOrg,
  onEditOrg,
}: OrganizationDetailViewProps) {
  const roleSelectId = useId();
  const [internalTab, setInternalTab] = useState<OrganizationDetailTab>("overview");
  const activeTab = controlledTab ?? internalTab;

  const handleTabClick = (tab: OrganizationDetailTab) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  // Members state
  const [members, setMembers] = useState<OrganizationUserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Laboratories state
  const [labs, setLabs] = useState<LaboratoryResponse[]>([]);
  const [loadingLabs, setLoadingLabs] = useState(true);
  const [labsError, setLabsError] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<OrganizationRole | "ALL">("ALL");

  // Owner Role Assignment Dialog state
  const [selectedMemberForRole, setSelectedMemberForRole] =
    useState<OrganizationUserResponse | null>(null);
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);

  // Confirm Dialog state (replaces window.confirm)
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Organization-specific Join Requests state
  const [orgRequests, setOrgRequests] = useState<OrganizationJoinRequestEntity[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [rejectingRequestId, setRejectingRequestId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actingRequestId, setActingRequestId] = useState<number | null>(null);

  // Organization-specific Invites state
  const [orgInvites, setOrgInvites] = useState<OrganizationInviteResponse[]>([]);
  const [loadingInvites, setLoadingInvites] = useState(false);
  const [invitesError, setInvitesError] = useState<string | null>(null);
  const [inviteStatusFilter, setInviteStatusFilter] = useState<InviteStatus | "ALL">("ALL");
  const [inviteIdentifier, setInviteIdentifier] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [cancellingInviteId, setCancellingInviteId] = useState<number | null>(null);

  const isOwner = organization.user_role === "OWNER";
  const isOrgManager = organization.user_role === "ORGANIZATION_MANAGER";
  const canManage = isOwner || isOrgManager;

  const fetchMembers = useCallback(async () => {
    try {
      const res = await OrganizationUserApi.getMembers(organization.id);
      if (res.success && res.data) {
        setMembers(res.data);
        setError(null);
      } else {
        setError(res.message || "Không thể tải danh sách thành viên.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Lỗi khi tải thành viên.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [organization.id]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const fetchLabs = useCallback(async () => {
    setLoadingLabs(true);
    setLabsError(null);
    try {
      const res = await LaboratoryApi.getByOrganization(organization.id);
      if (res.success && res.data) {
        setLabs(res.data);
      } else {
        setLabsError(res.message || "Không thể tải danh sách phòng thí nghiệm.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Lỗi khi tải danh sách phòng thí nghiệm.";
      setLabsError(msg);
    } finally {
      setLoadingLabs(false);
    }
  }, [organization.id]);

  useEffect(() => {
    fetchLabs();
  }, [fetchLabs]);

  const fetchOrgRequests = useCallback(async () => {
    if (!canManage) return;
    setLoadingRequests(true);
    try {
      const res = await OrganizationJoinRequestApi.getByOrganization(organization.id);
      if (res.success && res.data) {
        const mapped = res.data.map((r) => ({
          id: r.id,
          organization_id: r.organization_id,
          creator_user_id: r.creator_user_id,
          status: r.status,
          message: r.message,
          created_at: r.created_at,
          creator_user_name:
            r.creator_display_name ||
            r.creator_username ||
            `Người dùng #${r.creator_user_id}`,
          creator_user_email: r.creator_email || "Chưa có email",
          actor_user_id: r.actor_user_id,
          actor_username: r.actor_username,
          actor_display_name: r.actor_display_name,
          acted_at: r.acted_at,
          reject_reason: r.reject_reason,
        }));
        setOrgRequests(mapped);
      }
    } catch {
      // Ignore
    } finally {
      setLoadingRequests(false);
    }
  }, [organization.id, canManage]);

  useEffect(() => {
    if (canManage) {
      fetchOrgRequests();
    }
  }, [canManage, fetchOrgRequests]);

  const fetchOrgInvites = useCallback(async () => {
    if (!canManage) return;
    setLoadingInvites(true);
    setInvitesError(null);
    try {
      const res = await OrganizationInviteApi.getByOrganization(organization.id);
      if (res.success && res.data) {
        setOrgInvites(res.data);
      } else {
        setInvitesError(res.message || "Không thể tải danh sách lời mời.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Không thể tải danh sách lời mời.";
      setInvitesError(msg);
    } finally {
      setLoadingInvites(false);
    }
  }, [organization.id, canManage]);

  useEffect(() => {
    if (canManage) {
      fetchOrgInvites();
    }
  }, [canManage, fetchOrgInvites]);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inviteIdentifier.trim();
    if (!trimmed) {
      setInviteError("Vui lòng nhập tên đăng nhập hoặc email người nhận.");
      return;
    }

    setInviteLoading(true);
    setInviteError(null);
    try {
      const res = await OrganizationInviteApi.sendInvite(organization.id, {
        identifier: trimmed,
      });
      if (res.success && res.data) {
        const receiverLabel =
          res.data.receiver_display_name ||
          res.data.receiver_username ||
          res.data.receiver_email ||
          trimmed;
        onShowToast(`Đã gửi lời mời tham gia tới "${receiverLabel}".`);
        setInviteIdentifier("");
        await fetchOrgInvites();
      } else {
        setInviteError(res.message || "Gửi lời mời thất bại.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gửi lời mời thất bại.";
      setInviteError(msg);
    } finally {
      setInviteLoading(false);
    }
  };

  const handleCancelInvite = async (inviteId: number, receiverName: string) => {
    setCancellingInviteId(inviteId);
    try {
      const res = await OrganizationInviteApi.cancel(inviteId);
      if (res.success) {
        onShowToast(`Đã hủy lời mời gửi tới "${receiverName}".`);
        await fetchOrgInvites();
      } else {
        onShowToast(res.message || "Hủy lời mời thất bại.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Hủy lời mời thất bại.";
      onShowToast(msg);
    } finally {
      setCancellingInviteId(null);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(organization.code);
      onShowToast(`Đã sao chép mã tổ chức: ${organization.code}`);
    } catch {
      onShowToast(`Mã tổ chức: ${organization.code}`);
    }
  };

  const handleApproveOrgRequest = async (requestId: number) => {
    setActingRequestId(requestId);
    try {
      const res = await OrganizationJoinRequestApi.approve(requestId);
      if (res.success) {
        onShowToast("Đã phê duyệt yêu cầu tham gia thành công.");
        await fetchOrgRequests();
        await fetchMembers();
        onRefreshOrg?.();
      } else {
        onShowToast(res.message || "Phê duyệt thất bại.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Phê duyệt thất bại.";
      onShowToast(msg);
    } finally {
      setActingRequestId(null);
    }
  };

  const handleRejectOrgRequest = async (requestId: number, reason: string) => {
    setActingRequestId(requestId);
    try {
      const res = await OrganizationJoinRequestApi.reject(
        requestId,
        reason.trim() || "Từ chối yêu cầu gia nhập"
      );
      if (res.success) {
        onShowToast("Đã từ chối yêu cầu gia nhập.");
        setRejectingRequestId(null);
        setRejectReason("");
        await fetchOrgRequests();
        onRefreshOrg?.();
      } else {
        onShowToast(res.message || "Từ chối thất bại.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Từ chối thất bại.";
      onShowToast(msg);
    } finally {
      setActingRequestId(null);
    }
  };

  const handleOpenRoleDialog = (member: OrganizationUserResponse) => {
    setSelectedMemberForRole(member);
    setIsRoleDialogOpen(true);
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
          await fetchMembers();
          onRefreshOrg?.();
          setConfirmAction(null);
        } else {
          onShowToast(res.message || "Xóa thành viên thất bại.");
        }
      } else if (confirmAction.type === "transfer") {
        const res = await OrganizationUserApi.transferOwnership(
          organization.id,
          confirmAction.userId
        );
        if (res.success) {
          onShowToast(
            `Đã chuyển quyền chủ sở hữu cho "${confirmAction.name}" thành công.`
          );
          await fetchMembers();
          onRefreshOrg?.();
          setConfirmAction(null);
        } else {
          onShowToast(res.message || "Chuyển quyền sở hữu thất bại.");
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

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (roleFilter !== "ALL" && m.role !== roleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = (m.display_name || "").toLowerCase().includes(q);
        const matchUser = (m.username || "").toLowerCase().includes(q);
        const matchEmail = (m.email || "").toLowerCase().includes(q);
        return matchName || matchUser || matchEmail;
      }
      return true;
    });
  }, [members, roleFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = members.length;
    const managers = members.filter(
      (m) =>
        m.role === "OWNER" ||
        m.role === "ORGANIZATION_MANAGER" ||
        m.role === "LABORATORY_MANAGER"
    ).length;
    const regular = members.filter((m) => m.role === "MEMBER").length;
    return { total, managers, regular };
  }, [members]);

  const pendingRequestsCount = useMemo(
    () => orgRequests.filter((r) => r.status === "PENDING").length,
    [orgRequests]
  );

  const pendingInvitesCount = useMemo(
    () => orgInvites.filter((inv) => inv.status === "PENDING").length,
    [orgInvites]
  );

  const filteredOrgInvites = useMemo(() => {
    if (inviteStatusFilter === "ALL") return orgInvites;
    return orgInvites.filter((inv) => inv.status === inviteStatusFilter);
  }, [orgInvites, inviteStatusFilter]);

  const tabItems: Array<{
    id: OrganizationDetailTab;
    label: string;
    icon: string;
    count?: number;
    visible: boolean;
  }> = [
    { id: "overview", label: "Tổng quan", icon: "dashboard", visible: true },
    {
      id: "labs",
      label: "Phòng thí nghiệm",
      icon: "science",
      count: labs.length,
      visible: true,
    },
    {
      id: "members",
      label: "Thành viên",
      icon: "group",
      count: members.length,
      visible: true,
    },
    {
      id: "requests",
      label: "Yêu cầu gia nhập",
      icon: "how_to_reg",
      count: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
      visible: canManage,
    },
    {
      id: "invites",
      label: "Lời mời",
      icon: "mail",
      count: pendingInvitesCount > 0 ? pendingInvitesCount : undefined,
      visible: canManage,
    },
  ];

  const activeTabLabel = tabItems.find((t) => t.id === activeTab)?.label;

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      {/* Breadcrumb Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm text-ink-muted flex-wrap min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm"
          >
            <Icon name="arrow_back" size={16} />
            <span>Tất cả tổ chức</span>
          </button>
          <Icon name="chevron_right" size={14} className="text-ink-muted/70 shrink-0" />
          {activeTab === "overview" ? (
            <span className="font-semibold text-ink truncate max-w-[240px] sm:max-w-md">
              {organization.name}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => handleTabClick("overview")}
              className="font-medium text-primary hover:underline truncate max-w-[200px] sm:max-w-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm"
            >
              {organization.name}
            </button>
          )}
          {activeTab !== "overview" && activeTabLabel && (
            <>
              <Icon name="chevron_right" size={14} className="text-ink-muted/70 shrink-0" />
              <span className="font-semibold text-ink">{activeTabLabel}</span>
            </>
          )}
        </nav>

        <Button variant="outlined" size="sm" icon="arrow_back" onClick={onBack}>
          Quay lại danh sách
        </Button>
      </div>

      {/* Organization Header Summary */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={organization.privacy === "PUBLIC" ? "success" : "warning"}
                icon={organization.privacy === "PUBLIC" ? "public" : "lock"}
              >
                {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
              </Badge>

              <button
                type="button"
                onClick={handleCopyCode}
                title="Bấm để sao chép mã tổ chức"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle hover:bg-surface-hover px-2.5 py-0.5 font-mono text-[11px] font-bold text-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <span>Mã: {organization.code}</span>
                <Icon name="content_copy" size={12} className="text-ink-muted" />
              </button>

              <Badge variant={getRoleBadgeVariant(organization.user_role)}>
                Vai trò: {getRoleLabel(organization.user_role)}
              </Badge>
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-ink text-balance break-words">
              {organization.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
              <span>
                Người tạo:{" "}
                <strong className="text-ink font-semibold">
                  {organization.creator_display_name || "Chủ nhiệm phòng"}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Ngày tạo: {formatDate(organization.created_at)}
              </span>
            </div>
          </div>

          {canManage && onEditOrg && (
            <div className="self-start lg:self-center shrink-0">
              <Button
                variant="outlined"
                size="sm"
                icon="settings"
                onClick={() => onEditOrg(organization)}
              >
                Cấu hình tổ chức
              </Button>
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Phân mục tổ chức"
          className="mt-5 -mb-5 sm:-mb-6 flex border-t border-border gap-1 overflow-x-auto"
        >
          {tabItems
            .filter((item) => item.visible)
            .map((item) => {
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleTabClick(item.id)}
                  className={`inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 ${
                    isSelected
                      ? "border-primary text-primary"
                      : "border-transparent text-ink-muted hover:text-ink"
                  }`}
                >
                  <Icon name={item.icon} size={17} />
                  <span>{item.label}</span>
                  {item.count !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums leading-none ${
                        isSelected
                          ? "bg-primary-soft text-primary-ink"
                          : "bg-surface-subtle text-ink-secondary"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
        </div>
      </section>

      {/* Tab Content: Overview */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                  Thành viên
                </span>
                <div className="h-9 w-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                  <Icon name="group" size={18} />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-ink tabular-nums">
                  {formatNumber(members.length)}
                </span>
                <span className="text-xs text-ink-muted">người</span>
              </div>
              <p className="mt-2 text-xs text-ink-muted tabular-nums">
                {formatNumber(stats.regular)} thành viên thường
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                  Quản trị viên
                </span>
                <div className="h-9 w-9 rounded-xl bg-info-soft text-info flex items-center justify-center">
                  <Icon name="admin_panel_settings" size={18} />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-ink tabular-nums">
                  {formatNumber(stats.managers)}
                </span>
                <span className="text-xs text-ink-muted">chủ sở hữu / quản lý</span>
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Phụ trách quản trị & vận hành
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                  Phòng thí nghiệm
                </span>
                <div className="h-9 w-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                  <Icon name="science" size={18} />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-ink tabular-nums">
                  {formatNumber(labs.length)}
                </span>
                <span className="text-xs text-ink-muted">phòng lab</span>
              </div>
              <p className="mt-2 text-xs text-ink-muted tabular-nums">
                {formatNumber(labs.filter((l) => l.status === "ACTIVE").length)} đang hoạt động
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                  Vai trò của bạn
                </span>
                <div className="h-9 w-9 rounded-xl bg-warning-soft text-warning flex items-center justify-center">
                  <Icon name="person" size={18} />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-lg font-bold text-ink truncate block">
                  {getRoleLabel(organization.user_role)}
                </span>
              </div>
              <p className="mt-2 text-xs text-ink-muted tabular-nums">
                Gia nhập: {formatDate(organization.user_joined_at)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-3">
              <h2 className="text-base font-bold text-ink border-b border-border pb-3">
                Giới thiệu & Mô tả tổ chức
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-wrap break-words">
                {organization.description ||
                  "Chưa có mô tả chi tiết cho tổ chức này. Quản trị viên có thể cập nhật trong mục Cấu hình tổ chức."}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4">
              <h2 className="text-base font-bold text-ink border-b border-border pb-3">
                Thông tin chi tiết
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="min-w-0">
                  <dt className="text-ink-muted font-medium">Tên tổ chức</dt>
                  <dd className="font-semibold text-ink mt-1 break-words">
                    {organization.name}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-ink-muted font-medium">Mã mời tham gia</dt>
                  <dd className="flex items-center gap-2 mt-1">
                    <span className="font-mono font-bold text-ink bg-surface-subtle border border-border px-2.5 py-0.5 rounded-md">
                      {organization.code}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="text-primary hover:underline font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm"
                    >
                      Sao chép
                    </button>
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-ink-muted font-medium">Người sáng lập</dt>
                  <dd className="font-semibold text-ink mt-1 break-words">
                    {organization.creator_display_name || "Chủ nhiệm phòng"}
                    {organization.creator_email && (
                      <span className="text-ink-muted font-normal block text-[11px] [overflow-wrap:anywhere]">
                        {organization.creator_email}
                      </span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted font-medium">Ngày thành lập</dt>
                  <dd className="font-semibold text-ink mt-1 tabular-nums">
                    {formatDate(organization.created_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted font-medium">Phạm vi truy cập</dt>
                  <dd className="font-semibold text-ink mt-1">
                    {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted font-medium">Vai trò tài khoản</dt>
                  <dd className="font-semibold text-ink mt-1">
                    {getRoleLabel(organization.user_role)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Laboratories */}
      {activeTab === "labs" && (
        <OrganizationLabsTab
          organizationId={organization.id}
          labs={labs}
          loading={loadingLabs}
          error={labsError}
          canManage={canManage}
          onRefresh={fetchLabs}
          onShowToast={onShowToast}
        />
      )}

      {/* Tab Content: Members Management */}
      {activeTab === "members" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
              <div className="text-xs font-medium text-ink-muted">
                Tổng số thành viên
              </div>
              <div className="mt-1 text-2xl font-bold text-ink tabular-nums">
                {formatNumber(stats.total)}
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
              <div className="text-xs font-medium text-ink-muted">
                Chủ sở hữu & Quản lý
              </div>
              <div className="mt-1 text-2xl font-bold text-primary tabular-nums">
                {formatNumber(stats.managers)}
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
              <div className="text-xs font-medium text-ink-muted">
                Thành viên thường
              </div>
              <div className="mt-1 text-2xl font-bold text-ink-secondary tabular-nums">
                {formatNumber(stats.regular)}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
            <div className="relative flex-1 max-w-md">
              <div className="pointer-events-none absolute left-3 top-2.5 text-ink-muted">
                <Icon name="search" size={18} />
              </div>
              <input
                type="search"
                aria-label="Tìm kiếm thành viên"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo tên, username hoặc email…"
                className="w-full h-10 rounded-xl border border-border bg-surface-subtle pl-9 pr-4 text-xs sm:text-sm text-ink placeholder:text-ink-muted hover:border-border-strong focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20 transition-[border-color,box-shadow,background-color] duration-150"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0 rounded-xl border border-border bg-surface-subtle/60 px-3 py-2">
              <label
                htmlFor={roleSelectId}
                className="text-xs font-semibold text-ink-muted"
              >
                Vai trò:
              </label>
              <select
                id={roleSelectId}
                value={roleFilter}
                onChange={(e) =>
                  setRoleFilter(e.target.value as OrganizationRole | "ALL")
                }
                className="bg-transparent text-xs font-semibold text-ink focus:outline-none cursor-pointer"
              >
                <option value="ALL">Tất cả vai trò</option>
                <option value="OWNER">Chủ sở hữu</option>
                <option value="ORGANIZATION_MANAGER">Quản lý tổ chức</option>
                <option value="LABORATORY_MANAGER">Quản lý phòng lab</option>
                <option value="MEMBER">Thành viên</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)] overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 text-ink-muted space-y-3">
                <Spinner size="lg" className="text-primary" />
                <p className="text-xs font-medium">
                  Đang tải danh sách thành viên…
                </p>
              </div>
            ) : error ? (
              <EmptyState
                variant="error"
                icon="error"
                title="Không thể tải danh sách thành viên"
                description={error}
                action={
                  <Button variant="outlined" size="sm" onClick={fetchMembers}>
                    Thử tải lại
                  </Button>
                }
                className="border-0 rounded-none"
              />
            ) : filteredMembers.length === 0 ? (
              <EmptyState
                icon="group_off"
                title="Không tìm thấy thành viên phù hợp"
                description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò."
                className="border-0 rounded-none"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-subtle text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                      <th className="py-3.5 pl-5 pr-4">Thành viên</th>
                      <th className="py-3.5 px-4">Vai trò</th>
                      <th className="py-3.5 px-4">Ngày tham gia</th>
                      <th className="py-3.5 pl-4 pr-5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-xs">
                    {filteredMembers.map((m) => {
                      const isCurrentUserMember = currentUser?.id === m.user_id;
                      const isMemberOwner = m.role === "OWNER";
                      const isMemberOrgManager = m.role === "ORGANIZATION_MANAGER";

                      const canAssignPermissions = isOwner && !isMemberOwner;
                      const canTransferOwnership = isOwner && !isMemberOwner;
                      const canRemove =
                        !isMemberOwner &&
                        !isCurrentUserMember &&
                        (isOwner || (isOrgManager && !isMemberOrgManager));

                      const memberName = m.display_name || m.username;

                      return (
                        <tr
                          key={m.id}
                          className="hover:bg-surface-subtle/60 transition-colors"
                        >
                          <td className="py-3.5 pl-5 pr-4 max-w-[320px]">
                            <div className="flex items-center gap-3 min-w-0">
                              <Avatar
                                src={m.avatar_url}
                                name={memberName}
                                size="sm"
                                bgClassName="bg-ink text-white"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-ink truncate">
                                    {memberName}
                                  </span>
                                  {isCurrentUserMember && (
                                    <Badge variant="primary" size="sm">
                                      Bạn
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-[11px] text-ink-muted [overflow-wrap:anywhere]">
                                  @{m.username}
                                  {m.email ? ` · ${m.email}` : ""}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <Badge variant={getRoleBadgeVariant(m.role)}>
                              {getRoleLabel(m.role)}
                            </Badge>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-ink-muted tabular-nums">
                            {formatDate(m.joined_at)}
                          </td>

                          <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {canAssignPermissions && (
                                <Button
                                  variant="tonal"
                                  size="sm"
                                  icon="shield_person"
                                  onClick={() => handleOpenRoleDialog(m)}
                                >
                                  Phân quyền
                                </Button>
                              )}

                              {canTransferOwnership && (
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

                              {!canAssignPermissions && !canRemove && (
                                <span className="text-xs text-ink-muted italic">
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
      )}

      {/* Tab Content: Join Requests */}
      {activeTab === "requests" && canManage && (
        <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-ink">
                Yêu cầu gia nhập: {organization.name}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Phê duyệt hoặc từ chối người dùng xin tham gia tổ chức này.
              </p>
            </div>
            <Button
              variant="outlined"
              size="sm"
              icon="arrow_back"
              onClick={() => handleTabClick("overview")}
            >
              Về tổng quan
            </Button>
          </div>

          {loadingRequests ? (
            <div className="flex flex-col items-center justify-center py-12 text-ink-muted space-y-2">
              <Spinner size="md" className="text-primary" />
              <span className="text-xs">Đang tải danh sách yêu cầu…</span>
            </div>
          ) : pendingRequestsCount > 0 ? (
            <div className="space-y-3">
              {orgRequests
                .filter((r) => r.status === "PENDING")
                .map((req) => {
                  const requesterName =
                    req.creator_user_name || `Người dùng #${req.creator_user_id}`;
                  const isRejecting = rejectingRequestId === req.id;
                  const isBusy = actingRequestId === req.id;

                  return (
                    <div
                      key={req.id}
                      className="rounded-2xl border border-border bg-surface-subtle/50 p-4 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0">
                          <Avatar
                            name={requesterName}
                            size="md"
                            bgClassName="bg-warning-soft text-warning-ink"
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-ink">
                                {requesterName}
                              </span>
                              {req.creator_user_email && (
                                <span className="text-xs text-ink-muted [overflow-wrap:anywhere]">
                                  {req.creator_user_email}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-ink-muted tabular-nums">
                              Gửi lúc: {formatDateTime(req.created_at)}
                            </div>
                            <p className="text-xs text-ink-secondary bg-surface p-2.5 rounded-xl border border-border leading-relaxed">
                              {req.message || "Không có lời nhắn đi kèm."}
                            </p>
                          </div>
                        </div>

                        {!isRejecting && (
                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            <Button
                              variant="outlined"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => {
                                setRejectingRequestId(req.id);
                                setRejectReason("");
                              }}
                            >
                              Từ chối
                            </Button>
                            <Button
                              variant="filled"
                              size="sm"
                              icon="check"
                              loading={isBusy}
                              disabled={isBusy}
                              onClick={() => handleApproveOrgRequest(req.id)}
                            >
                              Phê duyệt
                            </Button>
                          </div>
                        )}
                      </div>

                      {isRejecting && (
                        <div className="border-t border-border pt-3 space-y-3">
                          <TextField
                            label="Lý do từ chối (tùy chọn)"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Nhập lý do gửi lại cho người yêu cầu…"
                            icon="notes"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="text"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => {
                                setRejectingRequestId(null);
                                setRejectReason("");
                              }}
                            >
                              Hủy
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              loading={isBusy}
                              disabled={isBusy}
                              onClick={() =>
                                handleRejectOrgRequest(req.id, rejectReason)
                              }
                            >
                              Xác nhận từ chối
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          ) : (
            <EmptyState
              icon="how_to_reg"
              title="Không có yêu cầu gia nhập nào đang chờ duyệt"
              description="Tất cả yêu cầu xin tham gia tổ chức này đã được xử lý."
            />
          )}
        </div>
      )}

      {/* Tab Content: Invites Management */}
      {activeTab === "invites" && canManage && (
        <div className="space-y-6">
          <form
            onSubmit={handleSendInvite}
            className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4"
          >
            <div className="flex items-center gap-3 pb-3 border-b border-border">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon name="mail" size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">
                  Mời thành viên vào tổ chức
                </h2>
                <p className="text-xs text-ink-muted">
                  Nhập tên đăng nhập hoặc địa chỉ email của người dùng trên hệ thống.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-start">
              <TextField
                id="org-invite-identifier"
                label="Tên đăng nhập hoặc Email"
                required
                value={inviteIdentifier}
                onChange={(e) => {
                  setInviteIdentifier(e.target.value);
                  if (inviteError) setInviteError(null);
                }}
                error={inviteError || undefined}
                placeholder="VD: nguyen_van_a hoặc email@example.com…"
                icon="mail"
                spellCheck={false}
              />
              <div className="sm:pt-6 flex justify-end">
                <Button
                  type="submit"
                  variant="filled"
                  icon="send"
                  loading={inviteLoading}
                  disabled={inviteLoading || !inviteIdentifier.trim()}
                >
                  {inviteLoading ? "Đang gửi…" : "Gửi lời mời"}
                </Button>
              </div>
            </div>
          </form>

          <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-ink">
                  Danh sách lời mời đã gửi
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Theo dõi trạng thái phản hồi hoặc hủy các lời mời đang chờ.
                </p>
              </div>
              <Button
                variant="outlined"
                size="sm"
                icon="arrow_back"
                onClick={() => handleTabClick("overview")}
              >
                Về tổng quan
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { value: "ALL", label: "Tất cả" },
                  { value: "PENDING", label: "Chờ phản hồi" },
                  { value: "APPROVED", label: "Đã chấp nhận" },
                  { value: "REJECTED", label: "Đã từ chối" },
                  { value: "CANCELLED", label: "Đã hủy" },
                ] as Array<{ value: InviteStatus | "ALL"; label: string }>
              ).map((filter) => {
                const count =
                  filter.value === "ALL"
                    ? orgInvites.length
                    : orgInvites.filter((inv) => inv.status === filter.value).length;
                return (
                  <FilterChip
                    key={filter.value}
                    label={`${filter.label} (${count})`}
                    selected={inviteStatusFilter === filter.value}
                    onClick={() => setInviteStatusFilter(filter.value)}
                  />
                );
              })}
            </div>

            {loadingInvites ? (
              <div className="flex flex-col items-center justify-center py-12 text-ink-muted space-y-2">
                <Spinner size="md" className="text-primary" />
                <span className="text-xs">Đang tải danh sách lời mời…</span>
              </div>
            ) : invitesError ? (
              <EmptyState
                variant="error"
                icon="error"
                title="Không thể tải danh sách lời mời"
                description={invitesError}
                action={
                  <Button variant="outlined" size="sm" onClick={fetchOrgInvites}>
                    Thử tải lại
                  </Button>
                }
              />
            ) : filteredOrgInvites.length > 0 ? (
              <div className="space-y-3">
                {filteredOrgInvites.map((invite) => {
                  const badge = getInviteStatusBadge(invite.status);
                  const receiverName =
                    invite.receiver_display_name ||
                    invite.receiver_username ||
                    `Người dùng #${invite.receiver_user_id}`;
                  const senderName =
                    invite.sender_display_name ||
                    invite.sender_username ||
                    `Người dùng #${invite.sender_user_id}`;

                  return (
                    <div
                      key={invite.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border p-4 bg-surface-subtle/50 hover:bg-surface-subtle transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <Avatar
                          src={invite.receiver_avatar_url}
                          name={receiverName}
                          size="md"
                          bgClassName="bg-ink text-white"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-ink truncate">
                              {receiverName}
                            </span>
                            <Badge variant={badge.variant} icon={badge.icon}>
                              {badge.label}
                            </Badge>
                          </div>
                          <div className="text-xs text-ink-muted [overflow-wrap:anywhere]">
                            @{invite.receiver_username}
                            {invite.receiver_email ? ` · ${invite.receiver_email}` : ""}
                          </div>
                          <div className="text-[11px] text-ink-muted tabular-nums">
                            Người gửi:{" "}
                            <strong className="text-ink-secondary">{senderName}</strong> · Gửi lúc:{" "}
                            {formatDateTime(invite.sent_at)}
                            {invite.responded_at && (
                              <span> · Cập nhật: {formatDateTime(invite.responded_at)}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {invite.status === "PENDING" && (
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <Button
                            variant="danger-text"
                            size="sm"
                            icon="close"
                            loading={cancellingInviteId === invite.id}
                            disabled={cancellingInviteId === invite.id}
                            onClick={() => handleCancelInvite(invite.id, receiverName)}
                          >
                            Hủy lời mời
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon="inbox"
                title="Chưa có lời mời nào trong trạng thái này"
                description="Sử dụng biểu mẫu phía trên để gửi lời mời tham gia tổ chức tới thành viên mới."
              />
            )}
          </div>
        </div>
      )}

      {/* Owner Role Assignment Dialog */}
      <MemberRoleDialog
        key={selectedMemberForRole?.user_id ?? "role-dialog"}
        isOpen={isRoleDialogOpen}
        onClose={() => {
          setIsRoleDialogOpen(false);
          setSelectedMemberForRole(null);
        }}
        organization={organization}
        member={selectedMemberForRole}
        onRoleUpdated={async () => {
          await fetchMembers();
          onRefreshOrg?.();
        }}
        onShowToast={onShowToast}
      />

      {/* Confirmation Dialog for Remove / Transfer Ownership */}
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
            ? `Bạn có chắc chắn muốn xóa thành viên "${confirmAction.name}" khỏi tổ chức "${organization.name}"?`
            : confirmAction?.type === "transfer"
            ? `Bạn sẽ chuyển quyền Chủ sở hữu tổ chức "${organization.name}" cho "${confirmAction.name}". Sau thao tác này, vai trò của bạn sẽ trở thành Quản lý tổ chức.`
            : ""
        }
        confirmLabel={
          confirmAction?.type === "remove"
            ? "Xóa thành viên"
            : "Chuyển quyền sở hữu"
        }
      />
    </div>
  );
}
