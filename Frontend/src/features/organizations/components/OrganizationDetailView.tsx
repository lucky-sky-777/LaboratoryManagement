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
import { Button, FilterChip, IconButton, Icon, TextField, Spinner } from "../../../components/ui";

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
  onViewRequests?: (org: OrganizationItemDTO) => void;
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
  onViewRequests: _onViewRequests,
}: OrganizationDetailViewProps) {
  // Current active tab ("overview" | "members" | "requests")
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

  // Action states
  const [transferLoading, setTransferLoading] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null);

  // Organization-specific Join Requests state
  const [orgRequests, setOrgRequests] = useState<OrganizationJoinRequestEntity[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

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

  // Load organization-specific join requests when on the requests tab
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
      const res = await OrganizationJoinRequestApi.reject(requestId, "Từ chối yêu cầu gia nhập");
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
    if (!window.confirm(`Bạn có chắc chắn muốn xóa thành viên "${name}" khỏi tổ chức?`)) {
      return;
    }

    setDeletingUserId(userId);
    try {
      const res = await OrganizationUserApi.removeMember(organization.id, userId);
      if (res.success) {
        onShowToast(`Đã xóa thành viên "${name}" khỏi tổ chức.`);
        await fetchMembers();
        onRefreshOrg?.();
      } else {
        onShowToast(res.message || "Xóa thành viên thất bại.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Xóa thành viên thất bại.";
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
        err instanceof Error ? err.message : "Chuyển quyền sở hữu thất bại.";
      onShowToast(msg);
    } finally {
      setTransferLoading(false);
    }
  };

  // Filtered members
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

  // Member stats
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

  const pendingInvitesCount = useMemo(
    () => orgInvites.filter((inv) => inv.status === "PENDING").length,
    [orgInvites]
  );

  const filteredOrgInvites = useMemo(() => {
    if (inviteStatusFilter === "ALL") return orgInvites;
    return orgInvites.filter((inv) => inv.status === inviteStatusFilter);
  }, [orgInvites, inviteStatusFilter]);

  const getInviteStatusBadge = (status: InviteStatus) => {
    switch (status) {
      case "PENDING":
        return {
          label: "Chờ phản hồi",
          icon: "info",
          className: "bg-[#FEF3C7] text-[#92400E]",
        };
      case "APPROVED":
        return {
          label: "Đã chấp nhận",
          icon: "check_circle",
          className: "bg-[#DCFCE7] text-[#166534]",
        };
      case "REJECTED":
        return {
          label: "Đã từ chối",
          icon: "close",
          className: "bg-[#FEE2E2] text-[#991B1B]",
        };
      case "CANCELLED":
        return {
          label: "Đã hủy",
          icon: "error",
          className: "bg-[#ecefe9] text-[#414942]",
        };
    }
  };

  const getRoleBadgeStyle = (role: OrganizationRole) => {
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
    <div className="space-y-6">
      {/* Breadcrumb Navigation & Top Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-[#717971] flex-wrap">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 font-medium text-[#0f6d3d] hover:underline transition"
          >
            <Icon name="arrow_back" className="text-[18px]" />
            <span>Tất cả tổ chức</span>
          </button>
          <span>/</span>
          {activeTab === "overview" ? (
            <span className="font-semibold text-[#191c19] truncate max-w-xs sm:max-w-md">
              {organization.name}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => handleTabClick("overview")}
              className="font-medium text-[#0f6d3d] hover:underline transition truncate max-w-xs sm:max-w-md"
            >
              {organization.name}
            </button>
          )}
          {activeTab === "labs" && (
            <>
              <span>/</span>
              <span className="font-semibold text-[#191c19]">Phòng thí nghiệm</span>
            </>
          )}
          {activeTab === "members" && (
            <>
              <span>/</span>
              <span className="font-semibold text-[#191c19]">Thành viên</span>
            </>
          )}
          {activeTab === "requests" && (
            <>
              <span>/</span>
              <span className="font-semibold text-[#191c19]">Yêu cầu gia nhập</span>
            </>
          )}
          {activeTab === "invites" && (
            <>
              <span>/</span>
              <span className="font-semibold text-[#191c19]">Lời mời</span>
            </>
          )}
        </div>

        <Button variant="outlined" size="sm" icon="arrow_back" onClick={onBack}>
          Quay lại danh sách
        </Button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-[#c1c9be]/40 gap-1 sm:gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => handleTabClick("overview")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "overview"
              ? "border-[#0f6d3d] text-[#0f6d3d]"
              : "border-transparent text-[#717971] hover:text-[#191c19]"
          }`}
        >
          <Icon name="dashboard" className="text-[18px]" />
          <span>Tổng quan</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabClick("labs")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "labs"
              ? "border-[#0f6d3d] text-[#0f6d3d]"
              : "border-transparent text-[#717971] hover:text-[#191c19]"
          }`}
        >
          <Icon name="science" className="text-[18px]" />
          <span>Phòng thí nghiệm ({labs.length})</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabClick("members")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "members"
              ? "border-[#0f6d3d] text-[#0f6d3d]"
              : "border-transparent text-[#717971] hover:text-[#191c19]"
          }`}
        >
          <Icon name="group" className="text-[18px]" />
          <span>Thành viên ({members.length})</span>
        </button>

        {canManage && (
          <>
            <button
              type="button"
              onClick={() => handleTabClick("requests")}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === "requests"
                  ? "border-[#0f6d3d] text-[#0f6d3d]"
                  : "border-transparent text-[#717971] hover:text-[#191c19]"
              }`}
            >
              <Icon name="how_to_reg" className="text-[18px]" />
              <span>
                Yêu cầu gia nhập
                {orgRequests.filter((r) => r.status === "PENDING").length > 0
                  ? ` (${orgRequests.filter((r) => r.status === "PENDING").length})`
                  : ""}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabClick("invites")}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === "invites"
                  ? "border-[#0f6d3d] text-[#0f6d3d]"
                  : "border-transparent text-[#717971] hover:text-[#191c19]"
              }`}
            >
              <Icon name="mail" className="text-[18px]" />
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
          <div className="rounded-3xl border border-[#c1c9be]/40 bg-white p-6 md:p-8 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                      organization.privacy === "PUBLIC"
                        ? "bg-[#d2f6dc] text-[#00210d]"
                        : "bg-[#ffdf99] text-[#261900]"
                    }`}
                  >
                    <Icon
                      name={organization.privacy === "PUBLIC" ? "public" : "lock"}
                      className="text-[14px]"
                    />
                    {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
                  </span>

                  <button
                    type="button"
                    onClick={handleCopyCode}
                    title="Bấm để sao chép mã tổ chức"
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wider bg-[#ecefe9] hover:bg-[#e0e4de] text-[#191c19] px-3 py-1 rounded-full transition"
                  >
                    <span>Mã: {organization.code}</span>
                    <Icon name="content_copy" className="text-[14px] text-[#717971]" />
                  </button>

                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getRoleBadgeStyle(
                      organization.user_role
                    )}`}
                  >
                    Vai trò: {getRoleLabel(organization.user_role)}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#191c19]">
                  {organization.name}
                </h1>

                <div className="flex items-center gap-4 text-xs text-[#717971] pt-1">
                  <span>
                    Người tạo:{" "}
                    <strong className="text-[#191c19]">
                      {organization.creator_display_name || "Chủ nhiệm"}
                    </strong>
                  </span>
                  <span>•</span>
                  <span>
                    Ngày tạo:{" "}
                    {new Date(organization.created_at).toLocaleDateString("vi-VN")}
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
            <div className="rounded-3xl border border-[#c1c9be]/40 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#717971] uppercase tracking-wider">Thành viên</span>
                <div className="h-9 w-9 rounded-2xl bg-[#d2f6dc] text-[#0f6d3d] flex items-center justify-center font-bold">
                  <Icon name="group" className="text-[18px]" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#191c19]">{members.length}</span>
                <span className="text-xs text-[#717971]">người</span>
              </div>
              <div className="mt-3 text-xs text-[#717971]">
                {stats.regular} thành viên thường
              </div>
            </div>

            <div className="rounded-3xl border border-[#c1c9be]/40 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#717971] uppercase tracking-wider">Quản trị viên</span>
                <div className="h-9 w-9 rounded-2xl bg-[#c0e9f8] text-[#001f27] flex items-center justify-center font-bold">
                  <Icon name="admin_panel_settings" className="text-[18px]" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#191c19]">{stats.managers}</span>
                <span className="text-xs text-[#717971]">chủ sở hữu / quản lý</span>
              </div>
              <div className="mt-3 text-xs text-[#717971]">
                Phụ trách quản trị & vận hành
              </div>
            </div>

            <div className="rounded-3xl border border-[#c1c9be]/40 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#717971] uppercase tracking-wider">Phạm vi</span>
                <div className={`h-9 w-9 rounded-2xl flex items-center justify-center font-bold ${organization.privacy === "PUBLIC" ? "bg-[#d2f6dc] text-[#0f6d3d]" : "bg-[#ffdf99] text-[#875200]"}`}>
                  <Icon
                    name={organization.privacy === "PUBLIC" ? "public" : "lock"}
                    className="text-[18px]"
                  />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#191c19]">
                  {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
                </span>
              </div>
              <div className="mt-3 text-xs text-[#717971]">
                {organization.privacy === "PUBLIC" ? "Mã phòng duyệt tự động" : "Cần phê duyệt từ quản trị"}
              </div>
            </div>

            <div className="rounded-3xl border border-[#c1c9be]/40 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#717971] uppercase tracking-wider">Vai trò của bạn</span>
                <div className="h-9 w-9 rounded-2xl bg-[#ffdf99] text-[#875200] flex items-center justify-center font-bold">
                  <Icon name="person" className="text-[18px]" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-base font-bold text-[#191c19] truncate">
                  {getRoleLabel(organization.user_role)}
                </span>
              </div>
              <div className="mt-3 text-xs text-[#717971]">
                Gia nhập: {new Date(organization.user_joined_at).toLocaleDateString("vi-VN")}
              </div>
            </div>
          </div>

          {/* Overview Information Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Giới thiệu & Mô tả */}
            <div className="rounded-3xl border border-[#c1c9be]/40 bg-white p-6 md:p-8 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#191c19] border-b border-[#c1c9be]/30 pb-3">
                Giới thiệu & Mô tả phòng thí nghiệm
              </h2>
              <p className="text-sm text-[#414942] leading-relaxed whitespace-pre-wrap">
                {organization.description || "Chưa có mô tả chi tiết cho phòng thí nghiệm này. Quản trị viên có thể cập nhật trong mục Cấu hình tổ chức."}
              </p>
            </div>

            {/* Thông tin chi tiết */}
            <div className="rounded-3xl border border-[#c1c9be]/40 bg-white p-6 md:p-8 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#191c19] border-b border-[#c1c9be]/30 pb-3">
                Thông tin chi tiết
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[#717971] font-medium">Tên phòng lab:</span>
                  <p className="font-semibold text-[#191c19] mt-0.5">{organization.name}</p>
                </div>
                <div>
                  <span className="text-[#717971] font-medium">Mã mời tham gia:</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono font-bold text-[#191c19] bg-[#ecefe9] px-2.5 py-0.5 rounded-full">
                      {organization.code}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="text-[#0f6d3d] hover:underline font-semibold"
                    >
                      Sao chép
                    </button>
                  </div>
                </div>
                <div>
                  <span className="text-[#717971] font-medium">Người sáng lập / Chủ nhiệm:</span>
                  <p className="font-semibold text-[#191c19] mt-0.5">
                    {organization.creator_display_name || "Chủ nhiệm phòng"}
                    {organization.creator_email && (
                      <span className="text-[#717971] font-normal ml-1">({organization.creator_email})</span>
                    )}
                  </p>
                </div>
                <div>
                  <span className="text-[#717971] font-medium">Ngày thành lập:</span>
                  <p className="font-semibold text-[#191c19] mt-0.5">
                    {new Date(organization.created_at).toLocaleDateString("vi-VN", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div>
                  <span className="text-[#717971] font-medium">Phạm vi truy cập:</span>
                  <p className="font-semibold text-[#191c19] mt-0.5">
                    {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
                  </p>
                </div>
                <div>
                  <span className="text-[#717971] font-medium">Vai trò tài khoản:</span>
                  <p className="font-semibold text-[#191c19] mt-0.5">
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
          {/* Member stats bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-[#c1c9be]/40 bg-white p-4 shadow-2xs">
              <div className="text-xs font-medium text-[#717971]">Tổng số thành viên</div>
              <div className="mt-1 text-2xl font-bold text-[#191c19]">{stats.total}</div>
            </div>
            <div className="rounded-2xl border border-[#c1c9be]/40 bg-white p-4 shadow-2xs">
              <div className="text-xs font-medium text-[#717971]">Chủ sở hữu & Quản lý</div>
              <div className="mt-1 text-2xl font-bold text-[#0f6d3d]">{stats.managers}</div>
            </div>
            <div className="rounded-2xl border border-[#c1c9be]/40 bg-white p-4 shadow-2xs">
              <div className="text-xs font-medium text-[#717971]">Thành viên thường</div>
              <div className="mt-1 text-2xl font-bold text-[#414942]">{stats.regular}</div>
            </div>
          </div>

          {/* Member Toolbar: Search, Role Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-3xl border border-[#c1c9be]/40 bg-white p-4 shadow-2xs">
            <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Search box */}
              <div className="relative flex-1 max-w-md">
                <div className="pointer-events-none absolute left-3.5 top-2.5 text-[#717971]">
                  <Icon name="search" className="text-[18px]" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên, username hoặc email..."
                  className="w-full rounded-full border border-transparent bg-[#ecefe9] pl-10 pr-4 py-2 text-xs text-[#191c19] placeholder-[#717971] hover:border-[#0f6d3d]/30 hover:ring-1 hover:ring-[#0f6d3d]/20 focus:border-[#0f6d3d] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f6d3d]/20 transition-all duration-150"
                />
              </div>

              {/* Role filter */}
              <div className="flex items-center gap-1.5 shrink-0 bg-[#ffffff] border border-[#c1c9be]/50 rounded-full px-3 py-1.5">
                <span className="text-[11px] font-semibold text-[#717971]">Vai trò:</span>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as OrganizationRole | "ALL")}
                  className="bg-transparent text-xs font-medium text-[#191c19] focus:outline-none cursor-pointer"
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
          <div className="rounded-3xl border border-[#c1c9be]/40 bg-white shadow-xs overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 text-[#717971] space-y-3">
                <Spinner size="lg" className="text-[#0f6d3d]" />
                <p className="text-xs font-medium">Đang tải danh sách thành viên...</p>
              </div>
            ) : error ? (
              <div className="p-8 text-center">
                <div className="rounded-2xl border border-[#ba1a1a]/40 bg-[#ffdad6] p-4 text-xs text-[#410002] max-w-md mx-auto">
                  {error}
                </div>
                <div className="mt-3">
                  <Button variant="text" onClick={fetchMembers}>
                    Thử tải lại
                  </Button>
                </div>
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="py-16 text-center text-[#717971] space-y-2">
                <Icon name="group_off" className="text-[40px] text-[#c1c9be]" />
                <div className="text-xs font-medium">Không tìm thấy thành viên nào phù hợp</div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#c1c9be]/30 bg-[#f2f5ef] text-[11px] font-bold uppercase tracking-wider text-[#414942]">
                      <th className="py-4 pl-6 pr-4">Thành viên</th>
                      <th className="py-4 px-4">Vai trò</th>
                      <th className="py-4 px-4">Ngày tham gia</th>
                      <th className="py-4 pl-4 pr-6 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#c1c9be]/20 text-xs">
                    {filteredMembers.map((m) => {
                      const isCurrentUserMember = currentUser?.id === m.user_id;
                      const isMemberOwner = m.role === "OWNER";
                      const isMemberOrgManager = m.role === "ORGANIZATION_MANAGER";

                      // Permissions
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
                          className="hover:bg-[#191c19]/4 transition-colors"
                        >
                          {/* Member info */}
                          <td className="py-3.5 pl-6 pr-4">
                            <div className="flex items-center gap-3">
                              {m.avatar_url ? (
                                <img
                                  src={m.avatar_url}
                                  alt={m.display_name || m.username}
                                  className="h-9 w-9 rounded-full object-cover shrink-0 ring-1 ring-[#c1c9be]/50"
                                />
                              ) : (
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#191c19] text-xs font-bold text-white shadow-2xs">
                                  {initials}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-[#191c19] truncate">
                                    {m.display_name || m.username}
                                  </span>
                                  {isCurrentUserMember && (
                                    <span className="rounded-full bg-[#d2f6dc] px-2 py-0.2 text-[10px] font-semibold text-[#00210d]">
                                      Bạn
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-[#717971] truncate">
                                  @{m.username} {m.email ? `• ${m.email}` : ""}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Role badge */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold ${getRoleBadgeStyle(
                                m.role
                              )}`}
                            >
                              {getRoleLabel(m.role)}
                            </span>
                          </td>

                          {/* Joined date */}
                          <td className="py-3.5 px-4 whitespace-nowrap text-[#717971]">
                            {formattedJoinedDate}
                          </td>

                          {/* Action buttons */}
                          <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {/* OWNER Action: Phân quyền Dialog */}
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

                              {/* OWNER Action: Chuyển quyền Chủ sở hữu */}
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
                                  className="text-[#875200] hover:bg-[#875200]/10"
                                />
                              )}

                              {/* Remove Member button */}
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
                                  className="text-[#ba1a1a] hover:bg-[#ba1a1a]/10"
                                />
                              )}

                              {!canAssignPermissions && !canRemove && (
                                <span className="text-xs text-[#717971] italic">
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

      {/* Tab Content: Join Requests (Yêu cầu gia nhập) */}
      {activeTab === "requests" && (
        <div className="rounded-3xl border border-[#c1c9be]/40 bg-white p-6 md:p-8 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-[#c1c9be]/30">
            <div>
              <h2 className="text-lg font-bold text-[#191c19]">
                Yêu cầu gia nhập phòng lab: {organization.name}
              </h2>
              <p className="text-xs text-[#717971] mt-0.5">
                Danh sách người dùng xin tham gia phòng lab này cần được phê duyệt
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
            <div className="flex flex-col items-center justify-center py-12 text-[#717971] space-y-2">
              <Spinner size="md" className="text-[#0f6d3d]" />
              <span className="text-xs">Đang tải danh sách yêu cầu...</span>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {orgRequests.filter((r) => r.status === "PENDING").length > 0 ? (
                orgRequests
                  .filter((r) => r.status === "PENDING")
                  .map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#c1c9be]/40 p-4.5 bg-[#f8faf8]"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ffdf99] text-[#261900] font-bold text-xs">
                          {(req.creator_user_name || "U").slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-[#191c19]">
                            {req.creator_user_name}
                            <span className="text-xs font-normal text-[#717971] ml-2">
                              ({req.creator_user_email})
                            </span>
                          </div>
                          <div className="text-xs text-[#717971] mt-0.5">
                            Gửi yêu cầu lúc: {new Date(req.created_at).toLocaleString("vi-VN")}
                          </div>
                          <div className="text-xs text-[#414942] mt-1.5 italic bg-white p-2.5 rounded-xl border border-[#c1c9be]/30">
                            &ldquo;{req.message || "Không có lời nhắn đi kèm."}&rdquo;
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
                <div className="py-12 text-center text-[#717971] text-sm">
                  Không có yêu cầu gia nhập nào đang chờ duyệt cho tổ chức này.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Invites Management (Mời thành viên) */}
      {activeTab === "invites" && canManage && (
        <div className="space-y-6">
          {/* Send Invite Form Card */}
          <form
            onSubmit={handleSendInvite}
            className="rounded-3xl border border-[#c1c9be]/40 bg-white p-6 md:p-8 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-3 pb-3 border-b border-[#c1c9be]/30">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#d2f6dc] text-[#0f6d3d]">
                <Icon name="mail" size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#191c19]">
                  Mời thành viên vào tổ chức
                </h2>
                <p className="text-xs text-[#717971]">
                  Nhập tên đăng nhập (username) hoặc địa chỉ email của người dùng trên hệ thống để gửi lời mời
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
          <div className="rounded-3xl border border-[#c1c9be]/40 bg-white p-6 md:p-8 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#c1c9be]/30">
              <div>
                <h2 className="text-lg font-bold text-[#191c19]">
                  Danh sách lời mời đã gửi
                </h2>
                <p className="text-xs text-[#717971] mt-0.5">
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

            {/* Filter Chips */}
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
              <div className="flex flex-col items-center justify-center py-12 text-[#717971] space-y-2">
                <Spinner size="md" className="text-[#0f6d3d]" />
                <span className="text-xs">Đang tải danh sách lời mời...</span>
              </div>
            ) : invitesError ? (
              <div className="p-6 text-center space-y-3">
                <div className="rounded-2xl border border-[#ba1a1a]/40 bg-[#FEE2E2] p-4 text-xs text-[#991B1B] max-w-md mx-auto">
                  {invitesError}
                </div>
                <Button variant="text" onClick={fetchOrgInvites}>
                  Thử tải lại
                </Button>
              </div>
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
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#c1c9be]/40 p-4 bg-[#f8faf8] hover:bg-[#f2f5ef] transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {invite.receiver_avatar_url ? (
                          <img
                            src={invite.receiver_avatar_url}
                            alt={receiverName}
                            className="h-10 w-10 rounded-full object-cover shrink-0 ring-1 ring-[#c1c9be]/50"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#191c19] text-xs font-bold text-white">
                            {initials || "U"}
                          </div>
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#191c19] truncate">
                              {receiverName}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                            >
                              <Icon name={badge.icon} size={13} />
                              <span>{badge.label}</span>
                            </span>
                          </div>
                          <div className="text-xs text-[#717971] truncate">
                            @{invite.receiver_username}
                            {invite.receiver_email
                              ? ` • ${invite.receiver_email}`
                              : ""}
                          </div>
                          <div className="text-[11px] text-[#717971]">
                            Người gửi: <strong className="text-[#414942]">{senderName}</strong> • Gửi lúc:{" "}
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
              <div className="flex flex-col items-center justify-center py-12 text-center text-[#717971]">
                <Icon name="inbox" size={40} className="text-[#c1c9be]" />
                <p className="mt-2 text-sm font-medium text-[#414942]">
                  Chưa có lời mời nào trong trạng thái này.
                </p>
                <p className="mt-1 text-xs text-[#717971]">
                  Sử dụng biểu mẫu phía trên để gửi lời mời tham gia tổ chức tới thành viên mới.
                </p>
              </div>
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
