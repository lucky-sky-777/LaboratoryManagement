import { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate, useParams, useLocation } from "react-router";
import { useAuth } from "../../auth/context/AuthContext";
import { Header } from "../components/Header";
import { Sidebar } from "../components/Sidebar";
import { OrganizationCard } from "../components/OrganizationCard";
import { CreateOrgModal } from "../components/CreateOrgModal";
import { JoinOrgModal } from "../components/JoinOrgModal";
import { JoinRequestsModal } from "../components/JoinRequestsModal";
import { EditOrgModal } from "../../organizations/components/EditOrgModal";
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
  Avatar,
  Badge,
  Button,
  EmptyState,
  FilterChip,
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
  "emerald",
  "blue",
  "indigo",
  "purple",
  "amber",
  "teal",
];

function getThemeForOrg(
  orgId: number
): NonNullable<OrganizationItemDTO["theme_color"]> {
  return THEME_COLORS[Math.abs(orgId) % THEME_COLORS.length];
}

export function HomePage() {
  const { user, signout } = useAuth();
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

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [privacyFilter, setPrivacyFilter] = useState<
    OrganizationPrivacy | "ALL"
  >("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("name");
  const [isSidebarOpen, setIsSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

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

  const handleLogout = async () => {
    await signout();
    navigate("/signin", { replace: true });
  };

  /**
   * Fetch all organizations and related join requests from real backend APIs
   */
  const fetchHomeData = useCallback(async () => {
    const joinedRes = await OrganizationUserApi.getJoinedOrganizations();
    const memberships =
      joinedRes.success && joinedRes.data ? joinedRes.data : [];

    const orgItems: OrganizationItemDTO[] = await Promise.all(
      memberships.map(async (m) => {
        let orgDetail = null;
        let membersCount = 1;
        let pendingRequestsCount = 0;

        try {
          const orgRes = await OrganizationApi.getById(m.organization_id);
          if (orgRes.success && orgRes.data) {
            orgDetail = orgRes.data;
          }
        } catch {
          // Ignore single fetch failure
        }

        try {
          const membersRes = await OrganizationUserApi.getMembers(
            m.organization_id
          );
          if (membersRes.success && membersRes.data) {
            membersCount = membersRes.data.length;
          }
        } catch {
          // Ignore
        }

        if (canManageOrganization(m.role)) {
          try {
            const reqRes = await OrganizationJoinRequestApi.getByOrganization(
              m.organization_id
            );
            if (reqRes.success && reqRes.data) {
              pendingRequestsCount = reqRes.data.filter(
                (r) => r.status === "PENDING"
              ).length;
            }
          } catch {
            // Ignore
          }
        }

        return {
          id: m.organization_id,
          name: orgDetail?.name || `Tổ chức #${m.organization_id}`,
          description: orgDetail?.description || "",
          code: orgDetail?.code || "LAB",
          privacy: orgDetail?.privacy || "PRIVATE",
          creator_user_id: orgDetail?.creator_id || 0,
          created_at: orgDetail?.created_at || m.joined_at,
          user_role: m.role,
          user_joined_at: m.joined_at,
          creator_display_name:
            orgDetail?.creator?.display_name ||
            orgDetail?.creator?.username ||
            "Chủ nhiệm phòng",
          creator_email: orgDetail?.creator?.email || "",
          creator_avatar_url: orgDetail?.creator?.avatar_url || "",
          members_count: membersCount,
          pending_requests_count: pendingRequestsCount,
          theme_color: getThemeForOrg(m.organization_id),
          is_pinned: false,
        };
      })
    );

    const allRequests: OrganizationJoinRequestEntity[] = [];
    await Promise.all(
      orgItems.map(async (org) => {
        try {
          if (!canManageOrganization(org.user_role)) return;
          const reqRes = await OrganizationJoinRequestApi.getByOrganization(
            org.id
          );
          if (reqRes.success && reqRes.data) {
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
        } catch {
          // Ignore
        }
      })
    );

    let invitesData: OrganizationInviteResponse[] = [];
    try {
      const myInvitesRes = await OrganizationInviteApi.getMyInvites();
      if (myInvitesRes.success && myInvitesRes.data) {
        invitesData = myInvitesRes.data;
      }
    } catch {
      // Ignore
    }

    let sentRequestsData: JoinRequestResponse[] = [];
    try {
      const myReqRes = await OrganizationJoinRequestApi.getMyJoinRequests();
      if (myReqRes.success && myReqRes.data) {
        sentRequestsData = myReqRes.data;
      }
    } catch {
      // Ignore
    }

    let myBorrowsData: EquipmentBorrowResponse[] = [];
    try {
      const myBorrowsRes = await EquipmentBorrowApi.getMyBorrowsAcrossOrgs();
      if (myBorrowsRes.success && myBorrowsRes.data) {
        myBorrowsData = myBorrowsRes.data;
      }
    } catch {
      // Ignore
    }

    let myBookingsData: LaboratoryBookingResponse[] = [];
    try {
      const myBookingsRes = await LaboratoryBookingApi.getMyBookingsAcrossOrgs();
      if (myBookingsRes.success && myBookingsRes.data) {
        myBookingsData = myBookingsRes.data;
      }
    } catch {
      // Ignore
    }

    return {
      orgItems,
      allRequests,
      invitesData,
      sentRequestsData,
      myBorrowsData,
      myBookingsData,
    };
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const {
        orgItems,
        allRequests,
        invitesData,
        sentRequestsData,
        myBorrowsData,
        myBookingsData,
      } = await fetchHomeData();
      setOrganizations(orgItems);
      setJoinRequests(allRequests);
      setMyInvites(invitesData);
      setMySentJoinRequests(sentRequestsData);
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
    let active = true;
    fetchHomeData()
      .then(
        ({
          orgItems,
          allRequests,
          invitesData,
          sentRequestsData,
          myBorrowsData,
          myBookingsData,
        }) => {
          if (!active) return;
          setOrganizations(orgItems);
          setJoinRequests(allRequests);
          setMyInvites(invitesData);
          setMySentJoinRequests(sentRequestsData);
          setMyBorrows(myBorrowsData);
          setMyBookings(myBookingsData);
        }
      )
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Không thể tải dữ liệu tổ chức.";
        showToast(msg, "error");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchHomeData, showToast]);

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
        await loadData();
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
        await loadData();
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
        await loadData();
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
        await loadData();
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
        await loadData();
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
        await loadData();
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

    let active = true;
    OrganizationApi.getById(selectedOrgId)
      .then(async (res) => {
        if (!active) return;
        if (res.success && res.data) {
          const orgData = res.data;
          let membersCount = 1;
          let userRole: OrganizationRole = "MEMBER";

          try {
            const memRes = await OrganizationUserApi.getMembers(selectedOrgId);
            if (memRes.success && memRes.data) {
              membersCount = memRes.data.length;
              const myMem = memRes.data.find((m) => m.user_id === user?.id);
              if (myMem) {
                userRole = myMem.role;
              }
            }
          } catch {
            // Ignore
          }

          if (!active) return;
          setDirectOrg({
            id: orgData.id,
            name: orgData.name,
            description: orgData.description || "",
            code: orgData.code,
            privacy: orgData.privacy || "PRIVATE",
            creator_user_id: orgData.creator_id || 0,
            created_at: orgData.created_at,
            user_role: userRole,
            user_joined_at: orgData.created_at,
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
      active = false;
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

  const totalActiveBorrows = useMemo(() => {
    return myBorrows.filter(
      (b) =>
        b.status === "PENDING" ||
        b.status === "APPROVED" ||
        b.status === "HANDED_OVER" ||
        b.status === "OVERDUE"
    ).length;
  }, [myBorrows]);

  const totalActiveBookings = useMemo(() => {
    return myBookings.filter(
      (b) =>
        b.status === "PENDING" ||
        b.status === "APPROVED" ||
        b.status === "IN_USE"
    ).length;
  }, [myBookings]);

  const pendingJoinRequests = useMemo(
    () => joinRequests.filter((r) => r.status === "PENDING"),
    [joinRequests]
  );

  const handleCancelMyJoinRequest = async (requestId: number) => {
    setCancellingJoinReqId(requestId);
    try {
      const res = await OrganizationJoinRequestApi.cancel(requestId);
      if (res.success) {
        showToast("Đã hủy yêu cầu gia nhập tổ chức.", "info");
        await loadData();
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
    showToast("Đã lưu cài đặt giao diện.", "info");
  };

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)] flex flex-col antialiased">
      {/* Top Navigation Header */}
      <Header
        user={user}
        onLogout={handleLogout}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        isSidebarOpen={isSidebarOpen}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenCreateModal={() => setIsCreateModalOpen(true)}
        onOpenJoinModal={() => setIsJoinModalOpen(true)}
        onNavigateHome={() => navigate("/")}
        onNavigateSettings={() => navigate("/settings")}
        onNavigateProfile={() => navigate("/profile")}
      />

      {/* Main Workspace Split */}
      <div className="flex flex-1 items-start">
        <Sidebar
          organizations={organizations}
          isOpen={isSidebarOpen}
          onCloseMobile={() => setIsSidebarOpen(false)}
          selectedOrgId={selectedOrgId}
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
          totalPendingRequests={totalPendingRequests}
          totalPendingInvites={totalPendingInvites}
          totalActiveBorrows={totalActiveBorrows}
          totalActiveBookings={totalActiveBookings}
        />

        {/* Right Main Content */}
        <main className="flex-1 w-full min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto max-w-7xl">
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
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-ink)]">
                      Quản lý yêu cầu gia nhập
                    </h1>
                    <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                      Phê duyệt hoặc từ chối người dùng xin tham gia các tổ chức mà bạn quản lý
                    </p>
                  </div>
                  <Button
                    variant="outlined"
                    size="sm"
                    icon="arrow_back"
                    onClick={() => navigate("/")}
                  >
                    Về danh sách tổ chức
                  </Button>
                </div>

                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs">
                  {pendingJoinRequests.length > 0 ? (
                    <div className="space-y-3">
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
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-4"
                          >
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              <Avatar
                                name={requesterName}
                                size="md"
                                bgClassName="bg-[#18211C] text-white"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-[var(--color-ink)] break-words">
                                    {requesterName}
                                  </span>
                                  <span className="text-xs text-[var(--color-ink-muted)] overflow-wrap-anywhere">
                                    {req.creator_user_email}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-medium text-[var(--color-brand)]">
                                    {org?.name ||
                                      `Tổ chức #${req.organization_id}`}
                                  </span>
                                  {org?.code && (
                                    <Badge tone="neutral" mono>
                                      {org.code}
                                    </Badge>
                                  )}
                                </div>
                                <p className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-ink-secondary)]">
                                  &ldquo;
                                  {req.message || "Không có lời nhắn đi kèm."}
                                  &rdquo;
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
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
                      className="border-0 py-10"
                    />
                  )}
                </div>

                {/* My Sent Join Requests */}
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-[var(--color-ink)]">
                      Yêu cầu tham gia tôi đã gửi ({mySentJoinRequests.length})
                    </h2>
                    <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                      Theo dõi trạng thái hoặc hủy các yêu cầu đang chờ duyệt
                    </p>
                  </div>

                  {mySentJoinRequests.length > 0 ? (
                    <div className="space-y-3">
                      {mySentJoinRequests.map((req) => (
                        <div
                          key={req.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-4"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-[var(--color-ink)]">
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
                              <p className="text-xs text-[var(--color-ink-secondary)]">
                                &ldquo;{req.message}&rdquo;
                              </p>
                            )}
                            {req.status === "REJECTED" && req.reject_reason && (
                              <p className="text-xs text-[var(--color-danger-ink)]">
                                Lý do từ chối: {req.reject_reason}
                              </p>
                            )}
                            <div className="text-[11px] text-[var(--color-ink-muted)] tabular-nums">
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
                      className="border-0 py-8"
                    />
                  )}
                </div>
              </div>
            )}

            {/* View: User Received Invitations */}
            {activeView === "invites" && (
              <MyInvitesView
                invites={myInvites}
                isLoading={isLoading}
                onBack={() => navigate("/")}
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
                onRefresh={loadData}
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
                onRefresh={loadData}
                onOpenOrgBookings={(orgId) =>
                  navigate(`/laboratories/${orgId}/bookings`)
                }
                onShowToast={showToast}
              />
            )}

            {/* View: Settings */}
            {activeView === "settings" && (
              <div className="space-y-5 max-w-3xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-ink)]">
                      Cài đặt hệ thống HikariLab
                    </h1>
                    <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                      Tùy chỉnh hiển thị huy hiệu và giao diện làm việc trên trình duyệt
                    </p>
                  </div>
                  <Button
                    variant="outlined"
                    size="sm"
                    icon="arrow_back"
                    onClick={() => navigate("/")}
                  >
                    Về danh sách tổ chức
                  </Button>
                </div>

                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] divide-y divide-[var(--color-border)] shadow-2xs">
                  <label className="flex items-start justify-between gap-4 p-5 cursor-pointer hover:bg-[var(--color-canvas)]/60 transition-colors">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--color-ink)]">
                        Hiển thị huy hiệu yêu cầu chờ duyệt
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--color-ink-muted)] leading-relaxed">
                        Hiển thị số lượng yêu cầu gia nhập chờ duyệt trên thanh điều hướng bên trái.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={uiSettings.showPendingBadges}
                      onChange={(e) =>
                        updateUiSettings({
                          showPendingBadges: e.target.checked,
                        })
                      }
                      className="mt-0.5 h-4.5 w-4.5 shrink-0 rounded accent-[var(--color-brand)] cursor-pointer"
                    />
                  </label>

                  <label className="flex items-start justify-between gap-4 p-5 cursor-pointer hover:bg-[var(--color-canvas)]/60 transition-colors">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--color-ink)]">
                        Giao diện thẻ tổ chức thu gọn
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--color-ink-muted)] leading-relaxed">
                        Tăng số cột hiển thị danh sách tổ chức trên màn hình lớn.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={uiSettings.compactCards}
                      onChange={(e) =>
                        updateUiSettings({ compactCards: e.target.checked })
                      }
                      className="mt-0.5 h-4.5 w-4.5 shrink-0 rounded accent-[var(--color-brand)] cursor-pointer"
                    />
                  </label>
                </div>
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
                  <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-20 text-[var(--color-ink-muted)] space-y-3">
                    <Spinner size="lg" className="text-[var(--color-brand)]" />
                    <p className="text-sm font-medium">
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
                    onBack={() => navigate("/")}
                    onShowToast={showToast}
                    onRefreshOrg={loadData}
                    onEditOrg={handleOpenEditModal}
                    onViewRequests={handleOpenRequestsModal}
                    onLeftOrDeletedOrg={(orgId) => {
                      void loadData();
                      if (selectedOrgId === orgId) {
                        navigate("/");
                      }
                    }}
                  />
                ) : (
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
                )
              ) : (
                <div className="space-y-6">
                  {/* Page Header & Primary Actions */}
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-ink)]">
                        Tổ chức & Phòng thí nghiệm
                      </h1>
                      <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                        Truy cập nhanh các tổ chức nghiên cứu, theo dõi vai trò và yêu cầu chờ xử lý
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
                        Tạo tổ chức
                      </Button>
                    </div>
                  </div>

                  {/* Summary Metrics Strip */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                      <div className="text-xs font-medium text-[var(--color-ink-muted)]">
                        Tổng tổ chức
                      </div>
                      <div className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--color-ink)]">
                        {organizations.length}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                      <div className="text-xs font-medium text-[var(--color-ink-muted)]">
                        Đang quản lý
                      </div>
                      <div className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--color-brand)]">
                        {managedCount}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                      <div className="text-xs font-medium text-[var(--color-ink-muted)]">
                        Đã tham gia
                      </div>
                      <div className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--color-ink)]">
                        {joinedCount}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                      <div className="text-xs font-medium text-[var(--color-ink-muted)]">
                        Chờ duyệt & Lời mời
                      </div>
                      <div className="mt-1.5 flex items-baseline gap-2">
                        <span className="text-2xl font-bold tabular-nums text-[var(--color-warning-ink)]">
                          {totalPendingRequests + totalPendingInvites}
                        </span>
                        <span className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                          ({totalPendingRequests} yêu cầu · {totalPendingInvites} lời mời)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Filter & Sort Toolbar */}
                  <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <FilterChip
                        label={`Tất cả (${organizations.length})`}
                        selected={filterTab === "all"}
                        onClick={() => setFilterTab("all")}
                      />
                      <FilterChip
                        label={`Đang quản lý (${managedCount})`}
                        selected={filterTab === "managed"}
                        onClick={() => setFilterTab("managed")}
                      />
                      <FilterChip
                        label={`Đã tham gia (${joinedCount})`}
                        selected={filterTab === "joined"}
                        onClick={() => setFilterTab("joined")}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        size="sm"
                        inlineLabel="Phạm vi:"
                        aria-label="Lọc theo phạm vi truy cập"
                        value={privacyFilter}
                        onChange={(e) =>
                          setPrivacyFilter(
                            e.target.value as OrganizationPrivacy | "ALL"
                          )
                        }
                        options={[
                          { value: "ALL", label: "Tất cả" },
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
                          { value: "name", label: "Tên tổ chức A-Z" },
                          { value: "members", label: "Nhiều thành viên nhất" },
                          {
                            value: "joined_at",
                            label: "Mới tham gia gần đây",
                          },
                        ]}
                      />
                    </div>
                  </div>

                  {/* Directory Grid / States */}
                  {isLoading ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-20 text-[var(--color-ink-muted)] space-y-3">
                      <Spinner size="lg" className="text-[var(--color-brand)]" />
                      <p className="text-sm font-medium">
                        Đang tải danh sách tổ chức…
                      </p>
                    </div>
                  ) : filteredOrganizations.length > 0 ? (
                    <div
                      className={
                        uiSettings.compactCards
                          ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                          : "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
                      }
                    >
                      {filteredOrganizations.map((org) => (
                        <OrganizationCard
                          key={org.id}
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
                  ) : organizations.length === 0 ? (
                    <EmptyState
                      icon="domain"
                      tone="brand"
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
                  ) : (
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
                  )}
                </div>
              ))}
          </div>
        </main>
      </div>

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
        onOrgUpdated={loadData}
        onOrgDeleted={(deletedOrgId) => {
          void loadData();
          if (selectedOrgId === deletedOrgId) {
            navigate("/");
          }
        }}
      />
    </div>
  );
}

export default HomePage;
