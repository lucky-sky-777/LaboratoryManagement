import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { useTheme } from "../../../hooks/useTheme";
import { useSystemSettings } from "../../settings/systemSettings";
import type { UserProfile } from "../../auth/types/AuthType";
import type { OrganizationItemDTO } from "../types/organization";
import { getRoleLabel } from "../types/organization";
import type { OrganizationDetailTab } from "../../organizations/components/OrganizationDetailView";
import {
  Avatar,
  Badge,
  Divider,
  Icon,
  IconButton,
  OrganizationMonogram,
} from "../../../components/ui";

const SIDEBAR_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
type NavDirection = 1 | -1 | 0;
interface SidebarMotionContext {
  direction: NavDirection;
  reduced: boolean;
}

const SIDEBAR_HEADER_VARIANTS = {
  initial: ({ direction, reduced }: SidebarMotionContext) => ({
    opacity: 0,
    x: reduced ? 0 : direction === 1 ? 10 : direction === -1 ? -10 : 0,
    y: reduced ? 0 : direction === 0 ? 4 : 0,
  }),
  animate: ({ reduced }: SidebarMotionContext) => ({
    opacity: 1,
    x: 0,
    y: 0,
    transition: { duration: reduced ? 0.01 : 0.2, ease: SIDEBAR_EASE },
  }),
  exit: ({ direction, reduced }: SidebarMotionContext) => ({
    opacity: 0,
    x: reduced ? 0 : direction === 1 ? -10 : direction === -1 ? 10 : 0,
    y: reduced ? 0 : direction === 0 ? -4 : 0,
    transition: { duration: reduced ? 0.01 : 0.11, ease: SIDEBAR_EASE },
  }),
};

const SIDEBAR_BODY_VARIANTS = {
  initial: { opacity: 1 },
  animate: { opacity: 1 },
  exit: ({ direction, reduced }: SidebarMotionContext) => ({
    opacity: 0,
    x: reduced ? 0 : direction === 1 ? -14 : direction === -1 ? 14 : 0,
    y: reduced ? 0 : direction === 0 ? -4 : 0,
    transition: { duration: reduced ? 0.01 : 0.11, ease: SIDEBAR_EASE },
  }),
};

function getItemMotionProps(
  index: number,
  direction: NavDirection,
  reduced: boolean
) {
  return {
    initial: {
      opacity: 0,
      x: reduced ? 0 : direction === 1 ? 14 : direction === -1 ? -14 : 0,
      y: reduced ? 0 : direction === 0 ? 5 : 0,
    },
    animate: { opacity: 1, x: 0, y: 0 },
    transition: {
      duration: reduced ? 0.01 : 0.2,
      ease: SIDEBAR_EASE,
      delay: reduced ? 0 : Math.min(index, 8) * 0.016,
    },
  };
}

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
  user: UserProfile | null;
  onLogout: () => void;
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
  showNavCounts?: boolean;
  showPendingBadges?: boolean;
}

export function Sidebar({
  user,
  onLogout,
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
  showNavCounts = true,
  showPendingBadges = true,
}: SidebarProps) {
  const { isDark, toggleTheme } = useTheme();
  const sidebarId = useId();
  const osReducedMotion = useReducedMotion();
  const { settings } = useSystemSettings();
  const prefersReducedMotion = Boolean(osReducedMotion) || settings.reduceMotion;

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const navScrollRef = useRef<HTMLDivElement>(null);

  const displayName =
    user?.display_name || user?.username || "Nghiên cứu viên";
  const secondaryIdentity =
    user?.email || (user?.username ? `@${user.username}` : "");

  const isOrgContext = Boolean(activeOrg && activeView === "all");
  const canManageOrg =
    activeOrg?.user_role === "OWNER" ||
    activeOrg?.user_role === "ORGANIZATION_MANAGER";

  const contextKey =
    isOrgContext && activeOrg ? `org-${activeOrg.id}` : "personal";
  const [contextState, setContextState] = useState<{
    key: string;
    direction: NavDirection;
  }>({ key: contextKey, direction: 0 });

  if (contextState.key !== contextKey) {
    const prevIsOrg = contextState.key.startsWith("org-");
    const nextIsOrg = contextKey.startsWith("org-");
    const nextDirection: NavDirection =
      !prevIsOrg && nextIsOrg ? 1 : prevIsOrg && !nextIsOrg ? -1 : 0;
    setContextState({ key: contextKey, direction: nextDirection });
  }

  const navDirection = contextState.direction;
  const motionContext: SidebarMotionContext = {
    direction: navDirection,
    reduced: prefersReducedMotion,
  };
  const activePillLayoutId = `${sidebarId}-active-${contextKey}`;
  const activePillTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, bounce: 0.15, duration: 0.35 };

  useEffect(() => {
    if (navScrollRef.current) {
      navScrollRef.current.scrollTop = 0;
    }
  }, [contextKey]);

  useEffect(() => {
    if (!isOpen && !accountMenuOpen && !switcherOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (accountMenuOpen) {
          setAccountMenuOpen(false);
          return;
        }
        if (switcherOpen) {
          setSwitcherOpen(false);
          return;
        }
        if (isOpen && window.innerWidth < 1024) {
          onCloseMobile();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, accountMenuOpen, switcherOpen, onCloseMobile]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [accountMenuOpen]);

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

  const orgGroupsWithOffsets = orgNavGroups.reduce<
    Array<{
      title?: string;
      items: (typeof orgNavGroups)[number]["items"];
      headIdx: number;
      itemStartIdx: number;
    }>
  >((acc, group) => {
    const visibleItems = group.items.filter((i) => !i.hidden);
    if (visibleItems.length === 0) return acc;
    const prevEnd =
      acc.length > 0
        ? acc[acc.length - 1].itemStartIdx + acc[acc.length - 1].items.length
        : 1;
    const headIdx = prevEnd;
    const itemStartIdx = group.title ? prevEnd + 1 : prevEnd;
    acc.push({ title: group.title, items: visibleItems, headIdx, itemStartIdx });
    return acc;
  }, []);

  const personalGroupsWithOffsets = personalNavGroups.reduce<
    Array<{
      title?: string;
      items: (typeof personalNavGroups)[number]["items"];
      headIdx: number;
      itemStartIdx: number;
    }>
  >((acc, group) => {
    const prevEnd =
      acc.length > 0
        ? acc[acc.length - 1].itemStartIdx + acc[acc.length - 1].items.length
        : 0;
    const headIdx = prevEnd;
    const itemStartIdx = group.title ? prevEnd + 1 : prevEnd;
    acc.push({ title: group.title, items: group.items, headIdx, itemStartIdx });
    return acc;
  }, []);

  const orgsSectionHeadIdx =
    personalGroupsWithOffsets.length > 0
      ? personalGroupsWithOffsets[personalGroupsWithOffsets.length - 1]
          .itemStartIdx +
        personalGroupsWithOffsets[personalGroupsWithOffsets.length - 1].items
          .length
      : 0;
  const orgsItemStartIdx = orgsSectionHeadIdx + 1;

  const renderCount = (count?: number) => {
    if (!showNavCounts || count === undefined || count <= 0) return null;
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
      <div
        className={cn(
          "fixed inset-0 z-overlay bg-scrim transition-opacity duration-base ease-lg-out lg:hidden",
          isOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        )}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        aria-label="Thanh điều hướng chính"
        data-collapsed={!isOpen ? "true" : "false"}
        data-sidebar-context={contextKey}
        data-transition-direction={
          navDirection === 1
            ? "forward"
            : navDirection === -1
            ? "backward"
            : "switch"
        }
        className={cn(
          "lg-sidebar fixed inset-y-0 left-0 flex w-sidebar flex-col border-r border-hairline bg-surface lg:sticky lg:top-0 lg:z-nav lg:h-dvh lg:shrink-0 lg:translate-x-0 lg:opacity-100 lg:pointer-events-auto",
          isOpen
            ? "z-overlay translate-x-0 opacity-100"
            : "z-nav -translate-x-full opacity-0 pointer-events-none lg:w-sidebar-collapsed"
        )}
      >
        {/* Top Brand / Workspace Switcher */}
        <div
          ref={switcherRef}
          className="relative flex h-toolbar shrink-0 items-center justify-between gap-2 border-b border-hairline px-3"
        >
          <div className="min-w-0 flex-1 overflow-hidden">
            <AnimatePresence mode="wait" initial={false} custom={motionContext}>
              <motion.div
                key={contextKey}
                custom={motionContext}
                variants={SIDEBAR_HEADER_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                {isOrgContext && activeOrg ? (
                  <button
                    type="button"
                    onClick={() => setSwitcherOpen((prev) => !prev)}
                    aria-expanded={switcherOpen}
                    aria-haspopup="listbox"
                    title={
                      !isOpen
                        ? `${activeOrg.name} (${activeOrg.code})`
                        : undefined
                    }
                    className="flex w-full min-w-0 cursor-pointer items-center rounded-ui-control px-1.5 py-1 text-left transition-colors hover:bg-ink/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
                  >
                    <OrganizationMonogram
                      name={activeOrg.name}
                      seed={activeOrg.code || activeOrg.id}
                      size="md"
                    />
                    <span className="lg-sidebar__text">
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
                    </span>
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
                    title={!isOpen ? "HikariLab — Tổng quan" : undefined}
                    className="flex w-full min-w-0 cursor-pointer items-center rounded-ui-control px-1.5 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-ui-control bg-accent-fill text-accent-ink">
                      <Icon name="science" size={16} />
                    </span>
                    <span className="lg-sidebar__text">
                      <span
                        className="truncate text-ui-title-3 font-semibold text-ink"
                        translate="no"
                      >
                        HikariLab
                      </span>
                    </span>
                  </button>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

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
              className={cn(
                "lg-sidebar__popover absolute top-full left-2 right-2 z-popover mt-1.5 max-h-80 overflow-y-auto rounded-ui-card border border-hairline-strong bg-surface p-1.5 shadow-elev-2",
                !isOpen &&
                  "lg:right-auto lg:left-full lg:top-2 lg:mt-0 lg:ml-2 lg:w-64"
              )}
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
                    <OrganizationMonogram
                      name={org.name}
                      seed={org.code || org.id}
                      size="sm"
                    />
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
        <div
          ref={navScrollRef}
          className="lg-sidebar__nav flex flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain px-2.5 py-3"
        >
          <AnimatePresence mode="wait" initial={false} custom={motionContext}>
            <motion.div
              key={contextKey}
              custom={motionContext}
              variants={SIDEBAR_BODY_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-1"
            >
              {isOrgContext && activeOrg ? (
                <>
                  <motion.button
                    type="button"
                    {...getItemMotionProps(0, navDirection, prefersReducedMotion)}
                    onClick={() =>
                      handleNavigate(() => {
                        onSelectOrg(null);
                        onSelectView("all");
                      })
                    }
                    title={!isOpen ? "Tất cả tổ chức" : undefined}
                    className="lg-sidebar__item mb-1 w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
                  >
                    <span className="lg-sidebar__icon relative flex size-5 shrink-0 items-center justify-center">
                      <Icon name="arrow_back" size={18} />
                    </span>
                    <span className="lg-sidebar__text">
                      <span className="min-w-0 flex-1 truncate">
                        Tất cả tổ chức
                      </span>
                    </span>
                  </motion.button>

                  {orgGroupsWithOffsets.map((group, gi) => (
                    <div key={group.title ?? `org-grp-${gi}`}>
                      {group.title && (
                        <>
                          <div
                            className="lg-sidebar__collapsed-sep"
                            aria-hidden="true"
                          />
                          <motion.div
                            {...getItemMotionProps(
                              group.headIdx,
                              navDirection,
                              prefersReducedMotion
                            )}
                            className="lg-sidebar__section-title lg-sidebar__section-head"
                          >
                            {group.title}
                          </motion.div>
                        </>
                      )}
                      <nav className="grid grid-cols-1 gap-0.5">
                        {group.items.map((item, ii) => {
                          const isActive = activeTab === item.tab;
                          const hasCount =
                            showNavCounts &&
                            item.count !== undefined &&
                            item.count > 0;
                          return (
                            <motion.button
                              key={item.tab}
                              type="button"
                              {...getItemMotionProps(
                                group.itemStartIdx + ii,
                                navDirection,
                                prefersReducedMotion
                              )}
                              aria-current={isActive ? "page" : undefined}
                              title={
                                !isOpen
                                  ? hasCount
                                    ? `${item.label} (${item.count})`
                                    : item.label
                                  : undefined
                              }
                              onClick={() =>
                                handleNavigate(() => onSelectOrgTab(item.tab))
                              }
                              className="lg-sidebar__item w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
                            >
                              {isActive && (
                                <motion.span
                                  layoutId={activePillLayoutId}
                                  layout="position"
                                  aria-hidden="true"
                                  data-sidebar-active-pill="true"
                                  className="lg-sidebar__active-pill"
                                  transition={activePillTransition}
                                />
                              )}
                              <span className="lg-sidebar__icon relative flex size-5 shrink-0 items-center justify-center">
                                <Icon name={item.icon} size={18} />
                                {hasCount && (
                                  <span
                                    aria-hidden="true"
                                    className="lg-sidebar__dot pointer-events-none absolute -top-0.5 -right-0.5 size-1.5 rounded-pill bg-accent-fill"
                                  />
                                )}
                              </span>
                              <span className="lg-sidebar__text">
                                <span className="min-w-0 flex-1 truncate">
                                  {item.label}
                                </span>
                                {renderCount(item.count)}
                              </span>
                            </motion.button>
                          );
                        })}
                      </nav>
                    </div>
                  ))}
                </>
              ) : (
                <>
                  {personalGroupsWithOffsets.map((group, gi) => (
                    <div key={group.title ?? `pers-grp-${gi}`}>
                      {group.title && (
                        <>
                          <div
                            className="lg-sidebar__collapsed-sep"
                            aria-hidden="true"
                          />
                          <motion.div
                            {...getItemMotionProps(
                              group.headIdx,
                              navDirection,
                              prefersReducedMotion
                            )}
                            className="lg-sidebar__section-title lg-sidebar__section-head"
                          >
                            {group.title}
                          </motion.div>
                        </>
                      )}
                      <nav className="grid grid-cols-1 gap-0.5">
                        {group.items.map((item, ii) => {
                          const hasCount =
                            showNavCounts &&
                            item.count !== undefined &&
                            item.count > 0;
                          return (
                            <motion.button
                              key={item.view}
                              type="button"
                              {...getItemMotionProps(
                                group.itemStartIdx + ii,
                                navDirection,
                                prefersReducedMotion
                              )}
                              aria-current={item.isActive ? "page" : undefined}
                              title={
                                !isOpen
                                  ? hasCount
                                    ? `${item.label} (${item.count})`
                                    : item.label
                                  : undefined
                              }
                              onClick={() =>
                                handleNavigate(() => {
                                  if (item.view === "all") onSelectOrg(null);
                                  onSelectView(item.view);
                                })
                              }
                              className="lg-sidebar__item w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
                            >
                              {item.isActive && (
                                <motion.span
                                  layoutId={activePillLayoutId}
                                  layout="position"
                                  aria-hidden="true"
                                  data-sidebar-active-pill="true"
                                  className="lg-sidebar__active-pill"
                                  transition={activePillTransition}
                                />
                              )}
                              <span className="lg-sidebar__icon relative flex size-5 shrink-0 items-center justify-center">
                                <Icon name={item.icon} size={18} />
                                {hasCount && (
                                  <span
                                    aria-hidden="true"
                                    className="lg-sidebar__dot pointer-events-none absolute -top-0.5 -right-0.5 size-1.5 rounded-pill bg-accent-fill"
                                  />
                                )}
                              </span>
                              <span className="lg-sidebar__text">
                                <span className="min-w-0 flex-1 truncate">
                                  {item.label}
                                </span>
                                {renderCount(item.count)}
                              </span>
                            </motion.button>
                          );
                        })}
                      </nav>
                    </div>
                  ))}

                  {/* Organizations Quick Access */}
                  <div className="pt-2">
                    <div
                      className="lg-sidebar__collapsed-sep"
                      aria-hidden="true"
                    />
                    <motion.div
                      {...getItemMotionProps(
                        orgsSectionHeadIdx,
                        navDirection,
                        prefersReducedMotion
                      )}
                      className="lg-sidebar__section-title lg-sidebar__section-head flex items-center justify-between"
                    >
                      <span>Tổ chức ({organizations.length})</span>
                      <button
                        type="button"
                        tabIndex={!isOpen ? -1 : undefined}
                        onClick={() => handleNavigate(onOpenCreateModal)}
                        title="Tạo tổ chức mới"
                        className="cursor-pointer rounded p-0.5 text-ink-3 hover:bg-ink/[0.06] hover:text-ink"
                      >
                        <Icon name="add" size={14} />
                      </button>
                    </motion.div>

                    {organizations.length > 0 ? (
                      <div className="grid grid-cols-1 gap-0.5">
                        {organizations.slice(0, 8).map((org, oi) => {
                          const hasPending = Boolean(
                            showPendingBadges &&
                              org.pending_requests_count &&
                              org.pending_requests_count > 0
                          );
                          return (
                            <motion.button
                              key={org.id}
                              type="button"
                              {...getItemMotionProps(
                                orgsItemStartIdx + oi,
                                navDirection,
                                prefersReducedMotion
                              )}
                              onClick={() =>
                                handleNavigate(() => onSelectOrg(org.id))
                              }
                              title={`${org.name} (${org.code}) — ${getRoleLabel(
                                org.user_role
                              )}`}
                              className="lg-sidebar__item w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
                            >
                              <span className="lg-sidebar__icon relative flex size-5 shrink-0 items-center justify-center">
                                <OrganizationMonogram
                                  name={org.name}
                                  seed={org.code || org.id}
                                  size="xs"
                                />
                                {hasPending && (
                                  <span
                                    aria-hidden="true"
                                    className="lg-sidebar__dot pointer-events-none absolute -top-0.5 -right-0.5 size-1.5 rounded-pill bg-accent-fill"
                                  />
                                )}
                              </span>
                              <span className="lg-sidebar__text">
                                <span className="min-w-0 flex-1 truncate">
                                  {org.name}
                                </span>
                                {hasPending
                                  ? renderCount(org.pending_requests_count)
                                  : null}
                              </span>
                            </motion.button>
                          );
                        })}
                        {organizations.length > 8 && (
                          <div className="lg-sidebar__collapsible-block">
                            <button
                              type="button"
                              tabIndex={!isOpen ? -1 : undefined}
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
                          </div>
                        )}
                      </div>
                    ) : (
                      <motion.div
                        {...getItemMotionProps(
                          orgsItemStartIdx,
                          navDirection,
                          prefersReducedMotion
                        )}
                        className="lg-sidebar__collapsible-block space-y-1 px-2.5 py-1.5"
                      >
                        <p className="text-ui-caption text-ink-3">
                          Chưa tham gia tổ chức nào
                        </p>
                        <button
                          type="button"
                          tabIndex={!isOpen ? -1 : undefined}
                          onClick={() => handleNavigate(onOpenJoinModal)}
                          className="cursor-pointer text-ui-caption font-medium text-accent-strong hover:underline"
                        >
                          + Tham gia bằng mã
                        </button>
                      </motion.div>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Sticky Bottom Account Menu */}
        <div
          ref={accountMenuRef}
          className="relative shrink-0 border-t border-hairline p-2.5"
        >
          <button
            type="button"
            onClick={() => {
              setSwitcherOpen(false);
              setAccountMenuOpen((prev) => !prev);
            }}
            aria-haspopup="menu"
            aria-expanded={accountMenuOpen}
            aria-label="Mở menu tài khoản người dùng"
            title={
              !isOpen
                ? secondaryIdentity
                  ? `${displayName} (${secondaryIdentity})`
                  : displayName
                : undefined
            }
            className={cn(
              "flex w-full cursor-pointer items-center rounded-ui-control px-1.5 py-2 text-left transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong",
              accountMenuOpen ||
                activeView === "profile" ||
                activeView === "settings"
                ? "bg-ink/[0.06]"
                : "hover:bg-ink/[0.05]"
            )}
          >
            <Avatar src={user?.avatar_url} name={displayName} size="sm" />
            <span className="lg-sidebar__text">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-ui-subhead font-semibold leading-tight text-ink">
                  {displayName}
                </span>
                {secondaryIdentity && (
                  <span className="mt-0.5 block truncate text-ui-caption leading-tight text-ink-2">
                    {secondaryIdentity}
                  </span>
                )}
              </span>
              <Icon
                name={accountMenuOpen ? "expand_more" : "expand_less"}
                size={16}
                className="shrink-0 text-ink-3"
              />
            </span>
          </button>

          {accountMenuOpen && (
            <div
              role="menu"
              aria-label="Tài khoản người dùng"
              className={cn(
                "lg-menu lg-sidebar__popover absolute inset-x-2.5 bottom-full z-popover mb-2 max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-ui-card border border-hairline-strong bg-surface p-1.5 shadow-elev-2",
                !isOpen &&
                  "lg:inset-x-auto lg:left-full lg:bottom-2.5 lg:mb-0 lg:ml-2 lg:w-64"
              )}
            >
              <div className="flex items-center gap-3 border-b border-hairline px-2 py-2.5">
                <Avatar src={user?.avatar_url} name={displayName} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-ui-headline text-ink">
                    {displayName}
                  </p>
                  <p className="truncate text-ui-caption text-ink-2">
                    {user?.email || `@${user?.username || "user"}`}
                  </p>
                  <div className="mt-1">
                    <Badge tone="neutral">Nghiên cứu viên</Badge>
                  </div>
                </div>
              </div>

              {/* Mobile-only quick actions moved out of the cramped top bar */}
              <div className="pt-1.5 sm:hidden">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    handleNavigate(onOpenJoinModal);
                  }}
                  className="lg-menu__item cursor-pointer"
                >
                  <Icon name="group_add" size={17} />
                  <span>Tham gia bằng mã</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    handleNavigate(onOpenCreateModal);
                  }}
                  className="lg-menu__item cursor-pointer"
                >
                  <Icon name="add_business" size={17} />
                  <span>Tạo tổ chức mới</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    toggleTheme();
                  }}
                  className="lg-menu__item cursor-pointer"
                >
                  <Icon name={isDark ? "sun" : "moon"} size={17} />
                  <span>{isDark ? "Giao diện sáng" : "Giao diện tối"}</span>
                </button>
                <div className="lg-menu__sep" role="separator" />
              </div>

              <div className="pt-1.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    handleNavigate(() => onSelectView("profile"));
                  }}
                  className="lg-menu__item cursor-pointer"
                >
                  <Icon name="person" size={17} />
                  <span>Hồ sơ cá nhân</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    handleNavigate(() => onSelectView("settings"));
                  }}
                  className="lg-menu__item cursor-pointer"
                >
                  <Icon name="settings" size={17} />
                  <span>Cài đặt hệ thống</span>
                </button>
              </div>

              <div className="lg-menu__sep" role="separator" />

              <button
                type="button"
                role="menuitem"
                data-destructive=""
                onClick={() => {
                  setAccountMenuOpen(false);
                  handleNavigate(onLogout);
                }}
                className="lg-menu__item cursor-pointer"
              >
                <Icon name="logout" size={17} />
                <span>Đăng xuất</span>
              </button>
            </div>
          )}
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
