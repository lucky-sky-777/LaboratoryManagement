import { useEffect } from "react";
import { Glass } from "@/components/lg";
import { cn } from "@/lib/cn";
import type { OrganizationItemDTO } from "../types/organization";
import { isManagerRole, getRoleLabel } from "../types/organization";
import { Icon, IconButton, Divider } from "../../../components/ui";

type SidebarView =
  | "all"
  | "requests"
  | "invites"
  | "borrows"
  | "bookings"
  | "settings"
  | "profile";

interface SidebarProps {
  organizations: OrganizationItemDTO[];
  isOpen: boolean;
  onCloseMobile: () => void;
  selectedOrgId: number | null;
  onSelectOrg: (id: number | null) => void;
  activeView: SidebarView;
  onSelectView: (view: SidebarView) => void;
  totalPendingRequests?: number;
  totalPendingInvites?: number;
  totalActiveBorrows?: number;
  totalActiveBookings?: number;
}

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
  totalActiveBorrows = 0,
  totalActiveBookings = 0,
}: SidebarProps) {
  const managedOrgs = organizations.filter((org) =>
    isManagerRole(org.user_role)
  );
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

  const handleNavigate = (callback: () => void) => {
    callback();
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      onCloseMobile();
    }
  };

  const renderOrgItem = (org: OrganizationItemDTO) => {
    const isSelected = selectedOrgId === org.id && activeView === "all";
    const initials = org.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => Array.from(w)[0] || "")
      .join("")
      .toUpperCase();

    return (
      <button
        key={org.id}
        type="button"
        aria-current={isSelected ? "page" : undefined}
        onClick={() =>
          handleNavigate(() => {
            onSelectOrg(org.id);
          })
        }
        title={`${org.name} (${org.code}) — ${getRoleLabel(org.user_role)}`}
        className={cn(
          "lg-sidebar__item w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong",
          isSelected && "bg-ink/[0.08]"
        )}
      >
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-ui-control text-ui-caption font-medium",
            isSelected
              ? "bg-accent-fill text-accent-ink"
              : "bg-surface-3 text-ink-2"
          )}
        >
          {initials}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-ui-body font-medium leading-tight text-ink">
            {org.name}
          </span>
          <span className="mt-0.5 flex items-center gap-1 truncate text-ui-caption text-ink-2">
            <span className="font-mono">{org.code}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{getRoleLabel(org.user_role)}</span>
          </span>
        </span>

        {org.pending_requests_count && org.pending_requests_count > 0 ? (
          <span
            title={`${org.pending_requests_count} yêu cầu tham gia chờ duyệt`}
            className="shrink-0 text-ui-subhead tabular-nums text-ink-2"
          >
            {org.pending_requests_count}
          </span>
        ) : null}
      </button>
    );
  };

  const navItems: Array<{
    view: SidebarView;
    label: string;
    shortLabel: string;
    icon: string;
    count?: number;
    isActive: boolean;
  }> = [
    {
      view: "all",
      label: "Trang chủ",
      shortLabel: "Trang chủ",
      icon: "home",
      isActive: activeView === "all" && selectedOrgId === null,
    },
    {
      view: "requests",
      label: "Yêu cầu gia nhập",
      shortLabel: "Yêu cầu",
      icon: "how_to_reg",
      count: totalPendingRequests,
      isActive: activeView === "requests",
    },
    {
      view: "invites",
      label: "Lời mời tham gia",
      shortLabel: "Lời mời",
      icon: "mail",
      count: totalPendingInvites,
      isActive: activeView === "invites",
    },
    {
      view: "borrows",
      label: "Phiếu mượn thiết bị",
      shortLabel: "Thiết bị",
      icon: "swap_horiz",
      count: totalActiveBorrows,
      isActive: activeView === "borrows",
    },
    {
      view: "bookings",
      label: "Phiếu mượn phòng",
      shortLabel: "Đặt phòng",
      icon: "calendar_today",
      count: totalActiveBookings,
      isActive: activeView === "bookings",
    },
  ];

  return (
    <>
      {/* Mobile/Tablet Scrim */}
      {isOpen && (
        <div
          className="fixed inset-0 z-nav bg-scrim lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Floating Thick-Glass Sidebar */}
      <Glass
        as="aside"
        variant="thick"
        shape="card"
        aria-label="Thanh điều hướng chính"
        className={cn(
          "fixed inset-y-app-inset left-app-inset z-nav flex w-sidebar flex-col overflow-hidden rounded-ui-panel transition-[transform,opacity] duration-slow ease-lg-out lg:sticky lg:top-app-inset lg:my-app-inset lg:ml-app-inset lg:h-[calc(100dvh-1rem)] lg:shrink-0 lg:translate-x-0 lg:opacity-100",
          isOpen
            ? "translate-x-0 opacity-100"
            : "-translate-x-[calc(100%+1rem)] opacity-0 pointer-events-none lg:hidden"
        )}
      >
        {/* Brand Row */}
        <div className="flex h-toolbar shrink-0 items-center justify-between gap-2 px-4">
          <button
            type="button"
            onClick={() =>
              handleNavigate(() => {
                onSelectOrg(null);
                onSelectView("all");
              })
            }
            className="flex min-w-0 cursor-pointer items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong rounded-ui-control"
          >
            <Icon name="science" size={20} className="shrink-0 text-accent-strong" />
            <span className="truncate text-ui-title-3 text-ink" translate="no">
              HikariLab
            </span>
          </button>

          <div className="lg:hidden">
            <IconButton
              icon="close"
              size="sm"
              onClick={onCloseMobile}
              ariaLabel="Đóng thanh điều hướng"
            />
          </div>
        </div>

        {/* Scrollable Navigation */}
        <div className="flex flex-1 flex-col justify-between overflow-y-auto overscroll-contain px-2.5 pb-2.5">
          <div className="space-y-3">
            <nav aria-label="Điều hướng hệ thống" className="grid grid-cols-1 gap-0.5">
              {navItems.map((item) => (
                <button
                  key={item.view}
                  type="button"
                  aria-current={item.isActive ? "page" : undefined}
                  onClick={() =>
                    handleNavigate(() => {
                      if (item.view === "all") onSelectOrg(null);
                      onSelectView(item.view);
                    })
                  }
                  className="lg-sidebar__item w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
                >
                  <Icon
                    name={item.icon}
                    size={20}
                    className={item.isActive ? "text-accent-strong" : "text-ink-2"}
                  />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="text-ui-subhead tabular-nums text-ink-2">
                      {item.count}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <Divider />

            {/* Managed Orgs */}
            <div role="group" aria-label="Đang quản lý">
              <div className="lg-sidebar__section-title flex items-center justify-between">
                <span>Đang quản lý</span>
                <span className="tabular-nums text-ink-3">
                  {managedOrgs.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-0.5">
                {managedOrgs.length > 0 ? (
                  managedOrgs.map(renderOrgItem)
                ) : (
                  <p className="px-2.5 py-1.5 text-ui-callout text-ink-3">
                    Chưa quản lý tổ chức nào
                  </p>
                )}
              </div>
            </div>

            <Divider />

            {/* Joined Orgs */}
            <div role="group" aria-label="Đã tham gia">
              <div className="lg-sidebar__section-title flex items-center justify-between">
                <span>Đã tham gia</span>
                <span className="tabular-nums text-ink-3">
                  {joinedOrgs.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-0.5">
                {joinedOrgs.length > 0 ? (
                  joinedOrgs.map(renderOrgItem)
                ) : (
                  <p className="px-2.5 py-1.5 text-ui-callout text-ink-3">
                    Chưa tham gia tổ chức nào
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Account & Settings Links */}
        <div className="grid grid-cols-1 shrink-0 gap-0.5 border-t border-hairline p-2.5">
          <button
            type="button"
            aria-current={activeView === "profile" ? "page" : undefined}
            onClick={() =>
              handleNavigate(() => {
                onSelectView("profile");
              })
            }
            className="lg-sidebar__item w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
          >
            <Icon
              name="person"
              size={20}
              className={
                activeView === "profile" ? "text-accent-strong" : "text-ink-2"
              }
            />
            <span className="truncate">Hồ sơ cá nhân</span>
          </button>

          <button
            type="button"
            aria-current={activeView === "settings" ? "page" : undefined}
            onClick={() =>
              handleNavigate(() => {
                onSelectView("settings");
              })
            }
            className="lg-sidebar__item w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
          >
            <Icon
              name="settings"
              size={20}
              className={
                activeView === "settings" ? "text-accent-strong" : "text-ink-2"
              }
            />
            <span className="truncate">Cài đặt hệ thống</span>
          </button>
        </div>
      </Glass>

      {/* Phone Floating Glass Tab Bar (< 768px) */}
      <Glass
        as="nav"
        shape="pill"
        className="lg-tabbar"
        aria-label="Điều hướng nhanh"
      >
        {navItems.map((item) => (
          <button
            key={item.view}
            type="button"
            aria-current={item.isActive ? "page" : undefined}
            onClick={() => {
              if (item.view === "all") onSelectOrg(null);
              onSelectView(item.view);
            }}
            className="lg-tabbar__tab lg-press cursor-pointer"
          >
            <Icon name={item.icon} size={22} />
            <span>{item.shortLabel}</span>
          </button>
        ))}
      </Glass>
    </>
  );
}
