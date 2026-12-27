import { invalidateWorkflow } from "../utils/workflow";
import { useState, useEffect, useCallback } from "react";
import { getSystemSettings } from "../../settings/systemSettings";
import { cn } from "@/lib/cn";
import {
  STALE_TIMES,
  buildCacheKey,
  fetchWithCache,
  invalidateQueryKeys,
  isAbortError,
  queryKeys,
} from "@/lib/queryCache";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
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
import {
  createEmptyPage,
  getRoleLabel,
  type EquipmentBorrowResponse,
  type EquipmentBorrowStatus,
  type EquipmentCategoryResponse,
  type EquipmentResponse,
  type EquipmentStatus,
  type InviteStatus,
  type JoinRequestStatus,
  type LaboratoryBookingResponse,
  type LaboratoryBookingStatus,
  type LaboratoryResponse,
  type LaboratoryStatus,
  type OrganizationInviteResponse,
  type OrganizationItemDTO,
  type OrganizationRole,
  type OrganizationSummaryResponse,
  type OrganizationUserResponse,
  type Page,
} from "../types/OrganizationType";
import type { OrganizationJoinRequestEntity } from "../../home/types/organization";
import type { UserProfile } from "../../auth/types/AuthType";
import { RouteStatusView } from "../../../routes/RouteStatusView";
import {
  Badge,
  Button,
  ConfirmDialog,
  Icon,
  TabTransition,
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

  const isOwner = organization.user_role === "OWNER";
  const isOrgManager = organization.user_role === "ORGANIZATION_MANAGER";
  const canManage = isOwner || isOrgManager;
  const canManageAnyLabOrOrg =
    canManage || organization.user_role === "LABORATORY_MANAGER";

  // Summary state
  const [summary, setSummary] = useState<OrganizationSummaryResponse | null>(
    null
  );

  // Reference dropdown options (separate from paginated table views)
  const [labOptions, setLabOptions] = useState<LaboratoryResponse[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<
    EquipmentCategoryResponse[]
  >([]);

  const initialSettings = getSystemSettings();
  const initialWorkflowScope: "ALL" | "MINE" =
    initialSettings.defaultWorkflowScope === "MINE"
      ? "MINE"
      : canManageAnyLabOrOrg
      ? "ALL"
      : "MINE";

  // Members state (paginated)
  const [membersPage, setMembersPage] = useState<
    Page<OrganizationUserResponse>
  >(() => createEmptyPage(initialSettings.defaultPageSize));
  const [membersPageIndex, setMembersPageIndex] = useState(0);
  const [membersPageSize, setMembersPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [memberSearchQuery, setMemberSearchQuery] = useState("");
  const debouncedMemberSearch = useDebouncedValue(memberSearchQuery, 300);
  const [roleFilter, setRoleFilter] = useState<OrganizationRole | "ALL">("ALL");
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [membersError, setMembersError] = useState<string | null>(null);

  // Labs state (paginated)
  const [labsPage, setLabsPage] = useState<Page<LaboratoryResponse>>(() =>
    createEmptyPage(initialSettings.defaultPageSize)
  );
  const [labsPageIndex, setLabsPageIndex] = useState(0);
  const [labsPageSize, setLabsPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [labSearchQuery, setLabSearchQuery] = useState("");
  const debouncedLabSearch = useDebouncedValue(labSearchQuery, 300);
  const [labStatusFilter, setLabStatusFilter] = useState<
    LaboratoryStatus | "ALL"
  >("ALL");
  const [loadingLabs, setLoadingLabs] = useState(false);
  const [labsError, setLabsError] = useState<string | null>(null);

  // Equipments state (paginated)
  const [equipmentsPage, setEquipmentsPage] = useState<Page<EquipmentResponse>>(
    () => createEmptyPage(initialSettings.defaultPageSize)
  );
  const [equipmentsPageIndex, setEquipmentsPageIndex] = useState(0);
  const [equipmentsPageSize, setEquipmentsPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [equipmentSearchQuery, setEquipmentSearchQuery] = useState("");
  const debouncedEquipmentSearch = useDebouncedValue(equipmentSearchQuery, 300);
  const [selectedLabIdFilter, setSelectedLabIdFilter] = useState<number | null>(
    null
  );
  const [equipmentCategoryFilter, setEquipmentCategoryFilter] =
    useState<string>("ALL");
  const [equipmentStatusFilter, setEquipmentStatusFilter] = useState<
    EquipmentStatus | "ALL"
  >("ALL");
  const [loadingEquipments, setLoadingEquipments] = useState(false);
  const [equipmentsError, setEquipmentsError] = useState<string | null>(null);

  // Borrows state (paginated)
  const [borrowsPage, setBorrowsPage] = useState<
    Page<EquipmentBorrowResponse>
  >(() => createEmptyPage(initialSettings.defaultPageSize));
  const [borrowsPageIndex, setBorrowsPageIndex] = useState(0);
  const [borrowsPageSize, setBorrowsPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [borrowScopeFilter, setBorrowScopeFilter] = useState<"ALL" | "MINE">(
    initialWorkflowScope
  );
  const [borrowStatusFilter, setBorrowStatusFilter] = useState<
    EquipmentBorrowStatus | "ALL"
  >("ALL");
  const [borrowSearchQuery, setBorrowSearchQuery] = useState("");
  const debouncedBorrowSearch = useDebouncedValue(borrowSearchQuery, 300);
  const [loadingBorrows, setLoadingBorrows] = useState(false);
  const [borrowsError, setBorrowsError] = useState<string | null>(null);

  // Bookings state (paginated)
  const [bookingsPage, setBookingsPage] = useState<
    Page<LaboratoryBookingResponse>
  >(() => createEmptyPage(initialSettings.defaultPageSize));
  const [bookingsPageIndex, setBookingsPageIndex] = useState(0);
  const [bookingsPageSize, setBookingsPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [bookingScopeFilter, setBookingScopeFilter] = useState<"ALL" | "MINE">(
    initialWorkflowScope
  );
  const [bookingStatusFilter, setBookingStatusFilter] = useState<
    LaboratoryBookingStatus | "ALL"
  >("ALL");
  const [bookingSearchQuery, setBookingSearchQuery] = useState("");
  const debouncedBookingSearch = useDebouncedValue(bookingSearchQuery, 300);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [bookingsError, setBookingsError] = useState<string | null>(null);

  // Join Requests state (paginated)
  const [requestsPage, setRequestsPage] = useState<
    Page<OrganizationJoinRequestEntity>
  >(() => createEmptyPage(initialSettings.defaultPageSize));
  const [requestsPageIndex, setRequestsPageIndex] = useState(0);
  const [requestsPageSize, setRequestsPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [requestStatusFilter, setRequestStatusFilter] = useState<
    JoinRequestStatus | "ALL"
  >("PENDING");
  const [loadingRequests, setLoadingRequests] = useState(false);

  // Invites state (paginated)
  const [invitesPage, setInvitesPage] = useState<
    Page<OrganizationInviteResponse>
  >(() => createEmptyPage(initialSettings.defaultPageSize));
  const [invitesPageIndex, setInvitesPageIndex] = useState(0);
  const [invitesPageSize, setInvitesPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [inviteStatusFilter, setInviteStatusFilter] = useState<
    InviteStatus | "ALL"
  >("ALL");
  const [loadingInvites, setLoadingInvites] = useState(false);
  const [invitesError, setInvitesError] = useState<string | null>(null);
  const [inviteIdentifier, setInviteIdentifier] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [cancellingInviteId, setCancellingInviteId] = useState<number | null>(
    null
  );
  const [inviteToCancel, setInviteToCancel] = useState<{
    id: number;
    receiverName: string;
  } | null>(null);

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

  // -------- Fetchers --------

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

  const fetchLabOptions = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      try {
        const res = await fetchWithCache(
          queryKeys.orgLabOptions(organization.id),
          (s) =>
            LaboratoryApi.getByOrganization(
              organization.id,
              { page: 0, size: 100 },
              s
            ),
          { staleTimeMs: STALE_TIMES.ORG_LABS, forceRefresh, signal }
        );
        if (!signal?.aborted && res.success && res.data) {
          setLabOptions(res.data.content);
        }
      } catch {
        // Ignore
      }
    },
    [organization.id]
  );

  const fetchCategoryOptions = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      try {
        const res = await fetchWithCache(
          queryKeys.orgCategoryOptions(organization.id),
          (s) =>
            EquipmentCategoryApi.getByOrganization(
              organization.id,
              { page: 0, size: 100 },
              s
            ),
          { staleTimeMs: STALE_TIMES.ORG_CATEGORIES, forceRefresh, signal }
        );
        if (!signal?.aborted && res.success && res.data) {
          setCategoryOptions(res.data.content);
        }
      } catch {
        // Ignore
      }
    },
    [organization.id]
  );

  const fetchMembers = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        keyword: debouncedMemberSearch.trim() || undefined,
        role: roleFilter === "ALL" ? undefined : roleFilter,
        page: membersPageIndex,
        size: membersPageSize,
      };
      setLoadingMembers(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.orgMembers(organization.id), params),
          (s) => OrganizationUserApi.getMembers(organization.id, params, s),
          { staleTimeMs: STALE_TIMES.ORG_MEMBERS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          setMembersPage(res.data);
          setMembersError(null);
          if (
            res.data.content.length === 0 &&
            membersPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setMembersPageIndex(res.data.totalPages - 1);
          }
        } else {
          setMembersError(res.message || "Không thể tải danh sách thành viên.");
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        setMembersError(
          err instanceof Error ? err.message : "Lỗi khi tải thành viên."
        );
      } finally {
        if (!signal?.aborted) setLoadingMembers(false);
      }
    },
    [
      organization.id,
      debouncedMemberSearch,
      roleFilter,
      membersPageIndex,
      membersPageSize,
    ]
  );

  const fetchLabs = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        keyword: debouncedLabSearch.trim() || undefined,
        status: labStatusFilter === "ALL" ? undefined : labStatusFilter,
        page: labsPageIndex,
        size: labsPageSize,
      };
      setLoadingLabs(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.orgLabs(organization.id), params),
          (s) => LaboratoryApi.getByOrganization(organization.id, params, s),
          { staleTimeMs: STALE_TIMES.ORG_LABS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          setLabsPage(res.data);
          setLabsError(null);
          if (
            res.data.content.length === 0 &&
            labsPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setLabsPageIndex(res.data.totalPages - 1);
          }
        } else {
          setLabsError(
            res.message || "Không thể tải danh sách phòng thí nghiệm."
          );
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        setLabsError(
          err instanceof Error
            ? err.message
            : "Lỗi khi tải danh sách phòng thí nghiệm."
        );
      } finally {
        if (!signal?.aborted) setLoadingLabs(false);
      }
    },
    [
      organization.id,
      debouncedLabSearch,
      labStatusFilter,
      labsPageIndex,
      labsPageSize,
    ]
  );

  const fetchEquipments = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        lab_id: selectedLabIdFilter ?? undefined,
        category_id:
          equipmentCategoryFilter === "ALL"
            ? undefined
            : Number(equipmentCategoryFilter),
        status:
          equipmentStatusFilter === "ALL" ? undefined : equipmentStatusFilter,
        keyword: debouncedEquipmentSearch.trim() || undefined,
        page: equipmentsPageIndex,
        size: equipmentsPageSize,
      };
      setLoadingEquipments(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.orgEquipments(organization.id), params),
          (s) => EquipmentApi.getByOrganization(organization.id, params, s),
          { staleTimeMs: STALE_TIMES.ORG_EQUIPMENTS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          setEquipmentsPage(res.data);
          setEquipmentsError(null);
          if (
            res.data.content.length === 0 &&
            equipmentsPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setEquipmentsPageIndex(res.data.totalPages - 1);
          }
        } else {
          setEquipmentsError(
            res.message || "Không thể tải danh sách thiết bị."
          );
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        setEquipmentsError(
          err instanceof Error ? err.message : "Lỗi khi tải danh sách thiết bị."
        );
      } finally {
        if (!signal?.aborted) setLoadingEquipments(false);
      }
    },
    [
      organization.id,
      selectedLabIdFilter,
      equipmentCategoryFilter,
      equipmentStatusFilter,
      debouncedEquipmentSearch,
      equipmentsPageIndex,
      equipmentsPageSize,
    ]
  );

  const fetchBorrows = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        status: borrowStatusFilter === "ALL" ? undefined : borrowStatusFilter,
        mine_only: borrowScopeFilter === "MINE" ? true : undefined,
        keyword: debouncedBorrowSearch.trim() || undefined,
        page: borrowsPageIndex,
        size: borrowsPageSize,
      };
      setLoadingBorrows(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.orgBorrows(organization.id), params),
          (s) =>
            EquipmentBorrowApi.getByOrganization(organization.id, params, s),
          { staleTimeMs: STALE_TIMES.ORG_BORROWS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          setBorrowsPage(res.data);
          setBorrowsError(null);
          if (
            res.data.content.length === 0 &&
            borrowsPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setBorrowsPageIndex(res.data.totalPages - 1);
          }
        } else {
          setBorrowsError(res.message || "Không thể tải danh sách mượn/trả.");
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        setBorrowsError(
          err instanceof Error
            ? err.message
            : "Lỗi khi tải danh sách mượn/trả."
        );
      } finally {
        if (!signal?.aborted) setLoadingBorrows(false);
      }
    },
    [
      organization.id,
      borrowStatusFilter,
      borrowScopeFilter,
      debouncedBorrowSearch,
      borrowsPageIndex,
      borrowsPageSize,
    ]
  );

  const fetchBookings = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        status: bookingStatusFilter === "ALL" ? undefined : bookingStatusFilter,
        mine_only: bookingScopeFilter === "MINE" ? true : undefined,
        keyword: debouncedBookingSearch.trim() || undefined,
        page: bookingsPageIndex,
        size: bookingsPageSize,
      };
      setLoadingBookings(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.orgBookings(organization.id), params),
          (s) =>
            LaboratoryBookingApi.getByOrganization(organization.id, params, s),
          { staleTimeMs: STALE_TIMES.ORG_BOOKINGS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          setBookingsPage(res.data);
          setBookingsError(null);
          if (
            res.data.content.length === 0 &&
            bookingsPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setBookingsPageIndex(res.data.totalPages - 1);
          }
        } else {
          setBookingsError(
            res.message || "Không thể tải danh sách mượn phòng."
          );
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        setBookingsError(
          err instanceof Error
            ? err.message
            : "Lỗi khi tải danh sách mượn phòng."
        );
      } finally {
        if (!signal?.aborted) setLoadingBookings(false);
      }
    },
    [
      organization.id,
      bookingStatusFilter,
      bookingScopeFilter,
      debouncedBookingSearch,
      bookingsPageIndex,
      bookingsPageSize,
    ]
  );

  const fetchOrgRequests = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      if (!canManage) return;
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        status: requestStatusFilter === "ALL" ? undefined : requestStatusFilter,
        page: requestsPageIndex,
        size: requestsPageSize,
      };
      setLoadingRequests(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.orgRequests(organization.id), params),
          (s) =>
            OrganizationJoinRequestApi.getByOrganization(
              organization.id,
              params,
              s
            ),
          { staleTimeMs: STALE_TIMES.ORG_REQUESTS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          const mapped: OrganizationJoinRequestEntity[] = res.data.content.map(
            (r) => ({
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
            })
          );
          setRequestsPage({
            ...res.data,
            content: mapped,
          });
          if (
            mapped.length === 0 &&
            requestsPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setRequestsPageIndex(res.data.totalPages - 1);
          }
        }
      } catch {
        // Ignore
      } finally {
        if (!signal?.aborted) setLoadingRequests(false);
      }
    },
    [
      organization.id,
      canManage,
      requestStatusFilter,
      requestsPageIndex,
      requestsPageSize,
    ]
  );

  const fetchOrgInvites = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      if (!canManage) return;
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        status: inviteStatusFilter === "ALL" ? undefined : inviteStatusFilter,
        page: invitesPageIndex,
        size: invitesPageSize,
      };
      setLoadingInvites(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.orgInvites(organization.id), params),
          (s) =>
            OrganizationInviteApi.getByOrganization(organization.id, params, s),
          { staleTimeMs: STALE_TIMES.ORG_INVITES, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          setInvitesPage(res.data);
          setInvitesError(null);
          if (
            res.data.content.length === 0 &&
            invitesPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setInvitesPageIndex(res.data.totalPages - 1);
          }
        } else {
          setInvitesError(res.message || "Không thể tải danh sách lời mời.");
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        setInvitesError(
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách lời mời."
        );
      } finally {
        if (!signal?.aborted) setLoadingInvites(false);
      }
    },
    [
      organization.id,
      canManage,
      inviteStatusFilter,
      invitesPageIndex,
      invitesPageSize,
    ]
  );

  // Reset per-org state and load summary on org change
  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      setSummary(null);
      setLabOptions([]);
      setCategoryOptions([]);
      setMembersPage(createEmptyPage(membersPageSize));
      setLabsPage(createEmptyPage(labsPageSize));
      setEquipmentsPage(createEmptyPage(equipmentsPageSize));
      setBorrowsPage(createEmptyPage(borrowsPageSize));
      setBookingsPage(createEmptyPage(bookingsPageSize));
      setRequestsPage(createEmptyPage(requestsPageSize));
      setInvitesPage(createEmptyPage(invitesPageSize));
      setMembersPageIndex(0);
      setLabsPageIndex(0);
      setEquipmentsPageIndex(0);
      setBorrowsPageIndex(0);
      setBookingsPageIndex(0);
      setRequestsPageIndex(0);
      setInvitesPageIndex(0);
      const preferredScope: "ALL" | "MINE" =
        getSystemSettings().defaultWorkflowScope === "MINE"
          ? "MINE"
          : canManageAnyLabOrOrg
          ? "ALL"
          : "MINE";
      setBorrowScopeFilter(preferredScope);
      setBookingScopeFilter(preferredScope);
      void fetchSummary({ signal: controller.signal });
    });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organization.id, canManageAnyLabOrOrg, fetchSummary]);

  // Lazy-load active tab slice
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    Promise.resolve().then(() => {
      if (signal.aborted) return;
      if (activeTab === "labs") {
        void fetchLabs({ signal });
      } else if (activeTab === "bookings") {
        void fetchBookings({ signal });
        void fetchLabOptions({ signal });
      } else if (activeTab === "equipments") {
        void fetchEquipments({ signal });
        void fetchLabOptions({ signal });
        void fetchCategoryOptions({ signal });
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
    return () => controller.abort();
  }, [
    activeTab,
    canManage,
    fetchBookings,
    fetchBorrows,
    fetchCategoryOptions,
    fetchEquipments,
    fetchLabOptions,
    fetchLabs,
    fetchMembers,
    fetchOrgInvites,
    fetchOrgRequests,
  ]);

  // -------- Actions --------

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
        setInvitesPageIndex(0);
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
      setInviteError(
        err instanceof Error ? err.message : "Gửi lời mời thất bại."
      );
    } finally {
      setInviteLoading(false);
    }
  };

  const handleConfirmCancelInvite = async () => {
    if (!inviteToCancel) return;
    const { id: inviteId, receiverName } = inviteToCancel;
    setCancellingInviteId(inviteId);
    try {
      const res = await OrganizationInviteApi.cancel(inviteId);
      if (res.success) {
        onShowToast(`Đã hủy lời mời gửi tới "${receiverName}".`, "info");
        setInviteToCancel(null);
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
      onShowToast(
        err instanceof Error ? err.message : "Hủy lời mời thất bại.",
        "error"
      );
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
          queryKeys.personalSummary(),
        ]);
        await Promise.all([
          fetchOrgRequests({ forceRefresh: true }),
          fetchSummary({ forceRefresh: true }),
        ]);
        onRefreshOrg?.();
      } else {
        onShowToast(res.message || "Phê duyệt thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Phê duyệt thất bại.",
        "error"
      );
    }
  };

  const handleRejectOrgRequest = async (
    requestId: number,
    reason: string
  ): Promise<boolean> => {
    try {
      const res = await OrganizationJoinRequestApi.reject(requestId, reason);
      if (res.success) {
        onShowToast("Đã từ chối yêu cầu gia nhập.", "info");
        invalidateQueryKeys([
          queryKeys.orgRequests(organization.id),
          queryKeys.orgSummary(organization.id),
          queryKeys.joinedOrgs(),
          queryKeys.personalSummary(),
        ]);
        await Promise.all([
          fetchOrgRequests({ forceRefresh: true }),
          fetchSummary({ forceRefresh: true }),
        ]);
        onRefreshOrg?.();
        return true;
      } else {
        onShowToast(res.message || "Từ chối thất bại.", "error");
        return false;
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Từ chối thất bại.",
        "error"
      );
      return false;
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
          queryKeys.orgLabOptions(organization.id),
          queryKeys.orgSummary(organization.id),
          queryKeys.joinedOrgs(),
          queryKeys.personalSummary(),
        ]);
        await Promise.all([
          fetchMembers({ forceRefresh: true }),
          fetchSummary({ forceRefresh: true }),
        ]);
        onRefreshOrg?.();
      } else {
        onShowToast(res.message || "Xóa thành viên thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Xóa thành viên thất bại.",
        "error"
      );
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
          queryKeys.personalSummary(),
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
      onShowToast(
        err instanceof Error ? err.message : "Chuyển quyền sở hữu thất bại.",
        "error"
      );
    } finally {
      setTransferLoading(false);
    }
  };

  // Summary counts (authoritative server totals)
  const effectiveMembersCount =
    summary?.members_count ?? organization.members_count ?? 0;
  const effectiveManagersCount = summary?.managers_count ?? 0;
  const effectiveRegularCount = summary?.regular_members_count ?? 0;
  const effectiveLabsCount = summary?.labs_count ?? 0;
  const effectiveEquipmentsCount = summary?.equipments_count ?? 0;
  const effectivePendingBookingsCount = summary?.pending_bookings_count ?? 0;
  const effectivePendingBorrowsCount = summary?.pending_borrows_count ?? 0;
  const effectivePendingRequestsCount =
    summary?.pending_requests_count ?? organization.pending_requests_count ?? 0;
  const effectivePendingInvitesCount = summary?.pending_invites_count ?? 0;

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

      {/* Compact Horizontal Nav for Tablet / Mobile (< lg) */}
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
      <TabTransition transitionKey={activeTab}>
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
          labsPage={labsPage}
          totalLabsCount={effectiveLabsCount}
          searchQuery={labSearchQuery}
          onSearchChange={(q) => {
            setLabSearchQuery(q);
            setLabsPageIndex(0);
          }}
          statusFilter={labStatusFilter}
          onStatusFilterChange={(status) => {
            setLabStatusFilter(status);
            setLabsPageIndex(0);
          }}
          onPageChange={setLabsPageIndex}
          onPageSizeChange={(size) => {
            setLabsPageSize(size);
            setLabsPageIndex(0);
          }}
          members={membersPage.content}
          loading={loadingLabs}
          error={labsError}
          canManageOrg={canManage}
          onRefresh={async () => {
            invalidateWorkflow(organization.id);
            invalidateQueryKeys([
              queryKeys.orgLabs(organization.id),
              queryKeys.orgLabOptions(organization.id),
              queryKeys.orgSummary(organization.id),
            ]);
            await Promise.all([
              fetchLabs({ forceRefresh: true }),
              fetchLabOptions({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
          }}
          onRefreshBookings={async () => {
            invalidateQueryKeys([
              queryKeys.orgBookings(organization.id),
              queryKeys.orgSummary(organization.id),
              queryKeys.myBookings(),
              queryKeys.personalSummary(),
            ]);
            await Promise.all([
              fetchBookings({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
          }}
          onOpenEquipments={(labId) => {
            setSelectedLabIdFilter(labId);
            setEquipmentCategoryFilter("ALL");
            setEquipmentsPageIndex(0);
            handleTabClick("equipments");
          }}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === "bookings" && (
        <OrgBookingsTab
          organizationId={organization.id}
          labs={labOptions}
          bookingsPage={bookingsPage}
          scopeFilter={bookingScopeFilter}
          onScopeFilterChange={(scope) => {
            setBookingScopeFilter(scope);
            setBookingsPageIndex(0);
          }}
          statusFilter={bookingStatusFilter}
          onStatusFilterChange={(status) => {
            setBookingStatusFilter(status);
            setBookingsPageIndex(0);
          }}
          searchQuery={bookingSearchQuery}
          onSearchChange={(q) => {
            setBookingSearchQuery(q);
            setBookingsPageIndex(0);
          }}
          onPageChange={setBookingsPageIndex}
          onPageSizeChange={(size) => {
            setBookingsPageSize(size);
            setBookingsPageIndex(0);
          }}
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
              queryKeys.personalSummary(),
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
          labs={labOptions}
          categories={categoryOptions}
          equipmentsPage={equipmentsPage}
          searchQuery={equipmentSearchQuery}
          onSearchChange={(q) => {
            setEquipmentSearchQuery(q);
            setEquipmentsPageIndex(0);
          }}
          categoryFilter={equipmentCategoryFilter}
          onCategoryFilterChange={(cat) => {
            setEquipmentCategoryFilter(cat);
            setEquipmentsPageIndex(0);
          }}
          statusFilter={equipmentStatusFilter}
          onStatusFilterChange={(status) => {
            setEquipmentStatusFilter(status);
            setEquipmentsPageIndex(0);
          }}
          onPageChange={setEquipmentsPageIndex}
          onPageSizeChange={(size) => {
            setEquipmentsPageSize(size);
            setEquipmentsPageIndex(0);
          }}
          loading={loadingEquipments}
          error={equipmentsError}
          currentUser={currentUser}
          selectedLabIdFilter={selectedLabIdFilter}
          onLabIdFilterChange={(labId) => {
            setSelectedLabIdFilter(labId);
            setEquipmentsPageIndex(0);
          }}
          onRefresh={async () => {
            invalidateWorkflow(organization.id);
            invalidateQueryKeys([
              queryKeys.orgEquipments(organization.id),
              queryKeys.orgCategories(organization.id),
              queryKeys.orgCategoryOptions(organization.id),
              queryKeys.orgSummary(organization.id),
            ]);
            await Promise.all([
              fetchEquipments({ forceRefresh: true }),
              fetchCategoryOptions({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
          }}
          onRefreshBorrows={async () => {
            invalidateQueryKeys([
              queryKeys.orgBorrows(organization.id),
              queryKeys.orgEquipments(organization.id),
              queryKeys.orgCategories(organization.id),
              queryKeys.orgCategoryOptions(organization.id),
              queryKeys.orgSummary(organization.id),
              queryKeys.myBorrows(),
              queryKeys.personalSummary(),
            ]);
            await Promise.all([
              fetchEquipments({ forceRefresh: true }),
              fetchCategoryOptions({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
          }}
          onBorrowCreated={async () => {
            invalidateQueryKeys([
              queryKeys.orgBorrows(organization.id),
              queryKeys.orgEquipments(organization.id),
              queryKeys.orgCategories(organization.id),
              queryKeys.orgCategoryOptions(organization.id),
              queryKeys.orgSummary(organization.id),
              queryKeys.myBorrows(),
              queryKeys.personalSummary(),
            ]);
            await Promise.all([
              fetchEquipments({ forceRefresh: true }),
              fetchCategoryOptions({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
          }}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === "borrows" && (
        <OrgBorrowsTab
          organizationId={organization.id}
          borrowsPage={borrowsPage}
          scopeFilter={borrowScopeFilter}
          onScopeFilterChange={(scope) => {
            setBorrowScopeFilter(scope);
            setBorrowsPageIndex(0);
          }}
          statusFilter={borrowStatusFilter}
          onStatusFilterChange={(status) => {
            setBorrowStatusFilter(status);
            setBorrowsPageIndex(0);
          }}
          searchQuery={borrowSearchQuery}
          onSearchChange={(q) => {
            setBorrowSearchQuery(q);
            setBorrowsPageIndex(0);
          }}
          onPageChange={setBorrowsPageIndex}
          onPageSizeChange={(size) => {
            setBorrowsPageSize(size);
            setBorrowsPageIndex(0);
          }}
          loading={loadingBorrows}
          error={borrowsError}
          currentUser={currentUser}
          canManageAny={canManageAnyLabOrOrg}
          onRefresh={async () => {
            invalidateWorkflow(organization.id);
            invalidateQueryKeys([
              queryKeys.orgBorrows(organization.id),
              queryKeys.orgEquipments(organization.id),
              queryKeys.orgSummary(organization.id),
              queryKeys.myBorrows(),
              queryKeys.personalSummary(),
            ]);
            await Promise.all([
              fetchBorrows({ forceRefresh: true }),
              fetchSummary({ forceRefresh: true }),
            ]);
          }}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === "members" && (
        <OrgMembersTab
          organizationId={organization.id}
          membersPage={membersPage}
          stats={{
            total: effectiveMembersCount,
            managers: effectiveManagersCount,
            regular: effectiveRegularCount,
          }}
          loading={loadingMembers}
          error={membersError}
          currentUser={currentUser}
          isOwner={isOwner}
          isOrgManager={isOrgManager}
          searchQuery={memberSearchQuery}
          onSearchChange={(q) => {
            setMemberSearchQuery(q);
            setMembersPageIndex(0);
          }}
          roleFilter={roleFilter}
          onRoleFilterChange={(role) => {
            setRoleFilter(role);
            setMembersPageIndex(0);
          }}
          onPageChange={setMembersPageIndex}
          onPageSizeChange={(size) => {
            setMembersPageSize(size);
            setMembersPageIndex(0);
          }}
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
              queryKeys.personalSummary(),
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

      {activeTab === "requests" &&
        (canManage ? (
          <OrgRequestsTab
            organizationName={organization.name}
            requestsPage={requestsPage}
            pendingCount={effectivePendingRequestsCount}
            statusFilter={requestStatusFilter}
            onStatusFilterChange={(status) => {
              setRequestStatusFilter(status);
              setRequestsPageIndex(0);
            }}
            onPageChange={setRequestsPageIndex}
            onPageSizeChange={(size) => {
              setRequestsPageSize(size);
              setRequestsPageIndex(0);
            }}
            loading={loadingRequests}
            onBackToOverview={() => handleTabClick("overview")}
            onApprove={handleApproveOrgRequest}
            onReject={handleRejectOrgRequest}
          />
        ) : (
          <RouteStatusView
            layout="embedded"
            kind="forbidden"
            title="Không có quyền truy cập mục yêu cầu gia nhập"
            description="Chỉ Chủ sở hữu hoặc Quản lý tổ chức mới có quyền xem và xét duyệt yêu cầu gia nhập."
            path={`/laboratories/${organization.id}/requests`}
            hint={
              <>
                <span>Vai trò hiện tại của bạn:</span>
                <Badge tone="neutral">
                  {getRoleLabel(organization.user_role)}
                </Badge>
              </>
            }
            actions={
              <>
                <Button
                  variant="outlined"
                  icon="dashboard"
                  onClick={() => handleTabClick("overview")}
                >
                  Về tổng quan tổ chức
                </Button>
                <Button variant="filled" icon="home" onClick={onBack}>
                  Tất cả tổ chức
                </Button>
              </>
            }
          />
        ))}

      {activeTab === "invites" &&
        (canManage ? (
          <OrgInvitesTab
            invitesPage={invitesPage}
            pendingCount={effectivePendingInvitesCount}
            loadingInvites={loadingInvites}
            invitesError={invitesError}
            inviteStatusFilter={inviteStatusFilter}
            onStatusFilterChange={(status) => {
              setInviteStatusFilter(status);
              setInvitesPageIndex(0);
            }}
            onPageChange={setInvitesPageIndex}
            onPageSizeChange={(size) => {
              setInvitesPageSize(size);
              setInvitesPageIndex(0);
            }}
            inviteIdentifier={inviteIdentifier}
            onInviteIdentifierChange={(val) => {
              setInviteIdentifier(val);
              if (inviteError) setInviteError(null);
            }}
            inviteLoading={inviteLoading}
            inviteError={inviteError}
            cancellingInviteId={cancellingInviteId}
            onSendInvite={handleSendInvite}
            onCancelInvite={(inviteId, receiverName) =>
              setInviteToCancel({ id: inviteId, receiverName })
            }
            onRetry={() => {
              void fetchOrgInvites({ forceRefresh: true });
            }}
            onBackToOverview={() => handleTabClick("overview")}
          />
        ) : (
          <RouteStatusView
            layout="embedded"
            kind="forbidden"
            title="Không có quyền truy cập mục lời mời"
            description="Chỉ Chủ sở hữu hoặc Quản lý tổ chức mới có quyền xem và quản lý lời mời tham gia."
            path={`/laboratories/${organization.id}/invites`}
            hint={
              <>
                <span>Vai trò hiện tại của bạn:</span>
                <Badge tone="neutral">
                  {getRoleLabel(organization.user_role)}
                </Badge>
              </>
            }
            actions={
              <>
                <Button
                  variant="outlined"
                  icon="dashboard"
                  onClick={() => handleTabClick("overview")}
                >
                  Về tổng quan tổ chức
                </Button>
                <Button variant="filled" icon="home" onClick={onBack}>
                  Tất cả tổ chức
                </Button>
              </>
            }
          />
        ))}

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
      </TabTransition>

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
            queryKeys.orgLabOptions(organization.id),
            queryKeys.orgSummary(organization.id),
            queryKeys.joinedOrgs(),
            queryKeys.personalSummary(),
          ]);
          await Promise.all([
            fetchMembers({ forceRefresh: true }),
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

      {/* Confirm Cancel Invite */}
      <ConfirmDialog
        isOpen={Boolean(inviteToCancel)}
        onClose={() => setInviteToCancel(null)}
        onConfirm={handleConfirmCancelInvite}
        title="Xác nhận hủy lời mời"
        description={`Bạn có chắc chắn muốn hủy lời mời tham gia tổ chức gửi tới "${
          inviteToCancel?.receiverName || ""
        }"?\nNgười nhận sẽ không thể chấp nhận lời mời này nữa.`}
        confirmLabel="Hủy lời mời"
        tone="danger"
        loading={
          inviteToCancel !== null && cancellingInviteId === inviteToCancel.id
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
