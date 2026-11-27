import { useEffect } from "react";
import type { OrganizationItemDTO } from "../types/organization";
import { isManagerRole, getRoleLabel } from "../types/organization";
import { getInitials } from "../../../utils/formatters";
import { Icon, Divider } from "../../../components/ui";

export type SidebarView = "all" | "requests" | "invites" | "settings" | "profile";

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
}

function getOrgMonogramBg(theme?: OrganizationItemDTO["theme_color"]): string {
  switch (theme) {
    case "emerald":
      return "bg-[#0f6d3d]";
    case "blue":
      return "bg-[#0369a1]";
    case "indigo":
      return "bg-[#334155]";
    case "purple":
      return "bg-[#475569]";
    case "amber":
      return "bg-[#9a5b00]";
    case "teal":
      return "bg-[#0f766e]";
    default:
      return "bg-[#3f5244]";
  }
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

  const handleNavigate = (orgId: number | null, view: SidebarView) => {
    onSelectOrg(orgId);
    onSelectView(view);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      onCloseMobile();
    }
  };

  const renderOrgItem = (org: OrganizationItemDTO) => {
    const isSelected = selectedOrgId === org.id && activeView === "all";
    const initials = getInitials(org.name, "LB");

    return (
      <button
        key={org.id}
        type="button"
        onClick={() => handleNavigate(org.id, "all")}
        title={`${org.name} (${org.code}) — ${getRoleLabel(org.user_role)}`}
        aria-current={isSelected ? "page" : undefined}
        className={`group flex w-full items-center gap-2.5 rounded-xl py-2 px-2.5 text-left cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
          isSelected
            ? "bg-primary-soft text-primary-ink font-semibold"
            : "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
        }`}
      >
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white ${getOrgMonogramBg(
            org.theme_color
          )}`}
        >
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] leading-snug">{org.name}</div>
          <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
            <span className="font-mono font-semibold text-ink-secondary">
              {org.code}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{getRoleLabel(org.user_role)}</span>
          </div>
        </div>

        {org.pending_requests_count && org.pending_requests_count > 0 ? (
          <span
            title={`${org.pending_requests_count} yêu cầu tham gia chờ duyệt`}
            className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-danger px-1.5 text-[10px] font-bold text-white tabular-nums"
          >
            {org.pending_requests_count}
          </span>
        ) : null}
      </button>
    );
  };

  const navItemClass = (active: boolean) =>
    `flex w-full items-center justify-between gap-2.5 rounded-xl py-2 px-3 text-sm font-medium cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
      active
        ? "bg-primary-soft text-primary-ink font-semibold"
        : "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
    }`;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-[2px] lg:hidden animate-backdrop-in"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Navigation Drawer */}
      <aside
        aria-label="Thanh điều hướng chính"
        className={`fixed top-16 bottom-0 left-0 z-40 w-72 flex flex-col overflow-y-auto overscroll-contain border-r border-border bg-surface transition-transform duration-200 ease-[var(--ease-drawer)] lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:translate-x-0 ${
          isOpen
            ? "translate-x-0 shadow-[var(--shadow-modal)] lg:shadow-none"
            : "-translate-x-full lg:hidden"
        }`}
      >
        <nav className="flex-1 flex flex-col px-3 py-4 space-y-4">
          {/* Primary System Links */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleNavigate(null, "all")}
              aria-current={activeView === "all" && selectedOrgId === null ? "page" : undefined}
              className={navItemClass(activeView === "all" && selectedOrgId === null)}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  name="home"
                  size={18}
                  className={
                    activeView === "all" && selectedOrgId === null
                      ? "text-primary"
                      : "text-ink-muted"
                  }
                />
                <span className="truncate">Tất cả tổ chức</span>
              </span>
            </button>

            {(managedOrgs.length > 0 || totalPendingRequests > 0) && (
              <button
                type="button"
                onClick={() => handleNavigate(null, "requests")}
                aria-current={activeView === "requests" ? "page" : undefined}
                className={navItemClass(activeView === "requests")}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    name="how_to_reg"
                    size={18}
                    className={
                      activeView === "requests" ? "text-primary" : "text-ink-muted"
                    }
                  />
                  <span className="truncate">Yêu cầu gia nhập</span>
                </span>
                {totalPendingRequests > 0 && (
                  <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-warning px-1.5 text-[10px] font-bold text-white tabular-nums">
                    {totalPendingRequests}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNavigate(null, "invites")}
              aria-current={activeView === "invites" ? "page" : undefined}
              className={navItemClass(activeView === "invites")}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  name="mail"
                  size={18}
                  className={
                    activeView === "invites" ? "text-primary" : "text-ink-muted"
                  }
                />
                <span className="truncate">Lời mời tham gia</span>
              </span>
              {totalPendingInvites > 0 && (
                <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white tabular-nums">
                  {totalPendingInvites}
                </span>
              )}
            </button>
          </div>

          <Divider />

          {/* Managed Organizations */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-2.5 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
              <span>Đang quản lý</span>
              <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-[11px] text-ink-secondary font-bold tabular-nums">
                {managedOrgs.length}
              </span>
            </div>
            <div className="space-y-0.5">
              {managedOrgs.length > 0 ? (
                managedOrgs.map(renderOrgItem)
              ) : (
                <p className="px-2.5 py-1.5 text-xs text-ink-muted italic">
                  Chưa quản lý tổ chức nào
                </p>
              )}
            </div>
          </div>

          <Divider />

          {/* Joined Organizations */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-2.5 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
              <span>Đã tham gia</span>
              <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-[11px] text-ink-secondary font-bold tabular-nums">
                {joinedOrgs.length}
              </span>
            </div>
            <div className="space-y-0.5">
              {joinedOrgs.length > 0 ? (
                joinedOrgs.map(renderOrgItem)
              ) : (
                <p className="px-2.5 py-1.5 text-xs text-ink-muted italic">
                  Chưa tham gia tổ chức nào
                </p>
              )}
            </div>
          </div>

          {/* Account & Settings Footer */}
          <div className="mt-auto pt-3 border-t border-border space-y-1">
            <button
              type="button"
              onClick={() => handleNavigate(null, "profile")}
              aria-current={activeView === "profile" ? "page" : undefined}
              className={navItemClass(activeView === "profile")}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  name="person"
                  size={18}
                  className={
                    activeView === "profile" ? "text-primary" : "text-ink-muted"
                  }
                />
                <span className="truncate">Hồ sơ cá nhân</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate(null, "settings")}
              aria-current={activeView === "settings" ? "page" : undefined}
              className={navItemClass(activeView === "settings")}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  name="settings"
                  size={18}
                  className={
                    activeView === "settings" ? "text-primary" : "text-ink-muted"
                  }
                />
                <span className="truncate">Cài đặt hệ thống</span>
              </span>
            </button>
          </div>
        </nav>
      </aside>
    </>
  );
}
