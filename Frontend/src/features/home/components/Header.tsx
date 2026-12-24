import { useState, useRef, useEffect, useCallback, Fragment } from "react";
import { useTheme } from "../../../hooks/useTheme";
import type { UserProfile } from "../../auth/types/AuthType";
import type { NotificationResponse } from "../../organizations/types/OrganizationType";
import { NotificationApi } from "../../organizations/api/NotificationApi";
import { Avatar, Badge, Icon } from "../../../components/ui";
import { ToolbarButton as LGToolbarButton } from "@/components/lg";

export interface BreadcrumbSegment {
  label: string;
  onClick?: () => void;
}

interface HeaderProps {
  user: UserProfile | null;
  onLogout: () => void;
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
  breadcrumbs: BreadcrumbSegment[];
  onOpenCommandPalette: () => void;
  onOpenQrScanner: () => void;
  onOpenCreateModal: () => void;
  onOpenJoinModal: () => void;
  onNavigateSettings?: () => void;
  onNavigateProfile?: () => void;
}

export function Header({
  user,
  onLogout,
  onToggleSidebar,
  isSidebarOpen,
  breadcrumbs,
  onOpenCommandPalette,
  onOpenQrScanner,
  onOpenCreateModal,
  onOpenJoinModal,
  onNavigateSettings,
  onNavigateProfile,
}: HeaderProps) {
  const { isDark, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const [notifications, setNotifications] = useState<NotificationResponse[]>(
    []
  );
  const [unreadCount, setUnreadCount] = useState(0);

  const addMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await NotificationApi.getMyNotifications();
      if (res.success && res.data) {
        setNotifications(res.data);
        setUnreadCount(res.data.filter((n) => !n.is_read).length);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;
    const loadCount = () => {
      if (document.visibilityState === "hidden") return;
      controller?.abort();
      controller = new AbortController();
      NotificationApi.getUnreadCount(controller.signal)
        .then((res) => {
          if (active && res.success && res.data) {
            setUnreadCount(res.data.unread_count);
          }
        })
        .catch(() => {
          // Ignore
        });
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadCount();
      }
    };
    const initTimer = setTimeout(loadCount, 0);
    const interval = setInterval(loadCount, 30000);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      active = false;
      controller?.abort();
      clearTimeout(initTimer);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (addMenuRef.current && !addMenuRef.current.contains(target)) {
        setShowAddMenu(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setShowUserMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setShowNotifications(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowAddMenu(false);
        setShowUserMenu(false);
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const displayName =
    user?.display_name || user?.username || "Nghiên cứu viên";

  return (
    <header
      className="lg-toolbar justify-between gap-3"
      data-scrolled={scrolled ? "" : undefined}
    >
      {/* Leading: Sidebar Toggle + Contextual Breadcrumbs */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <LGToolbarButton
          onClick={onToggleSidebar}
          aria-expanded={isSidebarOpen}
          aria-label={
            isSidebarOpen ? "Thu gọn thanh điều hướng" : "Mở thanh điều hướng"
          }
          className="lg-hit cursor-pointer"
        >
          <Icon name="menu" size={18} />
        </LGToolbarButton>

        <nav
          aria-label="Vị trí hiện tại"
          className="flex min-w-0 items-center gap-1 text-ui-callout"
        >
          {breadcrumbs.map((seg, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <Fragment key={`${seg.label}-${idx}`}>
                {idx > 0 && (
                  <Icon
                    name="chevron_right"
                    size={13}
                    className="shrink-0 text-ink-3"
                  />
                )}
                {seg.onClick && !isLast ? (
                  <button
                    type="button"
                    onClick={seg.onClick}
                    className="max-w-[140px] cursor-pointer truncate rounded px-1.5 py-0.5 font-medium text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink sm:max-w-[200px]"
                  >
                    {seg.label}
                  </button>
                ) : (
                  <span
                    className={
                      isLast
                        ? "max-w-[180px] truncate px-1 font-semibold text-ink sm:max-w-xs"
                        : "max-w-[140px] truncate px-1 text-ink-2"
                    }
                  >
                    {seg.label}
                  </span>
                )}
              </Fragment>
            );
          })}
        </nav>
      </div>

      {/* Trailing: Command Palette + QR Scan + Quick Add + Notifications + Theme + Account */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* Command Palette Trigger */}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Mở bảng tìm kiếm nhanh"
          className="hidden h-8 w-52 cursor-pointer items-center justify-between gap-2 rounded-ui-control border border-hairline-strong bg-canvas-subtle px-2.5 text-ui-callout text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong md:flex lg:w-64"
        >
          <span className="flex items-center gap-2 truncate">
            <Icon name="search" size={15} className="shrink-0 text-ink-3" />
            <span className="truncate">Tìm nhanh…</span>
          </span>
          <kbd className="rounded border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-3">
            Ctrl K
          </kbd>
        </button>

        <div className="md:hidden">
          <LGToolbarButton
            onClick={onOpenCommandPalette}
            aria-label="Tìm nhanh"
            className="lg-hit cursor-pointer"
          >
            <Icon name="search" size={18} />
          </LGToolbarButton>
        </div>

        {/* Global QR Scanner Trigger */}
        <button
          type="button"
          onClick={onOpenQrScanner}
          aria-label="Quét mã QR thiết bị"
          title="Quét mã QR thiết bị"
          className="lg-hit inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-ui-control border border-hairline-strong bg-surface px-2.5 text-ui-callout font-medium text-ink transition-colors hover:bg-ink/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
        >
          <Icon name="qr_code" size={16} className="text-ink-2" />
          <span className="hidden sm:inline">Quét QR</span>
        </button>

        {/* Utility Toolbar Group */}
        <div className="flex items-center gap-0.5">
          {/* Quick Add / Join */}
          <div className="relative" ref={addMenuRef}>
            <LGToolbarButton
              onClick={() => {
                setShowUserMenu(false);
                setShowNotifications(false);
                setShowAddMenu((prev) => !prev);
              }}
              aria-haspopup="menu"
              aria-expanded={showAddMenu}
              aria-label="Tạo hoặc tham gia tổ chức"
              pressed={showAddMenu}
              className="lg-hit cursor-pointer"
            >
              <Icon name="add" size={18} />
            </LGToolbarButton>

            {showAddMenu && (
              <div
                role="menu"
                aria-label="Thao tác tổ chức"
                className="lg-menu absolute right-0 top-full z-popover mt-2 w-56 rounded-ui-card border border-hairline-strong bg-surface shadow-elev-2"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowAddMenu(false);
                    onOpenJoinModal();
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
                    setShowAddMenu(false);
                    onOpenCreateModal();
                  }}
                  className="lg-menu__item cursor-pointer"
                >
                  <Icon name="add_business" size={17} />
                  <span>Tạo tổ chức mới</span>
                </button>
              </div>
            )}
          </div>

          {/* Notifications Bell */}
          <div className="relative" ref={notifRef}>
            <LGToolbarButton
              onClick={() => {
                setShowAddMenu(false);
                setShowUserMenu(false);
                setShowNotifications((prev) => {
                  const next = !prev;
                  if (next) void fetchNotifications();
                  return next;
                });
              }}
              aria-label="Thông báo"
              pressed={showNotifications}
              className="lg-hit relative cursor-pointer"
            >
              <Icon name="notifications" size={18} />
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 right-1.5 size-2 rounded-pill bg-accent-fill"
                />
              )}
            </LGToolbarButton>

            {showNotifications && (
              <div className="absolute right-0 top-full z-popover mt-2 w-80 rounded-ui-card border border-hairline-strong bg-surface p-2 shadow-elev-2 sm:w-96">
                <div className="flex items-center justify-between border-b border-hairline px-2.5 py-2">
                  <span className="text-ui-headline text-ink">
                    Thông báo
                    {unreadCount > 0 && (
                      <span className="ml-1.5 text-ui-subhead tabular-nums text-ink-2">
                        ({unreadCount} chưa đọc)
                      </span>
                    )}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await NotificationApi.markAllAsRead();
                        if (res.success) {
                          setNotifications((prev) =>
                            prev.map((item) => ({ ...item, is_read: true }))
                          );
                          setUnreadCount(0);
                        }
                      }}
                      className="cursor-pointer text-ui-subhead font-medium text-accent-strong hover:underline"
                    >
                      Đọc tất cả
                    </button>
                  )}
                </div>

                <div className="max-h-80 divide-y divide-hairline overflow-y-auto">
                  {notifications.length > 0 ? (
                    notifications.slice(0, 20).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={async () => {
                          if (!n.is_read) {
                            const res = await NotificationApi.markAsRead(n.id);
                            if (res.success) {
                              setNotifications((prev) =>
                                prev.map((item) =>
                                  item.id === n.id
                                    ? { ...item, is_read: true }
                                    : item
                                )
                              );
                              setUnreadCount((prev) => Math.max(0, prev - 1));
                            }
                          }
                        }}
                        className={`w-full cursor-pointer rounded-ui-control px-2.5 py-2.5 text-left transition-colors hover:bg-ink/[0.04] ${
                          n.is_read ? "opacity-70" : "bg-accent/[0.05]"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {!n.is_read && (
                            <span className="mt-1.5 size-1.5 shrink-0 rounded-pill bg-accent-strong" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-ui-callout leading-snug text-ink">
                              {n.content}
                            </p>
                            <p className="mt-1 text-ui-caption tabular-nums text-ink-3">
                              {new Date(n.created_at).toLocaleString("vi-VN", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="py-8 text-center text-ui-callout text-ink-2">
                      Chưa có thông báo nào.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <LGToolbarButton
            onClick={toggleTheme}
            aria-label={
              isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"
            }
            title={isDark ? "Giao diện sáng" : "Giao diện tối"}
            className="lg-hit cursor-pointer"
          >
            <Icon name={isDark ? "sun" : "moon"} size={18} />
          </LGToolbarButton>
        </div>

        {/* User Profile Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => {
              setShowAddMenu(false);
              setShowNotifications(false);
              setShowUserMenu((prev) => !prev);
            }}
            aria-haspopup="menu"
            aria-expanded={showUserMenu}
            aria-label="Mở menu tài khoản người dùng"
            className="lg-hit flex cursor-pointer items-center gap-2 rounded-ui-control p-1 pr-2 transition-colors duration-fast hover:bg-ink/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
          >
            <Avatar src={user?.avatar_url} name={displayName} size="sm" />
            <span className="hidden max-w-[130px] truncate text-ui-subhead font-medium text-ink lg:block">
              {displayName}
            </span>
            <Icon
              name="expand_more"
              size={14}
              className="hidden text-ink-3 lg:block"
            />
          </button>

          {showUserMenu && (
            <div
              role="menu"
              aria-label="Tài khoản người dùng"
              className="lg-menu absolute right-0 top-full z-popover mt-2 w-68 rounded-ui-card border border-hairline-strong bg-surface p-1.5 shadow-elev-2"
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

              <div className="pt-1.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowUserMenu(false);
                    onNavigateProfile?.();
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
                    setShowUserMenu(false);
                    onNavigateSettings?.();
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
                  setShowUserMenu(false);
                  onLogout();
                }}
                className="lg-menu__item cursor-pointer"
              >
                <Icon name="logout" size={17} />
                <span>Đăng xuất</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
