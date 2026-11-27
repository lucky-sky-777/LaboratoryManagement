/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useMemo, useEffect, useCallback, useId } from "react";
import { useNavigate, useParams, useLocation } from "react-router";
import { useAuth } from "../../auth/context/AuthContext";
import { Header } from "../components/Header";
import { Sidebar, type SidebarView } from "../components/Sidebar";
import { OrganizationCard } from "../components/OrganizationCard";
import { CreateOrgModal } from "../components/CreateOrgModal";
import { JoinOrgModal } from "../components/JoinOrgModal";
import { JoinRequestsModal } from "../components/JoinRequestsModal";
import { JoinRequestsView } from "../components/JoinRequestsView";
import { SettingsView } from "../components/SettingsView";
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
import { MyInvitesView } from "../../organizations/components/MyInvitesView";
import {
  Button,
  EmptyState,
  FilterChip,
  Icon,
  Spinner,
  Toast,
  type ToastVariant,
} from "../../../components/ui";
import { formatNumber } from "../../../utils/formatters";
import type {
  OrganizationInviteResponse,
  OrganizationItemDTO,
  OrganizationJoinRequestEntity,
  OrganizationPrivacy,
  OrganizationRole,
} from "../types/organization";
import { isManagerRole } from "../types/organization";

type FilterTab = "all" | "managed" | "joined";
type SortOption = "name" | "members" | "joined_at";

const THEME_COLORS: Array<NonNullable<OrganizationItemDTO["theme_color"]>> = [
  "emerald",
  "blue",
  "indigo",
  "teal",
  "amber",
];

function getThemeForOrg(orgId: number): NonNullable<OrganizationItemDTO["theme_color"]> {
  return THEME_COLORS[Math.abs(orgId) % THEME_COLORS.length];
}

export function HomePage() {
  const { user, signout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { id, tab } = useParams<{ id?: string; tab?: string }>();
  const privacySelectId = useId();
  const sortSelectId = useId();

  // Route-derived active states
  const selectedOrgId = id ? Number(id) : null;
  const activeView: SidebarView = useMemo(() => {
    if (location.pathname.startsWith("/requests")) return "requests";
    if (location.pathname.startsWith("/invites")) return "invites";
    if (location.pathname.startsWith("/settings")) return "settings";
    if (location.pathname.startsWith("/profile")) return "profile";
    return "all";
  }, [location.pathname]);

  const activeTab: OrganizationDetailTab = useMemo(() => {
    if (tab === "labs") return "labs";
    if (tab === "members") return "members";
    if (tab === "requests") return "requests";
    if (tab === "invites") return "invites";
    return "overview";
  }, [tab]);

  // Core API State
  const [organizations, setOrganizations] = useState<OrganizationItemDTO[]>([]);
  const [directOrg, setDirectOrg] = useState<OrganizationItemDTO | null>(null);
  const [joinRequests, setJoinRequests] = useState<OrganizationJoinRequestEntity[]>([]);
  const [myInvites, setMyInvites] = useState<OrganizationInviteResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [privacyFilter, setPrivacyFilter] = useState<OrganizationPrivacy | "ALL">("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("name");
  const [isSidebarOpen, setIsSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

  // Modals & Feedback
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [currentOrgForRequests, setCurrentOrgForRequests] = useState<OrganizationItemDTO | null>(null);
  const [isJoinRequestsModalOpen, setIsJoinRequestsModalOpen] = useState(false);

  const [currentOrgForEdit, setCurrentOrgForEdit] = useState<OrganizationItemDTO | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [toast, setToast] = useState<{ message: string; variant: ToastVariant } | null>(null);

  const showToast = useCallback((message: string, variant: ToastVariant = "success") => {
    setToast({ message, variant });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3800);
  }, []);

  const handleLogout = async () => {
    await signout();
    navigate("/signin", { replace: true });
  };

  /**
   * Fetch all organizations, pending join requests (single pass), and user invites
   */
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const joinedRes = await OrganizationUserApi.getJoinedOrganizations();
      const memberships = joinedRes.success && joinedRes.data ? joinedRes.data : [];

      const collectedRequests: OrganizationJoinRequestEntity[] = [];

      const orgItems: OrganizationItemDTO[] = await Promise.all(
        memberships.map(async (m) => {
          const [orgResult, membersResult, reqResult] = await Promise.allSettled([
            OrganizationApi.getById(m.organization_id),
            OrganizationUserApi.getMembers(m.organization_id),
            isManagerRole(m.role)
              ? OrganizationJoinRequestApi.getByOrganization(m.organization_id)
              : Promise.resolve(null),
          ]);

          const orgDetail =
            orgResult.status === "fulfilled" && orgResult.value?.success
              ? orgResult.value.data
              : null;

          const membersCount =
            membersResult.status === "fulfilled" &&
            membersResult.value?.success &&
            membersResult.value.data
              ? membersResult.value.data.length
              : 1;

          let pendingRequestsCount = 0;
          if (
            reqResult.status === "fulfilled" &&
            reqResult.value &&
            reqResult.value.success &&
            reqResult.value.data
          ) {
            pendingRequestsCount = reqResult.value.data.filter(
              (r) => r.status === "PENDING"
            ).length;

            reqResult.value.data.forEach((r) => {
              collectedRequests.push({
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
            members_count: membersCount,
            pending_requests_count: pendingRequestsCount,
            theme_color: getThemeForOrg(m.organization_id),
            is_pinned: false,
          };
        })
      );

      setOrganizations(orgItems);
      setJoinRequests(collectedRequests);

      try {
        const myInvitesRes = await OrganizationInviteApi.getMyInvites();
        if (myInvitesRes.success && myInvitesRes.data) {
          setMyInvites(myInvitesRes.data);
        }
      } catch {
        // Ignore single non-critical fetch failure
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Không thể tải dữ liệu tổ chức.";
      showToast(msg, "error");
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
        showToast(`Đã tạo thành công tổ chức "${res.data.name}" [${res.data.code}].`);
        await loadData();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Tạo tổ chức thất bại.";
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
      showToast(`Đã sao chép mã tổ chức "${code}".`, "info");
    } catch {
      showToast(`Mã tham gia tổ chức: ${code}`, "info");
    }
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
        showToast("Đã phê duyệt yêu cầu gia nhập thành công.");
        await loadData();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Phê duyệt thất bại.";
      showToast(msg, "error");
    }
  };

  const handleRejectRequest = async (requestId: number, reason: string) => {
    try {
      const res = await OrganizationJoinRequestApi.reject(requestId, reason);
      if (res.success) {
        showToast("Đã từ chối yêu cầu gia nhập.");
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
        showToast("Đã chấp nhận lời mời và gia nhập tổ chức.");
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
        showToast("Đã từ chối lời mời tham gia tổ chức.");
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

  // Direct URL access fallback when an org isn't in the user's memberships list yet
  useEffect(() => {
    if (!selectedOrgId) {
      setDirectOrg(null);
      return;
    }

    const found = organizations.find((o) => o.id === selectedOrgId);
    if (found) {
      setDirectOrg(found);
      return;
    }

    if (!isLoading && !found) {
      OrganizationApi.getById(selectedOrgId)
        .then(async (res) => {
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
    }
  }, [selectedOrgId, organizations, isLoading, user?.id]);

  const accessedOrg = useMemo(() => {
    if (!selectedOrgId) return null;
    return organizations.find((o) => o.id === selectedOrgId) || directOrg;
  }, [organizations, selectedOrgId, directOrg]);

  const filteredOrganizations = useMemo(() => {
    return organizations
      .filter((org) => {
        if (filterTab === "managed" && !isManagerRole(org.user_role)) return false;
        if (filterTab === "joined" && org.user_role !== "MEMBER") return false;
        if (privacyFilter !== "ALL" && org.privacy !== privacyFilter) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchName = org.name.toLowerCase().includes(q);
          const matchCode = org.code.toLowerCase().includes(q);
          const matchDesc = org.description.toLowerCase().includes(q);
          const matchCreator = (org.creator_display_name || "").toLowerCase().includes(q);
          return matchName || matchCode || matchDesc || matchCreator;
        }

        return true;
      })
      .sort((a, b) => {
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

  const managedCount = organizations.filter((o) => isManagerRole(o.user_role)).length;
  const joinedCount = organizations.filter((o) => o.user_role === "MEMBER").length;

  const totalPendingRequests = useMemo(() => {
    return organizations
      .filter((o) => isManagerRole(o.user_role))
      .reduce((sum, o) => sum + (o.pending_requests_count || 0), 0);
  }, [organizations]);

  const totalPendingInvites = useMemo(() => {
    return myInvites.filter((inv) => inv.status === "PENDING").length;
  }, [myInvites]);

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col antialiased">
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
            if (view === "requests") navigate("/requests");
            else if (view === "invites") navigate("/invites");
            else if (view === "settings") navigate("/settings");
            else if (view === "profile") navigate("/profile");
            else navigate("/");
          }}
          totalPendingRequests={totalPendingRequests}
          totalPendingInvites={totalPendingInvites}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full min-w-0 p-4 sm:p-6 lg:p-8 focus:outline-none"
        >
          <Toast
            message={toast?.message ?? null}
            variant={toast?.variant}
            onDismiss={() => setToast(null)}
          />

          {/* View: Join Requests Management */}
          {activeView === "requests" && (
            <JoinRequestsView
              requests={joinRequests}
              organizations={organizations}
              onBack={() => navigate("/")}
              onApprove={handleApproveRequest}
              onReject={handleRejectRequest}
            />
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

          {/* View: Settings */}
          {activeView === "settings" && (
            <SettingsView
              onBack={() => navigate("/")}
              onShowToast={(msg) => showToast(msg, "info")}
            />
          )}

          {/* View: User Profile Management */}
          {activeView === "profile" && (
            <ProfileView
              onBack={() => navigate("/")}
              onShowToast={(msg) => showToast(msg)}
            />
          )}

          {/* View: All Organizations or Organization Detail */}
          {activeView === "all" &&
            (selectedOrgId !== null ? (
              isLoading && !accessedOrg ? (
                <div className="flex flex-col items-center justify-center py-20 text-ink-muted space-y-3">
                  <Spinner size="lg" className="text-primary" />
                  <p className="text-xs font-medium">Đang tải thông tin tổ chức…</p>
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
                  onShowToast={(msg) => showToast(msg)}
                  onRefreshOrg={loadData}
                  onEditOrg={handleOpenEditModal}
                />
              ) : (
                <EmptyState
                  variant="error"
                  icon="error"
                  title="Không tìm thấy tổ chức"
                  description={`Tổ chức với mã số #${selectedOrgId} không tồn tại hoặc bạn chưa được thêm vào tổ chức này.`}
                  action={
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
              <div className="space-y-6 max-w-[1440px] mx-auto">
                {/* Dashboard Page Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink text-balance">
                      Tổ chức & Phòng thí nghiệm
                    </h1>
                    <p className="mt-1 text-xs sm:text-sm text-ink-muted">
                      Quản lý các không gian nghiên cứu, thành viên và phòng thí nghiệm trực thuộc.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <Button
                      variant="outlined"
                      size="md"
                      icon="group_add"
                      onClick={() => setIsJoinModalOpen(true)}
                    >
                      Tham gia bằng mã
                    </Button>
                    <Button
                      variant="filled"
                      size="md"
                      icon="add"
                      onClick={() => setIsCreateModalOpen(true)}
                    >
                      Tạo tổ chức mới
                    </Button>
                  </div>
                </div>

                {/* Summary KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink-muted">
                        Tổng tổ chức
                      </span>
                      <Icon name="domain" size={16} className="text-ink-muted" />
                    </div>
                    <div className="mt-2 text-2xl font-bold text-ink tabular-nums">
                      {formatNumber(organizations.length)}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink-muted">
                        Đang quản lý
                      </span>
                      <Icon name="admin_panel_settings" size={16} className="text-primary" />
                    </div>
                    <div className="mt-2 text-2xl font-bold text-primary tabular-nums">
                      {formatNumber(managedCount)}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink-muted">
                        Đã tham gia
                      </span>
                      <Icon name="group" size={16} className="text-info" />
                    </div>
                    <div className="mt-2 text-2xl font-bold text-ink tabular-nums">
                      {formatNumber(joinedCount)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate("/requests")}
                    className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)] text-left hover:border-border-strong transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink-muted">
                        Yêu cầu chờ duyệt
                      </span>
                      <Icon
                        name="how_to_reg"
                        size={16}
                        className={totalPendingRequests > 0 ? "text-warning" : "text-ink-muted"}
                      />
                    </div>
                    <div
                      className={`mt-2 text-2xl font-bold tabular-nums ${
                        totalPendingRequests > 0 ? "text-warning" : "text-ink"
                      }`}
                    >
                      {formatNumber(totalPendingRequests)}
                    </div>
                  </button>
                </div>

                {/* Filter & Sort Toolbar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3.5 sm:p-4 shadow-[var(--shadow-card)]">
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

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-subtle/60 px-3 py-1.5">
                      <label
                        htmlFor={privacySelectId}
                        className="text-[11px] font-semibold text-ink-muted shrink-0"
                      >
                        Phạm vi:
                      </label>
                      <select
                        id={privacySelectId}
                        value={privacyFilter}
                        onChange={(e) =>
                          setPrivacyFilter(e.target.value as OrganizationPrivacy | "ALL")
                        }
                        className="bg-transparent text-xs font-semibold text-ink focus:outline-none cursor-pointer"
                      >
                        <option value="ALL">Tất cả</option>
                        <option value="PUBLIC">Công khai</option>
                        <option value="PRIVATE">Riêng tư</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-subtle/60 px-3 py-1.5">
                      <label htmlFor={sortSelectId} className="sr-only">
                        Sắp xếp tổ chức
                      </label>
                      <Icon name="sort" size={15} className="text-ink-muted shrink-0" />
                      <select
                        id={sortSelectId}
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="bg-transparent text-xs font-semibold text-ink focus:outline-none cursor-pointer"
                      >
                        <option value="name">Tên tổ chức A–Z</option>
                        <option value="members">Nhiều thành viên nhất</option>
                        <option value="joined_at">Mới tham gia gần đây</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Organizations Grid / States */}
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface py-20 text-ink-muted space-y-3">
                    <Spinner size="lg" className="text-primary" />
                    <p className="text-xs font-medium">
                      Đang tải danh sách tổ chức…
                    </p>
                  </div>
                ) : filteredOrganizations.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
                    {filteredOrganizations.map((org) => (
                      <OrganizationCard
                        key={org.id}
                        organization={org}
                        onEnter={(o) => navigate(`/laboratories/${o.id}`)}
                        onCopyCode={handleCopyCode}
                        onViewRequests={handleOpenRequestsModal}
                        onViewMembers={handleOpenMembersModal}
                        onEditOrg={handleOpenEditModal}
                      />
                    ))}
                  </div>
                ) : organizations.length === 0 ? (
                  <EmptyState
                    icon="science"
                    title="Bạn chưa thuộc tổ chức nào"
                    description="Hãy tạo tổ chức mới để thiết lập phòng thí nghiệm của bạn, hoặc nhập mã mời để tham gia cùng đồng nghiệp."
                    secondaryAction={
                      <Button
                        variant="outlined"
                        icon="group_add"
                        onClick={() => setIsJoinModalOpen(true)}
                      >
                        Tham gia bằng mã
                      </Button>
                    }
                    action={
                      <Button
                        variant="filled"
                        icon="add"
                        onClick={() => setIsCreateModalOpen(true)}
                      >
                        Tạo tổ chức đầu tiên
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    icon="search_off"
                    title="Không tìm thấy tổ chức phù hợp"
                    description="Không có tổ chức nào khớp với bộ lọc vai trò, phạm vi truy cập hoặc từ khóa tìm kiếm hiện tại."
                    secondaryAction={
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
                    }
                    action={
                      <Button
                        variant="filled"
                        icon="add"
                        onClick={() => setIsCreateModalOpen(true)}
                      >
                        Tạo tổ chức mới
                      </Button>
                    }
                  />
                )}
              </div>
            ))}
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
        key={currentOrgForEdit?.id ?? "edit-org"}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setCurrentOrgForEdit(null);
        }}
        organization={currentOrgForEdit}
        onShowToast={(msg) => showToast(msg)}
        onOrgUpdated={loadData}
        onOrgDeleted={loadData}
      />
    </div>
  );
}

export default HomePage;
