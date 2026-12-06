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
  activeView:
    | "all"
    | "requests"
    | "invites"
    | "borrows"
    | "bookings"
    | "settings"
    | "profile";
  onSelectView: (
    view:
      | "all"
      | "requests"
      | "invites"
      | "borrows"
      | "bookings"
      | "settings"
      | "profile"
  ) => void;
  totalPendingRequests?: number;
  totalPendingInvites?: number;
  totalActiveBorrows?: number;
  totalActiveBookings?: number;
}

function getOrgAccentClass(theme?: OrganizationItemDTO["theme_color"]) {
  switch (theme) {
    case "emerald":
      return "bg-[#0F6D3D]";
    case "blue":
      return "bg-[#0B5384]";
    case "indigo":
      return "bg-[#2C4B8B]";
    case "purple":
      return "bg-[#8C3B4A]";
    case "amber":
      return "bg-[#8A5300]";
    case "teal":
      return "bg-[#0B6666]";
    default:
      return "bg-[#435048]";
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
        className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 ${
          isSelected
            ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
            : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
        }`}
      >
        <div
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white ${getOrgAccentClass(
            org.theme_color
          )}`}
        >
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <div className="truncate text-sm leading-tight">{org.name}</div>
          <div
            className={`mt-0.5 flex items-center gap-1.5 text-[11px] ${
              isSelected
                ? "text-[var(--color-brand-ink)]/80"
                : "text-[var(--color-ink-muted)]"
            }`}
          >
            <span
              className={`font-mono font-medium ${
                isSelected
                  ? "text-[var(--color-brand)]"
                  : "text-[var(--color-ink-secondary)]"
              }`}
            >
              {org.code}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{getRoleLabel(org.user_role)}</span>
          </div>
        </div>

        {org.pending_requests_count && org.pending_requests_count > 0 ? (
          <span
            title={`${org.pending_requests_count} yêu cầu tham gia chờ duyệt`}
            className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-danger)] px-1.5 text-[10px] font-bold tabular-nums text-white"
          >
            {org.pending_requests_count}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <>
      {/* Mobile/Tablet Outside-Click Dismiss Layer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Thanh điều hướng chính"
        className={`drawer-panel fixed top-15 bottom-0 left-0 z-40 flex w-70 flex-col overflow-y-auto overscroll-contain border-r border-[var(--color-border)] bg-[var(--color-surface)] lg:sticky lg:top-15 lg:h-[calc(100vh-3.75rem)] lg:translate-x-0 ${
          isOpen
            ? "translate-x-0 shadow-xl lg:shadow-none"
            : "-translate-x-full lg:hidden"
        }`}
      >
        <div className="flex flex-1 flex-col justify-between p-3">
          <div className="space-y-4">
            {/* Primary Navigation */}
            <nav aria-label="Điều hướng hệ thống" className="space-y-1">
              <button
                type="button"
                onClick={() =>
                  handleNavigate(() => {
                    onSelectOrg(null);
                    onSelectView("all");
                  })
                }
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 ${
                  activeView === "all" && selectedOrgId === null
                    ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
                    : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
                }`}
              >
                <Icon
                  name="home"
                  size={18}
                  className={
                    activeView === "all" && selectedOrgId === null
                      ? "text-[var(--color-brand)]"
                      : "text-[var(--color-ink-muted)]"
                  }
                />
                <span>Trang chủ</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleNavigate(() => {
                    onSelectView("requests");
                  })
                }
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 ${
                  activeView === "requests"
                    ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
                    : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    name="how_to_reg"
                    size={18}
                    className={
                      activeView === "requests"
                        ? "text-[var(--color-brand)]"
                        : "text-[var(--color-ink-muted)]"
                    }
                  />
                  <span className="truncate">Yêu cầu gia nhập</span>
                </span>
                {totalPendingRequests > 0 && (
                  <span
                    title={`${totalPendingRequests} yêu cầu gia nhập chờ duyệt`}
                    className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-danger)] px-1.5 text-[10px] font-bold tabular-nums text-white"
                  >
                    {totalPendingRequests}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleNavigate(() => {
                    onSelectView("invites");
                  })
                }
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 ${
                  activeView === "invites"
                    ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
                    : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    name="mail"
                    size={18}
                    className={
                      activeView === "invites"
                        ? "text-[var(--color-brand)]"
                        : "text-[var(--color-ink-muted)]"
                    }
                  />
                  <span className="truncate">Lời mời tham gia</span>
                </span>
                {totalPendingInvites > 0 && (
                  <span
                    title={`${totalPendingInvites} lời mời đang chờ phản hồi`}
                    className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand)] px-1.5 text-[10px] font-bold tabular-nums text-white"
                  >
                    {totalPendingInvites}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleNavigate(() => {
                    onSelectView("borrows");
                  })
                }
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 ${
                  activeView === "borrows"
                    ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
                    : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    name="swap_horiz"
                    size={18}
                    className={
                      activeView === "borrows"
                        ? "text-[var(--color-brand)]"
                        : "text-[var(--color-ink-muted)]"
                    }
                  />
                  <span className="truncate">Phiếu mượn thiết bị của tôi</span>
                </span>
                {totalActiveBorrows > 0 && (
                  <span
                    title={`${totalActiveBorrows} phiếu mượn thiết bị đang hoạt động`}
                    className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-warning-ink)] px-1.5 text-[10px] font-bold tabular-nums text-white"
                  >
                    {totalActiveBorrows}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleNavigate(() => {
                    onSelectView("bookings");
                  })
                }
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 ${
                  activeView === "bookings"
                    ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
                    : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    name="calendar_today"
                    size={18}
                    className={
                      activeView === "bookings"
                        ? "text-[var(--color-brand)]"
                        : "text-[var(--color-ink-muted)]"
                    }
                  />
                  <span className="truncate">Phiếu mượn phòng của tôi</span>
                </span>
                {totalActiveBookings > 0 && (
                  <span
                    title={`${totalActiveBookings} phiếu mượn phòng đang hoạt động`}
                    className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-info-ink)] px-1.5 text-[10px] font-bold tabular-nums text-white"
                  >
                    {totalActiveBookings}
                  </span>
                )}
              </button>
            </nav>

            <Divider />

            {/* Managed Orgs */}
            <div>
              <div className="flex items-center justify-between px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                <span>Đang quản lý</span>
                <span className="rounded bg-[var(--color-surface-subtle)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[var(--color-ink-secondary)]">
                  {managedOrgs.length}
                </span>
              </div>

              <div className="space-y-0.5">
                {managedOrgs.length > 0 ? (
                  managedOrgs.map(renderOrgItem)
                ) : (
                  <p className="px-2.5 py-1.5 text-xs text-[var(--color-ink-muted)]">
                    Chưa quản lý tổ chức nào
                  </p>
                )}
              </div>
            </div>

            <Divider />

            {/* Joined Orgs */}
            <div>
              <div className="flex items-center justify-between px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                <span>Đã tham gia</span>
                <span className="rounded bg-[var(--color-surface-subtle)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[var(--color-ink-secondary)]">
                  {joinedOrgs.length}
                </span>
              </div>

              <div className="space-y-0.5">
                {joinedOrgs.length > 0 ? (
                  joinedOrgs.map(renderOrgItem)
                ) : (
                  <p className="px-2.5 py-1.5 text-xs text-[var(--color-ink-muted)]">
                    Chưa tham gia tổ chức nào
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Account & Settings Links */}
          <div className="mt-6 pt-3 border-t border-[var(--color-border)] space-y-1">
            <button
              type="button"
              onClick={() =>
                handleNavigate(() => {
                  onSelectView("profile");
                })
              }
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 ${
                activeView === "profile"
                  ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
                  : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
              }`}
            >
              <Icon
                name="person"
                size={18}
                className={
                  activeView === "profile"
                    ? "text-[var(--color-brand)]"
                    : "text-[var(--color-ink-muted)]"
                }
              />
              <span>Hồ sơ cá nhân</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleNavigate(() => {
                  onSelectView("settings");
                })
              }
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 ${
                activeView === "settings"
                  ? "bg-[var(--color-brand-soft)] text-[var(--color-brand-ink)] font-semibold"
                  : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
              }`}
            >
              <Icon
                name="settings"
                size={18}
                className={
                  activeView === "settings"
                    ? "text-[var(--color-brand)]"
                    : "text-[var(--color-ink-muted)]"
                }
              />
              <span>Cài đặt hệ thống</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
