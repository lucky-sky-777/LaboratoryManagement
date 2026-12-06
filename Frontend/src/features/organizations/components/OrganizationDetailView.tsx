import { useState, useEffect, useMemo, useCallback } from "react";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import { OrganizationJoinRequestApi } from "../api/OrganizationJoinRequestApi";
import { OrganizationInviteApi } from "../api/OrganizationInviteApi";
import { LaboratoryApi } from "../api/LaboratoryApi";
import { EquipmentCategoryApi } from "../api/EquipmentCategoryApi";
import { EquipmentApi } from "../api/EquipmentApi";
import { EquipmentBorrowApi } from "../api/EquipmentBorrowApi";
import { LaboratoryBookingApi } from "../api/LaboratoryBookingApi";
import { MemberRoleDialog } from "./MemberRoleDialog";
import { OrganizationLabsTab } from "./OrganizationLabsTab";
import { OrgEquipmentsTab } from "./OrgEquipmentsTab";
import { OrgOverviewTab } from "./OrgOverviewTab";
import { OrgMembersTab } from "./OrgMembersTab";
import { OrgRequestsTab } from "./OrgRequestsTab";
import { OrgInvitesTab } from "./OrgInvitesTab";
import type {
  EquipmentBorrowResponse,
  EquipmentCategoryResponse,
  EquipmentResponse,
  InviteStatus,
  LaboratoryBookingResponse,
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
  Badge,
  Button,
  ConfirmDialog,
  Icon,
  type BadgeTone,
} from "../../../components/ui";

export type OrganizationDetailTab =
  | "overview"
  | "labs"
  | "bookings"
  | "equipments"
  | "borrows"
  | "members"
  | "requests"
  | "invites";

interface OrganizationDetailViewProps {
  organization: OrganizationItemDTO;
  currentUser: UserProfile | null;
  activeTab?: OrganizationDetailTab;
  onTabChange?: (tab: OrganizationDetailTab) => void;
  onBack: () => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
  onRefreshOrg?: () => void;
  onEditOrg?: (org: OrganizationItemDTO) => void;
  onViewRequests?: (org: OrganizationItemDTO) => void;
  onLeftOrDeletedOrg?: (orgId: number) => void;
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

export function OrganizationDetailView({
  organization,
  currentUser,
  activeTab: controlledTab,
  onTabChange,
  onBack,
  onShowToast,
  onRefreshOrg,
  onEditOrg,
  onLeftOrDeletedOrg,
}: OrganizationDetailViewProps) {
  const [internalTab, setInternalTab] =
    useState<OrganizationDetailTab>("overview");
  const rawActiveTab = controlledTab ?? internalTab;
  const activeTab: OrganizationDetailTab =
    rawActiveTab === "bookings"
      ? "labs"
      : rawActiveTab === "borrows"
      ? "equipments"
      : rawActiveTab;

  const labsSubView: "list" | "bookings" =
    rawActiveTab === "bookings" ? "bookings" : "list";
  const equipmentsSubView: "list" | "borrows" =
    rawActiveTab === "borrows" ? "borrows" : "list";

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

  // Equipments & Categories state
  const [categories, setCategories] = useState<EquipmentCategoryResponse[]>([]);
  const [equipments, setEquipments] = useState<EquipmentResponse[]>([]);
  const [loadingEquipments, setLoadingEquipments] = useState(true);
  const [equipmentsError, setEquipmentsError] = useState<string | null>(null);
  const [selectedLabIdFilter, setSelectedLabIdFilter] = useState<number | null>(
    null
  );

  // Borrows state
  const [borrows, setBorrows] = useState<EquipmentBorrowResponse[]>([]);
  const [loadingBorrows, setLoadingBorrows] = useState(true);
  const [borrowsError, setBorrowsError] = useState<string | null>(null);

  // Laboratory Bookings state
  const [bookings, setBookings] = useState<LaboratoryBookingResponse[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingsError, setBookingsError] = useState<string | null>(null);

  // Search & Filter (Members)
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<OrganizationRole | "ALL">("ALL");

  // Dialog states
  const [selectedMemberForRole, setSelectedMemberForRole] =
    useState<OrganizationUserResponse | null>(null);
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);

  const [memberToRemove, setMemberToRemove] =
    useState<OrganizationUserResponse | null>(null);
  const [memberToTransfer, setMemberToTransfer] =
    useState<OrganizationUserResponse | null>(null);
  const [transferLoading, setTransferLoading] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
  const [leaveLoading, setLeaveLoading] = useState(false);

  // Join Requests state
  const [orgRequests, setOrgRequests] = useState<
    OrganizationJoinRequestEntity[]
  >([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  // Invites state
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
  const canManageAnyLabOrOrg =
    canManage || organization.user_role === "LABORATORY_MANAGER";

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
      const msg =
        err instanceof Error ? err.message : "Lỗi khi tải thành viên.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [organization.id]);

  const fetchLabs = useCallback(async () => {
    try {
      const res = await LaboratoryApi.getByOrganization(organization.id);
      if (res.success && res.data) {
        setLabs(res.data);
        setLabsError(null);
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

  const fetchEquipmentsAndCategories = useCallback(async () => {
    try {
      const [eqRes, catRes] = await Promise.all([
        EquipmentApi.getByOrganization(organization.id),
        EquipmentCategoryApi.getByOrganization(organization.id),
      ]);
      if (eqRes.success && eqRes.data) {
        setEquipments(eqRes.data);
        setEquipmentsError(null);
      } else {
        setEquipmentsError(
          eqRes.message || "Không thể tải danh sách thiết bị."
        );
      }
      if (catRes.success && catRes.data) {
        setCategories(catRes.data);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Lỗi khi tải danh sách thiết bị.";
      setEquipmentsError(msg);
    } finally {
      setLoadingEquipments(false);
    }
  }, [organization.id]);

  const fetchBorrows = useCallback(async () => {
    try {
      const res = await EquipmentBorrowApi.getByOrganization(organization.id);
      if (res.success && res.data) {
        setBorrows(res.data);
        setBorrowsError(null);
      } else {
        setBorrowsError(res.message || "Không thể tải danh sách mượn/trả.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Lỗi khi tải danh sách mượn/trả.";
      setBorrowsError(msg);
    } finally {
      setLoadingBorrows(false);
    }
  }, [organization.id]);

  const fetchBookings = useCallback(async () => {
    try {
      const res = await LaboratoryBookingApi.getByOrganization(organization.id);
      if (res.success && res.data) {
        setBookings(res.data);
        setBookingsError(null);
      } else {
        setBookingsError(res.message || "Không thể tải danh sách mượn phòng.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Lỗi khi tải danh sách mượn phòng.";
      setBookingsError(msg);
    } finally {
      setLoadingBookings(false);
    }
  }, [organization.id]);

  const fetchOrgRequests = useCallback(async () => {
    if (!canManage) return;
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

  const fetchOrgInvites = useCallback(async () => {
    if (!canManage) return;
    try {
      const res = await OrganizationInviteApi.getByOrganization(
        organization.id
      );
      if (res.success && res.data) {
        setOrgInvites(res.data);
        setInvitesError(null);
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
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      void fetchMembers();
      void fetchLabs();
      void fetchEquipmentsAndCategories();
      void fetchBorrows();
      void fetchBookings();
      if (canManage) {
        void fetchOrgRequests();
        void fetchOrgInvites();
      }
    });
    return () => {
      active = false;
    };
  }, [
    canManage,
    fetchBookings,
    fetchBorrows,
    fetchEquipmentsAndCategories,
    fetchLabs,
    fetchMembers,
    fetchOrgInvites,
    fetchOrgRequests,
  ]);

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
        onShowToast(`Đã hủy lời mời gửi tới "${receiverName}".`, "info");
        await fetchOrgInvites();
      } else {
        onShowToast(res.message || "Hủy lời mời thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Hủy lời mời thất bại.";
      onShowToast(msg, "error");
    } finally {
      setCancellingInviteId(null);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(organization.code);
      onShowToast(`Đã sao chép mã tổ chức: ${organization.code}`);
    } catch {
      onShowToast(`Mã tổ chức: ${organization.code}`, "info");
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
        onShowToast(res.message || "Phê duyệt thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Phê duyệt thất bại.";
      onShowToast(msg, "error");
    }
  };

  const handleRejectOrgRequest = async (
    requestId: number,
    reason = "Từ chối yêu cầu gia nhập"
  ) => {
    try {
      const res = await OrganizationJoinRequestApi.reject(requestId, reason);
      if (res.success) {
        onShowToast("Đã từ chối yêu cầu gia nhập.", "info");
        await fetchOrgRequests();
        onRefreshOrg?.();
      } else {
        onShowToast(res.message || "Từ chối thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Từ chối thất bại.";
      onShowToast(msg, "error");
    }
  };

  const handleConfirmRemoveMember = async () => {
    if (!memberToRemove) return;
    const name = memberToRemove.display_name || memberToRemove.username;

    setDeletingUserId(memberToRemove.user_id);
    try {
      const res = await OrganizationUserApi.removeMember(
        organization.id,
        memberToRemove.user_id
      );
      if (res.success) {
        onShowToast(`Đã xóa thành viên "${name}" khỏi tổ chức.`, "info");
        setMemberToRemove(null);
        await Promise.all([fetchMembers(), fetchLabs()]);
        onRefreshOrg?.();
      } else {
        onShowToast(res.message || "Xóa thành viên thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Xóa thành viên thất bại.";
      onShowToast(msg, "error");
    } finally {
      setDeletingUserId(null);
    }
  };

  const handleConfirmTransferOwnership = async () => {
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
      } else {
        onShowToast(res.message || "Chuyển quyền sở hữu thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Chuyển quyền sở hữu thất bại.";
      onShowToast(msg, "error");
    } finally {
      setTransferLoading(false);
    }
  };

  const handleConfirmLeaveOrg = async () => {
    setLeaveLoading(true);
    try {
      const res = await OrganizationUserApi.leaveOrganization(organization.id);
      if (res.success) {
        onShowToast(`Bạn đã rời khỏi tổ chức "${organization.name}".`, "info");
        setIsLeaveConfirmOpen(false);
        onLeftOrDeletedOrg?.(organization.id);
      } else {
        onShowToast(res.message || "Rời tổ chức thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Rời tổ chức thất bại.",
        "error"
      );
    } finally {
      setLeaveLoading(false);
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

  const tabs: Array<{
    id: OrganizationDetailTab;
    label: string;
    icon: string;
    count?: number;
    hidden?: boolean;
  }> = [
    { id: "overview", label: "Tổng quan", icon: "dashboard" },
    {
      id: "labs",
      label: "Phòng thí nghiệm",
      icon: "science",
      count: labs.length,
    },
    {
      id: "equipments",
      label: "Thiết bị",
      icon: "devices",
      count: equipments.length,
    },
    {
      id: "members",
      label: "Thành viên",
      icon: "group",
      count: members.length,
    },
    {
      id: "requests",
      label: "Yêu cầu gia nhập",
      icon: "how_to_reg",
      count: pendingRequestsCount || undefined,
      hidden: !canManage,
    },
    {
      id: "invites",
      label: "Lời mời",
      icon: "mail",
      count: pendingInvitesCount || undefined,
      hidden: !canManage,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Back Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs sm:text-sm text-[var(--color-ink-muted)] flex-wrap"
        >
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 font-medium text-[var(--color-brand)] hover:underline cursor-pointer"
          >
            <Icon name="arrow_back" size={15} />
            <span>Tất cả tổ chức</span>
          </button>
          <Icon name="chevron_right" size={14} />
          {activeTab === "overview" ? (
            <span className="font-semibold text-[var(--color-ink)] truncate max-w-[220px] sm:max-w-md">
              {organization.name}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => handleTabClick("overview")}
              className="font-medium text-[var(--color-brand)] hover:underline truncate max-w-[200px] sm:max-w-sm cursor-pointer"
            >
              {organization.name}
            </button>
          )}
          {activeTab !== "overview" && (
            <>
              <Icon name="chevron_right" size={14} />
              <span className="font-semibold text-[var(--color-ink)]">
                {tabs.find((t) => t.id === activeTab)?.label}
              </span>
            </>
          )}
        </nav>

        <Button variant="outlined" size="sm" icon="arrow_back" onClick={onBack}>
          Quay lại danh sách
        </Button>
      </div>

      {/* Organization Header Card */}
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={organization.privacy === "PUBLIC" ? "brand" : "warning"}
                icon={organization.privacy === "PUBLIC" ? "public" : "lock"}
              >
                {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
              </Badge>

              <button
                type="button"
                onClick={handleCopyCode}
                title="Bấm để sao chép mã tổ chức"
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-subtle)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] transition-colors cursor-pointer"
              >
                <span>Mã: {organization.code}</span>
                <Icon
                  name="content_copy"
                  size={12}
                  className="text-[var(--color-ink-muted)]"
                />
              </button>

              <Badge tone={getRoleTone(organization.user_role)}>
                Vai trò: {getRoleLabel(organization.user_role)}
              </Badge>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-ink)] break-words">
              {organization.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-ink-muted)]">
              <span>
                Người tạo:{" "}
                <strong className="font-semibold text-[var(--color-ink-secondary)]">
                  {organization.creator_display_name || "Chủ nhiệm"}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Ngày tạo:{" "}
                {new Date(organization.created_at).toLocaleDateString("vi-VN")}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-center shrink-0">
            {!isOwner && (
              <Button
                variant="danger-text"
                size="sm"
                icon="logout"
                onClick={() => setIsLeaveConfirmOpen(true)}
              >
                Rời tổ chức
              </Button>
            )}
            {canManage && onEditOrg && (
              <Button
                variant="outlined"
                size="sm"
                icon="settings"
                onClick={() => onEditOrg(organization)}
              >
                Cấu hình tổ chức
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Mục quản lý tổ chức"
        className="flex border-b border-[var(--color-border)] gap-1 overflow-x-auto"
      >
        {tabs
          .filter((t) => !t.hidden)
          .map((t) => {
            const isSelected = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleTabClick(t.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 ${
                  isSelected
                    ? "border-[var(--color-brand)] text-[var(--color-brand)] font-semibold"
                    : "border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                }`}
              >
                <Icon name={t.icon} size={16} />
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-none ${
                      isSelected
                        ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)]"
                        : "bg-[var(--color-surface-subtle)] text-[var(--color-ink-secondary)]"
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <OrgOverviewTab
          organization={organization}
          membersCount={members.length}
          labsCount={labs.length}
          managersCount={stats.managers}
          regularCount={stats.regular}
          onCopyCode={handleCopyCode}
        />
      )}

      {activeTab === "labs" && (
        <OrganizationLabsTab
          organizationId={organization.id}
          labs={labs}
          members={members}
          loading={loadingLabs}
          error={labsError}
          canManageOrg={canManage}
          bookings={bookings}
          loadingBookings={loadingBookings}
          bookingsError={bookingsError}
          currentUser={currentUser}
          canManageAnyBooking={canManageAnyLabOrOrg}
          subView={labsSubView}
          onSubViewChange={(next) =>
            handleTabClick(next === "bookings" ? "bookings" : "labs")
          }
          onRefresh={() => {
            setLoadingLabs(true);
            return fetchLabs();
          }}
          onRefreshBookings={async () => {
            await fetchBookings();
          }}
          onOpenEquipments={(labId) => {
            setSelectedLabIdFilter(labId);
            handleTabClick("equipments");
          }}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === "equipments" && (
        <OrgEquipmentsTab
          organizationId={organization.id}
          labs={labs}
          categories={categories}
          equipments={equipments}
          loading={loadingEquipments}
          error={equipmentsError}
          borrows={borrows}
          loadingBorrows={loadingBorrows}
          borrowsError={borrowsError}
          currentUser={currentUser}
          canManageAnyBorrow={canManageAnyLabOrOrg}
          subView={equipmentsSubView}
          onSubViewChange={(next) =>
            handleTabClick(next === "borrows" ? "borrows" : "equipments")
          }
          selectedLabIdFilter={selectedLabIdFilter}
          onLabIdFilterChange={setSelectedLabIdFilter}
          onRefresh={async () => {
            await fetchEquipmentsAndCategories();
          }}
          onRefreshBorrows={async () => {
            await Promise.all([
              fetchBorrows(),
              fetchEquipmentsAndCategories(),
            ]);
          }}
          onBorrowCreated={async () => {
            await Promise.all([
              fetchBorrows(),
              fetchEquipmentsAndCategories(),
            ]);
          }}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === "members" && (
        <OrgMembersTab
          organizationId={organization.id}
          members={members}
          filteredMembers={filteredMembers}
          stats={stats}
          loading={loading}
          error={error}
          currentUser={currentUser}
          isOwner={isOwner}
          isOrgManager={isOrgManager}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          roleFilter={roleFilter}
          onRoleFilterChange={setRoleFilter}
          transferLoading={transferLoading}
          deletingUserId={deletingUserId}
          onRetry={() => {
            setLoading(true);
            fetchMembers();
          }}
          onMemberAdded={async () => {
            await fetchMembers();
            onRefreshOrg?.();
          }}
          onOpenRoleDialog={(m) => {
            setSelectedMemberForRole(m);
            setIsRoleDialogOpen(true);
          }}
          onRequestTransferOwnership={(m) => setMemberToTransfer(m)}
          onRequestRemoveMember={(m) => setMemberToRemove(m)}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === "requests" && (
        <OrgRequestsTab
          organizationName={organization.name}
          requests={orgRequests}
          loading={loadingRequests}
          onBackToOverview={() => handleTabClick("overview")}
          onApprove={handleApproveOrgRequest}
          onReject={handleRejectOrgRequest}
        />
      )}

      {activeTab === "invites" && canManage && (
        <OrgInvitesTab
          orgInvites={orgInvites}
          filteredOrgInvites={filteredOrgInvites}
          loadingInvites={loadingInvites}
          invitesError={invitesError}
          inviteStatusFilter={inviteStatusFilter}
          onStatusFilterChange={setInviteStatusFilter}
          inviteIdentifier={inviteIdentifier}
          onInviteIdentifierChange={(val) => {
            setInviteIdentifier(val);
            if (inviteError) setInviteError(null);
          }}
          inviteLoading={inviteLoading}
          inviteError={inviteError}
          cancellingInviteId={cancellingInviteId}
          onSendInvite={handleSendInvite}
          onCancelInvite={handleCancelInvite}
          onRetry={() => {
            setLoadingInvites(true);
            fetchOrgInvites();
          }}
          onBackToOverview={() => handleTabClick("overview")}
        />
      )}

      {/* Role Assignment Dialog */}
      <MemberRoleDialog
        key={selectedMemberForRole?.user_id ?? "role-dialog-closed"}
        isOpen={isRoleDialogOpen}
        onClose={() => {
          setIsRoleDialogOpen(false);
          setSelectedMemberForRole(null);
        }}
        organization={organization}
        member={selectedMemberForRole}
        onRoleUpdated={async () => {
          await Promise.all([fetchMembers(), fetchLabs()]);
          onRefreshOrg?.();
        }}
        onShowToast={onShowToast}
      />

      {/* Confirm Remove Member */}
      <ConfirmDialog
        isOpen={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleConfirmRemoveMember}
        title="Xóa thành viên khỏi tổ chức"
        description={`Bạn có chắc chắn muốn xóa thành viên "${
          memberToRemove?.display_name || memberToRemove?.username || ""
        }" khỏi tổ chức "${organization.name}"?`}
        confirmLabel="Xóa thành viên"
        tone="danger"
        loading={
          memberToRemove !== null && deletingUserId === memberToRemove.user_id
        }
      />

      {/* Confirm Transfer Ownership */}
      <ConfirmDialog
        isOpen={Boolean(memberToTransfer)}
        onClose={() => setMemberToTransfer(null)}
        onConfirm={handleConfirmTransferOwnership}
        title="Xác nhận chuyển quyền Chủ sở hữu"
        description={`Bạn sẽ chuyển quyền Chủ sở hữu tổ chức "${
          organization.name
        }" cho "${
          memberToTransfer?.display_name || memberToTransfer?.username || ""
        }".\nSau thao tác này, vai trò của bạn sẽ trở thành Quản lý tổ chức.`}
        confirmLabel="Chuyển quyền"
        tone="warning"
        loading={transferLoading}
      />

      {/* Confirm Leave Organization */}
      <ConfirmDialog
        isOpen={isLeaveConfirmOpen}
        onClose={() => setIsLeaveConfirmOpen(false)}
        onConfirm={handleConfirmLeaveOrg}
        title="Rời khỏi tổ chức"
        description={`Bạn có chắc chắn muốn rời khỏi tổ chức "${organization.name}"?`}
        confirmLabel="Rời tổ chức"
        tone="warning"
        loading={leaveLoading}
      />
    </div>
  );
}
