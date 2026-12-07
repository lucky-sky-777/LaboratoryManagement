import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { OrganizationItemDTO } from "../types/organization";
import { getRoleLabel } from "../types/organization";
import type { OrganizationDetailTab } from "../../organizations/components/OrganizationDetailView";
import { Divider, Icon, IconButton } from "../../../components/ui";

export type SidebarView =
  | "all"
  | "requests"
  | "invites"
  | "borrows"
  | "bookings"
  | "settings"
  | "profile";

export interface OrgNavCounts {
  labs?: number;
  equipments?: number;
  members?: number;
  pendingRequests?: number;
  pendingInvites?: number;
  pendingBookings?: number;
  pendingBorrows?: number;
}

interface SidebarProps {
  organizations: OrganizationItemDTO[];
  isOpen: boolean;
  onCloseMobile: () => void;
  selectedOrgId: number | null;
  activeOrg: OrganizationItemDTO | null;
  activeTab: OrganizationDetailTab;
  onSelectOrgTab: (tab: OrganizationDetailTab) => void;
  orgCounts?: OrgNavCounts;
  onSelectOrg: (id: number | null) => void;
  activeView: SidebarView;
  onSelectView: (view: SidebarView) => void;
  onOpenMobileMenu: () => void;
  onOpenCreateModal: () => void;
  onOpenJoinModal: () => void;
  totalPendingRequests?: number;
  totalPendingInvites?: number;
  totalActiveBorrows?: number;
  totalActiveBookings?: number;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => Array.from(w)[0] || "")
    .join("")
    .toUpperCase();
}

export function Sidebar({
  organizations,
  isOpen,
  onCloseMobile,
  selectedOrgId,
  activeOrg,
  activeTab,
  onSelectOrgTab,
  orgCounts,
  onSelectOrg,
  activeView,
  onSelectView,
  onOpenMobileMenu,
  onOpenCreateModal,
  onOpenJoinModal,
  totalPendingRequests = 0,
  totalPendingInvites = 0,
  totalActiveBorrows = 0,
  totalActiveBookings = 0,
}: SidebarProps) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  const isOrgContext = Boolean(activeOrg && activeView === "all");
  const canManageOrg =
    activeOrg?.user_role === "OWNER" ||
    activeOrg?.user_role === "ORGANIZATION_MANAGER";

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

  useEffect(() => {
    if (!switcherOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        switcherRef.current &&
        !switcherRef.current.contains(e.target as Node)
      ) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [switcherOpen]);

  const handleNavigate = (callback: () => void) => {
    callback();
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      onCloseMobile();
    }
  };

  const personalNavGroups: Array<{
    title?: string;
    items: Array<{
      view: SidebarView;
      label: string;
      icon: string;
      count?: number;
      isActive: boolean;
    }>;
  }> = [
    {
      items: [
        {
          view: "all",
          label: "Tổng quan",
          icon: "home",
          isActive: activeView === "all" && selectedOrgId === null,
        },
      ],
    },
    {
      title: "Hoạt động của tôi",
      items: [
        {
          view: "borrows",
          label: "Mượn thiết bị",
          icon: "swap_horiz",
          count: totalActiveBorrows,
          isActive: activeView === "borrows",
        },
        {
          view: "bookings",
          label: "Đặt phòng lab",
          icon: "calendar_today",
          count: totalActiveBookings,
          isActive: activeView === "bookings",
        },
      ],
    },
    {
      title: "Hộp thư tổ chức",
      items: [
        {
          view: "requests",
          label: "Yêu cầu gia nhập",
          icon: "how_to_reg",
          count: totalPendingRequests,
          isActive: activeView === "requests",
        },
        {
          view: "invites",
          label: "Lời mời tham gia",
          icon: "mail",
          count: totalPendingInvites,
          isActive: activeView === "invites",
        },
      ],
    },
  ];

  const orgNavGroups: Array<{
    title?: string;
    items: Array<{
      tab: OrganizationDetailTab;
      label: string;
      icon: string;
      count?: number;
      hidden?: boolean;
    }>;
  }> = [
    {
      items: [{ tab: "overview", label: "Tổng quan", icon: "dashboard" }],
    },
    {
      title: "Vận hành",
      items: [
        {
          tab: "labs",
          label: "Phòng thí nghiệm",
          icon: "science",
          count: orgCounts?.labs,
        },
        {
          tab: "bookings",
          label: "Phiếu đặt phòng",
          icon: "calendar_today",
          count: orgCounts?.pendingBookings || undefined,
        },
        {
          tab: "equipments",
          label: "Thiết bị",
          icon: "devices",
          count: orgCounts?.equipments,
        },
        {
          tab: "borrows",
          label: "Phiếu mượn thiết bị",
          icon: "swap_horiz",
          count: orgCounts?.pendingBorrows || undefined,
        },
      ],
    },
    {
      title: "Quản trị & Thành viên",
      items: [
        {
          tab: "members",
          label: "Thành viên",
          icon: "group",
          count: orgCounts?.members,
        },
        {
          tab: "requests",
          label: "Yêu cầu gia nhập",
          icon: "how_to_reg",
          count: orgCounts?.pendingRequests || undefined,
          hidden: !canManageOrg,
        },
        {
          tab: "invites",
          label: "Lời mời",
          icon: "mail",
          count: orgCounts?.pendingInvites || undefined,
          hidden: !canManageOrg,
        },
        {
          tab: "settings",
          label: "Cài đặt tổ chức",
          icon: "settings",
        },
      ],
    },
  ];

  const renderCount = (count?: number) => {
    if (count === undefined || count <= 0) return null;
    return (
      <span className="shrink-0 rounded bg-ink/[0.06] px-1.5 py-0.5 text-ui-caption font-medium tabular-nums text-ink-2">
        {count}
      </span>
    );
  };

  const mobileInboxCount = totalPendingRequests + totalPendingInvites;

  const mobileTabItems: Array<{
    key: string;
    label: string;
    icon: string;
    badge?: number;
    isActive: boolean;
    onClick: () => void;
  }> = [
    {
      key: "home",
      label: "Tổng quan",
      icon: "home",
      isActive: activeView === "all" && selectedOrgId === null,
      onClick: () => {
        onSelectOrg(null);
        onSelectView("all");
      },
    },
    {
      key: "borrows",
      label: "Thiết bị",
      icon: "swap_horiz",
      badge: totalActiveBorrows,
      isActive: activeView === "borrows",
      onClick: () => onSelectView("borrows"),
    },
    {
      key: "bookings",
      label: "Đặt phòng",
      icon: "calendar_today",
      badge: totalActiveBookings,
      isActive: activeView === "bookings",
      onClick: () => onSelectView("bookings"),
    },
    {
      key: "inbox",
      label: "Hộp thư",
      icon: "inbox",
      badge: mobileInboxCount,
      isActive: activeView === "requests" || activeView === "invites",
      onClick: () => onSelectView("requests"),
    },
    {
      key: "menu",
      label: "Menu",
      icon: "menu",
      isActive: isOpen,
      onClick: onOpenMobileMenu,
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-nav bg-scrim lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Thanh điều hướng chính"
        className={cn(
          "fixed inset-y-0 left-0 z-nav flex w-sidebar flex-col border-r border-hairline bg-surface transition-[transform,opacity] duration-base ease-lg-out lg:sticky lg:top-0 lg:h-dvh lg:shrink-0 lg:translate-x-0 lg:opacity-100",
          isOpen
            ? "translate-x-0 opacity-100"
            : "-translate-x-full opacity-0 pointer-events-none lg:hidden"
        )}
      >
        {/* Top Brand / Workspace Switcher */}
        <div
          ref={switcherRef}
          className="relative flex h-toolbar shrink-0 items-center justify-between gap-2 border-b border-hairline px-3"
        >
          {isOrgContext && activeOrg ? (
            <button
              type="button"
              onClick={() => setSwitcherOpen((prev) => !prev)}
              aria-expanded={switcherOpen}
              aria-haspopup="listbox"
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-ui-control px-1.5 py-1 text-left transition-colors hover:bg-ink/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-ui-control bg-accent-fill text-ui-caption font-semibold text-accent-ink">
                {getInitials(activeOrg.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-ui-headline leading-tight text-ink">
                  {activeOrg.name}
                </span>
                <span className="block truncate font-mono text-ui-caption text-ink-3">
                  {activeOrg.code}
                </span>
              </span>
              <Icon
                name="expand_more"
                size={15}
                className="shrink-0 text-ink-3"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                handleNavigate(() => {
                  onSelectOrg(null);
                  onSelectView("all");
                })
              }
              className="flex min-w-0 cursor-pointer items-center gap-2 rounded-ui-control px-1.5 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-ui-control bg-accent-fill text-accent-ink">
                <Icon name="science" size={16} />
              </span>
              <span className="truncate text-ui-title-3 font-semibold text-ink" translate="no">
                HikariLab
              </span>
            </button>
          )}

          <div className="lg:hidden">
            <IconButton
              icon="close"
              size="sm"
              onClick={onCloseMobile}
              ariaLabel="Đóng thanh điều hướng"
            />
          </div>

          {switcherOpen && isOrgContext && (
            <div
              role="listbox"
              aria-label="Chuyển nhanh tổ chức"
              className="absolute top-full left-2 right-2 z-popover mt-1.5 max-h-80 overflow-y-auto rounded-ui-card border border-hairline-strong bg-surface p-1.5 shadow-elev-2"
            >
              <button
                type="button"
                onClick={() => {
                  setSwitcherOpen(false);
                  handleNavigate(() => {
                    onSelectOrg(null);
                    onSelectView("all");
                  });
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-ui-control px-2.5 py-2 text-left text-ui-callout font-medium text-ink-2 hover:bg-ink/[0.05] hover:text-ink"
              >
                <Icon name="home" size={15} />
                <span>Không gian cá nhân</span>
              </button>
              <Divider className="my-1" />
              <div className="px-2.5 py-1 text-ui-caption font-semibold uppercase tracking-wider text-ink-3">
                Tổ chức ({organizations.length})
              </div>
              {organizations.map((org) => {
                const isCurrent = org.id === activeOrg?.id;
                return (
                  <button
                    key={org.id}
                    type="button"
                    role="option"
                    aria-selected={isCurrent}
                    onClick={() => {
                      setSwitcherOpen(false);
                      handleNavigate(() => onSelectOrg(org.id));
                    }}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-2.5 rounded-ui-control px-2.5 py-1.5 text-left transition-colors",
                      isCurrent
                        ? "bg-accent/[0.1] text-accent-strong"
                        : "text-ink hover:bg-ink/[0.05]"
                    )}
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded bg-surface-3 text-ui-caption font-semibold text-ink-2">
                      {getInitials(org.name)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-ui-callout font-medium">
                      {org.name}
                    </span>
                    {isCurrent && (
                      <Icon
                        name="check"
                        size={14}
                        className="shrink-0 text-accent-strong"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Navigation Body */}
        <div className="flex flex-1 flex-col overflow-y-auto overscroll-contain px-2.5 py-3">
          {isOrgContext && activeOrg ? (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() =>
                  handleNavigate(() => {
                    onSelectOrg(null);
                    onSelectView("all");
                  })
                }
                className="mb-2 flex w-full cursor-pointer items-center gap-2 rounded-ui-control px-2.5 py-1.5 text-left text-ui-callout font-medium text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink"
              >
                <Icon name="arrow_back" size={15} />
                <span>Tất cả tổ chức</span>
              </button>

              {orgNavGroups.map((group, gi) => {
                const visibleItems = group.items.filter((i) => !i.hidden);
                if (visibleItems.length === 0) return null;
                return (
                  <div key={group.title ?? `org-grp-${gi}`}>
                    {group.title && (
                      <div className="lg-sidebar__section-title">
                        {group.title}
                      </div>
                    )}
                    <nav className="grid grid-cols-1 gap-0.5">
                      {visibleItems.map((item) => {
                        const isActive = activeTab === item.tab;
                        return (
                          <button
                            key={item.tab}
                            type="button"
                            aria-current={isActive ? "page" : undefined}
                            onClick={() =>
                              handleNavigate(() => onSelectOrgTab(item.tab))
                            }
                            className="lg-sidebar__item w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
                          >
                            <Icon name={item.icon} size={18} />
                            <span className="flex-1 truncate">
                              {item.label}
                            </span>
                            {renderCount(item.count)}
                          </button>
                        );
                      })}
                    </nav>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1">
              {personalNavGroups.map((group, gi) => (
                <div key={group.title ?? `pers-grp-${gi}`}>
                  {group.title && (
                    <div className="lg-sidebar__section-title">
                      {group.title}
                    </div>
                  )}
                  <nav className="grid grid-cols-1 gap-0.5">
                    {group.items.map((item) => (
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
                        <Icon name={item.icon} size={18} />
                        <span className="flex-1 truncate">{item.label}</span>
                        {renderCount(item.count)}
                      </button>
                    ))}
                  </nav>
                </div>
              ))}

              {/* Organizations Quick Access */}
              <div className="pt-2">
                <div className="lg-sidebar__section-title flex items-center justify-between">
                  <span>Tổ chức ({organizations.length})</span>
                  <button
                    type="button"
                    onClick={() => handleNavigate(onOpenCreateModal)}
                    title="Tạo tổ chức mới"
                    className="cursor-pointer rounded p-0.5 text-ink-3 hover:bg-ink/[0.06] hover:text-ink"
                  >
                    <Icon name="add" size={14} />
                  </button>
                </div>

                {organizations.length > 0 ? (
                  <div className="grid grid-cols-1 gap-0.5">
                    {organizations.slice(0, 8).map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() =>
                          handleNavigate(() => onSelectOrg(org.id))
                        }
                        title={`${org.name} (${org.code}) — ${getRoleLabel(
                          org.user_role
                        )}`}
                        className="lg-sidebar__item w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
                      >
                        <span className="flex size-5 shrink-0 items-center justify-center rounded bg-surface-3 text-[10px] font-semibold text-ink-2">
                          {getInitials(org.name)}
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                          {org.name}
                        </span>
                        {org.pending_requests_count &&
                        org.pending_requests_count > 0 ? (
                          renderCount(org.pending_requests_count)
                        ) : null}
                      </button>
                    ))}
                    {organizations.length > 8 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleNavigate(() => {
                            onSelectOrg(null);
                            onSelectView("all");
                          })
                        }
                        className="px-2.5 py-1.5 text-left text-ui-caption font-medium text-accent-strong hover:underline cursor-pointer"
                      >
                        Xem tất cả {organizations.length} tổ chức →
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1 px-2.5 py-1.5">
                    <p className="text-ui-caption text-ink-3">
                      Chưa tham gia tổ chức nào
                    </p>
                    <button
                      type="button"
                      onClick={() => handleNavigate(onOpenJoinModal)}
                      className="cursor-pointer text-ui-caption font-medium text-accent-strong hover:underline"
                    >
                      + Tham gia bằng mã
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Account Links */}
        <div className="grid shrink-0 grid-cols-1 gap-0.5 border-t border-hairline p-2.5">
          <button
            type="button"
            aria-current={activeView === "profile" ? "page" : undefined}
            onClick={() => handleNavigate(() => onSelectView("profile"))}
            className="lg-sidebar__item w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
          >
            <Icon name="person" size={18} />
            <span className="truncate">Hồ sơ cá nhân</span>
          </button>

          <button
            type="button"
            aria-current={activeView === "settings" ? "page" : undefined}
            onClick={() => handleNavigate(() => onSelectView("settings"))}
            className="lg-sidebar__item w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
          >
            <Icon name="settings" size={18} />
            <span className="truncate">Cài đặt hệ thống</span>
          </button>
        </div>
      </aside>

      {/* Mobile Docked Bottom Navigation (< 768px) */}
      <nav className="lg-tabbar" aria-label="Điều hướng nhanh">
        {mobileTabItems.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-current={item.isActive ? "page" : undefined}
            onClick={item.onClick}
            className="lg-tabbar__tab relative cursor-pointer"
          >
            <span className="relative inline-flex">
              <Icon name={item.icon} size={20} />
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-1 -right-2 flex h-3.5 min-w-3.5 items-center justify-center rounded-pill bg-accent-fill px-1 text-[9px] font-semibold tabular-nums text-accent-ink">
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              )}
            </span>
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
