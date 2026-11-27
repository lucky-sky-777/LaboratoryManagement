import { useEffect } from "react";
import type { OrganizationItemDTO } from "../types/organization";
import { isManagerRole, getRoleLabel } from "../types/organization";
import { Icon, Divider } from "../../../components/ui";

interface SidebarProps {
  organizations: OrganizationItemDTO[];
  isOpen: boolean;
  onCloseMobile: () => void;
  selectedOrgId: number | null;
  onSelectOrg: (id: number | null) => void;
  activeView: "all" | "requests" | "invites" | "settings" | "profile";
  onSelectView: (
    view: "all" | "requests" | "invites" | "settings" | "profile"
  ) => void;
  totalPendingRequests?: number;
  totalPendingInvites?: number;
}

const ORG_AVATAR_BG: Record<
  NonNullable<OrganizationItemDTO["theme_color"]>,
  string
> = {
  emerald: "bg-emerald-600",
  blue: "bg-blue-600",
  indigo: "bg-indigo-600",
  purple: "bg-violet-600",
  amber: "bg-amber-600",
  teal: "bg-teal-600",
};

export function Sidebar({
  organizations,
  isOpen,
  onCloseMobile,
  selectedOrgId,
  onSelectOrg,
  activeView,
  onSelectView,
  totalPendingRequests = 0,
  totalPendingInvites = 0,
}: SidebarProps) {
  const managedOrgs = organizations.filter((org) => isManagerRole(org.user_role));
  const joinedOrgs = organizations.filter((org) => org.user_role === "MEMBER");

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && window.innerWidth < 1024) {
        onCloseMobile();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCloseMobile]);

  const closeIfMobile = () => {
    if (window.innerWidth < 1024) {
      onCloseMobile();
    }
  };

  const renderOrgItem = (org: OrganizationItemDTO) => {
    const isSelected = selectedOrgId === org.id && activeView === "all";
    const initials = org.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
    const avatarClass = org.theme_color
      ? ORG_AVATAR_BG[org.theme_color]
      : "bg-slate-600";

    return (
      <button
        key={org.id}
        type="button"
        onClick={() => {
          onSelectOrg(org.id);
          onSelectView("all");
          closeIfMobile();
        }}
        aria-current={isSelected ? "page" : undefined}
        title={`${org.name} (${org.code}) - ${getRoleLabel(org.user_role)}`}
        className={`group mx-2 flex w-[calc(100%-1rem)] items-center gap-3 rounded-xl py-2 px-3 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          isSelected
            ? "bg-primary-soft text-on-primary-soft font-semibold"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white shadow-2xs ${avatarClass}`}
        >
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <div className="truncate text-sm leading-snug">{org.name}</div>
          <div className="flex items-center gap-1.5 text-[11px] text-subtle-foreground">
            <span className="font-mono font-semibold text-muted-foreground">
              [{org.code}]
            </span>
            <span aria-hidden="true">•</span>
            <span className="truncate">{getRoleLabel(org.user_role)}</span>
          </div>
        </div>

        {org.pending_requests_count && org.pending_requests_count > 0 ? (
          <span
            title={`${org.pending_requests_count} yêu cầu tham gia chờ duyệt`}
            className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-white"
          >
            {org.pending_requests_count}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <>
      {/* Mobile Backdrop overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Navigation Drawer */}
      <aside
        aria-label="Điều hướng chính"
        className={`fixed top-16 bottom-0 left-0 z-40 w-72 transform overflow-y-auto border-r border-border bg-card transition-transform duration-200 ease-in-out lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:translate-x-0 ${
          isOpen
            ? "translate-x-0 shadow-2xl lg:shadow-none"
            : "-translate-x-full lg:hidden"
        }`}
      >
        <nav className="flex flex-col py-3">
          {/* Primary system nav */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onSelectOrg(null);
                onSelectView("all");
                closeIfMobile();
              }}
              aria-current={
                activeView === "all" && selectedOrgId === null ? "page" : undefined
              }
              className={`mx-2 flex w-[calc(100%-1rem)] items-center gap-3 rounded-xl py-2.5 px-3.5 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeView === "all" && selectedOrgId === null
                  ? "bg-primary-soft text-primary font-semibold"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon
                name="home"
                size={19}
                className={
                  activeView === "all" && selectedOrgId === null
                    ? "text-primary"
                    : "text-subtle-foreground"
                }
              />
              <span>Trang chủ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectOrg(null);
                onSelectView("requests");
                closeIfMobile();
              }}
              aria-current={activeView === "requests" ? "page" : undefined}
              className={`mx-2 flex w-[calc(100%-1rem)] items-center justify-between rounded-xl py-2.5 px-3.5 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeView === "requests"
                  ? "bg-primary-soft text-primary font-semibold"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  name="how_to_reg"
                  size={19}
                  className={
                    activeView === "requests"
                      ? "text-primary"
                      : "text-subtle-foreground"
                  }
                />
                <span className="truncate">Yêu cầu gia nhập</span>
              </span>
              {totalPendingRequests > 0 && (
                <span
                  title={`${totalPendingRequests} yêu cầu gia nhập đang chờ duyệt`}
                  className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-white"
                >
                  {totalPendingRequests}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectOrg(null);
                onSelectView("invites");
                closeIfMobile();
              }}
              aria-current={activeView === "invites" ? "page" : undefined}
              className={`mx-2 flex w-[calc(100%-1rem)] items-center justify-between rounded-xl py-2.5 px-3.5 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeView === "invites"
                  ? "bg-primary-soft text-primary font-semibold"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  name="mail"
                  size={19}
                  className={
                    activeView === "invites"
                      ? "text-primary"
                      : "text-subtle-foreground"
                  }
                />
                <span className="truncate">Lời mời tham gia</span>
              </span>
              {totalPendingInvites > 0 && (
                <span
                  title={`${totalPendingInvites} lời mời đang chờ phản hồi`}
                  className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-on-primary"
                >
                  {totalPendingInvites}
                </span>
              )}
            </button>
          </div>

          <div className="my-2 px-3">
            <Divider />
          </div>

          {/* Section: Đang quản lý */}
          <div className="py-1">
            <div className="flex items-center justify-between px-4 py-1.5 text-[11px] font-semibold tracking-wider text-subtle-foreground uppercase">
              <span>Đang quản lý</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground font-bold">
                {managedOrgs.length}
              </span>
            </div>

            <div className="mt-1 space-y-0.5">
              {managedOrgs.length > 0 ? (
                managedOrgs.map(renderOrgItem)
              ) : (
                <div className="px-4 py-2 text-xs text-subtle-foreground italic">
                  Chưa quản lý tổ chức nào
                </div>
              )}
            </div>
          </div>

          <div className="my-2 px-3">
            <Divider />
          </div>

          {/* Section: Đã tham gia */}
          <div className="py-1">
            <div className="flex items-center justify-between px-4 py-1.5 text-[11px] font-semibold tracking-wider text-subtle-foreground uppercase">
              <span>Đã tham gia</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground font-bold">
                {joinedOrgs.length}
              </span>
            </div>

            <div className="mt-1 space-y-0.5">
              {joinedOrgs.length > 0 ? (
                joinedOrgs.map(renderOrgItem)
              ) : (
                <div className="px-4 py-2 text-xs text-subtle-foreground italic">
                  Chưa tham gia tổ chức nào
                </div>
              )}
            </div>
          </div>
        </nav>
      </aside>
    </>
  );
}
