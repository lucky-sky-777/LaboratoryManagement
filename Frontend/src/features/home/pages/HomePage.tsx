import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useNavigate, useParams, useLocation } from "react-router";
import { SearchField, SegmentedControl, UICard, UICardHeader } from "@/components/lg";
import { cn } from "@/lib/cn";
import {
  STALE_TIMES,
  buildCacheKey,
  fetchWithCache,
  invalidateQueryCache,
  invalidateQueryKeys,
  isAbortError,
  queryKeys,
} from "@/lib/queryCache";
import { useTheme } from "../../../hooks/useTheme";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { HttpError } from "../../../services/http/HttpError";
import { RouteStatusView } from "../../../routes/RouteStatusView";
import { useAuth } from "../../auth/context/AuthContext";
import { Header, type BreadcrumbSegment } from "../components/Header";
import { Sidebar, type OrgNavCounts } from "../components/Sidebar";
import { CommandPalette } from "../components/CommandPalette";
import { OrganizationCard } from "../components/OrganizationCard";
import { CreateOrgModal } from "../components/CreateOrgModal";
import { JoinOrgModal } from "../components/JoinOrgModal";
import { JoinRequestsModal } from "../components/JoinRequestsModal";
import { EditOrgModal } from "../../organizations/components/EditOrgModal";
import { RejectReasonModal } from "../../organizations/components/RejectReasonModal";
import { EquipmentQrScannerModal } from "../../organizations/components/EquipmentQrScannerModal";
import { ProfileView } from "../../auth/components/ProfileView";
import {
  OrganizationDetailView,
  type OrganizationDetailTab,
} from "../../organizations/components/OrganizationDetailView";
import { OrganizationApi } from "../../organizations/api/OrganizationApi";
import { OrganizationUserApi } from "../../organizations/api/OrganizationUserApi";
import { OrganizationJoinRequestApi } from "../../organizations/api/OrganizationJoinRequestApi";
import { OrganizationInviteApi } from "../../organizations/api/OrganizationInviteApi";
import { EquipmentBorrowApi } from "../../organizations/api/EquipmentBorrowApi";
import { LaboratoryBookingApi } from "../../organizations/api/LaboratoryBookingApi";
import { MyInvitesView } from "../../organizations/components/MyInvitesView";
import { MyBorrowsView } from "../../organizations/components/MyBorrowsView";
import { MyBookingsView } from "../../organizations/components/MyBookingsView";
import { SystemSettingsView } from "../../settings/components/SystemSettingsView";
import {
  SETTINGS_REMOTE_APPLIED_EVENT,
  getSystemSettings,
  loadPinnedOrgIds,
  savePinnedOrgIds,
  subscribePinnedOrgIds,
  useSystemSettings,
} from "../../settings/systemSettings";
import { formatDateTimeSetting } from "../../../utils/dateFormat";
import {
  createEmptyPage,
  getBookingStatusMeta,
  getBorrowStatusMeta,
  type EquipmentBorrowResponse,
  type EquipmentBorrowStatus,
  type InviteStatus,
  type JoinRequestResponse,
  type LaboratoryBookingResponse,
  type LaboratoryBookingStatus,
  type OrganizationInviteResponse,
  type OrganizationItemDTO,
  type OrganizationPrivacy,
  type OrganizationRole,
  type OrganizationUserResponse,
  type Page,
  type PersonalWorkspaceSummaryResponse,
} from "../../organizations/types/OrganizationType";
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Icon,
  PageHeader,
  Pagination,
  Select,
  Spinner,
  Toast,
  type ToastType,
} from "../../../components/ui";
import type { OrganizationJoinRequestEntity } from "../types/organization";

type FilterTab = "all" | "managed" | "joined";
type RequestsSubTab = "pending" | "sent";
type SortOption = "name" | "members" | "joined_at";

const THEME_COLORS: Array<NonNullable<OrganizationItemDTO["theme_color"]>> = [
  "indigo",
  "emerald",
  "blue",
  "purple",
  "amber",
  "teal",
];

function getThemeForOrg(
  orgId: number
): NonNullable<OrganizationItemDTO["theme_color"]> {
  return THEME_COLORS[Math.abs(orgId) % THEME_COLORS.length];
}

const VALID_ORG_TABS = new Set<OrganizationDetailTab>([
  "overview",
  "labs",
  "bookings",
  "equipments",
  "borrows",
  "members",
  "requests",
  "invites",
  "settings",
]);

const ORG_TAB_LABELS: Record<OrganizationDetailTab, string> = {
  overview: "Tổng quan",
  labs: "Phòng thí nghiệm",
  bookings: "Phiếu đặt phòng",
  equipments: "Thiết bị",
  borrows: "Phiếu mượn thiết bị",
  members: "Thành viên",
  requests: "Yêu cầu gia nhập",
  invites: "Lời mời",
  settings: "Cài đặt",
};

const ACTIVE_BORROW_STATUSES: EquipmentBorrowStatus[] = [
  "PENDING",
  "APPROVED",
  "HANDED_OVER",
  "OVERDUE",
];

const ACTIVE_BOOKING_STATUSES: LaboratoryBookingStatus[] = [
  "PENDING",
  "APPROVED",
  "IN_USE",
];

const EMPTY_SUMMARY: PersonalWorkspaceSummaryResponse = {
  joined_orgs_count: 0,
  managed_orgs_count: 0,
  member_orgs_count: 0,
  pending_join_requests_count: 0,
  pending_invites_count: 0,
  active_borrows_count: 0,
  overdue_borrows_count: 0,
  total_borrows_count: 0,
  active_bookings_count: 0,
  total_bookings_count: 0,
};

function mapJoinedMembershipToOrgItem(
  m: OrganizationUserResponse
): OrganizationItemDTO {
  return {
    id: m.organization_id,
    name: m.organization_name || `Tổ chức #${m.organization_id}`,
    description: m.organization_description || "",
    code: m.organization_code || "LAB",
    privacy: m.organization_privacy || "PRIVATE",
    creator_user_id: m.organization_creator_id || 0,
    created_at: m.organization_created_at || m.joined_at,
    user_role: m.role,
    user_joined_at: m.joined_at,
    creator_display_name:
      m.organization_creator_display_name || "Chủ nhiệm phòng",
    creator_email: "",
    creator_avatar_url: m.organization_creator_avatar_url || "",
    members_count: m.member_count ?? 1,
    pending_requests_count: m.pending_join_request_count ?? 0,
    theme_color: getThemeForOrg(m.organization_id),
    is_pinned: false,
  };
}

function mapJoinRequestEntity(
  r: JoinRequestResponse
): OrganizationJoinRequestEntity {
  return {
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
  };
}

export function HomePage() {
  const { user, signout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { id, tab } = useParams<{ id?: string; tab?: string }>();

  const isValidOrgId = useMemo(() => {
    if (id === undefined) return true;
    return /^\d+$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0;
  }, [id]);
  const selectedOrgId = useMemo(() => {
    if (!id || !isValidOrgId) return null;
    return Number(id);
  }, [id, isValidOrgId]);
  const isInvalidOrgRoute = Boolean(id && !isValidOrgId);
  const isInvalidOrgTab = Boolean(
    id &&
      isValidOrgId &&
      tab !== undefined &&
      !VALID_ORG_TABS.has(tab as OrganizationDetailTab)
  );
  const activeView:
    | "all"
    | "requests"
    | "invites"
    | "borrows"
    | "bookings"
    | "settings"
    | "profile" = useMemo(() => {
    if (location.pathname.startsWith("/requests")) return "requests";
    if (location.pathname.startsWith("/invites")) return "invites";
    if (location.pathname.startsWith("/borrows")) return "borrows";
    if (location.pathname.startsWith("/bookings")) return "bookings";
    if (location.pathname.startsWith("/settings")) return "settings";
    if (location.pathname.startsWith("/profile")) return "profile";
    return "all";
  }, [location.pathname]);

  const activeTab: OrganizationDetailTab = useMemo(() => {
    if (tab === "labs") return "labs";
    if (tab === "bookings") return "bookings";
    if (tab === "equipments") return "equipments";
    if (tab === "borrows") return "borrows";
    if (tab === "members") return "members";
    if (tab === "requests") return "requests";
    if (tab === "invites") return "invites";
    if (tab === "settings") return "settings";
    return "overview";
  }, [tab]);

  // Personal summary counts (exact server totals)
  const [personalSummary, setPersonalSummary] =
    useState<PersonalWorkspaceSummaryResponse>(EMPTY_SUMMARY);
  const [sidebarOrgs, setSidebarOrgs] = useState<OrganizationItemDTO[]>([]);
  const [directOrgLookup, setDirectOrgLookup] = useState<{
    orgId: number;
    org: OrganizationItemDTO | null;
    status: "found" | "forbidden" | "not_found" | "error";
    message?: string;
    orgName?: string;
  } | null>(null);
  const [directOrgRetry, setDirectOrgRetry] = useState(0);
  const [orgCounts, setOrgCounts] = useState<OrgNavCounts>({});
  const [pinnedOrgIds, setPinnedOrgIds] = useState<Set<number>>(
    loadPinnedOrgIds
  );
  const { settings: uiSettings } = useSystemSettings();
  const initialSettings = getSystemSettings();

  // Main org directory (server paginated)
  const [orgsPage, setOrgsPage] = useState<Page<OrganizationItemDTO>>(() =>
    createEmptyPage(initialSettings.defaultPageSize)
  );
  const [orgsPageIndex, setOrgsPageIndex] = useState(0);
  const [orgsPageSize, setOrgsPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [loadingOrgs, setLoadingOrgs] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 300);
  const [filterTab, setFilterTab] = useState<FilterTab>(
    initialSettings.defaultOrgFilter
  );
  const [privacyFilter, setPrivacyFilter] = useState<
    OrganizationPrivacy | "ALL"
  >("ALL");
  const [sortBy, setSortBy] = useState<SortOption>(
    initialSettings.defaultOrgSort
  );

  // Right-rail active previews (4 items each)
  const [previewBookings, setPreviewBookings] = useState<
    LaboratoryBookingResponse[]
  >([]);
  const [previewBorrows, setPreviewBorrows] = useState<
    EquipmentBorrowResponse[]
  >([]);

  // /requests view (server paginated - both lists)
  const [requestsSubTab, setRequestsSubTab] =
    useState<RequestsSubTab>("pending");
  const [managedRequestsPage, setManagedRequestsPage] = useState<
    Page<JoinRequestResponse>
  >(() => createEmptyPage(initialSettings.defaultPageSize));
  const [managedReqPageIndex, setManagedReqPageIndex] = useState(0);
  const [managedReqPageSize, setManagedReqPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [loadingManagedRequests, setLoadingManagedRequests] = useState(false);
  const [rejectRequestTarget, setRejectRequestTarget] =
    useState<JoinRequestResponse | null>(null);
  const [rejectingJoinReqId, setRejectingJoinReqId] = useState<number | null>(
    null
  );

  const [myRequestsPage, setMyRequestsPage] = useState<
    Page<JoinRequestResponse>
  >(() => createEmptyPage(initialSettings.defaultPageSize));
  const [myReqPageIndex, setMyReqPageIndex] = useState(0);
  const [myReqPageSize, setMyReqPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [loadingMyRequests, setLoadingMyRequests] = useState(false);
  const [cancellingJoinReqId, setCancellingJoinReqId] = useState<number | null>(
    null
  );
  const [confirmCancelJoinReq, setConfirmCancelJoinReq] =
    useState<JoinRequestResponse | null>(null);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // /invites view (server paginated)
  const [myInvitesPage, setMyInvitesPage] = useState<
    Page<OrganizationInviteResponse>
  >(() => createEmptyPage(initialSettings.defaultPageSize));
  const [myInvitesPageIndex, setMyInvitesPageIndex] = useState(0);
  const [myInvitesPageSize, setMyInvitesPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [myInvitesStatusFilter, setMyInvitesStatusFilter] = useState<
    InviteStatus | "ALL"
  >("PENDING");
  const [loadingMyInvites, setLoadingMyInvites] = useState(false);

  // /borrows view (server paginated)
  const [myBorrowsPage, setMyBorrowsPage] = useState<
    Page<EquipmentBorrowResponse>
  >(() => createEmptyPage(initialSettings.defaultPageSize));
  const [myBorrowsPageIndex, setMyBorrowsPageIndex] = useState(0);
  const [myBorrowsPageSize, setMyBorrowsPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [myBorrowsStatusFilter, setMyBorrowsStatusFilter] = useState<
    EquipmentBorrowStatus | "ALL"
  >("ALL");
  const [myBorrowsSearch, setMyBorrowsSearch] = useState("");
  const debouncedMyBorrowsSearch = useDebouncedValue(myBorrowsSearch, 300);
  const [loadingMyBorrows, setLoadingMyBorrows] = useState(false);

  // /bookings view (server paginated)
  const [myBookingsPage, setMyBookingsPage] = useState<
    Page<LaboratoryBookingResponse>
  >(() => createEmptyPage(initialSettings.defaultPageSize));
  const [myBookingsPageIndex, setMyBookingsPageIndex] = useState(0);
  const [myBookingsPageSize, setMyBookingsPageSize] = useState<number>(
    initialSettings.defaultPageSize
  );
  const [myBookingsStatusFilter, setMyBookingsStatusFilter] = useState<
    LaboratoryBookingStatus | "ALL"
  >("ALL");
  const [myBookingsSearch, setMyBookingsSearch] = useState("");
  const debouncedMyBookingsSearch = useDebouncedValue(myBookingsSearch, 300);
  const [loadingMyBookings, setLoadingMyBookings] = useState(false);

  // UI Settings & Layout
  const [orgLayout, setOrgLayout] = useState<"list" | "grid">(() =>
    initialSettings.compactCards ? "grid" : "list"
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState(() =>
    typeof window !== "undefined"
      ? window.innerWidth >= 1024 && initialSettings.sidebarDefaultOpen
      : true
  );

  // Global Command Palette & QR Scanner & Modals
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [currentOrgForRequests, setCurrentOrgForRequests] =
    useState<OrganizationItemDTO | null>(null);
  const [isJoinRequestsModalOpen, setIsJoinRequestsModalOpen] = useState(false);
  const [currentOrgForEdit, setCurrentOrgForEdit] =
    useState<OrganizationItemDTO | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [toast, setToast] = useState<{
    message: string;
    type: ToastType;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string, type: ToastType = "success") => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      setToast({ message, type });
      const durationSec = getSystemSettings().toastDurationSec;
      if (durationSec > 0) {
        toastTimerRef.current = window.setTimeout(() => {
          toastTimerRef.current = null;
          setToast(null);
        }, durationSec * 1000);
      }
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return subscribePinnedOrgIds(() => {
      setPinnedOrgIds(loadPinnedOrgIds());
    });
  }, []);

  useEffect(() => {
    const onRemoteApplied = () => {
      const next = getSystemSettings();
      setOrgLayout(next.compactCards ? "grid" : "list");
      setOrgsPageSize(next.defaultPageSize);
      setSortBy(next.defaultOrgSort);
      setFilterTab(next.defaultOrgFilter);
    };
    window.addEventListener(SETTINGS_REMOTE_APPLIED_EVENT, onRemoteApplied);
    return () => {
      window.removeEventListener(
        SETTINGS_REMOTE_APPLIED_EVENT,
        onRemoteApplied
      );
    };
  }, []);

  useEffect(() => {
    if (!uiSettings.enableCommandPaletteShortcut) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [uiSettings.enableCommandPaletteShortcut]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signout();
      navigate("/signin", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  // -------- Fetchers --------

  const fetchPersonalSummary = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      try {
        const res = await fetchWithCache(
          queryKeys.personalSummary(),
          (s) => OrganizationUserApi.getPersonalWorkspaceSummary(s),
          { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh, signal }
        );
        if (!signal?.aborted && res.success && res.data) {
          setPersonalSummary(res.data);
        }
      } catch {
        // Ignore
      }
    },
    []
  );

  const fetchSidebarOrgs = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      try {
        const params = { page: 0, size: 50, sort_by: "name" as const };
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.joinedOrgs(), params),
          (s) => OrganizationUserApi.getJoinedOrganizations(params, s),
          { staleTimeMs: STALE_TIMES.JOINED_ORGS, forceRefresh, signal }
        );
        if (!signal?.aborted && res.success && res.data) {
          setSidebarOrgs(res.data.content.map(mapJoinedMembershipToOrgItem));
        }
      } catch {
        // Ignore
      }
    },
    []
  );

  const fetchOrganizationsDirectory = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        keyword: debouncedSearchQuery.trim() || undefined,
        role_group: filterTab === "all" ? undefined : filterTab,
        privacy: privacyFilter === "ALL" ? undefined : privacyFilter,
        sort_by: sortBy,
        page: orgsPageIndex,
        size: orgsPageSize,
      };
      setLoadingOrgs(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.joinedOrgs(), params),
          (s) => OrganizationUserApi.getJoinedOrganizations(params, s),
          { staleTimeMs: STALE_TIMES.JOINED_ORGS, forceRefresh, signal }
        );
        if (signal?.aborted) return;
        if (res.success && res.data) {
          const mapped = res.data.content.map(mapJoinedMembershipToOrgItem);
          setOrgsPage({ ...res.data, content: mapped });
          if (
            mapped.length === 0 &&
            orgsPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setOrgsPageIndex(res.data.totalPages - 1);
          }
        }
      } catch (err: unknown) {
        if (isAbortError(err) || signal?.aborted) return;
        showToast(
          err instanceof Error
            ? err.message
            : "Không thể tải dữ liệu tổ chức.",
          "error"
        );
      } finally {
        if (!signal?.aborted) setLoadingOrgs(false);
      }
    },
    [
      debouncedSearchQuery,
      filterTab,
      privacyFilter,
      sortBy,
      orgsPageIndex,
      orgsPageSize,
      showToast,
    ]
  );

  const fetchDashboardPreviews = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const bookingParams = {
        statuses: ACTIVE_BOOKING_STATUSES,
        page: 0,
        size: 4,
      };
      const borrowParams = {
        statuses: ACTIVE_BORROW_STATUSES,
        page: 0,
        size: 4,
      };
      const [bookingsRes, borrowsRes] = await Promise.all([
        fetchWithCache(
          buildCacheKey(queryKeys.myBookings(), bookingParams),
          (s) => LaboratoryBookingApi.getMyBookingsAcrossOrgs(bookingParams, s),
          { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh, signal }
        ).catch(() => null),
        fetchWithCache(
          buildCacheKey(queryKeys.myBorrows(), borrowParams),
          (s) => EquipmentBorrowApi.getMyBorrowsAcrossOrgs(borrowParams, s),
          { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh, signal }
        ).catch(() => null),
      ]);
      if (signal?.aborted) return;
      if (bookingsRes?.success && bookingsRes.data) {
        setPreviewBookings(bookingsRes.data.content);
      }
      if (borrowsRes?.success && borrowsRes.data) {
        setPreviewBorrows(borrowsRes.data.content);
      }
    },
    []
  );

  const fetchManagedRequests = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        status: "PENDING" as const,
        page: managedReqPageIndex,
        size: managedReqPageSize,
      };
      setLoadingManagedRequests(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.managedJoinRequests(), params),
          (s) => OrganizationJoinRequestApi.getManagedJoinRequests(params, s),
          { staleTimeMs: STALE_TIMES.ORG_REQUESTS, forceRefresh, signal }
        );
        if (!signal?.aborted && res.success && res.data) {
          setManagedRequestsPage(res.data);
          if (
            res.data.content.length === 0 &&
            managedReqPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setManagedReqPageIndex(res.data.totalPages - 1);
          }
        }
      } catch {
        // Ignore
      } finally {
        if (!signal?.aborted) setLoadingManagedRequests(false);
      }
    },
    [managedReqPageIndex, managedReqPageSize]
  );

  const fetchMyRequests = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        page: myReqPageIndex,
        size: myReqPageSize,
      };
      setLoadingMyRequests(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.myJoinRequests(), params),
          (s) => OrganizationJoinRequestApi.getMyJoinRequests(params, s),
          { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh, signal }
        );
        if (!signal?.aborted && res.success && res.data) {
          setMyRequestsPage(res.data);
          if (
            res.data.content.length === 0 &&
            myReqPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setMyReqPageIndex(res.data.totalPages - 1);
          }
        }
      } catch {
        // Ignore
      } finally {
        if (!signal?.aborted) setLoadingMyRequests(false);
      }
    },
    [myReqPageIndex, myReqPageSize]
  );

  const fetchMyInvites = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        status:
          myInvitesStatusFilter === "ALL" ? undefined : myInvitesStatusFilter,
        page: myInvitesPageIndex,
        size: myInvitesPageSize,
      };
      setLoadingMyInvites(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.myInvites(), params),
          (s) => OrganizationInviteApi.getMyInvites(params, s),
          { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh, signal }
        );
        if (!signal?.aborted && res.success && res.data) {
          setMyInvitesPage(res.data);
          if (
            res.data.content.length === 0 &&
            myInvitesPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setMyInvitesPageIndex(res.data.totalPages - 1);
          }
        }
      } catch {
        // Ignore
      } finally {
        if (!signal?.aborted) setLoadingMyInvites(false);
      }
    },
    [myInvitesStatusFilter, myInvitesPageIndex, myInvitesPageSize]
  );

  const fetchMyBorrows = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        status:
          myBorrowsStatusFilter === "ALL" ? undefined : myBorrowsStatusFilter,
        keyword: debouncedMyBorrowsSearch.trim() || undefined,
        page: myBorrowsPageIndex,
        size: myBorrowsPageSize,
      };
      setLoadingMyBorrows(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.myBorrows(), params),
          (s) => EquipmentBorrowApi.getMyBorrowsAcrossOrgs(params, s),
          { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh, signal }
        );
        if (!signal?.aborted && res.success && res.data) {
          setMyBorrowsPage(res.data);
          if (
            res.data.content.length === 0 &&
            myBorrowsPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setMyBorrowsPageIndex(res.data.totalPages - 1);
          }
        }
      } catch {
        // Ignore
      } finally {
        if (!signal?.aborted) setLoadingMyBorrows(false);
      }
    },
    [
      myBorrowsStatusFilter,
      debouncedMyBorrowsSearch,
      myBorrowsPageIndex,
      myBorrowsPageSize,
    ]
  );

  const fetchMyBookings = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};
      const params = {
        status:
          myBookingsStatusFilter === "ALL" ? undefined : myBookingsStatusFilter,
        keyword: debouncedMyBookingsSearch.trim() || undefined,
        page: myBookingsPageIndex,
        size: myBookingsPageSize,
      };
      setLoadingMyBookings(true);
      try {
        const res = await fetchWithCache(
          buildCacheKey(queryKeys.myBookings(), params),
          (s) => LaboratoryBookingApi.getMyBookingsAcrossOrgs(params, s),
          { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh, signal }
        );
        if (!signal?.aborted && res.success && res.data) {
          setMyBookingsPage(res.data);
          if (
            res.data.content.length === 0 &&
            myBookingsPageIndex > 0 &&
            res.data.totalPages > 0
          ) {
            setMyBookingsPageIndex(res.data.totalPages - 1);
          }
        }
      } catch {
        // Ignore
      } finally {
        if (!signal?.aborted) setLoadingMyBookings(false);
      }
    },
    [
      myBookingsStatusFilter,
      debouncedMyBookingsSearch,
      myBookingsPageIndex,
      myBookingsPageSize,
    ]
  );

  const refreshOrganizations = useCallback(async () => {
    invalidateQueryKeys([queryKeys.joinedOrgs(), queryKeys.personalSummary()]);
    await Promise.all([
      fetchSidebarOrgs({ forceRefresh: true }),
      fetchOrganizationsDirectory({ forceRefresh: true }),
      fetchPersonalSummary({ forceRefresh: true }),
    ]);
  }, [fetchSidebarOrgs, fetchOrganizationsDirectory, fetchPersonalSummary]);

  const loadData = useCallback(async () => {
    invalidateQueryKeys([
      queryKeys.joinedOrgs(),
      queryKeys.personalSummary(),
      queryKeys.myInvites(),
      queryKeys.myBorrows(),
      queryKeys.myBookings(),
    ]);
    await Promise.all([
      fetchSidebarOrgs({ forceRefresh: true }),
      fetchOrganizationsDirectory({ forceRefresh: true }),
      fetchPersonalSummary({ forceRefresh: true }),
      fetchDashboardPreviews({ forceRefresh: true }),
    ]);
  }, [
    fetchSidebarOrgs,
    fetchOrganizationsDirectory,
    fetchPersonalSummary,
    fetchDashboardPreviews,
  ]);

  // Initial lightweight load: personal summary + sidebar org list
  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      void fetchPersonalSummary({ signal: controller.signal });
      void fetchSidebarOrgs({ signal: controller.signal });
    });
    return () => controller.abort();
  }, [fetchPersonalSummary, fetchSidebarOrgs]);

  // Load main org directory when on "/"
  useEffect(() => {
    if (selectedOrgId !== null || activeView !== "all") return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      void fetchOrganizationsDirectory({ signal: controller.signal });
    });
    return () => controller.abort();
  }, [selectedOrgId, activeView, fetchOrganizationsDirectory]);

  // Load dashboard active previews when on "/"
  useEffect(() => {
    if (selectedOrgId !== null || activeView !== "all") return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      void fetchDashboardPreviews({ signal: controller.signal });
    });
    const timer =
      uiSettings.dataRefreshIntervalSec > 0
        ? window.setInterval(() => {
            if (
              uiSettings.pausePollingWhenHidden &&
              document.visibilityState === "hidden"
            ) {
              return;
            }
            void fetchDashboardPreviews({
              forceRefresh: true,
              signal: controller.signal,
            });
            void fetchPersonalSummary({
              forceRefresh: true,
              signal: controller.signal,
            });
          }, uiSettings.dataRefreshIntervalSec * 1000)
        : null;
    return () => {
      controller.abort();
      if (timer !== null) clearInterval(timer);
    };
  }, [
    selectedOrgId,
    activeView,
    fetchDashboardPreviews,
    fetchPersonalSummary,
    uiSettings.dataRefreshIntervalSec,
    uiSettings.pausePollingWhenHidden,
  ]);

  // Load /requests lists when entering /requests
  useEffect(() => {
    if (activeView !== "requests") return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      void fetchManagedRequests({ signal: controller.signal });
      void fetchMyRequests({ signal: controller.signal });
    });
    return () => controller.abort();
  }, [activeView, fetchManagedRequests, fetchMyRequests]);

  // Load /invites list when entering /invites
  useEffect(() => {
    if (activeView !== "invites") return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      void fetchMyInvites({ signal: controller.signal });
    });
    return () => controller.abort();
  }, [activeView, fetchMyInvites]);

  // Load /borrows list when entering /borrows
  useEffect(() => {
    if (activeView !== "borrows") return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      void fetchMyBorrows({ signal: controller.signal });
    });
    const timer =
      uiSettings.dataRefreshIntervalSec > 0
        ? window.setInterval(() => {
            if (
              uiSettings.pausePollingWhenHidden &&
              document.visibilityState === "hidden"
            ) {
              return;
            }
            void fetchMyBorrows({
              forceRefresh: true,
              signal: controller.signal,
            });
          }, uiSettings.dataRefreshIntervalSec * 1000)
        : null;
    return () => {
      controller.abort();
      if (timer !== null) clearInterval(timer);
    };
  }, [
    activeView,
    fetchMyBorrows,
    uiSettings.dataRefreshIntervalSec,
    uiSettings.pausePollingWhenHidden,
  ]);

  // Load /bookings list when entering /bookings
  useEffect(() => {
    if (activeView !== "bookings") return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      void fetchMyBookings({ signal: controller.signal });
    });
    const timer =
      uiSettings.dataRefreshIntervalSec > 0
        ? window.setInterval(() => {
            if (
              uiSettings.pausePollingWhenHidden &&
              document.visibilityState === "hidden"
            ) {
              return;
            }
            void fetchMyBookings({
              forceRefresh: true,
              signal: controller.signal,
            });
          }, uiSettings.dataRefreshIntervalSec * 1000)
        : null;
    return () => {
      controller.abort();
      if (timer !== null) clearInterval(timer);
    };
  }, [
    activeView,
    fetchMyBookings,
    uiSettings.dataRefreshIntervalSec,
    uiSettings.pausePollingWhenHidden,
  ]);

  // Direct org lookup by URL without fetching full member list
  useEffect(() => {
    if (!selectedOrgId) {
      return;
    }
    const found =
      orgsPage.content.find((o) => o.id === selectedOrgId) ||
      sidebarOrgs.find((o) => o.id === selectedOrgId);
    if (found) {
      return;
    }

    const controller = new AbortController();
    Promise.all([
      fetchWithCache(
        queryKeys.orgDetail(selectedOrgId),
        (s) => OrganizationApi.getById(selectedOrgId, s),
        { staleTimeMs: STALE_TIMES.ORG_DETAIL, signal: controller.signal }
      ),
      fetchWithCache(
        queryKeys.orgSummary(selectedOrgId),
        (s) => OrganizationApi.getSummary(selectedOrgId, s),
        { staleTimeMs: STALE_TIMES.ORG_SUMMARY, signal: controller.signal }
      )
        .then((data) => ({ ok: true as const, data }))
        .catch((err: unknown) => ({ ok: false as const, err })),
    ])
      .then(([res, sumOutcome]) => {
        if (controller.signal.aborted) return;
        if (!res.success || !res.data) {
          setDirectOrgLookup({
            orgId: selectedOrgId,
            org: null,
            status: "not_found",
            message: res.message,
          });
          return;
        }

        const orgData = res.data;
        if (!sumOutcome.ok) {
          if (isAbortError(sumOutcome.err)) return;
          if (
            sumOutcome.err instanceof HttpError &&
            sumOutcome.err.status === 403
          ) {
            setDirectOrgLookup({
              orgId: selectedOrgId,
              org: null,
              status: "forbidden",
              orgName: orgData.name,
              message:
                "Bạn chưa là thành viên của tổ chức này nên không thể truy cập không gian làm việc bên trong.",
            });
            return;
          }
        }

        const summaryData =
          sumOutcome.ok && sumOutcome.data.success
            ? sumOutcome.data.data
            : null;
        setDirectOrgLookup({
          orgId: selectedOrgId,
          status: "found",
          org: {
            id: orgData.id,
            name: orgData.name,
            description: orgData.description || "",
            code: orgData.code,
            privacy: orgData.privacy || "PRIVATE",
            creator_user_id: orgData.creator_id || 0,
            created_at: orgData.created_at,
            user_role: (summaryData?.my_role as OrganizationRole) || "MEMBER",
            user_joined_at:
              summaryData?.my_joined_at || new Date().toISOString(),
            creator_display_name:
              orgData.creator?.display_name ||
              orgData.creator?.username ||
              "Chủ nhiệm phòng",
            creator_email: orgData.creator?.email || "",
            creator_avatar_url: orgData.creator?.avatar_url || "",
            members_count: summaryData?.members_count ?? 1,
            pending_requests_count: summaryData?.pending_requests_count ?? 0,
            theme_color: getThemeForOrg(orgData.id),
            is_pinned: false,
          },
        });
      })
      .catch((err: unknown) => {
        if (isAbortError(err) || controller.signal.aborted) return;
        if (err instanceof HttpError && err.status === 403) {
          setDirectOrgLookup({
            orgId: selectedOrgId,
            org: null,
            status: "forbidden",
            message:
              "Đây là tổ chức riêng tư và tài khoản của bạn chưa được cấp quyền truy cập.",
          });
          return;
        }
        if (err instanceof HttpError && err.status === 404) {
          setDirectOrgLookup({
            orgId: selectedOrgId,
            org: null,
            status: "not_found",
          });
          return;
        }
        setDirectOrgLookup({
          orgId: selectedOrgId,
          org: null,
          status: "error",
          message:
            err instanceof Error
              ? err.message
              : "Không thể tải thông tin tổ chức.",
        });
      });

    return () => controller.abort();
  }, [selectedOrgId, orgsPage.content, sidebarOrgs, directOrgRetry]);

  const currentLookup =
    selectedOrgId !== null && directOrgLookup?.orgId === selectedOrgId
      ? directOrgLookup
      : null;

  const isInLoadedOrgs =
    selectedOrgId !== null &&
    Boolean(
      orgsPage.content.find((o) => o.id === selectedOrgId) ||
        sidebarOrgs.find((o) => o.id === selectedOrgId)
    );

  const isDirectOrgLoading =
    selectedOrgId !== null && !isInLoadedOrgs && currentLookup === null;

  const accessedOrg = useMemo(() => {
    if (!selectedOrgId) return null;
    return (
      orgsPage.content.find((o) => o.id === selectedOrgId) ||
      sidebarOrgs.find((o) => o.id === selectedOrgId) ||
      (currentLookup?.status === "found" ? currentLookup.org : null)
    );
  }, [orgsPage.content, sidebarOrgs, selectedOrgId, currentLookup]);

  const displayedOrganizations = useMemo(() => {
    return [...orgsPage.content]
      .map((o) => ({ ...o, is_pinned: pinnedOrgIds.has(o.id) }))
      .sort((a, b) => {
        if (a.is_pinned && !b.is_pinned) return -1;
        if (!a.is_pinned && b.is_pinned) return 1;
        return 0;
      });
  }, [orgsPage.content, pinnedOrgIds]);

  // -------- Actions --------

  const handleCreateOrg = async (
    newOrgData: Omit<OrganizationItemDTO, "id" | "code">
  ) => {
    try {
      const res = await OrganizationApi.create({
        name: newOrgData.name,
        description: newOrgData.description,
        privacy: newOrgData.privacy,
      });

      if (res.success && res.data) {
        showToast(
          `Đã tạo thành công tổ chức "${res.data.name}" [Mã: ${res.data.code}]!`
        );
        setOrgsPageIndex(0);
        await refreshOrganizations();
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Tạo tổ chức thất bại.",
        "error"
      );
    }
  };

  const handleJoinOrg = async (code: string, message?: string) => {
    try {
      const res = await OrganizationJoinRequestApi.submitJoin({
        code: code.trim().toUpperCase(),
        message: message?.trim(),
      });

      if (res.success && res.data) {
        showToast(res.data.message || res.message);
        invalidateQueryKeys([
          queryKeys.joinedOrgs(),
          queryKeys.myJoinRequests(),
          queryKeys.managedJoinRequests(),
          queryKeys.personalSummary(),
        ]);
        if (res.data.status === "JOINED") {
          await refreshOrganizations();
        } else if (activeView === "requests") {
          await Promise.all([
            fetchManagedRequests({ forceRefresh: true }),
            fetchMyRequests({ forceRefresh: true }),
            fetchPersonalSummary({ forceRefresh: true }),
          ]);
        } else {
          await fetchPersonalSummary({ forceRefresh: true });
        }
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Tham gia tổ chức thất bại.",
        "error"
      );
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Đã sao chép mã tổ chức "${code}" vào clipboard!`);
    } catch {
      showToast(`Mã tham gia tổ chức: ${code}`, "info");
    }
  };

  const handleTogglePin = (orgId: number) => {
    setPinnedOrgIds((prev) => {
      const next = new Set(prev);
      if (next.has(orgId)) next.delete(orgId);
      else next.add(orgId);
      savePinnedOrgIds(next);
      return next;
    });
  };

  const handleOpenRequestsModal = (org: OrganizationItemDTO) => {
    navigate(`/laboratories/${org.id}/requests`);
  };

  const handleOpenMembersModal = (org: OrganizationItemDTO) => {
    navigate(`/laboratories/${org.id}/members`);
  };

  const handleOpenEditModal = (org: OrganizationItemDTO) => {
    setCurrentOrgForEdit(org);
    setIsEditModalOpen(true);
  };

  const handleApproveRequest = async (requestId: number) => {
    try {
      const res = await OrganizationJoinRequestApi.approve(requestId);
      if (res.success) {
        showToast("Đã phê duyệt yêu cầu gia nhập thành công!");
        if (res.data?.organization_id) {
          invalidateQueryKeys([
            queryKeys.orgPrefix(res.data.organization_id),
            queryKeys.joinedOrgs(),
            queryKeys.managedJoinRequests(),
            queryKeys.personalSummary(),
          ]);
        }
        await Promise.all([
          refreshOrganizations(),
          activeView === "requests"
            ? fetchManagedRequests({ forceRefresh: true })
            : Promise.resolve(),
        ]);
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Phê duyệt thất bại.",
        "error"
      );
    }
  };

  const handleRejectRequest = async (
    requestId: number,
    reason: string
  ): Promise<boolean> => {
    setRejectingJoinReqId(requestId);
    try {
      const res = await OrganizationJoinRequestApi.reject(requestId, reason);
      if (res.success) {
        showToast("Đã từ chối yêu cầu gia nhập.", "info");
        if (res.data?.organization_id) {
          invalidateQueryKeys([
            queryKeys.orgPrefix(res.data.organization_id),
            queryKeys.joinedOrgs(),
            queryKeys.managedJoinRequests(),
            queryKeys.personalSummary(),
          ]);
        }
        await Promise.all([
          refreshOrganizations(),
          activeView === "requests"
            ? fetchManagedRequests({ forceRefresh: true })
            : Promise.resolve(),
        ]);
        return true;
      }
      showToast(res.message || "Từ chối yêu cầu thất bại.", "error");
      return false;
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Từ chối yêu cầu thất bại.",
        "error"
      );
      return false;
    } finally {
      setRejectingJoinReqId(null);
    }
  };

  const handleCancelMyJoinRequest = async (requestId: number) => {
    setCancellingJoinReqId(requestId);
    try {
      const res = await OrganizationJoinRequestApi.cancel(requestId);
      if (res.success) {
        showToast("Đã hủy yêu cầu gia nhập tổ chức.", "info");
        invalidateQueryKeys([
          queryKeys.myJoinRequests(),
          queryKeys.personalSummary(),
        ]);
        await fetchMyRequests({ forceRefresh: true });
      } else {
        showToast(res.message || "Hủy yêu cầu thất bại.", "error");
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Hủy yêu cầu thất bại.",
        "error"
      );
    } finally {
      setCancellingJoinReqId(null);
    }
  };

  const handleApproveInvite = async (inviteId: number) => {
    try {
      const res = await OrganizationInviteApi.approve(inviteId);
      if (res.success) {
        showToast("Đã chấp nhận lời mời và gia nhập tổ chức thành công!");
        invalidateQueryKeys([
          queryKeys.myInvites(),
          queryKeys.joinedOrgs(),
          queryKeys.personalSummary(),
        ]);
        await Promise.all([
          refreshOrganizations(),
          fetchMyInvites({ forceRefresh: true }),
        ]);
      } else {
        showToast(res.message || "Chấp nhận lời mời thất bại.", "error");
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Chấp nhận lời mời thất bại.",
        "error"
      );
    }
  };

  const handleRejectInvite = async (inviteId: number) => {
    try {
      const res = await OrganizationInviteApi.reject(inviteId);
      if (res.success) {
        showToast("Đã từ chối lời mời tham gia tổ chức.", "info");
        invalidateQueryKeys([
          queryKeys.myInvites(),
          queryKeys.personalSummary(),
        ]);
        await Promise.all([
          fetchMyInvites({ forceRefresh: true }),
          fetchPersonalSummary({ forceRefresh: true }),
        ]);
      } else {
        showToast(res.message || "Từ chối lời mời thất bại.", "error");
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Từ chối lời mời thất bại.",
        "error"
      );
    }
  };

  // Summary-derived counts
  const totalPendingRequests = uiSettings.showPendingBadges
    ? personalSummary.pending_join_requests_count
    : 0;
  const totalPendingInvites = personalSummary.pending_invites_count;
  const overdueBorrowsCount = personalSummary.overdue_borrows_count;

  const breadcrumbs: BreadcrumbSegment[] = useMemo(() => {
    const root: BreadcrumbSegment = {
      label: "HikariLab",
      onClick: () => navigate("/"),
    };
    if (activeView === "requests") {
      return [root, { label: "Yêu cầu gia nhập" }];
    }
    if (activeView === "invites") {
      return [root, { label: "Lời mời tham gia" }];
    }
    if (activeView === "borrows") {
      return [root, { label: "Phiếu mượn thiết bị" }];
    }
    if (activeView === "bookings") {
      return [root, { label: "Phiếu đặt phòng" }];
    }
    if (activeView === "settings") {
      return [root, { label: "Cài đặt hệ thống" }];
    }
    if (activeView === "profile") {
      return [root, { label: "Hồ sơ cá nhân" }];
    }
    if (isInvalidOrgRoute) {
      return [root, { label: "Không tìm thấy trang" }];
    }
    if (selectedOrgId !== null && !accessedOrg && currentLookup?.status === "forbidden") {
      return [root, { label: "Không có quyền truy cập" }];
    }
    if (selectedOrgId !== null && !accessedOrg && currentLookup?.status === "not_found") {
      return [root, { label: "Không tìm thấy tổ chức" }];
    }
    if (selectedOrgId !== null && accessedOrg) {
      const orgSeg: BreadcrumbSegment = {
        label: accessedOrg.name,
        onClick: () => navigate(`/laboratories/${accessedOrg.id}`),
      };
      if (isInvalidOrgTab) {
        return [root, orgSeg, { label: "Không tìm thấy trang" }];
      }
      if (activeTab === "overview") {
        return [root, orgSeg];
      }
      return [root, orgSeg, { label: ORG_TAB_LABELS[activeTab] }];
    }
    return [root, { label: "Tổng quan" }];
  }, [
    activeView,
    isInvalidOrgRoute,
    isInvalidOrgTab,
    selectedOrgId,
    accessedOrg,
    currentLookup,
    activeTab,
    navigate,
  ]);

  const hasOrgFilters = Boolean(
    searchQuery.trim() || filterTab !== "all" || privacyFilter !== "ALL"
  );

  return (
    <div
      className="lg-root lg-app min-h-dvh bg-canvas-subtle text-ink flex items-start"
      data-density="product"
    >
      <Sidebar
        user={user}
        onLogout={() => setConfirmLogoutOpen(true)}
        organizations={sidebarOrgs}
        isOpen={isSidebarOpen}
        onCloseMobile={() => setIsSidebarOpen(false)}
        selectedOrgId={selectedOrgId}
        activeOrg={accessedOrg}
        activeTab={activeTab}
        onSelectOrgTab={(nextTab) => {
          if (!accessedOrg) return;
          if (nextTab === "overview") {
            navigate(`/laboratories/${accessedOrg.id}`);
          } else {
            navigate(`/laboratories/${accessedOrg.id}/${nextTab}`);
          }
        }}
        orgCounts={orgCounts}
        onSelectOrg={(orgId) => {
          if (orgId) {
            navigate(`/laboratories/${orgId}`);
          } else {
            navigate("/");
          }
        }}
        activeView={activeView}
        onSelectView={(view) => {
          if (view === "requests") navigate("/requests");
          else if (view === "invites") navigate("/invites");
          else if (view === "borrows") navigate("/borrows");
          else if (view === "bookings") navigate("/bookings");
          else if (view === "settings") navigate("/settings");
          else if (view === "profile") navigate("/profile");
          else navigate("/");
        }}
        onOpenMobileMenu={() => setIsSidebarOpen(true)}
        onOpenCreateModal={() => setIsCreateModalOpen(true)}
        onOpenJoinModal={() => setIsJoinModalOpen(true)}
        totalPendingRequests={totalPendingRequests}
        totalPendingInvites={totalPendingInvites}
        totalActiveBorrows={personalSummary.active_borrows_count}
        totalActiveBookings={personalSummary.active_bookings_count}
        showNavCounts={uiSettings.showNavCounts}
        showPendingBadges={uiSettings.showPendingBadges}
      />

      {/* Main Content Column */}
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <Header
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          isSidebarOpen={isSidebarOpen}
          breadcrumbs={breadcrumbs}
          onOpenCommandPalette={() => setIsCommandOpen(true)}
          onOpenQrScanner={() => setIsQrScannerOpen(true)}
          onOpenCreateModal={() => setIsCreateModalOpen(true)}
          onOpenJoinModal={() => setIsJoinModalOpen(true)}
        />

        <main id="main" className="w-full flex-1 px-app pt-5 pb-24 md:pb-10">
          <div className="mx-auto w-full max-w-wide">
            {toast && (
              <Toast
                message={toast.message}
                type={toast.type}
                onDismiss={() => setToast(null)}
              />
            )}

            {/* View: Join Requests Management */}
            {activeView === "requests" && (
              <div className="space-y-5">
                <PageHeader
                  title="Yêu cầu gia nhập"
                  description="Phê duyệt yêu cầu xin gia nhập các tổ chức bạn quản lý hoặc theo dõi yêu cầu đã gửi"
                  actions={
                    <Button
                      variant="outlined"
                      size="sm"
                      icon="arrow_back"
                      onClick={() => navigate("/")}
                    >
                      Tổng quan
                    </Button>
                  }
                />

                <SegmentedControl<RequestsSubTab>
                  aria-label="Phân loại yêu cầu gia nhập"
                  size="sm"
                  value={requestsSubTab}
                  onChange={setRequestsSubTab}
                  options={[
                    {
                      value: "pending",
                      label: `Chờ duyệt (${managedRequestsPage.totalElements})`,
                    },
                    {
                      value: "sent",
                      label: `Đã gửi (${myRequestsPage.totalElements})`,
                    },
                  ]}
                />

                {requestsSubTab === "pending" ? (
                <div className="space-y-3">
                  <div className="px-0.5">
                    <UICardHeader
                      title={`Yêu cầu chờ bạn duyệt (${managedRequestsPage.totalElements})`}
                      caption="Các yêu cầu gửi tới tổ chức bạn có quyền quản lý"
                      className="mb-0"
                    />
                  </div>
                  <Pagination
                    page={managedRequestsPage.number}
                    totalPages={managedRequestsPage.totalPages}
                    totalElements={managedRequestsPage.totalElements}
                    pageSize={managedRequestsPage.size}
                    disabled={loadingManagedRequests}
                    onPageChange={setManagedReqPageIndex}
                    onPageSizeChange={(size) => {
                      setManagedReqPageSize(size);
                      setManagedReqPageIndex(0);
                    }}
                    itemLabel="yêu cầu"
                  />
                  <UICard padded={false}>
                  {loadingManagedRequests ? (
                    <div className="flex flex-col items-center justify-center space-y-2 py-12 text-ink-2">
                      <Spinner size="md" className="text-accent-strong" />
                      <span className="text-ui-callout">
                        Đang tải yêu cầu chờ duyệt…
                      </span>
                    </div>
                  ) : managedRequestsPage.content.length > 0 ? (
                    <div className="divide-y divide-hairline">
                      {managedRequestsPage.content.map((req) => {
                        const requesterName =
                          req.creator_display_name ||
                          req.creator_username ||
                          `Người dùng #${req.creator_user_id}`;

                        return (
                          <div
                            key={req.id}
                            className="flex flex-col justify-between gap-4 p-card-ui sm:flex-row sm:items-center"
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-3">
                              <Avatar name={requesterName} size="md" />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-ui-headline text-ink break-words">
                                    {requesterName}
                                  </span>
                                  <span className="text-ui-subhead text-ink-2 overflow-wrap-anywhere">
                                    {req.creator_email || "Chưa có email"}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-ui-subhead">
                                  <span className="font-medium text-accent-strong">
                                    {req.organization_name ||
                                      `Tổ chức #${req.organization_id}`}
                                  </span>
                                  {req.organization_code && (
                                    <Badge tone="neutral" mono>
                                      {req.organization_code}
                                    </Badge>
                                  )}
                                </div>
                                <p className="rounded-ui-control bg-canvas-subtle px-3 py-2 text-ui-callout text-ink-2">
                                  &ldquo;
                                  {req.message || "Không có lời nhắn đi kèm."}
                                  &rdquo;
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                              <Button
                                variant="outlined"
                                size="sm"
                                disabled={rejectingJoinReqId !== null}
                                onClick={() => setRejectRequestTarget(req)}
                              >
                                Từ chối
                              </Button>
                              <Button
                                variant="filled"
                                size="sm"
                                icon="check"
                                disabled={rejectingJoinReqId !== null}
                                onClick={() => handleApproveRequest(req.id)}
                              >
                                Phê duyệt
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState
                      icon="how_to_reg"
                      title="Không có yêu cầu gia nhập nào đang chờ duyệt"
                      description="Tất cả yêu cầu xin tham gia tổ chức bạn quản lý đã được xử lý."
                    />
                  )}
                  </UICard>
                </div>
                ) : (
                /* My Sent Join Requests */
                <div className="space-y-3">
                  <div className="px-0.5">
                    <UICardHeader
                      title={`Yêu cầu tham gia tôi đã gửi (${myRequestsPage.totalElements})`}
                      caption="Theo dõi trạng thái hoặc hủy các yêu cầu đang chờ duyệt"
                      className="mb-0"
                    />
                  </div>

                  <Pagination
                    page={myRequestsPage.number}
                    totalPages={myRequestsPage.totalPages}
                    totalElements={myRequestsPage.totalElements}
                    pageSize={myRequestsPage.size}
                    disabled={loadingMyRequests}
                    onPageChange={setMyReqPageIndex}
                    onPageSizeChange={(size) => {
                      setMyReqPageSize(size);
                      setMyReqPageIndex(0);
                    }}
                    itemLabel="yêu cầu"
                  />

                  <UICard padded={false}>
                  {loadingMyRequests ? (
                    <div className="flex flex-col items-center justify-center space-y-2 py-12 text-ink-2">
                      <Spinner size="md" className="text-accent-strong" />
                      <span className="text-ui-callout">
                        Đang tải yêu cầu đã gửi…
                      </span>
                    </div>
                  ) : myRequestsPage.content.length > 0 ? (
                    <div className="divide-y divide-hairline">
                      {myRequestsPage.content.map((req) => (
                        <div
                          key={req.id}
                          className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-ui-headline text-ink">
                                {req.organization_name}
                              </span>
                              <Badge tone="neutral" mono>
                                {req.organization_code}
                              </Badge>
                              <Badge
                                tone={
                                  req.status === "APPROVED"
                                    ? "success"
                                    : req.status === "REJECTED"
                                    ? "danger"
                                    : req.status === "CANCELLED"
                                    ? "neutral"
                                    : "warning"
                                }
                              >
                                {req.status === "PENDING"
                                  ? "Chờ duyệt"
                                  : req.status === "APPROVED"
                                  ? "Đã duyệt"
                                  : req.status === "REJECTED"
                                  ? "Đã từ chối"
                                  : "Đã hủy"}
                              </Badge>
                            </div>
                            {req.message && (
                              <p className="text-ui-callout text-ink-2">
                                &ldquo;{req.message}&rdquo;
                              </p>
                            )}
                            {req.status === "REJECTED" && req.reject_reason && (
                              <p className="text-ui-callout text-danger-text">
                                Lý do từ chối: {req.reject_reason}
                              </p>
                            )}
                            <div className="text-ui-caption tabular-nums text-ink-2">
                              Gửi lúc:{" "}
                              {formatDateTimeSetting(req.created_at)}
                            </div>
                          </div>

                          <Button
                            variant="danger-text"
                            size="sm"
                            icon="close"
                            loading={cancellingJoinReqId === req.id}
                            disabled={
                              req.status !== "PENDING" ||
                              cancellingJoinReqId === req.id
                            }
                            title={
                              req.status !== "PENDING"
                                ? "Chỉ có thể hủy yêu cầu đang chờ duyệt"
                                : undefined
                            }
                            onClick={() => {
                              if (req.status !== "PENDING") return;
                              if (uiSettings.confirmBeforeCancel) {
                                setConfirmCancelJoinReq(req);
                              } else {
                                void handleCancelMyJoinRequest(req.id);
                              }
                            }}
                          >
                            Hủy yêu cầu
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon="inbox"
                      title="Bạn chưa gửi yêu cầu gia nhập nào"
                      description="Sử dụng nút Tham gia bằng mã để gửi yêu cầu gia nhập một tổ chức."
                    />
                  )}
                  </UICard>
                </div>
                )}
              </div>
            )}

            {/* View: User Received Invitations */}
            {activeView === "invites" && (
              <MyInvitesView
                invitesPage={myInvitesPage}
                isLoading={loadingMyInvites}
                statusFilter={myInvitesStatusFilter}
                onStatusFilterChange={(status) => {
                  setMyInvitesStatusFilter(status);
                  setMyInvitesPageIndex(0);
                }}
                pendingCount={totalPendingInvites}
                onPageChange={setMyInvitesPageIndex}
                onPageSizeChange={(size) => {
                  setMyInvitesPageSize(size);
                  setMyInvitesPageIndex(0);
                }}
                onBack={() => navigate("/")}
                onApprove={handleApproveInvite}
                onReject={handleRejectInvite}
              />
            )}

            {/* View: My Equipment Borrows */}
            {activeView === "borrows" && (
              <MyBorrowsView
                borrowsPage={myBorrowsPage}
                isLoading={loadingMyBorrows}
                statusFilter={myBorrowsStatusFilter}
                onStatusFilterChange={(status) => {
                  setMyBorrowsStatusFilter(status);
                  setMyBorrowsPageIndex(0);
                }}
                searchQuery={myBorrowsSearch}
                onSearchChange={(val) => {
                  setMyBorrowsSearch(val);
                  setMyBorrowsPageIndex(0);
                }}
                onPageChange={setMyBorrowsPageIndex}
                onPageSizeChange={(size) => {
                  setMyBorrowsPageSize(size);
                  setMyBorrowsPageIndex(0);
                }}
                onBack={() => navigate("/")}
                onRefresh={async () => {
                  invalidateQueryKeys([
                    queryKeys.myBorrows(),
                    queryKeys.personalSummary(),
                  ]);
                  await Promise.all([
                    fetchMyBorrows({ forceRefresh: true }),
                    fetchPersonalSummary({ forceRefresh: true }),
                  ]);
                }}
                onOpenOrgBorrows={(orgId) =>
                  navigate(`/laboratories/${orgId}/borrows`)
                }
                onShowToast={showToast}
              />
            )}

            {/* View: My Laboratory Bookings */}
            {activeView === "bookings" && (
              <MyBookingsView
                bookingsPage={myBookingsPage}
                isLoading={loadingMyBookings}
                statusFilter={myBookingsStatusFilter}
                onStatusFilterChange={(status) => {
                  setMyBookingsStatusFilter(status);
                  setMyBookingsPageIndex(0);
                }}
                searchQuery={myBookingsSearch}
                onSearchChange={(val) => {
                  setMyBookingsSearch(val);
                  setMyBookingsPageIndex(0);
                }}
                onPageChange={setMyBookingsPageIndex}
                onPageSizeChange={(size) => {
                  setMyBookingsPageSize(size);
                  setMyBookingsPageIndex(0);
                }}
                onBack={() => navigate("/")}
                onRefresh={async () => {
                  invalidateQueryKeys([
                    queryKeys.myBookings(),
                    queryKeys.personalSummary(),
                  ]);
                  await Promise.all([
                    fetchMyBookings({ forceRefresh: true }),
                    fetchPersonalSummary({ forceRefresh: true }),
                  ]);
                }}
                onOpenOrgBookings={(orgId) =>
                  navigate(`/laboratories/${orgId}/bookings`)
                }
                onShowToast={showToast}
              />
            )}

            {/* View: Settings */}
            {activeView === "settings" && (
              <SystemSettingsView
                user={user}
                onBack={() => navigate("/")}
                onNavigateProfile={() => navigate("/profile")}
                onLogout={handleLogout}
                onDataCacheCleared={loadData}
                onApplyDefaultLayout={setOrgLayout}
                onShowToast={showToast}
              />
            )}

            {/* View: User Profile Management */}
            {activeView === "profile" && (
              <ProfileView
                onBack={() => navigate("/")}
                onShowToast={showToast}
              />
            )}

            {/* View: All Organizations or Accessed Organization Detail */}
            {activeView === "all" &&
              (isInvalidOrgRoute ? (
                <RouteStatusView
                  layout="embedded"
                  kind="not_found"
                  title="Không tìm thấy tổ chức"
                  description="Mã tổ chức trên đường dẫn không hợp lệ hoặc không tồn tại."
                  path={location.pathname}
                  actions={
                    <>
                      <Button
                        variant="outlined"
                        icon="arrow_back"
                        onClick={() => navigate(-1)}
                      >
                        Quay lại
                      </Button>
                      <Button
                        variant="filled"
                        icon="home"
                        onClick={() => navigate("/")}
                      >
                        Về trang chủ
                      </Button>
                    </>
                  }
                />
              ) : selectedOrgId !== null ? (
                (loadingOrgs || isDirectOrgLoading) && !accessedOrg ? (
                  <div className="flex flex-col items-center justify-center space-y-3 py-16 text-ink-2">
                    <Spinner size="lg" className="text-accent-strong" />
                    <p className="text-ui-body font-medium">
                      Đang tải thông tin tổ chức…
                    </p>
                  </div>
                ) : accessedOrg ? (
                  isInvalidOrgTab ? (
                    <RouteStatusView
                      layout="embedded"
                      kind="not_found"
                      title="Không tìm thấy mục trong tổ chức"
                      description={`Đường dẫn mục "${tab}" không tồn tại trong tổ chức ${accessedOrg.name}.`}
                      path={location.pathname}
                      actions={
                        <>
                          <Button
                            variant="outlined"
                            icon="dashboard"
                            onClick={() =>
                              navigate(`/laboratories/${accessedOrg.id}`)
                            }
                          >
                            Về tổng quan tổ chức
                          </Button>
                          <Button
                            variant="filled"
                            icon="home"
                            onClick={() => navigate("/")}
                          >
                            Về trang chủ
                          </Button>
                        </>
                      }
                    />
                  ) : (
                    <OrganizationDetailView
                      organization={accessedOrg}
                      currentUser={user}
                      activeTab={activeTab}
                      onTabChange={(newTab) => {
                        if (newTab === "overview") {
                          navigate(`/laboratories/${accessedOrg.id}`);
                        } else {
                          navigate(`/laboratories/${accessedOrg.id}/${newTab}`);
                        }
                      }}
                      onOrgCountsChange={setOrgCounts}
                      onBack={() => navigate("/")}
                      onShowToast={showToast}
                      onRefreshOrg={() => {
                        void refreshOrganizations();
                      }}
                      onEditOrg={handleOpenEditModal}
                      onViewRequests={handleOpenRequestsModal}
                      onLeftOrDeletedOrg={(orgId) => {
                        invalidateQueryCache(queryKeys.orgPrefix(orgId));
                        void refreshOrganizations();
                        if (selectedOrgId === orgId) {
                          navigate("/");
                        }
                      }}
                    />
                  )
                ) : currentLookup?.status === "forbidden" ? (
                  <RouteStatusView
                    layout="embedded"
                    kind="forbidden"
                    title="Không có quyền truy cập tổ chức"
                    description={
                      currentLookup.message ||
                      "Bạn chưa có quyền truy cập vào tổ chức này."
                    }
                    path={location.pathname}
                    hint={
                      currentLookup.orgName ? (
                        <span>
                          Tổ chức:{" "}
                          <strong className="font-semibold text-ink">
                            {currentLookup.orgName}
                          </strong>
                        </span>
                      ) : undefined
                    }
                    actions={
                      <>
                        <Button
                          variant="outlined"
                          icon="group_add"
                          onClick={() => setIsJoinModalOpen(true)}
                        >
                          Tham gia bằng mã
                        </Button>
                        <Button
                          variant="filled"
                          icon="home"
                          onClick={() => navigate("/")}
                        >
                          Về trang chủ
                        </Button>
                      </>
                    }
                  />
                ) : currentLookup?.status === "error" ? (
                  <RouteStatusView
                    layout="embedded"
                    kind="error"
                    title="Không thể tải thông tin tổ chức"
                    description={
                      currentLookup.message ||
                      "Đã xảy ra lỗi khi tải dữ liệu tổ chức."
                    }
                    path={location.pathname}
                    actions={
                      <>
                        <Button
                          variant="outlined"
                          icon="refresh"
                          onClick={() => {
                            invalidateQueryCache(
                              queryKeys.orgDetail(selectedOrgId)
                            );
                            invalidateQueryCache(
                              queryKeys.orgSummary(selectedOrgId)
                            );
                            setDirectOrgLookup(null);
                            setDirectOrgRetry((c) => c + 1);
                          }}
                        >
                          Thử lại
                        </Button>
                        <Button
                          variant="filled"
                          icon="home"
                          onClick={() => navigate("/")}
                        >
                          Về trang chủ
                        </Button>
                      </>
                    }
                  />
                ) : (
                  <RouteStatusView
                    layout="embedded"
                    kind="not_found"
                    title="Không tìm thấy tổ chức"
                    description={`Tổ chức với mã số #${selectedOrgId} không tồn tại hoặc đã bị xóa khỏi hệ thống.`}
                    path={location.pathname}
                    actions={
                      <>
                        <Button
                          variant="outlined"
                          icon="arrow_back"
                          onClick={() => navigate(-1)}
                        >
                          Quay lại
                        </Button>
                        <Button
                          variant="filled"
                          icon="home"
                          onClick={() => navigate("/")}
                        >
                          Về trang chủ
                        </Button>
                      </>
                    }
                  />
                )
              ) : (
                <div className="space-y-5">
                  <PageHeader
                    title="Không gian làm việc"
                    description="Quản lý tổ chức nghiên cứu, lịch đặt phòng thí nghiệm và thiết bị đang theo dõi"
                    actions={
                      <>
                        <Button
                          variant="outlined"
                          size="sm"
                          icon="qr_code"
                          onClick={() => setIsQrScannerOpen(true)}
                        >
                          Quét QR
                        </Button>
                        <Button
                          variant="outlined"
                          size="sm"
                          icon="group_add"
                          onClick={() => setIsJoinModalOpen(true)}
                        >
                          Tham gia bằng mã
                        </Button>
                        <Button
                          variant="filled"
                          size="sm"
                          icon="add"
                          onClick={() => setIsCreateModalOpen(true)}
                        >
                          Tạo tổ chức
                        </Button>
                      </>
                    }
                  />

                  {/* Action-Required Alert Strip */}
                  {(totalPendingRequests > 0 ||
                    totalPendingInvites > 0 ||
                    overdueBorrowsCount > 0) && (
                    <div className="flex flex-wrap items-center gap-2 rounded-ui-card border border-hairline bg-surface px-4 py-2.5">
                      <span className="text-ui-subhead font-semibold text-ink">
                        Cần xử lý:
                      </span>
                      {overdueBorrowsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => navigate("/borrows")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-ui-control bg-danger/[0.1] px-2.5 py-1 text-ui-caption font-medium text-danger-text hover:bg-danger/[0.16]"
                        >
                          <span>
                            {overdueBorrowsCount} thiết bị quá hạn trả
                          </span>
                          <Icon name="chevron_right" size={13} />
                        </button>
                      )}
                      {totalPendingRequests > 0 && (
                        <button
                          type="button"
                          onClick={() => navigate("/requests")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-ui-control bg-warning/[0.12] px-2.5 py-1 text-ui-caption font-medium text-warning-text hover:bg-warning/[0.18]"
                        >
                          <span>
                            {totalPendingRequests} yêu cầu gia nhập chờ duyệt
                          </span>
                          <Icon name="chevron_right" size={13} />
                        </button>
                      )}
                      {totalPendingInvites > 0 && (
                        <button
                          type="button"
                          onClick={() => navigate("/invites")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-ui-control bg-info/[0.12] px-2.5 py-1 text-ui-caption font-medium text-info-text hover:bg-info/[0.18]"
                        >
                          <span>
                            {totalPendingInvites} lời mời tham gia mới
                          </span>
                          <Icon name="chevron_right" size={13} />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Two-Column Workspace Layout */}
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
                    {/* Main Column: Organizations Directory */}
                    <div className="min-w-0 space-y-3">
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                          <SegmentedControl<FilterTab>
                            aria-label="Lọc tổ chức theo vai trò"
                            size="sm"
                            value={filterTab}
                            onChange={(val) => {
                              setFilterTab(val);
                              setOrgsPageIndex(0);
                            }}
                            options={[
                              {
                                value: "all",
                                label: `Tất cả (${personalSummary.joined_orgs_count})`,
                              },
                              {
                                value: "managed",
                                label: `Quản lý (${personalSummary.managed_orgs_count})`,
                              },
                              {
                                value: "joined",
                                label: `Thành viên (${personalSummary.member_orgs_count})`,
                              },
                            ]}
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="w-full sm:w-48">
                            <SearchField
                              value={searchQuery}
                              onChange={(val) => {
                                setSearchQuery(val);
                                setOrgsPageIndex(0);
                              }}
                              placeholder="Lọc tổ chức, mã…"
                            />
                          </div>

                          <Select
                            size="sm"
                            aria-label="Lọc theo phạm vi truy cập"
                            value={privacyFilter}
                            onChange={(e) => {
                              setPrivacyFilter(
                                e.target.value as OrganizationPrivacy | "ALL"
                              );
                              setOrgsPageIndex(0);
                            }}
                            options={[
                              { value: "ALL", label: "Mọi phạm vi" },
                              { value: "PUBLIC", label: "Công khai" },
                              { value: "PRIVATE", label: "Riêng tư" },
                            ]}
                          />

                          <Select
                            size="sm"
                            leadingIcon="sort"
                            aria-label="Sắp xếp danh sách tổ chức"
                            value={sortBy}
                            onChange={(e) => {
                              setSortBy(e.target.value as SortOption);
                              setOrgsPageIndex(0);
                            }}
                            options={[
                              { value: "name", label: "Tên A-Z" },
                              { value: "members", label: "Thành viên" },
                              { value: "joined_at", label: "Mới tham gia" },
                            ]}
                          />

                          <div
                            role="group"
                            aria-label="Kiểu hiển thị tổ chức"
                            className="inline-flex h-8 items-center rounded-ui-control border border-hairline-strong bg-surface p-0.5"
                          >
                            <button
                              type="button"
                              onClick={() => setOrgLayout("list")}
                              aria-pressed={orgLayout === "list"}
                              title="Dạng danh sách"
                              aria-label="Dạng danh sách"
                              className={cn(
                                "grid size-6.5 cursor-pointer place-items-center rounded transition-colors",
                                orgLayout === "list"
                                  ? "bg-ink/[0.08] text-ink"
                                  : "text-ink-3 hover:text-ink"
                              )}
                            >
                              <Icon name="view_list" size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setOrgLayout("grid")}
                              aria-pressed={orgLayout === "grid"}
                              title="Dạng lưới thẻ"
                              aria-label="Dạng lưới thẻ"
                              className={cn(
                                "grid size-6.5 cursor-pointer place-items-center rounded transition-colors",
                                orgLayout === "grid"
                                  ? "bg-ink/[0.08] text-ink"
                                  : "text-ink-3 hover:text-ink"
                              )}
                            >
                              <Icon name="grid_view" size={14} />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Organizations List / Grid */}
                      {loadingOrgs ? (
                        <UICard className="flex flex-col items-center justify-center space-y-3 py-16 text-ink-2">
                          <Spinner size="lg" className="text-accent-strong" />
                          <p className="text-ui-body font-medium">
                            Đang tải danh sách tổ chức…
                          </p>
                        </UICard>
                      ) : displayedOrganizations.length > 0 ? (
                        <div className="space-y-3">
                          <Pagination
                            page={orgsPage.number}
                            totalPages={orgsPage.totalPages}
                            totalElements={orgsPage.totalElements}
                            pageSize={orgsPage.size}
                            disabled={loadingOrgs}
                            onPageChange={setOrgsPageIndex}
                            onPageSizeChange={(size) => {
                              setOrgsPageSize(size);
                              setOrgsPageIndex(0);
                            }}
                            itemLabel="tổ chức"
                          />
                          <UICard padded={false}>
                          {orgLayout === "list" ? (
                            <div className="divide-y divide-hairline">
                              {displayedOrganizations.map((org) => (
                                <OrganizationCard
                                  key={org.id}
                                  layout="list"
                                  showPendingBadges={
                                    uiSettings.showPendingBadges
                                  }
                                  organization={org}
                                  onEnter={(o) =>
                                    navigate(`/laboratories/${o.id}`)
                                  }
                                  onCopyCode={handleCopyCode}
                                  onViewRequests={handleOpenRequestsModal}
                                  onViewMembers={handleOpenMembersModal}
                                  onEditOrg={handleOpenEditModal}
                                  onTogglePin={handleTogglePin}
                                />
                              ))}
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
                              {displayedOrganizations.map((org) => (
                                <OrganizationCard
                                  key={org.id}
                                  layout="grid"
                                  showPendingBadges={
                                    uiSettings.showPendingBadges
                                  }
                                  organization={org}
                                  onEnter={(o) =>
                                    navigate(`/laboratories/${o.id}`)
                                  }
                                  onCopyCode={handleCopyCode}
                                  onViewRequests={handleOpenRequestsModal}
                                  onViewMembers={handleOpenMembersModal}
                                  onEditOrg={handleOpenEditModal}
                                  onTogglePin={handleTogglePin}
                                />
                              ))}
                            </div>
                          )}
                          </UICard>
                        </div>
                      ) : !hasOrgFilters ? (
                        <UICard>
                          <EmptyState
                            icon="domain"
                            title="Bạn chưa tham gia tổ chức nào"
                            description="Bắt đầu bằng cách tạo tổ chức phòng thí nghiệm mới hoặc nhập mã mời từ người quản lý."
                            actions={
                              <>
                                <Button
                                  variant="outlined"
                                  icon="group_add"
                                  onClick={() => setIsJoinModalOpen(true)}
                                >
                                  Tham gia bằng mã
                                </Button>
                                <Button
                                  variant="filled"
                                  icon="add"
                                  onClick={() => setIsCreateModalOpen(true)}
                                >
                                  Tạo tổ chức mới
                                </Button>
                              </>
                            }
                          />
                        </UICard>
                      ) : (
                        <UICard>
                          <EmptyState
                            icon="search_off"
                            title="Không tìm thấy tổ chức phù hợp"
                            description="Không có tổ chức nào khớp với bộ lọc vai trò, phạm vi truy cập hoặc từ khóa tìm kiếm."
                            actions={
                              <>
                                <Button
                                  variant="outlined"
                                  onClick={() => {
                                    setSearchQuery("");
                                    setFilterTab("all");
                                    setPrivacyFilter("ALL");
                                    setOrgsPageIndex(0);
                                  }}
                                >
                                  Xóa bộ lọc
                                </Button>
                                <Button
                                  variant="filled"
                                  icon="add"
                                  onClick={() => setIsCreateModalOpen(true)}
                                >
                                  Tạo tổ chức mới
                                </Button>
                              </>
                            }
                          />
                        </UICard>
                      )}
                    </div>

                    {/* Right Rail: Summary + Active Bookings & Borrows */}
                    <aside className="space-y-4">
                      <UICard className="grid grid-cols-3 gap-3 p-4">
                        <div>
                          <div className="text-ui-caption text-ink-2">
                            Tổ chức
                          </div>
                          <div className="mt-0.5 text-ui-title-1 tabular-nums text-ink">
                            {personalSummary.joined_orgs_count}
                          </div>
                        </div>
                        <div className="border-l border-hairline pl-3">
                          <div className="text-ui-caption text-ink-2">
                            Quản lý
                          </div>
                          <div className="mt-0.5 text-ui-title-1 tabular-nums text-ink">
                            {personalSummary.managed_orgs_count}
                          </div>
                        </div>
                        <div className="border-l border-hairline pl-3">
                          <div className="text-ui-caption text-ink-2">
                            Phiếu mở
                          </div>
                          <div className="mt-0.5 text-ui-title-1 tabular-nums text-ink">
                            {personalSummary.active_borrows_count +
                              personalSummary.active_bookings_count}
                          </div>
                        </div>
                      </UICard>

                      {/* Active Lab Bookings Preview */}
                      <UICard padded={false}>
                        <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Icon
                              name="calendar_today"
                              size={15}
                              className="text-ink-2"
                            />
                            <h2 className="text-ui-headline text-ink">
                              Đặt phòng gần đây
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate("/bookings")}
                            className="cursor-pointer text-ui-caption font-medium text-accent-strong hover:underline"
                          >
                            Xem tất cả ({personalSummary.total_bookings_count})
                          </button>
                        </div>

                        {previewBookings.length > 0 ? (
                          <div className="divide-y divide-hairline">
                            {previewBookings.map((b) => {
                              const meta = getBookingStatusMeta(b.status);
                              return (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={() =>
                                    navigate(
                                      `/laboratories/${b.organization_id}/bookings`
                                    )
                                  }
                                  className="flex w-full cursor-pointer items-start justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-ink/[0.03]"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="truncate text-ui-callout font-medium text-ink">
                                      {b.laboratory_name}
                                    </div>
                                    <div className="truncate text-ui-caption text-ink-2">
                                      {b.organization_name}
                                    </div>
                                    <div className="mt-0.5 text-ui-caption tabular-nums text-ink-3">
                                      {formatDateTimeSetting(b.start_at)}
                                    </div>
                                  </div>
                                  <Badge tone={meta.tone} className="shrink-0">
                                    {meta.label}
                                  </Badge>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="px-4 py-6 text-center text-ui-callout text-ink-3">
                            Không có lịch đặt phòng nào đang hoạt động.
                          </div>
                        )}
                      </UICard>

                      {/* Active Equipment Borrows Preview */}
                      <UICard padded={false}>
                        <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Icon
                              name="swap_horiz"
                              size={15}
                              className="text-ink-2"
                            />
                            <h2 className="text-ui-headline text-ink">
                              Mượn thiết bị
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate("/borrows")}
                            className="cursor-pointer text-ui-caption font-medium text-accent-strong hover:underline"
                          >
                            Xem tất cả ({personalSummary.total_borrows_count})
                          </button>
                        </div>

                        {previewBorrows.length > 0 ? (
                          <div className="divide-y divide-hairline">
                            {previewBorrows.map((b) => {
                              const meta = getBorrowStatusMeta(b.status);
                              return (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={() =>
                                    navigate(
                                      `/laboratories/${b.organization_id}/borrows`
                                    )
                                  }
                                  className="flex w-full cursor-pointer items-start justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-ink/[0.03]"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="truncate text-ui-callout font-medium text-ink">
                                      {b.equipment_name}{" "}
                                      <span className="font-normal text-ink-2">
                                        ×{b.quantity}
                                      </span>
                                    </div>
                                    <div className="truncate text-ui-caption text-ink-2">
                                      {b.organization_name}
                                    </div>
                                    <div className="mt-0.5 text-ui-caption tabular-nums text-ink-3">
                                      Hạn:{" "}
                                      {formatDateTimeSetting(b.end_at)}
                                    </div>
                                  </div>
                                  <Badge tone={meta.tone} className="shrink-0">
                                    {meta.label}
                                  </Badge>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="px-4 py-6 text-center text-ui-callout text-ink-3">
                            Không có thiết bị nào đang mượn hoặc chờ duyệt.
                          </div>
                        )}
                      </UICard>
                    </aside>
                  </div>
                </div>
              ))}
          </div>
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette
        isOpen={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
        organizations={sidebarOrgs}
        onNavigate={(path) => navigate(path)}
        onOpenCreateOrg={() => setIsCreateModalOpen(true)}
        onOpenJoinOrg={() => setIsJoinModalOpen(true)}
        onOpenQrScanner={() => setIsQrScannerOpen(true)}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />

      {/* Global QR Equipment Scanner */}
      <EquipmentQrScannerModal
        isOpen={isQrScannerOpen}
        onClose={() => setIsQrScannerOpen(false)}
        onShowToast={showToast}
        onViewDetail={(eq) => {
          setIsQrScannerOpen(false);
          navigate(`/qr/${eq.qr_code}`);
        }}
        onChanged={loadData}
      />

      {/* Modals */}
      <CreateOrgModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateOrg}
        currentUserId={user?.id || 1}
      />

      <JoinOrgModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        onJoin={handleJoinOrg}
        user={user}
      />

      <JoinRequestsModal
        isOpen={isJoinRequestsModalOpen}
        onClose={() => {
          setIsJoinRequestsModalOpen(false);
          setCurrentOrgForRequests(null);
        }}
        organization={currentOrgForRequests}
        requests={managedRequestsPage.content.map(mapJoinRequestEntity)}
        onApprove={handleApproveRequest}
        onReject={handleRejectRequest}
      />

      <RejectReasonModal
        isOpen={Boolean(rejectRequestTarget)}
        title="Từ chối yêu cầu gia nhập"
        subtitle={
          rejectRequestTarget
            ? `${
                rejectRequestTarget.creator_display_name ||
                rejectRequestTarget.creator_username ||
                `Người dùng #${rejectRequestTarget.creator_user_id}`
              }${
                rejectRequestTarget.organization_name
                  ? ` · ${rejectRequestTarget.organization_name}`
                  : ""
              }`
            : undefined
        }
        placeholder="Nhập lý do từ chối yêu cầu gia nhập…"
        loading={
          rejectRequestTarget !== null &&
          rejectingJoinReqId === rejectRequestTarget.id
        }
        onClose={() => setRejectRequestTarget(null)}
        onConfirm={async (reason) => {
          if (!rejectRequestTarget) return;
          const ok = await handleRejectRequest(rejectRequestTarget.id, reason);
          if (ok) {
            setRejectRequestTarget(null);
          }
        }}
      />

      <ConfirmDialog
        isOpen={confirmCancelJoinReq !== null}
        onClose={() => setConfirmCancelJoinReq(null)}
        onConfirm={async () => {
          if (!confirmCancelJoinReq) return;
          await handleCancelMyJoinRequest(confirmCancelJoinReq.id);
          setConfirmCancelJoinReq(null);
        }}
        title="Hủy yêu cầu gia nhập?"
        description={
          confirmCancelJoinReq
            ? `Bạn có chắc chắn muốn hủy yêu cầu gia nhập tổ chức "${confirmCancelJoinReq.organization_name}" đang chờ duyệt này?`
            : ""
        }
        confirmLabel="Hủy yêu cầu"
        tone="warning"
        loading={
          confirmCancelJoinReq !== null &&
          cancellingJoinReqId === confirmCancelJoinReq.id
        }
      />

      <ConfirmDialog
        isOpen={confirmLogoutOpen}
        onClose={() => setConfirmLogoutOpen(false)}
        onConfirm={async () => {
          await handleLogout();
          setConfirmLogoutOpen(false);
        }}
        title="Đăng xuất khỏi thiết bị này?"
        description="Phiên đăng nhập hiện tại sẽ được thu hồi và bạn sẽ quay về trang đăng nhập."
        confirmLabel="Đăng xuất"
        tone="danger"
        loading={isLoggingOut}
      />

      <EditOrgModal
        key={currentOrgForEdit?.id ?? "edit-closed"}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setCurrentOrgForEdit(null);
        }}
        organization={currentOrgForEdit}
        onShowToast={showToast}
        onOrgUpdated={() => {
          if (currentOrgForEdit) {
            invalidateQueryCache(queryKeys.orgDetail(currentOrgForEdit.id));
          }
          void refreshOrganizations();
        }}
        onOrgDeleted={(deletedOrgId) => {
          invalidateQueryCache(queryKeys.orgPrefix(deletedOrgId));
          void refreshOrganizations();
          if (selectedOrgId === deletedOrgId) {
            navigate("/");
          }
        }}
      />
    </div>
  );
}

export default HomePage;
