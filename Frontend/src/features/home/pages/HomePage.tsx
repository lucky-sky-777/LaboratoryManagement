/* eslint-disable react-hooks/set-state-in-effect */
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
import { MyInvitesView } from "../../organizations/components/MyInvitesView";
import {
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Icon,
  IconButton,
  Spinner,
} from "../../../components/ui";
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
  const activeView: "all" | "requests" | "invites" | "settings" | "profile" =
    useMemo(() => {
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
  const [joinRequests, setJoinRequests] = useState<
    OrganizationJoinRequestEntity[]
  >([]);
  const [myInvites, setMyInvites] = useState<OrganizationInviteResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [privacyFilter, setPrivacyFilter] = useState<
    OrganizationPrivacy | "ALL"
  >("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("name");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Modals & Feedback
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [currentOrgForRequests, setCurrentOrgForRequests] =
    useState<OrganizationItemDTO | null>(null);
  const [isJoinRequestsModalOpen, setIsJoinRequestsModalOpen] = useState(false);

  const [currentOrgForEdit, setCurrentOrgForEdit] =
    useState<OrganizationItemDTO | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  }, []);

  const handleLogout = async () => {
    await signout();
    navigate("/signin", { replace: true });
  };

  /**
   * Fetch all organizations and related join requests from real backend APIs
   */
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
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

          if (isManagerRole(m.role)) {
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
            members_count: membersCount,
            pending_requests_count: pendingRequestsCount,
            theme_color: getThemeForOrg(m.organization_id),
            is_pinned: false,
          };
        })
      );

      setOrganizations(orgItems);

      const allRequests: OrganizationJoinRequestEntity[] = [];
      await Promise.all(
        orgItems.map(async (org) => {
          try {
            if (!isManagerRole(org.user_role)) return;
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

      setJoinRequests(allRequests);

      try {
        const myInvitesRes = await OrganizationInviteApi.getMyInvites();
        if (myInvitesRes.success && myInvitesRes.data) {
          setMyInvites(myInvitesRes.data);
        }
      } catch {
        // Ignore
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Không thể tải dữ liệu tổ chức.";
      showToast(msg);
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
        showToast(
          `Đã tạo thành công tổ chức "${res.data.name}" [Mã: ${res.data.code}]!`
        );
        await loadData();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Tạo tổ chức thất bại.";
      showToast(msg);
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
      showToast(msg);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Đã sao chép mã tổ chức "${code}" vào clipboard!`);
    } catch {
      showToast(`Mã tham gia tổ chức: ${code}`);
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
      const msg = err instanceof Error ? err.message : "Phê duyệt thất bại.";
      showToast(msg);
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
      showToast(msg);
    }
  };

  const handleApproveInvite = async (inviteId: number) => {
    try {
      const res = await OrganizationInviteApi.approve(inviteId);
      if (res.success) {
        showToast("Đã chấp nhận lời mời và gia nhập tổ chức thành công!");
        await loadData();
      } else {
        showToast(res.message || "Chấp nhận lời mời thất bại.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Chấp nhận lời mời thất bại.";
      showToast(msg);
    }
  };

  const handleRejectInvite = async (inviteId: number) => {
    try {
      const res = await OrganizationInviteApi.reject(inviteId);
      if (res.success) {
        showToast("Đã từ chối lời mời tham gia tổ chức.");
        await loadData();
      } else {
        showToast(res.message || "Từ chối lời mời thất bại.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Từ chối lời mời thất bại.";
      showToast(msg);
    }
  };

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
              const memRes = await OrganizationUserApi.getMembers(
                selectedOrgId
              );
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

  const managedCount = organizations.filter((o) =>
    isManagerRole(o.user_role)
  ).length;
  const joinedCount = organizations.filter(
    (o) => o.user_role === "MEMBER"
  ).length;

  const totalPendingRequests = useMemo(() => {
    return organizations
      .filter((o) => isManagerRole(o.user_role))
      .reduce((sum, o) => sum + (o.pending_requests_count || 0), 0);
  }, [organizations]);

  const totalPendingInvites = useMemo(() => {
    return myInvites.filter((inv) => inv.status === "PENDING").length;
  }, [myInvites]);

  const pendingRequestsList = useMemo(
    () => joinRequests.filter((r) => r.status === "PENDING"),
    [joinRequests]
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col antialiased">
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

      {/* Main Container with Left Sidebar & Right Content */}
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
        />

        {/* Right Main Content Area */}
        <main className="flex-1 w-full min-w-0 p-4 sm:p-6 lg:p-8">
          {/* Snackbar Notification */}
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl bg-slate-900 border border-slate-700/60 px-4 py-3 text-sm font-medium text-slate-50 shadow-xl animate-scale-in max-w-md"
            >
              <Icon
                name="check_circle"
                size={18}
                className="text-emerald-400 shrink-0"
              />
              <span className="flex-1">{toastMessage}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                aria-label="Đóng thông báo"
                className="text-slate-400 hover:text-white rounded p-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          )}

          {/* View: Join Requests Management */}
          {activeView === "requests" && (
            <div className="rounded-2xl border border-border bg-card p-6 md:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
                <div>
                  <h1 className="text-xl font-bold text-foreground">
                    Quản lý yêu cầu gia nhập
                  </h1>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Danh sách người dùng xin tham gia các tổ chức mà bạn quản lý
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

              <div className="mt-6 space-y-3">
                {pendingRequestsList.length > 0 ? (
                  pendingRequestsList.map((req) => {
                    const org = organizations.find(
                      (o) => o.id === req.organization_id
                    );
                    return (
                      <div
                        key={req.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border p-4 bg-muted/40 hover:bg-muted/70 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary font-bold text-xs">
                            {(req.creator_user_name || "U")
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-foreground">
                              {req.creator_user_name}
                              <span className="text-xs font-normal text-subtle-foreground ml-2">
                                ({req.creator_user_email})
                              </span>
                            </div>
                            <div className="mt-1 flex items-center gap-2 flex-wrap">
                              <Badge variant="primary">
                                {org?.name || `Tổ chức #${req.organization_id}`}{" "}
                                [{org?.code || "LAB"}]
                              </Badge>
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
                  })
                ) : (
                  <EmptyState
                    icon="inbox"
                    iconTone="neutral"
                    title="Không có yêu cầu gia nhập"
                    description="Hiện tại chưa có yêu cầu tham gia nào đang chờ phê duyệt."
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

          {/* View: Settings */}
          {activeView === "settings" && (
            <div className="rounded-2xl border border-border bg-card p-6 md:p-8 shadow-xs max-w-4xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border mb-6">
                <div>
                  <h1 className="text-xl font-bold text-foreground">
                    Cài đặt hệ thống LabClass
                  </h1>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Tùy chỉnh phân quyền, phạm vi truy cập và thông báo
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

              <div className="space-y-4 max-w-2xl">
                <label className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 p-4 cursor-pointer hover:bg-muted/60 transition-colors">
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      Tự động duyệt yêu cầu phòng PUBLIC
                    </div>
                    <div className="text-xs text-subtle-foreground mt-0.5">
                      Cho phép người dùng có mã phòng PUBLIC tham gia trực tiếp
                      không cần tạo yêu cầu chờ duyệt
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-5 w-5 rounded accent-primary cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 p-4 cursor-pointer hover:bg-muted/60 transition-colors">
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      Thông báo khi có yêu cầu mới
                    </div>
                    <div className="text-xs text-subtle-foreground mt-0.5">
                      Hiển thị biểu tượng badge số lượng yêu cầu trên thẻ tổ
                      chức và thanh điều hướng
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-5 w-5 rounded accent-primary cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </label>
              </div>
            </div>
          )}

          {/* View: User Profile Management */}
          {activeView === "profile" && (
            <ProfileView onBack={() => navigate("/")} onShowToast={showToast} />
          )}

          {/* View: All Organizations or Accessed Organization Content */}
          {activeView === "all" &&
            (selectedOrgId !== null ? (
              isLoading && !accessedOrg ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex flex-col items-center justify-center py-20 text-subtle-foreground space-y-3"
                >
                  <Spinner size="lg" className="text-primary" />
                  <p className="text-xs font-medium">
                    Đang tải thông tin tổ chức...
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
                />
              ) : (
                <EmptyState
                  icon="error"
                  iconTone="danger"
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
              <div className="space-y-6">
                {/* Mobile Search Box */}
                <div className="md:hidden relative flex items-center">
                  <div className="pointer-events-none absolute left-3.5 flex items-center text-subtle-foreground">
                    <Icon name="search" size={18} />
                  </div>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Tìm kiếm phòng lab, tổ chức, mã phòng"
                    placeholder="Tìm kiếm phòng lab, tổ chức, mã phòng..."
                    className="w-full h-10 rounded-xl border border-border bg-card py-2 pl-10 pr-10 text-sm text-foreground placeholder:text-subtle-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                  {searchQuery && (
                    <div className="absolute right-1">
                      <IconButton
                        icon="close"
                        size="sm"
                        onClick={() => setSearchQuery("")}
                        aria-label="Xóa từ khóa tìm kiếm"
                      />
                    </div>
                  )}
                </div>

                {/* Header Toolbar: Filter Chips & Sorting */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                      Tất cả tổ chức & Phòng thí nghiệm
                    </h1>
                    <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                      Phân loại theo vai trò và phạm vi truy cập
                    </p>
                  </div>

                  {/* Filter Controls */}
                  <div className="flex flex-wrap items-center gap-2.5">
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

                    {/* Privacy Filter Dropdown */}
                    <div className="flex items-center gap-1.5 bg-card border border-border rounded-xl px-3 py-1.5 shadow-2xs focus-within:ring-2 focus-within:ring-ring/20 focus-within:border-primary">
                      <span className="text-[11px] font-semibold text-subtle-foreground">
                        Phạm vi:
                      </span>
                      <select
                        aria-label="Lọc theo phạm vi truy cập"
                        value={privacyFilter}
                        onChange={(e) =>
                          setPrivacyFilter(
                            e.target.value as OrganizationPrivacy | "ALL"
                          )
                        }
                        className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
                      >
                        <option value="ALL">Tất cả</option>
                        <option value="PUBLIC">Công khai</option>
                        <option value="PRIVATE">Riêng tư</option>
                      </select>
                    </div>

                    {/* Sort Dropdown */}
                    <div className="flex items-center gap-1.5 bg-card border border-border rounded-xl px-3 py-1.5 shadow-2xs focus-within:ring-2 focus-within:ring-ring/20 focus-within:border-primary">
                      <Icon
                        name="sort"
                        size={15}
                        className="text-subtle-foreground"
                      />
                      <select
                        aria-label="Sắp xếp tổ chức"
                        value={sortBy}
                        onChange={(e) =>
                          setSortBy(e.target.value as SortOption)
                        }
                        className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
                      >
                        <option value="name">Tên tổ chức A-Z</option>
                        <option value="members">Nhiều thành viên nhất</option>
                        <option value="joined_at">Mới tham gia gần đây</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Grid or Loading / Empty */}
                {isLoading ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex flex-col items-center justify-center py-20 text-subtle-foreground space-y-3"
                  >
                    <Spinner size="lg" className="text-primary" />
                    <p className="text-xs font-medium">
                      Đang tải danh sách tổ chức...
                    </p>
                  </div>
                ) : filteredOrganizations.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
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
                ) : (
                  <EmptyState
                    icon="search_off"
                    iconTone="primary"
                    title="Không tìm thấy tổ chức phù hợp"
                    description="Không có tổ chức nào khớp với bộ lọc vai trò, phạm vi truy cập hoặc từ khóa tìm kiếm."
                    action={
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
        </main>
      </div>

      {/* Floating Action Button (FAB) */}
      {activeView === "all" && selectedOrgId === null && (
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="fixed bottom-6 right-6 z-30 hidden sm:inline-flex items-center gap-2 rounded-xl bg-primary text-on-primary px-4 py-3 text-sm font-semibold shadow-lg shadow-primary/25 hover:bg-primary-hover active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Icon name="add" size={18} />
          <span>Tạo tổ chức</span>
        </button>
      )}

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
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setCurrentOrgForEdit(null);
        }}
        organization={currentOrgForEdit}
        onShowToast={showToast}
        onOrgUpdated={loadData}
        onOrgDeleted={loadData}
      />
    </div>
  );
}

export default HomePage;
