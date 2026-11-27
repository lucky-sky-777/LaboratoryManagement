/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useMemo, useCallback } from "react";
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
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Icon,
  IconButton,
  Spinner,
  StatCard,
  TextField,
  type BadgeVariant,
} from "../../../components/ui";

export type OrganizationDetailTab =
  | "overview"
  | "labs"
  | "members"
  | "requests"
  | "invites";

interface OrganizationDetailViewProps {
  organization: OrganizationItemDTO;
  currentUser: UserProfile | null;
  activeTab?: OrganizationDetailTab;
  onTabChange?: (tab: OrganizationDetailTab) => void;
  onBack: () => void;
  onShowToast: (message: string) => void;
  onRefreshOrg?: () => void;
  onEditOrg?: (org: OrganizationItemDTO) => void;
  onViewRequests?: (org: OrganizationItemDTO) => void;
}

const ROLE_BADGE_VARIANT: Record<OrganizationRole, BadgeVariant> = {
  OWNER: "warning",
  ORGANIZATION_MANAGER: "primary",
  LABORATORY_MANAGER: "info",
  MEMBER: "neutral",
};

const INVITE_STATUS_BADGE: Record<
  InviteStatus,
  { label: string; icon: string; variant: BadgeVariant }
> = {
  PENDING: { label: "Chờ phản hồi", icon: "info", variant: "warning" },
  APPROVED: { label: "Đã chấp nhận", icon: "check_circle", variant: "success" },
  REJECTED: { label: "Đã từ chối", icon: "close", variant: "danger" },
  CANCELLED: { label: "Đã hủy", icon: "error", variant: "neutral" },
};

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
  const [internalTab, setInternalTab] =
    useState<OrganizationDetailTab>("overview");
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

  // Action states
  const [transferLoading, setTransferLoading] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null);

  // Organization-specific Join Requests state
  const [orgRequests, setOrgRequests] = useState<
    OrganizationJoinRequestEntity[]
  >([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  // Organization-specific Invites state
  const [orgInvites, setOrgInvites] = useState<OrganizationInviteResponse[]>(
    []
  );
  const [loadingInvites, setLoadingInvites] = useState(false);
  const [invitesError, setInvitesError] = useState<string | null>(null);
  const [inviteStatusFilter, setInviteStatusFilter] = useState<
    InviteStatus | "ALL"
  >("ALL");
  const [inviteIdentifier, setInviteIdentifier] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [cancellingInviteId, setCancellingInviteId] = useState<number | null>(
    null
  );

  const isOwner = organization.user_role === "OWNER";
  const isOrgManager = organization.user_role === "ORGANIZATION_MANAGER";
  const canManage = isOwner || isOrgManager;

  const fetchMembers = useCallback(async () => {
    try {
      const res = await OrganizationUserApi.getMembers(organization.id);
      if (res.success && res.data) {
        setMembers(res.data);
      } else {
        setError(res.message || "Không thể tải danh sách thành viên.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Lỗi khi tải thành viên.";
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
        setLabsError(
          res.message || "Không thể tải danh sách phòng thí nghiệm."
        );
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
      const res = await OrganizationJoinRequestApi.getByOrganization(
        organization.id
      );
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
    if (activeTab === "requests") {
      fetchOrgRequests();
    }
  }, [activeTab, fetchOrgRequests]);

  const fetchOrgInvites = useCallback(async () => {
    if (!canManage) return;
    setLoadingInvites(true);
    setInvitesError(null);
    try {
      const res = await OrganizationInviteApi.getByOrganization(
        organization.id
      );
      if (res.success && res.data) {
        setOrgInvites(res.data);
      } else {
        setInvitesError(res.message || "Không thể tải danh sách lời mời.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Không thể tải danh sách lời mời.";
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
        onShowToast(`Đã gửi lời mời tham gia tới "${receiverLabel}"!`);
        setInviteIdentifier("");
        await fetchOrgInvites();
      } else {
        const msg = res.message || "Gửi lời mời thất bại.";
        setInviteError(msg);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gửi lời mời thất bại.";
      setInviteError(msg);
    } finally {
      setInviteLoading(false);
    }
  };

  const handleCancelInvite = async (
    inviteId: number,
    receiverName: string
  ) => {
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
    try {
      const res = await OrganizationJoinRequestApi.approve(requestId);
      if (res.success) {
        onShowToast("Đã phê duyệt yêu cầu tham gia thành công!");
        await fetchOrgRequests();
        await fetchMembers();
        onRefreshOrg?.();
      } else {
        onShowToast(res.message || "Phê duyệt thất bại.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Phê duyệt thất bại.";
      onShowToast(msg);
    }
  };

  const handleRejectOrgRequest = async (requestId: number) => {
    try {
      const res = await OrganizationJoinRequestApi.reject(
        requestId,
        "Từ chối yêu cầu gia nhập"
      );
      if (res.success) {
        onShowToast("Đã từ chối yêu cầu gia nhập.");
        await fetchOrgRequests();
        onRefreshOrg?.();
      } else {
        onShowToast(res.message || "Từ chối thất bại.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Từ chối thất bại.";
      onShowToast(msg);
    }
  };

  const handleOpenRoleDialog = (member: OrganizationUserResponse) => {
    setSelectedMemberForRole(member);
    setIsRoleDialogOpen(true);
  };

  const handleRemoveMember = async (userId: number, name: string) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn xóa thành viên "${name}" khỏi tổ chức?`
      )
    ) {
      return;
    }

    setDeletingUserId(userId);
    try {
      const res = await OrganizationUserApi.removeMember(
        organization.id,
        userId
      );
      if (res.success) {
        onShowToast(`Đã xóa thành viên "${name}" khỏi tổ chức.`);
        await fetchMembers();
        onRefreshOrg?.();
      } else {
        onShowToast(res.message || "Xóa thành viên thất bại.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Xóa thành viên thất bại.";
      onShowToast(msg);
    } finally {
      setDeletingUserId(null);
    }
  };

  const handleTransferOwnership = async (newOwnerId: number, name: string) => {
    if (
      !window.confirm(
        `XÁC NHẬN CHUYỂN QUYỀN SỞ HỮU:\nBạn sẽ chuyển quyền Chủ sở hữu tổ chức "${organization.name}" cho "${name}".\nSau thao tác này, vai trò của bạn sẽ trở thành Quản lý tổ chức.`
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
        await fetchMembers();
        onRefreshOrg?.();
      } else {
        onShowToast(res.message || "Chuyển quyền sở hữu thất bại.");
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

  const tabButtonClass = (tabKey: OrganizationDetailTab) =>
    `flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-lg ${
      activeTab === tabKey
        ? "border-primary text-primary"
        : "border-transparent text-subtle-foreground hover:text-foreground hover:border-border-strong"
    }`;

  return (
    <div className="space-y-6">
      {/* Breadcrumb Navigation & Top Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-sm text-subtle-foreground flex-wrap"
        >
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 font-semibold text-primary hover:underline transition cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Icon name="arrow_back" size={17} />
            <span>Tất cả tổ chức</span>
          </button>
          <span aria-hidden="true">/</span>
          {activeTab === "overview" ? (
            <span className="font-semibold text-foreground truncate max-w-xs sm:max-w-md">
              {organization.name}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => handleTabClick("overview")}
              className="font-semibold text-primary hover:underline transition truncate max-w-xs sm:max-w-md cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {organization.name}
            </button>
          )}
          {activeTab === "labs" && (
            <>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-foreground">
                Phòng thí nghiệm
              </span>
            </>
          )}
          {activeTab === "members" && (
            <>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-foreground">Thành viên</span>
            </>
          )}
          {activeTab === "requests" && (
            <>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-foreground">
                Yêu cầu gia nhập
              </span>
            </>
          )}
          {activeTab === "invites" && (
            <>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-foreground">Lời mời</span>
            </>
          )}
        </nav>

        <Button
          variant="outlined"
          size="sm"
          icon="arrow_back"
          onClick={onBack}
        >
          Quay lại danh sách
        </Button>
      </div>

      {/* Accessible Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Mục quản lý tổ chức"
        className="flex border-b border-border gap-1 sm:gap-2 overflow-x-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          onClick={() => handleTabClick("overview")}
          className={tabButtonClass("overview")}
        >
          <Icon name="dashboard" size={18} />
          <span>Tổng quan</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "labs"}
          onClick={() => handleTabClick("labs")}
          className={tabButtonClass("labs")}
        >
          <Icon name="science" size={18} />
          <span>Phòng thí nghiệm ({labs.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "members"}
          onClick={() => handleTabClick("members")}
          className={tabButtonClass("members")}
        >
          <Icon name="group" size={18} />
          <span>Thành viên ({members.length})</span>
        </button>

        {canManage && (
          <>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "requests"}
              onClick={() => handleTabClick("requests")}
              className={tabButtonClass("requests")}
            >
              <Icon name="how_to_reg" size={18} />
              <span>
                Yêu cầu gia nhập
                {pendingRequestsCount > 0 ? ` (${pendingRequestsCount})` : ""}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "invites"}
              onClick={() => handleTabClick("invites")}
              className={tabButtonClass("invites")}
            >
              <Icon name="mail" size={18} />
              <span>
                Lời mời
                {pendingInvitesCount > 0 ? ` (${pendingInvitesCount})` : ""}
              </span>
            </button>
          </>
        )}
      </div>

      {/* Tab Content: Overview */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Organization Overview Header Card */}
          <div className="rounded-2xl border border-border bg-card p-6 md:p-8 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge
                    variant={
                      organization.privacy === "PUBLIC" ? "success" : "warning"
                    }
                    icon={organization.privacy === "PUBLIC" ? "public" : "lock"}
                  >
                    {organization.privacy === "PUBLIC"
                      ? "Công khai"
                      : "Riêng tư"}
                  </Badge>

                  <button
                    type="button"
                    onClick={handleCopyCode}
                    title="Bấm để sao chép mã tổ chức"
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wider bg-muted hover:bg-muted-hover text-foreground px-3 py-1 rounded-full border border-border transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>Mã: {organization.code}</span>
                    <Icon
                      name="content_copy"
                      size={13}
                      className="text-subtle-foreground"
                    />
                  </button>

                  <Badge variant={ROLE_BADGE_VARIANT[organization.user_role]}>
                    Vai trò: {getRoleLabel(organization.user_role)}
                  </Badge>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  {organization.name}
                </h1>

                <div className="flex items-center gap-3 flex-wrap text-xs text-subtle-foreground">
                  <span>
                    Người tạo:{" "}
                    <strong className="text-foreground">
                      {organization.creator_display_name || "Chủ nhiệm"}
                    </strong>
                  </span>
                  <span aria-hidden="true">•</span>
                  <span>
                    Ngày tạo:{" "}
                    {new Date(organization.created_at).toLocaleDateString(
                      "vi-VN"
                    )}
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
          </div>

          {/* Overview Quick Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Thành viên"
              value={members.length}
              unit="người"
              subtitle={`${stats.regular} thành viên thường`}
              icon="group"
              iconTone="primary"
            />
            <StatCard
              label="Quản trị viên"
              value={stats.managers}
              unit="quản lý"
              subtitle="Phụ trách quản trị & vận hành"
              icon="admin_panel_settings"
              iconTone="info"
            />
            <StatCard
              label="Phạm vi"
              value={
                organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"
              }
              subtitle={
                organization.privacy === "PUBLIC"
                  ? "Mã phòng duyệt tự động"
                  : "Cần phê duyệt từ quản trị"
              }
              icon={organization.privacy === "PUBLIC" ? "public" : "lock"}
              iconTone={
                organization.privacy === "PUBLIC" ? "success" : "warning"
              }
            />
            <StatCard
              label="Vai trò của bạn"
              value={getRoleLabel(organization.user_role)}
              subtitle={`Gia nhập: ${new Date(
                organization.user_joined_at
              ).toLocaleDateString("vi-VN")}`}
              icon="person"
              iconTone="warning"
            />
          </div>

          {/* Overview Information Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-border bg-card p-6 md:p-7 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-foreground border-b border-border pb-3">
                Giới thiệu & Mô tả phòng thí nghiệm
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {organization.description ||
                  "Chưa có mô tả chi tiết cho phòng thí nghiệm này. Quản trị viên có thể cập nhật trong mục Cấu hình tổ chức."}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 md:p-7 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-foreground border-b border-border pb-3">
                Thông tin chi tiết
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-subtle-foreground font-medium">
                    Tên phòng lab:
                  </span>
                  <p className="font-semibold text-foreground mt-0.5">
                    {organization.name}
                  </p>
                </div>
                <div>
                  <span className="text-subtle-foreground font-medium">
                    Mã mời tham gia:
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono font-bold text-foreground bg-muted px-2.5 py-0.5 rounded-lg border border-border">
                      {organization.code}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="text-primary hover:underline font-semibold cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Sao chép
                    </button>
                  </div>
                </div>
                <div>
                  <span className="text-subtle-foreground font-medium">
                    Người sáng lập / Chủ nhiệm:
                  </span>
                  <p className="font-semibold text-foreground mt-0.5">
                    {organization.creator_display_name || "Chủ nhiệm phòng"}
                    {organization.creator_email && (
                      <span className="text-subtle-foreground font-normal ml-1">
                        ({organization.creator_email})
                      </span>
                    )}
                  </p>
                </div>
                <div>
                  <span className="text-subtle-foreground font-medium">
                    Ngày thành lập:
                  </span>
                  <p className="font-semibold text-foreground mt-0.5">
                    {new Date(organization.created_at).toLocaleDateString(
                      "vi-VN",
                      {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      }
                    )}
                  </p>
                </div>
                <div>
                  <span className="text-subtle-foreground font-medium">
                    Phạm vi truy cập:
                  </span>
                  <p className="font-semibold text-foreground mt-0.5">
                    {organization.privacy === "PUBLIC"
                      ? "Công khai"
                      : "Riêng tư"}
                  </p>
                </div>
                <div>
                  <span className="text-subtle-foreground font-medium">
                    Vai trò tài khoản:
                  </span>
                  <p className="font-semibold text-foreground mt-0.5">
                    {getRoleLabel(organization.user_role)}
                  </p>
                </div>
              </div>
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Tổng số thành viên"
              value={stats.total}
              icon="group"
              iconTone="primary"
            />
            <StatCard
              label="Chủ sở hữu & Quản lý"
              value={stats.managers}
              icon="admin_panel_settings"
              iconTone="info"
              valueClassName="text-primary"
            />
            <StatCard
              label="Thành viên thường"
              value={stats.regular}
              icon="person"
              iconTone="neutral"
            />
          </div>

          {/* Member Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs">
            <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <div className="pointer-events-none absolute left-3.5 top-2.5 text-subtle-foreground">
                  <Icon name="search" size={17} />
                </div>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Tìm thành viên theo tên, username hoặc email"
                  placeholder="Tìm theo tên, username hoặc email..."
                  className="w-full h-9 rounded-xl border border-border bg-muted/70 pl-10 pr-4 text-xs text-foreground placeholder:text-subtle-foreground hover:border-border-strong focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 transition-all duration-150"
                />
              </div>

              <div className="flex items-center gap-1.5 shrink-0 bg-card border border-border rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-ring/20 focus-within:border-primary">
                <span className="text-[11px] font-semibold text-subtle-foreground">
                  Vai trò:
                </span>
                <select
                  aria-label="Lọc theo vai trò thành viên"
                  value={roleFilter}
                  onChange={(e) =>
                    setRoleFilter(e.target.value as OrganizationRole | "ALL")
                  }
                  className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
                >
                  <option value="ALL">Tất cả vai trò</option>
                  <option value="OWNER">Chủ sở hữu</option>
                  <option value="ORGANIZATION_MANAGER">Quản lý tổ chức</option>
                  <option value="LABORATORY_MANAGER">Quản lý phòng lab</option>
                  <option value="MEMBER">Thành viên</option>
                </select>
              </div>
            </div>
          </div>

          {/* Members Table */}
          <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
            {loading ? (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-center justify-center py-16 text-subtle-foreground space-y-3"
              >
                <Spinner size="lg" className="text-primary" />
                <p className="text-xs font-medium">
                  Đang tải danh sách thành viên...
                </p>
              </div>
            ) : error ? (
              <div className="p-8 text-center max-w-md mx-auto space-y-3">
                <Alert variant="error" className="text-left">
                  {error}
                </Alert>
                <Button variant="outlined" size="sm" onClick={fetchMembers}>
                  Thử tải lại
                </Button>
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon="group_off"
                  iconTone="neutral"
                  title="Không tìm thấy thành viên nào phù hợp"
                  description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/70 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="py-3.5 pl-6 pr-4">Thành viên</th>
                      <th className="py-3.5 px-4">Vai trò</th>
                      <th className="py-3.5 px-4">Ngày tham gia</th>
                      <th className="py-3.5 pl-4 pr-6 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-xs">
                    {filteredMembers.map((m) => {
                      const isCurrentUserMember =
                        currentUser?.id === m.user_id;
                      const isMemberOwner = m.role === "OWNER";
                      const isMemberOrgManager =
                        m.role === "ORGANIZATION_MANAGER";

                      const canAssignPermissions = isOwner && !isMemberOwner;
                      const canTransferOwnership = isOwner && !isMemberOwner;
                      const canRemove =
                        !isMemberOwner &&
                        !isCurrentUserMember &&
                        (isOwner || (isOrgManager && !isMemberOrgManager));

                      const initials = (m.display_name || m.username || "U")
                        .split(" ")
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join("")
                        .toUpperCase();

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
                          className="hover:bg-muted/40 transition-colors"
                        >
                          <td className="py-3.5 pl-6 pr-4">
                            <div className="flex items-center gap-3">
                              {m.avatar_url ? (
                                <img
                                  src={m.avatar_url}
                                  alt={m.display_name || m.username}
                                  className="h-9 w-9 rounded-full object-cover shrink-0 ring-1 ring-border"
                                />
                              ) : (
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white">
                                  {initials}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-foreground truncate">
                                    {m.display_name || m.username}
                                  </span>
                                  {isCurrentUserMember && (
                                    <Badge variant="primary">Bạn</Badge>
                                  )}
                                </div>
                                <div className="text-[11px] text-subtle-foreground truncate">
                                  @{m.username}{" "}
                                  {m.email ? `• ${m.email}` : ""}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <Badge variant={ROLE_BADGE_VARIANT[m.role]}>
                              {getRoleLabel(m.role)}
                            </Badge>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-subtle-foreground">
                            {formattedJoinedDate}
                          </td>

                          <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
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
                                  disabled={transferLoading}
                                  onClick={() =>
                                    handleTransferOwnership(
                                      m.user_id,
                                      m.display_name || m.username
                                    )
                                  }
                                  aria-label="Chuyển quyền Chủ sở hữu"
                                  className="text-warning hover:bg-warning-soft"
                                />
                              )}

                              {canRemove && (
                                <IconButton
                                  icon="delete"
                                  size="sm"
                                  disabled={deletingUserId === m.user_id}
                                  onClick={() =>
                                    handleRemoveMember(
                                      m.user_id,
                                      m.display_name || m.username
                                    )
                                  }
                                  aria-label="Xóa thành viên"
                                  className="text-destructive hover:bg-destructive-soft"
                                />
                              )}

                              {!canAssignPermissions && !canRemove && (
                                <span className="text-xs text-subtle-foreground italic">
                                  {isMemberOwner ? "Chủ sở hữu" : "Xem"}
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
      {activeTab === "requests" && (
        <div className="rounded-2xl border border-border bg-card p-6 md:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Yêu cầu gia nhập: {organization.name}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Danh sách người dùng xin tham gia tổ chức này cần được phê duyệt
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
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-center justify-center py-12 text-subtle-foreground space-y-2"
            >
              <Spinner size="md" className="text-primary" />
              <span className="text-xs">Đang tải danh sách yêu cầu...</span>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {orgRequests.filter((r) => r.status === "PENDING").length > 0 ? (
                orgRequests
                  .filter((r) => r.status === "PENDING")
                  .map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border p-4 bg-muted/40"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-on-warning-soft font-bold text-xs">
                          {(req.creator_user_name || "U")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-foreground">
                            {req.creator_user_name}
                            <span className="text-xs font-normal text-subtle-foreground ml-2">
                              ({req.creator_user_email})
                            </span>
                          </div>
                          <div className="text-xs text-subtle-foreground mt-0.5">
                            Gửi yêu cầu lúc:{" "}
                            {new Date(req.created_at).toLocaleString("vi-VN")}
                          </div>
                          <div className="text-xs text-muted-foreground mt-2 italic bg-card p-2.5 rounded-lg border border-border">
                            &ldquo;{req.message || "Không có lời nhắn đi kèm."}
                            &rdquo;
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <Button
                          variant="outlined"
                          size="sm"
                          onClick={() => handleRejectOrgRequest(req.id)}
                        >
                          Từ chối
                        </Button>
                        <Button
                          variant="filled"
                          size="sm"
                          icon="check"
                          onClick={() => handleApproveOrgRequest(req.id)}
                        >
                          Phê duyệt
                        </Button>
                      </div>
                    </div>
                  ))
              ) : (
                <EmptyState
                  icon="inbox"
                  iconTone="neutral"
                  title="Không có yêu cầu gia nhập"
                  description="Không có yêu cầu gia nhập nào đang chờ duyệt cho tổ chức này."
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Invites Management */}
      {activeTab === "invites" && canManage && (
        <div className="space-y-6">
          {/* Send Invite Form Card */}
          <form
            onSubmit={handleSendInvite}
            className="rounded-2xl border border-border bg-card p-6 md:p-7 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-3 pb-3 border-b border-border">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon name="mail" size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Mời thành viên vào tổ chức
                </h2>
                <p className="text-xs text-muted-foreground">
                  Nhập tên đăng nhập (username) hoặc địa chỉ email của người dùng
                  trên hệ thống để gửi lời mời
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
                placeholder="VD: nguyen_van_a hoặc email@example.com"
                icon="mail"
              />
              <div className="sm:pt-6 flex justify-end">
                <Button
                  type="submit"
                  variant="filled"
                  icon="send"
                  loading={inviteLoading}
                  disabled={inviteLoading || !inviteIdentifier.trim()}
                >
                  {inviteLoading ? "Đang gửi..." : "Gửi lời mời"}
                </Button>
              </div>
            </div>
          </form>

          {/* Sent Invites List Card */}
          <div className="rounded-2xl border border-border bg-card p-6 md:p-7 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Danh sách lời mời đã gửi
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Theo dõi trạng thái phản hồi hoặc hủy các lời mời đang chờ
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
                    : orgInvites.filter((inv) => inv.status === filter.value)
                        .length;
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
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-center justify-center py-12 text-subtle-foreground space-y-2"
              >
                <Spinner size="md" className="text-primary" />
                <span className="text-xs">Đang tải danh sách lời mời...</span>
              </div>
            ) : invitesError ? (
              <div className="p-4 text-center max-w-md mx-auto space-y-3">
                <Alert variant="error" className="text-left">
                  {invitesError}
                </Alert>
                <Button variant="outlined" size="sm" onClick={fetchOrgInvites}>
                  Thử tải lại
                </Button>
              </div>
            ) : filteredOrgInvites.length > 0 ? (
              <div className="space-y-3">
                {filteredOrgInvites.map((invite) => {
                  const badge = INVITE_STATUS_BADGE[invite.status];
                  const receiverName =
                    invite.receiver_display_name ||
                    invite.receiver_username ||
                    `Người dùng #${invite.receiver_user_id}`;
                  const senderName =
                    invite.sender_display_name ||
                    invite.sender_username ||
                    `Người dùng #${invite.sender_user_id}`;
                  const initials = receiverName
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")
                    .toUpperCase();

                  return (
                    <div
                      key={invite.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border p-4 bg-muted/40 hover:bg-muted/70 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {invite.receiver_avatar_url ? (
                          <img
                            src={invite.receiver_avatar_url}
                            alt={receiverName}
                            className="h-10 w-10 rounded-full object-cover shrink-0 ring-1 ring-border"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white">
                            {initials || "U"}
                          </div>
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-foreground truncate">
                              {receiverName}
                            </span>
                            <Badge variant={badge.variant} icon={badge.icon}>
                              {badge.label}
                            </Badge>
                          </div>
                          <div className="text-xs text-subtle-foreground truncate">
                            @{invite.receiver_username}
                            {invite.receiver_email
                              ? ` • ${invite.receiver_email}`
                              : ""}
                          </div>
                          <div className="text-[11px] text-subtle-foreground">
                            Người gửi:{" "}
                            <strong className="text-muted-foreground">
                              {senderName}
                            </strong>{" "}
                            • Gửi lúc:{" "}
                            {new Date(invite.sent_at).toLocaleString("vi-VN", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                            {invite.responded_at && (
                              <span>
                                {" "}
                                • Cập nhật:{" "}
                                {new Date(invite.responded_at).toLocaleString(
                                  "vi-VN",
                                  {
                                    dateStyle: "short",
                                    timeStyle: "short",
                                  }
                                )}
                              </span>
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
                            onClick={() =>
                              handleCancelInvite(invite.id, receiverName)
                            }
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
                iconTone="neutral"
                title="Chưa có lời mời nào trong trạng thái này"
                description="Sử dụng biểu mẫu phía trên để gửi lời mời tham gia tổ chức tới thành viên mới."
              />
            )}
          </div>
        </div>
      )}

      {/* Owner Role Assignment Dialog */}
      <MemberRoleDialog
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
    </div>
  );
}
