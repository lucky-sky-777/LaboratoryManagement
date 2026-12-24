import { invalidateWorkflow } from "../utils/workflow";
import { useState, useEffect, useMemo, useCallback } from "react";
import { cn } from "@/lib/cn";
import {
  STALE_TIMES,
  fetchWithCache,
  invalidateQueryKeys,
  isAbortError,
  queryKeys,
} from "@/lib/queryCache";
import { OrganizationApi } from "../api/OrganizationApi";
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
import { OrgBookingsTab } from "./OrgBookingsTab";
import { OrgEquipmentsTab } from "./OrgEquipmentsTab";
import { OrgBorrowsTab } from "./OrgBorrowsTab";
import { OrgOverviewTab } from "./OrgOverviewTab";
import { OrgMembersTab } from "./OrgMembersTab";
import { OrgRequestsTab } from "./OrgRequestsTab";
import { OrgInvitesTab } from "./OrgInvitesTab";
import { OrgSettingsTab } from "./OrgSettingsTab";
import type { OrgNavCounts } from "../../home/components/Sidebar";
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
  OrganizationSummaryResponse,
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
} from "../../../components/ui";

export type OrganizationDetailTab =
  | "overview"
  | "labs"
  | "bookings"
  | "equipments"
  | "borrows"
  | "members"
  | "requests"
  | "invites"
  | "settings";

interface OrganizationDetailViewProps {
  organization: OrganizationItemDTO;
  currentUser: UserProfile | null;
  activeTab?: OrganizationDetailTab;
  onTabChange?: (tab: OrganizationDetailTab) => void;
  onOrgCountsChange?: (counts: OrgNavCounts) => void;
  onBack: () => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
  onRefreshOrg?: () => void;
  onEditOrg?: (org: OrganizationItemDTO) => void;
  onViewRequests?: (org: OrganizationItemDTO) => void;
  onLeftOrDeletedOrg?: (orgId: number) => void;
}

export function OrganizationDetailView({
  organization,
  currentUser,
  activeTab: controlledTab,
  onTabChange,
  onOrgCountsChange,
  onBack,
  onShowToast,
  onRefreshOrg,
  onLeftOrDeletedOrg,
}: OrganizationDetailViewProps) {
  const [internalTab, setInternalTab] =
    useState<OrganizationDetailTab>("overview");
  const activeTab = controlledTab ?? internalTab;

  const handleTabClick = (tab: OrganizationDetailTab) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  // Organization Summary & Lazy-Loaded Slices state
  const [summary, setSummary] = useState<OrganizationSummaryResponse | null>(
    null
  );
  const [loadedOrgId, setLoadedOrgId] = useState<number | null>(null);
  const [loadedSlices, setLoadedSlices] = useState<{
    members?: boolean;
    labs?: boolean;
    equipments?: boolean;
    borrows?: boolean;
    bookings?: boolean;
    requests?: boolean;
    invites?: boolean;
  }>({});

  // Members state
  const [members, setMembers] = useState<OrganizationUserResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Laboratories state
  const [labs, setLabs] = useState<LaboratoryResponse[]>([]);
  const [loadingLabs, setLoadingLabs] = useState(false);
  const [labsError, setLabsError] = useState<string | null>(null);

  // Equipments & Categories state
  const [categories, setCategories] = useState<EquipmentCategoryResponse[]>([]);
  const [equipments, setEquipments] = useState<EquipmentResponse[]>([]);
  const [loadingEquipments, setLoadingEquipments] = useState(false);
  const [equipmentsError, setEquipmentsError] = useState<string | null>(null);
  const [selectedLabIdFilter, setSelectedLabIdFilter] = useState<number | null>(
    null
  );

  // Borrows state
  const [borrows, setBorrows] = useState<EquipmentBorrowResponse[]>([]);
  const [loadingBorrows, setLoadingBorrows] = useState(false);
  const [borrowsError, setBorrowsError] = useState<string | null>(null);

  // Laboratory Bookings state
  const [bookings, setBookings] = useState<LaboratoryBookingResponse[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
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

  const fetchSummary = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      try {
        const res = await fetchWithCache(
          queryKeys.orgSummary(organization.id),
          (s) => OrganizationApi.getSummary(organization.id, s),
          { staleTimeMs: STALE_TIMES.ORG_SUMMARY, forceRefresh, signal }
        );
        if (res.success && res.data && !signal?.aborted) {
          setSummary(res.data);
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
      }
    },
    [organization.id]
  );

  const fetchMembers = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      setLoading(true);
      try {
        const res = await fetchWithCache(
          queryKeys.orgMembers(organization.id),
          (s) => OrganizationUserApi.getMembers(organization.id, s),
          { staleTimeMs: STALE_TIMES.ORG_MEMBERS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          setMembers(res.data);
          setError(null);
          setLoadedSlices((prev) => ({ ...prev, members: true }));
        } else {
          setError(res.message || "Không thể tải danh sách thành viên.");
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        const msg =
          err instanceof Error ? err.message : "Lỗi khi tải thành viên.";
        setError(msg);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [organization.id]
  );

  const fetchLabs = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      setLoadingLabs(true);
      try {
        const res = await fetchWithCache(
          queryKeys.orgLabs(organization.id),
          (s) => LaboratoryApi.getByOrganization(organization.id, undefined, s),
          { staleTimeMs: STALE_TIMES.ORG_LABS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          setLabs(res.data);
          setLabsError(null);
          setLoadedSlices((prev) => ({ ...prev, labs: true }));
        } else {
          setLabsError(
            res.message || "Không thể tải danh sách phòng thí nghiệm."
          );
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Lỗi khi tải danh sách phòng thí nghiệm.";
        setLabsError(msg);
      } finally {
        if (!signal?.aborted) setLoadingLabs(false);
      }
    },
    [organization.id]
  );

  const fetchEquipmentsAndCategories = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      setLoadingEquipments(true);
      try {
        const [eqRes, catRes] = await Promise.all([
          fetchWithCache(
            queryKeys.orgEquipments(organization.id),
            (s) => EquipmentApi.getByOrganization(organization.id, undefined, s),
            { staleTimeMs: STALE_TIMES.ORG_EQUIPMENTS, forceRefresh, signal }
          ),
          fetchWithCache(
            queryKeys.orgCategories(organization.id),
            (s) => EquipmentCategoryApi.getByOrganization(organization.id, s),
            { staleTimeMs: STALE_TIMES.ORG_CATEGORIES, forceRefresh, signal }
          ),
        ]);
        if (signal?.aborted) return;
        if (eqRes.success && eqRes.data) {
          setEquipments(eqRes.data);
          setEquipmentsError(null);
          setLoadedSlices((prev) => ({ ...prev, equipments: true }));
        } else {
          setEquipmentsError(
            eqRes.message || "Không thể tải danh sách thiết bị."
          );
        }
        if (catRes.success && catRes.data) {
          setCategories(catRes.data);
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        const msg =
          err instanceof Error ? err.message : "Lỗi khi tải danh sách thiết bị.";
        setEquipmentsError(msg);
      } finally {
        if (!signal?.aborted) setLoadingEquipments(false);
      }
    },
    [organization.id]
  );

  const fetchBorrows = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      setLoadingBorrows(true);
      try {
        const res = await fetchWithCache(
          queryKeys.orgBorrows(organization.id),
          (s) =>
            EquipmentBorrowApi.getByOrganization(organization.id, undefined, s),
          { staleTimeMs: STALE_TIMES.ORG_BORROWS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          setBorrows(res.data);
          setBorrowsError(null);
          setLoadedSlices((prev) => ({ ...prev, borrows: true }));
        } else {
          setBorrowsError(res.message || "Không thể tải danh sách mượn/trả.");
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Lỗi khi tải danh sách mượn/trả.";
        setBorrowsError(msg);
      } finally {
        if (!signal?.aborted) setLoadingBorrows(false);
      }
    },
    [organization.id]
  );

  const fetchBookings = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      setLoadingBookings(true);
      try {
        const res = await fetchWithCache(
          queryKeys.orgBookings(organization.id),
          (s) =>
            LaboratoryBookingApi.getByOrganization(organization.id, undefined, s),
          { staleTimeMs: STALE_TIMES.ORG_BOOKINGS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          setBookings(res.data);
          setBookingsError(null);
          setLoadedSlices((prev) => ({ ...prev, bookings: true }));
        } else {
          setBookingsError(res.message || "Không thể tải danh sách mượn phòng.");
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Lỗi khi tải danh sách mượn phòng.";
        setBookingsError(msg);
      } finally {
        if (!signal?.aborted) setLoadingBookings(false);
      }
    },
    [organization.id]
  );

  const fetchOrgRequests = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      if (!canManage) return;
      const { forceRefresh = false, signal } = options ?? {};
      setLoadingRequests(true);
      try {
        const res = await fetchWithCache(
          queryKeys.orgRequests(organization.id),
          (s) =>
            OrganizationJoinRequestApi.getByOrganization(
              organization.id,
              undefined,
              s
            ),
          { staleTimeMs: STALE_TIMES.ORG_REQUESTS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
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
          setLoadedSlices((prev) => ({ ...prev, requests: true }));
        }
      } catch {
        // Ignore
      } finally {
        if (!signal?.aborted) setLoadingRequests(false);
      }
    },
    [organization.id, canManage]
  );

  const fetchOrgInvites = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      if (!canManage) return;
      const { forceRefresh = false, signal } = options ?? {};
      setLoadingInvites(true);
      try {
        const res = await fetchWithCache(
          queryKeys.orgInvites(organization.id),
          (s) =>
            OrganizationInviteApi.getByOrganization(
              organization.id,
              undefined,
              s
            ),
          { staleTimeMs: STALE_TIMES.ORG_INVITES, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          setOrgInvites(res.data);
          setInvitesError(null);
          setLoadedSlices((prev) => ({ ...prev, invites: true }));
        } else {
          setInvitesError(res.message || "Không thể tải danh sách lời mời.");
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách lời mời.";
        setInvitesError(msg);
      } finally {
        if (!signal?.aborted) setLoadingInvites(false);
      }
    },
    [organization.id, canManage]
  );

  // Reset per-org loaded state and fetch lightweight organization summary on org switch
  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      setLoadedOrgId(organization.id);
      setLoadedSlices({});
      setSummary(null);
      setMembers([]);
      setLabs([]);
      setEquipments([]);
      setCategories([]);
      setBorrows([]);
      setBookings([]);
      setOrgRequests([]);
      setOrgInvites([]);
      void fetchSummary({ signal: controller.signal });
    });
    return () => {
      controller.abort();
    };
  }, [organization.id, fetchSummary]);

  // Lazy-load only the data required for the active tab (with AbortController)
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    Promise.resolve().then(() => {
      if (signal.aborted) return;
      if (activeTab === "labs") {
        void fetchLabs({ signal });
        void fetchMembers({ signal });
      } else if (activeTab === "bookings") {
        void fetchBookings({ signal });
        void fetchLabs({ signal });
      } else if (activeTab === "equipments") {
        void fetchEquipmentsAndCategories({ signal });
        void fetchLabs({ signal });
      } else if (activeTab === "borrows") {
        void fetchBorrows({ signal });
      } else if (activeTab === "members") {
        void fetchMembers({ signal });
      } else if (activeTab === "requests" && canManage) {
        void fetchOrgRequests({ signal });
      } else if (activeTab === "invites" && canManage) {
        void fetchOrgInvites({ signal });
      }
    });
    return () => {
      controller.abort();
    };
  }, [
    organization.id,
    activeTab,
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
        invalidateQueryKeys([
          queryKeys.orgInvites(organization.id),
          queryKeys.orgSummary(organization.id),
        ]);
        await Promise.all([
          fetchOrgInvites({ forceRefresh: true }),
          fetchSummary({ forceRefresh: true }),
        ]);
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
        invalidateQueryKeys([
          queryKeys.orgInvites(organization.id),
          queryKeys.orgSummary(organization.id),
        ]);
        await Promise.all([
          fetchOrgInvites({ forceRefresh: true }),
          fetchSummary({ forceRefresh: true }),
        ]);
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
        invalidateQueryKeys([
          queryKeys.orgRequests(organization.id),
          queryKeys.orgMembers(organization.id),
          queryKeys.orgSummary(organization.id),
          queryKeys.joinedOrgs(),
        ]);
        await Promise.all([
          fetchOrgRequests({ forceRefresh: true }),
          fetchMembers({ forceRefresh: true }),
          fetchSummary({ forceRefresh: true }),
        ]);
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
        invalidateQueryKeys([
          queryKeys.orgRequests(organization.id),
          queryKeys.orgSummary(organization.id),
          queryKeys.joinedOrgs(),
        ]);
        await Promise.all([
          fetchOrgRequests({ forceRefresh: true }),
          fetchSummary({ forceRefresh: true }),
        ]);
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
        invalidateWorkflow(organization.id);
        setMemberToRemove(null);
        invalidateQueryKeys([
          queryKeys.orgMembers(organization.id),
          queryKeys.orgLabs(organization.id),
          queryKeys.orgSummary(organization.id),
          queryKeys.joinedOrgs(),
        ]);
        await Promise.all([
          fetchMembers({ forceRefresh: true }),
          fetchLabs({ forceRefresh: true }),
          fetchSummary({ forceRefresh: true }),
        ]);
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
        invalidateQueryKeys([
          queryKeys.orgMembers(organization.id),
          queryKeys.orgSummary(organization.id),
          queryKeys.joinedOrgs(),
        ]);
        await Promise.all([
          fetchMembers({ forceRefresh: true }),
          fetchSummary({ forceRefresh: true }),
        ]);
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

  const pendingBookingsCount = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.status === "PENDING" ||
          b.status === "APPROVED" ||
          b.status === "IN_USE"
      ).length,
    [bookings]
  );

  const pendingBorrowsCount = useMemo(
    () =>
      borrows.filter(
        (b) =>
          b.status === "PENDING" ||
          b.status === "APPROVED" ||
          b.status === "HANDED_OVER" ||
          b.status === "OVERDUE"
      ).length,
    [borrows]
  );

  const isSameOrgLoaded = loadedOrgId === organization.id;
  const effectiveMembersCount =
    isSameOrgLoaded && loadedSlices.members
      ? members.length
      : summary?.members_count ?? organization.members_count ?? 0;
  const effectiveManagersCount =
    isSameOrgLoaded && loadedSlices.members
      ? stats.managers
      : summary?.managers_count ?? 0;
  const effectiveRegularCount =
    isSameOrgLoaded && loadedSlices.members
      ? stats.regular
      : summary?.regular_members_count ?? 0;
  const effectiveLabsCount =
    isSameOrgLoaded && loadedSlices.labs
      ? labs.length
      : summary?.labs_count ?? 0;
  const effectiveEquipmentsCount =
    isSameOrgLoaded && loadedSlices.equipments
      ? equipments.length
      : summary?.equipments_count ?? 0;
  const effectivePendingBookingsCount =
    isSameOrgLoaded && loadedSlices.bookings
      ? pendingBookingsCount
      : summary?.pending_bookings_count ?? 0;
  const effectivePendingBorrowsCount =
    isSameOrgLoaded && loadedSlices.borrows
      ? pendingBorrowsCount
      : summary?.pending_borrows_count ?? 0;
  const effectivePendingRequestsCount =
    isSameOrgLoaded && loadedSlices.requests
      ? pendingRequestsCount
      : summary?.pending_requests_count ??
        organization.pending_requests_count ??
        0;
  const effectivePendingInvitesCount =
    isSameOrgLoaded && loadedSlices.invites
      ? pendingInvitesCount
      : summary?.pending_invites_count ?? 0;

  useEffect(() => {
    onOrgCountsChange?.({
      labs: effectiveLabsCount,
      equipments: effectiveEquipmentsCount,
      members: effectiveMembersCount,
      pendingRequests: effectivePendingRequestsCount,
      pendingInvites: effectivePendingInvitesCount,
      pendingBookings: effectivePendingBookingsCount,
      pendingBorrows: effectivePendingBorrowsCount,
    });
  }, [
    onOrgCountsChange,
    effectiveLabsCount,
    effectiveEquipmentsCount,
    effectiveMembersCount,
    effectivePendingRequestsCount,
    effectivePendingInvitesCount,
    effectivePendingBookingsCount,
    effectivePendingBorrowsCount,
  ]);

  const filteredOrgInvites = useMemo(() => {
    if (inviteStatusFilter === "ALL") return orgInvites;
    return orgInvites.filter((inv) => inv.status === inviteStatusFilter);
  }, [orgInvites, inviteStatusFilter]);

  const mobileTabs: Array<{
    id: OrganizationDetailTab;
    label: string;
    icon: string;
    count?: number;
    hidden?: boolean;
  }> = [
    { id: "overview", label: "Tổng quan", icon: "dashboard" },
    {
      id: "labs",
      label: "Phòng lab",
      icon: "science",
      count: effectiveLabsCount,
    },
    {
      id: "bookings",
      label: "Đặt phòng",
      icon: "calendar_today",
      count: effectivePendingBookingsCount || undefined,
    },
    {
      id: "equipments",
      label: "Thiết bị",
      icon: "devices",
      count: effectiveEquipmentsCount,
    },
    {
      id: "borrows",
      label: "Mượn TB",
      icon: "swap_horiz",
      count: effectivePendingBorrowsCount || undefined,
    },
    {
      id: "members",
      label: "Thành viên",
      icon: "group",
      count: effectiveMembersCount,
    },
    {
      id: "requests",
      label: "Yêu cầu",
      icon: "how_to_reg",
      count: effectivePendingRequestsCount || undefined,
      hidden: !canManage,
    },
    {
      id: "invites",
      label: "Lời mời",
      icon: "mail",
      count: effectivePendingInvitesCount || undefined,
      hidden: !canManage,
    },
    { id: "settings", label: "Cài đặt", icon: "settings" },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Organization Context Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-ui-large-title text-ink">
              {organization.name}
            </h1>
            <button
              type="button"
              onClick={handleCopyCode}
              title="Sao chép mã tham gia tổ chức"
              className="inline-flex cursor-pointer items-center gap-1 rounded-ui-control border border-hairline-strong bg-surface px-2 py-0.5 font-mono text-ui-caption font-medium text-ink-2 transition-colors hover:bg-ink/[0.04] hover:text-ink"
            >
              <span>{organization.code}</span>
              <Icon name="content_copy" size={12} className="text-ink-3" />
            </button>
            <Badge
              tone={organization.privacy === "PUBLIC" ? "info" : "neutral"}
            >
              {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
            </Badge>
            <Badge tone="brand">{getRoleLabel(organization.user_role)}</Badge>
          </div>
          {organization.description && (
            <p className="line-clamp-1 text-ui-callout text-ink-2">
              {organization.description}
            </p>
          )}
        </div>

        <Button
          variant="outlined"
          size="sm"
          icon="arrow_back"
          onClick={onBack}
          className="shrink-0 self-start sm:self-center"
        >
          Tất cả tổ chức
        </Button>
      </div>

      {/* Compact Horizontal Nav for Tablet / Mobile (< lg), hidden on desktop where Contextual Sidebar handles navigation */}
      <div
        role="tablist"
        aria-label="Mục quản lý tổ chức"
        className="flex gap-1 overflow-x-auto border-b border-hairline pb-1 lg:hidden"
      >
        {mobileTabs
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
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-ui-control px-2.5 py-1.5 text-ui-callout font-medium transition-colors duration-fast",
                  isSelected
                    ? "bg-accent/[0.1] text-accent-strong font-semibold"
                    : "text-ink-2 hover:bg-ink/[0.05] hover:text-ink"
                )}
              >
                <Icon name={t.icon} size={15} />
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span className="rounded bg-ink/[0.06] px-1 py-0.5 text-ui-caption tabular-nums leading-none">
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
      </div>

      {/* Section Content */}
      {activeTab === "overview" && (
        <OrgOverviewTab
          organization={organization}
          membersCount={effectiveMembersCount}
          labsCount={effectiveLabsCount}
          equipmentsCount={effectiveEquipmentsCount}
          pendingTotalCount={
            effectivePendingBookingsCount +
            effectivePendingBorrowsCount +
            effectivePendingRequestsCount
          }
          managersCount={effectiveManagersCount}
          regularCount={effectiveRegularCount}
          onCopyCode={handleCopyCode}
          onNavigateTab={handleTabClick}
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
          onRefresh={async () => {
            invalidateWorkflow(organization.id);
            invalidateQueryKeys([
              queryKeys.orgLabs(organization.id),
              queryKeys.orgSummary(organization.id),
            ]);
            await Promise.all([
              fetchLabs({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
          }}
          onRefreshBookings={async () => {
            invalidateQueryKeys([
              queryKeys.orgBookings(organization.id),
              queryKeys.orgSummary(organization.id),
              queryKeys.myBookings(),
            ]);
            await Promise.all([
              fetchBookings({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
          }}
          onOpenEquipments={(labId) => {
            setSelectedLabIdFilter(labId);
            handleTabClick("equipments");
          }}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === "bookings" && (
        <OrgBookingsTab
          organizationId={organization.id}
          labs={labs}
          bookings={bookings}
          loading={loadingBookings}
          error={bookingsError}
          currentUser={currentUser}
          canManageAny={canManageAnyLabOrOrg}
          onRefresh={async () => {
            invalidateWorkflow(organization.id);
            invalidateQueryKeys([
              queryKeys.orgBookings(organization.id),
              queryKeys.orgSummary(organization.id),
              queryKeys.myBookings(),
            ]);
            await Promise.all([
              fetchBookings({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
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
          currentUser={currentUser}
          selectedLabIdFilter={selectedLabIdFilter}
          onLabIdFilterChange={setSelectedLabIdFilter}
          onRefresh={async () => {
            invalidateWorkflow(organization.id);
            invalidateQueryKeys([
              queryKeys.orgEquipments(organization.id),
              queryKeys.orgCategories(organization.id),
              queryKeys.orgSummary(organization.id),
            ]);
            await Promise.all([
              fetchEquipmentsAndCategories({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
          }}
          onRefreshBorrows={async () => {
            invalidateQueryKeys([
              queryKeys.orgBorrows(organization.id),
              queryKeys.orgEquipments(organization.id),
              queryKeys.orgCategories(organization.id),
              queryKeys.orgSummary(organization.id),
              queryKeys.myBorrows(),
            ]);
            await Promise.all([
              fetchBorrows({ forceRefresh: true }),
              fetchEquipmentsAndCategories({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
          }}
          onBorrowCreated={async () => {
            invalidateQueryKeys([
              queryKeys.orgBorrows(organization.id),
              queryKeys.orgEquipments(organization.id),
              queryKeys.orgCategories(organization.id),
              queryKeys.orgSummary(organization.id),
              queryKeys.myBorrows(),
            ]);
            await Promise.all([
              fetchBorrows({ forceRefresh: true }),
              fetchEquipmentsAndCategories({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
          }}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === "borrows" && (
        <OrgBorrowsTab
          organizationId={organization.id}
          borrows={borrows}
          loading={loadingBorrows}
          error={borrowsError}
          currentUser={currentUser}
          canManageAny={canManageAnyLabOrOrg}
          onRefresh={async () => {
            invalidateWorkflow(organization.id);
            invalidateQueryKeys([
              queryKeys.orgBorrows(organization.id),
              queryKeys.orgEquipments(organization.id),
              queryKeys.orgCategories(organization.id),
              queryKeys.orgSummary(organization.id),
              queryKeys.myBorrows(),
            ]);
            await Promise.all([
              fetchBorrows({ forceRefresh: true }),
              fetchEquipmentsAndCategories({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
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
            void fetchMembers({ forceRefresh: true });
          }}
          onMemberAdded={async () => {
            invalidateQueryKeys([
              queryKeys.orgMembers(organization.id),
              queryKeys.orgSummary(organization.id),
              queryKeys.joinedOrgs(),
            ]);
            await Promise.all([
              fetchMembers({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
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
            void fetchOrgInvites({ forceRefresh: true });
          }}
          onBackToOverview={() => handleTabClick("overview")}
        />
      )}

      {activeTab === "settings" && (
        <OrgSettingsTab
          key={organization.id}
          organization={organization}
          canManage={canManage}
          isOwner={isOwner}
          onCopyCode={handleCopyCode}
          onOrgUpdated={onRefreshOrg}
          onLeftOrDeletedOrg={onLeftOrDeletedOrg}
          onShowToast={onShowToast}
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
          invalidateQueryKeys([
            queryKeys.orgMembers(organization.id),
            queryKeys.orgLabs(organization.id),
            queryKeys.orgSummary(organization.id),
            queryKeys.joinedOrgs(),
          ]);
          await Promise.all([
            fetchMembers({ forceRefresh: true }),
            fetchLabs({ forceRefresh: true }),
            fetchSummary({ forceRefresh: true }),
          ]);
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
        }" khỏi tổ chức "${organization.name}"? Các phiếu chưa nhận của thành viên sẽ bị hủy. Cần trả phòng và thiết bị đang sử dụng trước.`}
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
    </div>
  );
}
