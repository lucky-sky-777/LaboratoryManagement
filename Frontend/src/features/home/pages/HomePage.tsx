import { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate, useParams, useLocation } from "react-router";
import { SearchField, SegmentedControl, Switch, UICard, UICardHeader } from "@/components/lg";
import { cn } from "@/lib/cn";
import {
  STALE_TIMES,
  fetchWithCache,
  invalidateQueryCache,
  invalidateQueryKeys,
  isAbortError,
  queryKeys,
} from "@/lib/queryCache";
import { useTheme } from "../../../hooks/useTheme";
import { useAuth } from "../../auth/context/AuthContext";
import { Header, type BreadcrumbSegment } from "../components/Header";
import { Sidebar, type OrgNavCounts } from "../components/Sidebar";
import { CommandPalette } from "../components/CommandPalette";
import { OrganizationCard } from "../components/OrganizationCard";
import { CreateOrgModal } from "../components/CreateOrgModal";
import { JoinOrgModal } from "../components/JoinOrgModal";
import { JoinRequestsModal } from "../components/JoinRequestsModal";
import { EditOrgModal } from "../../organizations/components/EditOrgModal";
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
import {
  getBookingStatusMeta,
  getBorrowStatusMeta,
} from "../../organizations/types/OrganizationType";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Icon,
  PageHeader,
  Select,
  Spinner,
  Toast,
  type ToastType,
} from "../../../components/ui";
import type {
  EquipmentBorrowResponse,
  JoinRequestResponse,
  LaboratoryBookingResponse,
  OrganizationInviteResponse,
  OrganizationItemDTO,
  OrganizationJoinRequestEntity,
  OrganizationPrivacy,
  OrganizationRole,
} from "../types/organization";
import { isManagerRole } from "../types/organization";

function canManageOrganization(role: OrganizationRole): boolean {
  return role === "OWNER" || role === "ORGANIZATION_MANAGER";
}

interface UiSettings {
  showPendingBadges: boolean;
  compactCards: boolean;
}

const SETTINGS_STORAGE_KEY = "hikarilab_ui_settings";

function loadUiSettings(): UiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UiSettings>;
      return {
        showPendingBadges: parsed.showPendingBadges ?? true,
        compactCards: parsed.compactCards ?? false,
      };
    }
  } catch {
    // Ignore
  }
  return { showPendingBadges: true, compactCards: false };
}

type FilterTab = "all" | "managed" | "joined";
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

export function HomePage() {
  const { user, signout } = useAuth();
  const { isDark, setTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { id, tab } = useParams<{ id?: string; tab?: string }>();

  // Route-derived active states
  const selectedOrgId = id ? Number(id) : null;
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

  // Core API State
  const [organizations, setOrganizations] = useState<OrganizationItemDTO[]>([]);
  const [directOrg, setDirectOrg] = useState<OrganizationItemDTO | null>(null);
  const [orgCounts, setOrgCounts] = useState<OrgNavCounts>({});
  const [joinRequests, setJoinRequests] = useState<
    OrganizationJoinRequestEntity[]
  >([]);
  const [mySentJoinRequests, setMySentJoinRequests] = useState<
    JoinRequestResponse[]
  >([]);
  const [cancellingJoinReqId, setCancellingJoinReqId] = useState<number | null>(
    null
  );
  const [myInvites, setMyInvites] = useState<OrganizationInviteResponse[]>([]);
  const [myBorrows, setMyBorrows] = useState<EquipmentBorrowResponse[]>([]);
  const [myBookings, setMyBookings] = useState<LaboratoryBookingResponse[]>([]);
  const [uiSettings, setUiSettings] = useState<UiSettings>(loadUiSettings);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Layout
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [privacyFilter, setPrivacyFilter] = useState<
    OrganizationPrivacy | "ALL"
  >("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("name");
  const [orgLayout, setOrgLayout] = useState<"list" | "grid">(() =>
    loadUiSettings().compactCards ? "grid" : "list"
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

  // Global Command Palette & QR Scanner
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);

  // Modals & Feedback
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

  const showToast = useCallback(
    (message: string, type: ToastType = "success") => {
      setToast({ message, type });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3800);
    },
    []
  );

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleLogout = async () => {
    await signout();
    navigate("/signin", { replace: true });
  };

  /**
   * Fetch joined organizations from enriched endpoint (1 request instead of 2N+1)
   * and user's cross-org invites/borrows/bookings in parallel.
   */
  const mapJoinedMembershipToOrgItem = useCallback(
    (m: import("../../organizations/types/OrganizationType").OrganizationUserResponse): OrganizationItemDTO => ({
      id: m.organization_id,
      name: m.organization_name || `Tổ chức #${m.organization_id}`,
      description: m.organization_description || "",
      code: m.organization_code || "LAB",
      privacy: m.organization_privacy || "PRIVATE",
      creator_user_id: m.organization_creator_id || 0,
      created_at: m.organization_created_at || m.joined_at,
      user_role: m.role,
      user_joined_at: m.joined_at,
      creator_display_name: m.organization_creator_display_name || "Chủ nhiệm phòng",
      creator_email: "",
      creator_avatar_url: m.organization_creator_avatar_url || "",
      members_count: m.member_count ?? 1,
      pending_requests_count: m.pending_join_request_count ?? 0,
      theme_color: getThemeForOrg(m.organization_id),
      is_pinned: false,
    }),
    []
  );

  const fetchHomeData = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const { forceRefresh = false, signal } = options ?? {};

      const [joinedRes, invitesRes, borrowsRes, bookingsRes] = await Promise.all([
        fetchWithCache(
          queryKeys.joinedOrgs(),
          (s) => OrganizationUserApi.getJoinedOrganizations(s),
          { staleTimeMs: STALE_TIMES.JOINED_ORGS, forceRefresh, signal }
        ),
        fetchWithCache(
          queryKeys.myInvites(),
          (s) => OrganizationInviteApi.getMyInvites(undefined, s),
          { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh, signal }
        ).catch(() => null),
        fetchWithCache(
          queryKeys.myBorrows(),
          (s) => EquipmentBorrowApi.getMyBorrowsAcrossOrgs(undefined, s),
          { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh, signal }
        ).catch(() => null),
        fetchWithCache(
          queryKeys.myBookings(),
          (s) => LaboratoryBookingApi.getMyBookingsAcrossOrgs(undefined, s),
          { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh, signal }
        ).catch(() => null),
      ]);

      const memberships =
        joinedRes.success && joinedRes.data ? joinedRes.data : [];
      const orgItems = memberships.map(mapJoinedMembershipToOrgItem);

      return {
        orgItems,
        invitesData:
          invitesRes?.success && invitesRes.data ? invitesRes.data : [],
        myBorrowsData:
          borrowsRes?.success && borrowsRes.data ? borrowsRes.data : [],
        myBookingsData:
          bookingsRes?.success && bookingsRes.data ? bookingsRes.data : [],
      };
    },
    [mapJoinedMembershipToOrgItem]
  );

  const refreshOrganizations = useCallback(async () => {
    invalidateQueryCache(queryKeys.joinedOrgs());
    const joinedRes = await fetchWithCache(
      queryKeys.joinedOrgs(),
      (s) => OrganizationUserApi.getJoinedOrganizations(s),
      { staleTimeMs: STALE_TIMES.JOINED_ORGS, forceRefresh: true }
    );
    const memberships =
      joinedRes.success && joinedRes.data ? joinedRes.data : [];
    setOrganizations(memberships.map(mapJoinedMembershipToOrgItem));
  }, [mapJoinedMembershipToOrgItem]);

  const refreshMyInvites = useCallback(async () => {
    invalidateQueryCache(queryKeys.myInvites());
    const res = await fetchWithCache(
      queryKeys.myInvites(),
      (s) => OrganizationInviteApi.getMyInvites(undefined, s),
      { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh: true }
    );
    if (res.success && res.data) {
      setMyInvites(res.data);
    }
  }, []);

  const refreshMyBorrows = useCallback(async () => {
    invalidateQueryCache(queryKeys.myBorrows());
    const res = await fetchWithCache(
      queryKeys.myBorrows(),
      (s) => EquipmentBorrowApi.getMyBorrowsAcrossOrgs(undefined, s),
      { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh: true }
    );
    if (res.success && res.data) {
      setMyBorrows(res.data);
    }
  }, []);

  const refreshMyBookings = useCallback(async () => {
    invalidateQueryCache(queryKeys.myBookings());
    const res = await fetchWithCache(
      queryKeys.myBookings(),
      (s) => LaboratoryBookingApi.getMyBookingsAcrossOrgs(undefined, s),
      { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh: true }
    );
    if (res.success && res.data) {
      setMyBookings(res.data);
    }
  }, []);

  const fetchRequestsData = useCallback(
    async (
      orgList: OrganizationItemDTO[],
      options?: { forceRefresh?: boolean; signal?: AbortSignal }
    ) => {
      const { forceRefresh = false, signal } = options ?? {};
      const managedOrgs = orgList.filter((org) =>
        canManageOrganization(org.user_role)
      );

      const [sentRes, ...orgReqResults] = await Promise.all([
        fetchWithCache(
          queryKeys.myJoinRequests(),
          (s) => OrganizationJoinRequestApi.getMyJoinRequests(undefined, s),
          { staleTimeMs: STALE_TIMES.MY_LISTS, forceRefresh, signal }
        ).catch(() => null),
        ...managedOrgs.map((org) =>
          fetchWithCache(
            queryKeys.orgRequests(org.id),
            (s) => OrganizationJoinRequestApi.getByOrganization(org.id, undefined, s),
            { staleTimeMs: STALE_TIMES.ORG_REQUESTS, forceRefresh, signal }
          ).catch(() => null)
        ),
      ]);

      const allRequests: OrganizationJoinRequestEntity[] = [];
      orgReqResults.forEach((reqRes) => {
        if (reqRes?.success && reqRes.data) {
          reqRes.data.forEach((r) => {
            allRequests.push({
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
            });
          });
        }
      });

      return {
        allRequests,
        sentRequestsData:
          sentRes?.success && sentRes.data ? sentRes.data : [],
      };
    },
    []
  );

  const loadData = useCallback(async () => {
    setIsLoading(true);
    invalidateQueryKeys([
      queryKeys.joinedOrgs(),
      queryKeys.myInvites(),
      queryKeys.myBorrows(),
      queryKeys.myBookings(),
    ]);
    try {
      const {
        orgItems,
        invitesData,
        myBorrowsData,
        myBookingsData,
      } = await fetchHomeData({ forceRefresh: true });
      setOrganizations(orgItems);
      setMyInvites(invitesData);
      setMyBorrows(myBorrowsData);
      setMyBookings(myBookingsData);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Không thể tải dữ liệu tổ chức.";
      showToast(msg, "error");
    } finally {
      setIsLoading(false);
    }
  }, [fetchHomeData, showToast]);

  useEffect(() => {
    const controller = new AbortController();
    fetchHomeData({ signal: controller.signal })
      .then(
        ({
          orgItems,
          invitesData,
          myBorrowsData,
          myBookingsData,
        }) => {
          if (controller.signal.aborted) return;
          setOrganizations(orgItems);
          setMyInvites(invitesData);
          setMyBorrows(myBorrowsData);
          setMyBookings(myBookingsData);
        }
      )
      .catch((err: unknown) => {
        if (isAbortError(err) || controller.signal.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Không thể tải dữ liệu tổ chức.";
        showToast(msg, "error");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [fetchHomeData, showToast]);

  useEffect(() => {
    if (selectedOrgId || !["all", "bookings", "borrows"].includes(activeView)) return;
    const controller = new AbortController();
    const refresh = () => {
      void fetchHomeData({ signal: controller.signal }).then(data => {
        if (controller.signal.aborted) return;
        setMyBookings(data.myBookingsData);
        setMyBorrows(data.myBorrowsData);
      }).catch(() => undefined);
    };
    refresh();
    const timer = window.setInterval(refresh, 60000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [selectedOrgId, activeView, fetchHomeData]);

  // Lazy-load join requests only when user enters the /requests view
  useEffect(() => {
    if (activeView !== "requests" || isLoading) {
      return;
    }
    const controller = new AbortController();
    fetchRequestsData(organizations, { signal: controller.signal })
      .then(({ allRequests, sentRequestsData }) => {
        if (controller.signal.aborted) return;
        setJoinRequests(allRequests);
        setMySentJoinRequests(sentRequestsData);
      })
      .catch(() => {
        // Ignore aborts / single-call errors
      });
    return () => {
      controller.abort();
    };
  }, [activeView, isLoading, organizations, fetchRequestsData]);

  // Handlers for organization actions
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
        await refreshOrganizations();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Tạo tổ chức thất bại.";
      showToast(msg, "error");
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
        invalidateQueryKeys([queryKeys.joinedOrgs(), queryKeys.myJoinRequests()]);
        if (res.data.status === "JOINED") {
          await refreshOrganizations();
        } else if (activeView === "requests") {
          const { allRequests, sentRequestsData } = await fetchRequestsData(
            organizations,
            { forceRefresh: true }
          );
          setJoinRequests(allRequests);
          setMySentJoinRequests(sentRequestsData);
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Tham gia tổ chức thất bại.";
      showToast(msg, "error");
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
    setOrganizations((prev) =>
      prev.map((org) =>
        org.id === orgId ? { ...org, is_pinned: !org.is_pinned } : org
      )
    );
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
          ]);
        }
        await refreshOrganizations();
        if (activeView === "requests") {
          const { allRequests, sentRequestsData } = await fetchRequestsData(
            organizations,
            { forceRefresh: true }
          );
          setJoinRequests(allRequests);
          setMySentJoinRequests(sentRequestsData);
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Phê duyệt thất bại.";
      showToast(msg, "error");
    }
  };

  const handleRejectRequest = async (requestId: number, reason: string) => {
    try {
      const res = await OrganizationJoinRequestApi.reject(requestId, reason);
      if (res.success) {
        showToast("Đã từ chối yêu cầu gia nhập.", "info");
        if (res.data?.organization_id) {
          invalidateQueryKeys([
            queryKeys.orgPrefix(res.data.organization_id),
            queryKeys.joinedOrgs(),
          ]);
        }
        await refreshOrganizations();
        if (activeView === "requests") {
          const { allRequests, sentRequestsData } = await fetchRequestsData(
            organizations,
            { forceRefresh: true }
          );
          setJoinRequests(allRequests);
          setMySentJoinRequests(sentRequestsData);
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Từ chối yêu cầu thất bại.";
      showToast(msg, "error");
    }
  };

  const handleApproveInvite = async (inviteId: number) => {
    try {
      const res = await OrganizationInviteApi.approve(inviteId);
      if (res.success) {
        showToast("Đã chấp nhận lời mời và gia nhập tổ chức thành công!");
        await Promise.all([refreshOrganizations(), refreshMyInvites()]);
      } else {
        showToast(res.message || "Chấp nhận lời mời thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Chấp nhận lời mời thất bại.";
      showToast(msg, "error");
    }
  };

  const handleRejectInvite = async (inviteId: number) => {
    try {
      const res = await OrganizationInviteApi.reject(inviteId);
      if (res.success) {
        showToast("Đã từ chối lời mời tham gia tổ chức.", "info");
        await refreshMyInvites();
      } else {
        showToast(res.message || "Từ chối lời mời thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Từ chối lời mời thất bại.";
      showToast(msg, "error");
    }
  };

  // If accessing a lab by URL directly that wasn't in organizations state yet, fetch it
  useEffect(() => {
    if (!selectedOrgId) {
      return;
    }

    const found = organizations.find((o) => o.id === selectedOrgId);
    if (found || isLoading) {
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
        queryKeys.orgMembers(selectedOrgId),
        (s) => OrganizationUserApi.getMembers(selectedOrgId, s),
        { staleTimeMs: STALE_TIMES.ORG_MEMBERS, signal: controller.signal }
      ).catch(() => null),
    ])
      .then(([res, memRes]) => {
        if (controller.signal.aborted) return;
        if (res.success && res.data) {
          const orgData = res.data;
          let membersCount = 1;
          let userRole: OrganizationRole = "MEMBER";
          let userJoinedAt = new Date().toISOString();

          if (memRes?.success && memRes.data) {
            membersCount = memRes.data.length;
            const myMem = memRes.data.find((m) => m.user_id === user?.id);
            if (myMem) {
              userRole = myMem.role;
              userJoinedAt = myMem.joined_at;
            }
          }

          setDirectOrg({
            id: orgData.id,
            name: orgData.name,
            description: orgData.description || "",
            code: orgData.code,
            privacy: orgData.privacy || "PRIVATE",
            creator_user_id: orgData.creator_id || 0,
            created_at: orgData.created_at,
            user_role: userRole,
            user_joined_at: userJoinedAt,
            creator_display_name:
              orgData.creator?.display_name ||
              orgData.creator?.username ||
              "Chủ nhiệm phòng",
            creator_email: orgData.creator?.email || "",
            creator_avatar_url: orgData.creator?.avatar_url || "",
            members_count: membersCount,
            pending_requests_count: 0,
            theme_color: getThemeForOrg(orgData.id),
            is_pinned: false,
          });
        }
      })
      .catch(() => {
        // Ignore
      });

    return () => {
      controller.abort();
    };
  }, [selectedOrgId, organizations, isLoading, user?.id]);

  const accessedOrg = useMemo(() => {
    if (!selectedOrgId) return null;
    return organizations.find((o) => o.id === selectedOrgId) || directOrg;
  }, [organizations, selectedOrgId, directOrg]);

  const filteredOrganizations = useMemo(() => {
    return organizations
      .filter((org) => {
        if (filterTab === "managed" && !isManagerRole(org.user_role))
          return false;
        if (filterTab === "joined" && org.user_role !== "MEMBER") return false;
        if (privacyFilter !== "ALL" && org.privacy !== privacyFilter)
          return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchName = org.name.toLowerCase().includes(q);
          const matchCode = org.code.toLowerCase().includes(q);
          const matchDesc = org.description.toLowerCase().includes(q);
          const matchCreator = (org.creator_display_name || "")
            .toLowerCase()
            .includes(q);
          return matchName || matchCode || matchDesc || matchCreator;
        }

        return true;
      })
      .sort((a, b) => {
        if (a.is_pinned && !b.is_pinned) return -1;
        if (!a.is_pinned && b.is_pinned) return 1;

        if (sortBy === "name") return a.name.localeCompare(b.name, "vi");
        if (sortBy === "members") return b.members_count - a.members_count;
        if (sortBy === "joined_at") {
          return (
            new Date(b.user_joined_at).getTime() -
            new Date(a.user_joined_at).getTime()
          );
        }
        return 0;
      });
  }, [organizations, filterTab, privacyFilter, searchQuery, sortBy]);

  const managedCount = useMemo(
    () => organizations.filter((o) => isManagerRole(o.user_role)).length,
    [organizations]
  );
  const joinedCount = useMemo(
    () => organizations.filter((o) => o.user_role === "MEMBER").length,
    [organizations]
  );

  const totalPendingRequests = useMemo(() => {
    if (!uiSettings.showPendingBadges) return 0;
    return organizations
      .filter((o) => canManageOrganization(o.user_role))
      .reduce((sum, o) => sum + (o.pending_requests_count || 0), 0);
  }, [organizations, uiSettings.showPendingBadges]);

  const totalPendingInvites = useMemo(() => {
    return myInvites.filter((inv) => inv.status === "PENDING").length;
  }, [myInvites]);

  const activeBorrowsList = useMemo(() => {
    return myBorrows.filter(
      (b) =>
        b.status === "PENDING" ||
        b.status === "APPROVED" ||
        b.status === "HANDED_OVER" ||
        b.status === "OVERDUE"
    );
  }, [myBorrows]);

  const overdueBorrowsCount = useMemo(
    () => myBorrows.filter((b) => b.status === "OVERDUE").length,
    [myBorrows]
  );

  const activeBookingsList = useMemo(() => {
    return myBookings.filter(
      (b) =>
        b.status === "PENDING" ||
        b.status === "APPROVED" ||
        b.status === "IN_USE"
    );
  }, [myBookings]);

  const pendingJoinRequests = useMemo(
    () => joinRequests.filter((r) => r.status === "PENDING"),
    [joinRequests]
  );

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

    if (selectedOrgId !== null && accessedOrg) {
      const orgSeg: BreadcrumbSegment = {
        label: accessedOrg.name,
        onClick: () => navigate(`/laboratories/${accessedOrg.id}`),
      };
      if (activeTab === "overview") {
        return [root, orgSeg];
      }
      return [root, orgSeg, { label: ORG_TAB_LABELS[activeTab] }];
    }

    return [root, { label: "Tổng quan" }];
  }, [activeView, selectedOrgId, accessedOrg, activeTab, navigate]);

  const handleCancelMyJoinRequest = async (requestId: number) => {
    setCancellingJoinReqId(requestId);
    try {
      const res = await OrganizationJoinRequestApi.cancel(requestId);
      if (res.success) {
        showToast("Đã hủy yêu cầu gia nhập tổ chức.", "info");
        invalidateQueryCache(queryKeys.myJoinRequests());
        setMySentJoinRequests((prev) =>
          prev.map((r) => (r.id === requestId ? { ...r, status: "CANCELLED" } : r))
        );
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

  const updateUiSettings = (patch: Partial<UiSettings>) => {
    setUiSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    if (patch.compactCards !== undefined) {
      setOrgLayout(patch.compactCards ? "grid" : "list");
    }
    showToast("Đã lưu cài đặt giao diện.", "info");
  };

  return (
    <div
      className="lg-root lg-app min-h-dvh bg-canvas-subtle text-ink flex items-start"
      data-density="product"
    >
      <Sidebar
        organizations={organizations}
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
          if (view === "requests") {
            navigate("/requests");
          } else if (view === "invites") {
            navigate("/invites");
          } else if (view === "borrows") {
            navigate("/borrows");
          } else if (view === "bookings") {
            navigate("/bookings");
          } else if (view === "settings") {
            navigate("/settings");
          } else if (view === "profile") {
            navigate("/profile");
          } else {
            navigate("/");
          }
        }}
        onOpenMobileMenu={() => setIsSidebarOpen(true)}
        onOpenCreateModal={() => setIsCreateModalOpen(true)}
        onOpenJoinModal={() => setIsJoinModalOpen(true)}
        totalPendingRequests={totalPendingRequests}
        totalPendingInvites={totalPendingInvites}
        totalActiveBorrows={activeBorrowsList.length}
        totalActiveBookings={activeBookingsList.length}
      />

      {/* Main Content Column */}
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <Header
          user={user}
          onLogout={handleLogout}
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          isSidebarOpen={isSidebarOpen}
          breadcrumbs={breadcrumbs}
          onOpenCommandPalette={() => setIsCommandOpen(true)}
          onOpenQrScanner={() => setIsQrScannerOpen(true)}
          onOpenCreateModal={() => setIsCreateModalOpen(true)}
          onOpenJoinModal={() => setIsJoinModalOpen(true)}
          onNavigateSettings={() => navigate("/settings")}
          onNavigateProfile={() => navigate("/profile")}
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
                  title="Hộp thư tổ chức"
                  description="Phê duyệt yêu cầu xin gia nhập các tổ chức bạn quản lý hoặc theo dõi yêu cầu đã gửi"
                  actions={
                    <div className="flex flex-wrap items-center gap-2">
                      <SegmentedControl<"requests" | "invites">
                        aria-label="Chuyển mục hộp thư"
                        size="sm"
                        value="requests"
                        onChange={(val) =>
                          navigate(val === "invites" ? "/invites" : "/requests")
                        }
                        options={[
                          { value: "requests", label: "Yêu cầu gia nhập" },
                          { value: "invites", label: "Lời mời tham gia" },
                        ]}
                      />
                      <Button
                        variant="outlined"
                        size="sm"
                        icon="arrow_back"
                        onClick={() => navigate("/")}
                      >
                        Tổng quan
                      </Button>
                    </div>
                  }
                />

                <UICard padded={false}>
                  <div className="border-b border-hairline px-card-ui py-3.5">
                    <UICardHeader
                      title={`Yêu cầu chờ bạn duyệt (${pendingJoinRequests.length})`}
                      caption="Các yêu cầu gửi tới tổ chức bạn có quyền quản lý"
                      className="mb-0"
                    />
                  </div>
                  {pendingJoinRequests.length > 0 ? (
                    <div className="divide-y divide-hairline">
                      {pendingJoinRequests.map((req) => {
                        const org = organizations.find(
                          (o) => o.id === req.organization_id
                        );
                        const requesterName =
                          req.creator_user_name ||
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
                                    {req.creator_user_email}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-ui-subhead">
                                  <span className="font-medium text-accent-strong">
                                    {org?.name ||
                                      `Tổ chức #${req.organization_id}`}
                                  </span>
                                  {org?.code && (
                                    <Badge tone="neutral" mono>
                                      {org.code}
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
                                onClick={() =>
                                  handleRejectRequest(req.id, "Từ chối")
                                }
                              >
                                Từ chối
                              </Button>
                              <Button
                                variant="filled"
                                size="sm"
                                icon="check"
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

                {/* My Sent Join Requests */}
                <UICard padded={false}>
                  <div className="border-b border-hairline px-card-ui py-3.5">
                    <UICardHeader
                      title={`Yêu cầu tham gia tôi đã gửi (${mySentJoinRequests.length})`}
                      caption="Theo dõi trạng thái hoặc hủy các yêu cầu đang chờ duyệt"
                      className="mb-0"
                    />
                  </div>

                  {mySentJoinRequests.length > 0 ? (
                    <div className="divide-y divide-hairline">
                      {mySentJoinRequests.map((req) => (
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
                              {new Date(req.created_at).toLocaleString("vi-VN", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                            </div>
                          </div>

                          {req.status === "PENDING" && (
                            <Button
                              variant="danger-text"
                              size="sm"
                              icon="close"
                              loading={cancellingJoinReqId === req.id}
                              disabled={cancellingJoinReqId === req.id}
                              onClick={() => handleCancelMyJoinRequest(req.id)}
                            >
                              Hủy yêu cầu
                            </Button>
                          )}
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

            {/* View: User Received Invitations */}
            {activeView === "invites" && (
              <MyInvitesView
                invites={myInvites}
                isLoading={isLoading}
                onBack={() => navigate("/")}
                onSwitchTab={(t) =>
                  navigate(t === "requests" ? "/requests" : "/invites")
                }
                onApprove={handleApproveInvite}
                onReject={handleRejectInvite}
              />
            )}

            {/* View: My Equipment Borrows */}
            {activeView === "borrows" && (
              <MyBorrowsView
                borrows={myBorrows}
                isLoading={isLoading}
                onBack={() => navigate("/")}
                onSwitchTab={(t) =>
                  navigate(t === "bookings" ? "/bookings" : "/borrows")
                }
                onRefresh={refreshMyBorrows}
                onOpenOrgBorrows={(orgId) =>
                  navigate(`/laboratories/${orgId}/borrows`)
                }
                onShowToast={showToast}
              />
            )}

            {/* View: My Laboratory Bookings */}
            {activeView === "bookings" && (
              <MyBookingsView
                bookings={myBookings}
                isLoading={isLoading}
                onBack={() => navigate("/")}
                onSwitchTab={(t) =>
                  navigate(t === "borrows" ? "/borrows" : "/bookings")
                }
                onRefresh={refreshMyBookings}
                onOpenOrgBookings={(orgId) =>
                  navigate(`/laboratories/${orgId}/bookings`)
                }
                onShowToast={showToast}
              />
            )}

            {/* View: Settings */}
            {activeView === "settings" && (
              <div className="mx-auto max-w-3xl space-y-6">
                <PageHeader
                  title="Cài đặt hệ thống"
                  description="Tùy chỉnh giao diện sáng/tối, huy hiệu thông báo và bố cục danh sách tổ chức"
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

                <UICard padded={false} className="divide-y divide-hairline">
                  <div className="p-card-ui">
                    <Switch
                      checked={isDark}
                      onChange={(checked) => setTheme(checked ? "dark" : "light")}
                      label="Giao diện tối (Dark Mode)"
                      description="Chuyển đổi bảng màu nền tối tương phản cao cho môi trường ánh sáng yếu."
                    />
                  </div>
                  <div className="p-card-ui">
                    <Switch
                      checked={uiSettings.showPendingBadges}
                      onChange={(checked) =>
                        updateUiSettings({ showPendingBadges: checked })
                      }
                      label="Hiển thị bộ đếm yêu cầu chờ duyệt"
                      description="Hiển thị số lượng yêu cầu gia nhập chờ duyệt trên thanh điều hướng và thẻ tổ chức."
                    />
                  </div>
                  <div className="p-card-ui">
                    <Switch
                      checked={uiSettings.compactCards}
                      onChange={(checked) =>
                        updateUiSettings({ compactCards: checked })
                      }
                      label="Mặc định hiển thị dạng lưới thẻ"
                      description="Hiển thị danh sách tổ chức dạng lưới thẻ thay cho bảng danh sách chi tiết."
                    />
                  </div>
                </UICard>
              </div>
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
              (selectedOrgId !== null ? (
                isLoading && !accessedOrg ? (
                  <div className="flex flex-col items-center justify-center space-y-3 py-16 text-ink-2">
                    <Spinner size="lg" className="text-accent-strong" />
                    <p className="text-ui-body font-medium">
                      Đang tải thông tin tổ chức…
                    </p>
                  </div>
                ) : accessedOrg ? (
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
                ) : (
                  <UICard>
                    <EmptyState
                      icon="error"
                      tone="danger"
                      title="Không tìm thấy tổ chức"
                      description={`Tổ chức với mã số #${selectedOrgId} không tồn tại hoặc bạn chưa được thêm vào tổ chức này.`}
                      actions={
                        <Button
                          variant="filled"
                          icon="arrow_back"
                          onClick={() => navigate("/")}
                        >
                          Quay lại danh sách tổ chức
                        </Button>
                      }
                    />
                  </UICard>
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
                      <span className="inline-flex items-center gap-1.5 text-ui-subhead font-semibold text-ink">
                        <Icon
                          name="bolt"
                          size={15}
                          className="text-warning-text"
                        />
                        Cần xử lý:
                      </span>
                      {overdueBorrowsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => navigate("/borrows")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-ui-control bg-danger/[0.1] px-2.5 py-1 text-ui-caption font-medium text-danger-text hover:bg-danger/[0.16]"
                        >
                          <span>{overdueBorrowsCount} thiết bị quá hạn trả</span>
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
                          <span>{totalPendingInvites} lời mời tham gia mới</span>
                          <Icon name="chevron_right" size={13} />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Two-Column Workspace Layout */}
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
                    {/* Main Column: Organizations Directory */}
                    <div className="min-w-0 space-y-3">
                      {/* Directory Toolbar */}
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                          <SegmentedControl<FilterTab>
                            aria-label="Lọc tổ chức theo vai trò"
                            size="sm"
                            value={filterTab}
                            onChange={setFilterTab}
                            options={[
                              {
                                value: "all",
                                label: `Tất cả (${organizations.length})`,
                              },
                              {
                                value: "managed",
                                label: `Quản lý (${managedCount})`,
                              },
                              {
                                value: "joined",
                                label: `Thành viên (${joinedCount})`,
                              },
                            ]}
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="w-full sm:w-48">
                            <SearchField
                              value={searchQuery}
                              onChange={setSearchQuery}
                              placeholder="Lọc tổ chức, mã…"
                            />
                          </div>

                          <Select
                            size="sm"
                            aria-label="Lọc theo phạm vi truy cập"
                            value={privacyFilter}
                            onChange={(e) =>
                              setPrivacyFilter(
                                e.target.value as OrganizationPrivacy | "ALL"
                              )
                            }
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
                            onChange={(e) =>
                              setSortBy(e.target.value as SortOption)
                            }
                            options={[
                              { value: "name", label: "Tên A-Z" },
                              { value: "members", label: "Thành viên" },
                              { value: "joined_at", label: "Mới tham gia" },
                            ]}
                          />

                          {/* View Layout Toggle */}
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
                                "grid size-6.5 cursor-pointer place-items-center rounded-[4px] transition-colors",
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
                                "grid size-6.5 cursor-pointer place-items-center rounded-[4px] transition-colors",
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
                      {isLoading ? (
                        <UICard className="flex flex-col items-center justify-center space-y-3 py-16 text-ink-2">
                          <Spinner size="lg" className="text-accent-strong" />
                          <p className="text-ui-body font-medium">
                            Đang tải danh sách tổ chức…
                          </p>
                        </UICard>
                      ) : filteredOrganizations.length > 0 ? (
                        orgLayout === "list" ? (
                          <UICard padded={false} className="divide-y divide-hairline">
                            {filteredOrganizations.map((org) => (
                              <OrganizationCard
                                key={org.id}
                                layout="list"
                                organization={org}
                                onEnter={(o) => navigate(`/laboratories/${o.id}`)}
                                onCopyCode={handleCopyCode}
                                onViewRequests={handleOpenRequestsModal}
                                onViewMembers={handleOpenMembersModal}
                                onEditOrg={handleOpenEditModal}
                                onTogglePin={handleTogglePin}
                              />
                            ))}
                          </UICard>
                        ) : (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {filteredOrganizations.map((org) => (
                              <OrganizationCard
                                key={org.id}
                                layout="grid"
                                organization={org}
                                onEnter={(o) => navigate(`/laboratories/${o.id}`)}
                                onCopyCode={handleCopyCode}
                                onViewRequests={handleOpenRequestsModal}
                                onViewMembers={handleOpenMembersModal}
                                onEditOrg={handleOpenEditModal}
                                onTogglePin={handleTogglePin}
                              />
                            ))}
                          </div>
                        )
                      ) : organizations.length === 0 ? (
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
                      {/* Compact Stats */}
                      <UICard className="grid grid-cols-3 gap-3 p-4">
                        <div>
                          <div className="text-ui-caption text-ink-2">Tổ chức</div>
                          <div className="mt-0.5 text-ui-title-1 tabular-nums text-ink">
                            {organizations.length}
                          </div>
                        </div>
                        <div className="border-l border-hairline pl-3">
                          <div className="text-ui-caption text-ink-2">Quản lý</div>
                          <div className="mt-0.5 text-ui-title-1 tabular-nums text-ink">
                            {managedCount}
                          </div>
                        </div>
                        <div className="border-l border-hairline pl-3">
                          <div className="text-ui-caption text-ink-2">Phiếu mở</div>
                          <div className="mt-0.5 text-ui-title-1 tabular-nums text-ink">
                            {activeBorrowsList.length +
                              activeBookingsList.length}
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
                            Xem tất cả ({myBookings.length})
                          </button>
                        </div>

                        {activeBookingsList.length > 0 ? (
                          <div className="divide-y divide-hairline">
                            {activeBookingsList.slice(0, 4).map((b) => {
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
                                      {new Date(b.start_at).toLocaleString(
                                        "vi-VN",
                                        {
                                          dateStyle: "short",
                                          timeStyle: "short",
                                        }
                                      )}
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
                            Xem tất cả ({myBorrows.length})
                          </button>
                        </div>

                        {activeBorrowsList.length > 0 ? (
                          <div className="divide-y divide-hairline">
                            {activeBorrowsList.slice(0, 4).map((b) => {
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
                                      {new Date(b.end_at).toLocaleString(
                                        "vi-VN",
                                        {
                                          dateStyle: "short",
                                          timeStyle: "short",
                                        }
                                      )}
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
        organizations={organizations}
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
        requests={joinRequests}
        onApprove={handleApproveRequest}
        onReject={handleRejectRequest}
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
