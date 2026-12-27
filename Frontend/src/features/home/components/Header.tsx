import { useState, useRef, useEffect, useCallback, Fragment } from "react";
import { useTheme } from "../../../hooks/useTheme";
import { useSystemSettings } from "../../settings/systemSettings";
import { formatDateTimeSetting } from "../../../utils/dateFormat";
import type { NotificationResponse, Page } from "../../organizations/types/OrganizationType";
import { createEmptyPage } from "../../organizations/types/OrganizationType";
import { NotificationApi } from "../../organizations/api/NotificationApi";
import { Icon, Pagination, Skeleton } from "../../../components/ui";
import { ToolbarButton as LGToolbarButton } from "@/components/lg";

export interface BreadcrumbSegment {
  label: string;
  onClick?: () => void;
}

interface HeaderProps {
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
  breadcrumbs: BreadcrumbSegment[];
  onOpenCommandPalette: () => void;
  onOpenQrScanner: () => void;
  onOpenCreateModal: () => void;
  onOpenJoinModal: () => void;
}

export function Header({
  onToggleSidebar,
  isSidebarOpen,
  breadcrumbs,
  onOpenCommandPalette,
  onOpenQrScanner,
  onOpenCreateModal,
  onOpenJoinModal,
}: HeaderProps) {
  const { isDark, toggleTheme } = useTheme();
  const { settings } = useSystemSettings();
  const [scrolled, setScrolled] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const [notificationsPage, setNotificationsPage] = useState<Page<NotificationResponse>>(
    () => createEmptyPage(settings.defaultPageSize)
  );
  const [notifPageIndex, setNotifPageIndex] = useState(0);
  const [notifUnreadOnly, setNotifUnreadOnly] = useState(
    () => settings.notifUnreadOnlyDefault
  );
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const prevUnreadCountRef = useRef<number | null>(null);

  const notifications = notificationsPage.content;

  const addMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const fetchNotifications = useCallback(async (page = notifPageIndex, unreadOnly = notifUnreadOnly) => {
    setLoadingNotifications(true);
    try {
      const res = await NotificationApi.getMyNotifications({
        page,
        size: settings.defaultPageSize,
        unread_only: unreadOnly || undefined,
      });
      if (res.success && res.data) {
        setNotificationsPage(res.data);
      }
    } catch {
      // Ignore
    } finally {
      setLoadingNotifications(false);
    }
  }, [notifPageIndex, notifUnreadOnly, settings.defaultPageSize]);

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;
    const loadCount = () => {
      if (
        settings.pausePollingWhenHidden &&
        document.visibilityState === "hidden"
      ) {
        return;
      }
      controller?.abort();
      controller = new AbortController();
      NotificationApi.getUnreadCount(controller.signal)
        .then((res) => {
          if (active && res.success && res.data) {
            const nextCount = res.data.unread_count;
            const prevCount = prevUnreadCountRef.current;
            prevUnreadCountRef.current = nextCount;
            setUnreadCount(nextCount);
            if (
              settings.browserNotificationsEnabled &&
              typeof window !== "undefined" &&
              "Notification" in window &&
              Notification.permission === "granted" &&
              prevCount !== null &&
              nextCount > prevCount &&
              document.visibilityState === "hidden"
            ) {
              const delta = nextCount - prevCount;
              new Notification("HikariLab — Thông báo mới", {
                body: `Bạn có ${delta} thông báo chưa đọc mới (tổng: ${nextCount}).`,
              });
            }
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
    const interval =
      settings.notifPollIntervalSec > 0
        ? setInterval(loadCount, settings.notifPollIntervalSec * 1000)
        : null;
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      active = false;
      controller?.abort();
      clearTimeout(initTimer);
      if (interval !== null) clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [
    settings.notifPollIntervalSec,
    settings.pausePollingWhenHidden,
    settings.browserNotificationsEnabled,
  ]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (addMenuRef.current && !addMenuRef.current.contains(target)) {
        setShowAddMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setShowNotifications(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowAddMenu(false);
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

  return (
    <header
      className="lg-toolbar justify-between gap-2 sm:gap-3"
      data-scrolled={scrolled ? "" : undefined}
    >
      {/* Leading: Sidebar Toggle + Contextual Breadcrumbs */}
      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
        <LGToolbarButton
          onClick={onToggleSidebar}
          aria-expanded={isSidebarOpen}
          aria-label={
            isSidebarOpen ? "Thu gọn thanh điều hướng" : "Mở thanh điều hướng"
          }
          title={
            isSidebarOpen
              ? "Thu gọn thanh điều hướng"
              : "Mở rộng thanh điều hướng"
          }
          className="lg-hit w-8 shrink-0 cursor-pointer px-0"
        >
          <Icon name="menu" size={18} />
        </LGToolbarButton>

        <nav
          aria-label="Vị trí hiện tại"
          className="flex min-w-0 flex-1 items-center gap-1 text-ui-callout"
        >
          {breadcrumbs.map((seg, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            const isParent = idx === breadcrumbs.length - 2;
            const itemVisibility = isLast
              ? "flex min-w-0 items-center gap-1"
              : isParent
              ? "hidden min-w-0 items-center gap-1 sm:flex"
              : "hidden min-w-0 items-center gap-1 xl:flex";
            const chevronVisibility = isLast
              ? "hidden shrink-0 text-ink-3 sm:block"
              : "hidden shrink-0 text-ink-3 xl:block";

            return (
              <Fragment key={`${seg.label}-${idx}`}>
                {idx > 0 && (
                  <Icon
                    name="chevron_right"
                    size={13}
                    className={chevronVisibility}
                  />
                )}
                <span className={itemVisibility}>
                  {seg.onClick && !isLast ? (
                    <button
                      type="button"
                      onClick={seg.onClick}
                      title={seg.label}
                      className="max-w-44 cursor-pointer truncate rounded px-1.5 py-0.5 font-medium text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink"
                    >
                      {seg.label}
                    </button>
                  ) : (
                    <span
                      title={seg.label}
                      aria-current={isLast ? "page" : undefined}
                      className={
                        isLast
                          ? "min-w-0 truncate px-1 font-semibold text-ink"
                          : "max-w-44 truncate px-1 text-ink-2"
                      }
                    >
                      {seg.label}
                    </span>
                  )}
                </span>
              </Fragment>
            );
          })}
        </nav>
      </div>

      {/* Trailing: Command Palette + QR Scan + Quick Add + Notifications + Theme */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {/* Command Palette Trigger */}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Mở bảng tìm kiếm nhanh"
          className="hidden h-8 w-44 cursor-pointer items-center justify-between gap-2 rounded-ui-control border border-hairline-strong bg-canvas-subtle px-2.5 text-ui-callout text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong md:flex xl:w-64"
        >
          <span className="flex min-w-0 items-center gap-2 truncate">
            <Icon name="search" size={15} className="shrink-0 text-ink-3" />
            <span className="truncate">Tìm nhanh…</span>
          </span>
          <kbd className="shrink-0 rounded border border-hairline bg-surface px-1.5 py-0.5 font-mono text-ui-caption text-ink-3">
            Ctrl K
          </kbd>
        </button>

        <div className="md:hidden">
          <LGToolbarButton
            onClick={onOpenCommandPalette}
            aria-label="Tìm nhanh"
            className="lg-hit w-8 cursor-pointer px-0"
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
          className="lg-hit inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-ui-control border border-hairline-strong bg-surface px-0 text-ui-callout font-medium text-ink transition-colors hover:bg-ink/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong sm:w-auto sm:px-2.5"
        >
          <Icon name="qr_code" size={16} className="text-ink-2" />
          <span className="hidden sm:inline">Quét QR</span>
        </button>

        {/* Utility Toolbar Group */}
        <div className="flex items-center gap-0.5 sm:gap-1">
          {/* Quick Add / Join (desktop/tablet; moved to sidebar account menu on phones) */}
          <div className="relative hidden sm:block" ref={addMenuRef}>
            <LGToolbarButton
              onClick={() => {
                setShowNotifications(false);
                setShowAddMenu((prev) => !prev);
              }}
              aria-haspopup="menu"
              aria-expanded={showAddMenu}
              aria-label="Tạo hoặc tham gia tổ chức"
              pressed={showAddMenu}
              className="lg-hit w-8 cursor-pointer px-0"
            >
              <Icon name="add" size={18} />
            </LGToolbarButton>

            {showAddMenu && (
              <div
                role="menu"
                aria-label="Thao tác tổ chức"
                className="lg-menu absolute right-0 top-full z-popover mt-2 w-56 max-w-[calc(100vw-1.5rem)] rounded-ui-card border border-hairline-strong bg-surface shadow-elev-2"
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
                setShowNotifications((prev) => {
                  const next = !prev;
                  if (next) {
                    const useUnread = settings.notifUnreadOnlyDefault;
                    setNotifUnreadOnly(useUnread);
                    setNotifPageIndex(0);
                    void fetchNotifications(0, useUnread);
                  }
                  return next;
                });
              }}
              aria-label="Thông báo"
              pressed={showNotifications}
              className="lg-hit relative w-8 cursor-pointer px-0"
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
              <div className="fixed inset-x-3 top-14 z-popover flex max-h-[calc(100dvh-4.5rem)] flex-col rounded-ui-card border border-hairline-strong bg-surface p-2 shadow-elev-2 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:max-h-none sm:w-96">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-2.5 py-2">
                  <div className="flex items-center gap-2">
                    <span className="text-ui-headline text-ink">
                      Thông báo
                      {unreadCount > 0 && (
                        <span className="ml-1.5 text-ui-subhead tabular-nums text-ink-2">
                          ({unreadCount})
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextUnread = !notifUnreadOnly;
                        setNotifUnreadOnly(nextUnread);
                        setNotifPageIndex(0);
                        void fetchNotifications(0, nextUnread);
                      }}
                      className={`cursor-pointer rounded-ui-control px-1.5 py-0.5 text-ui-caption font-medium transition-colors ${
                        notifUnreadOnly
                          ? "bg-accent/[0.12] text-accent-strong"
                          : "text-ink-2 hover:bg-ink/[0.05]"
                      }`}
                    >
                      Chưa đọc
                    </button>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await NotificationApi.markAllAsRead();
                        if (res.success) {
                          setUnreadCount(0);
                          void fetchNotifications(notifUnreadOnly ? 0 : notifPageIndex, notifUnreadOnly);
                          if (notifUnreadOnly) setNotifPageIndex(0);
                        }
                      }}
                      className="cursor-pointer text-ui-subhead font-medium text-accent-strong hover:underline"
                    >
                      Đọc tất cả
                    </button>
                  )}
                </div>

                <div className="min-h-0 flex-1 max-h-80 divide-y divide-hairline overflow-y-auto overscroll-contain">
                  {loadingNotifications ? (
                    <div
                      role="status"
                      aria-busy="true"
                      className="divide-y divide-hairline"
                    >
                      <span className="sr-only">Đang tải thông báo…</span>
                      {[0, 1, 2].map((idx) => (
                        <div key={idx} className="space-y-1.5 px-2.5 py-2.5">
                          <Skeleton className="h-3.5 w-full" />
                          <Skeleton className="h-3.5 w-2/3" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      ))}
                    </div>
                  ) : notifications.length > 0 ? (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={async () => {
                          if (!n.is_read) {
                            const res = await NotificationApi.markAsRead(n.id);
                            if (res.success) {
                              setUnreadCount((prev) => Math.max(0, prev - 1));
                              setNotificationsPage((prev) => ({
                                ...prev,
                                content: prev.content.map((item) =>
                                  item.id === n.id
                                    ? { ...item, is_read: true }
                                    : item
                                ),
                              }));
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
                              {formatDateTimeSetting(n.created_at)}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="py-8 text-center text-ui-callout text-ink-2">
                      {notifUnreadOnly ? "Không có thông báo chưa đọc." : "Chưa có thông báo nào."}
                    </div>
                  )}
                </div>

                <Pagination
                  compact
                  page={notificationsPage.number}
                  totalPages={notificationsPage.totalPages}
                  totalElements={notificationsPage.totalElements}
                  pageSize={notificationsPage.size}
                  disabled={loadingNotifications}
                  onPageChange={(nextPage) => {
                    setNotifPageIndex(nextPage);
                    void fetchNotifications(nextPage, notifUnreadOnly);
                  }}
                  className="mt-2"
                />
              </div>
            )}
          </div>

          {/* Theme toggle (desktop/tablet; moved to sidebar account menu on phones) */}
          <div className="hidden sm:block">
            <LGToolbarButton
              onClick={toggleTheme}
              aria-label={
                isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"
              }
              title={isDark ? "Giao diện sáng" : "Giao diện tối"}
              className="lg-hit w-8 cursor-pointer px-0"
            >
              <Icon name={isDark ? "sun" : "moon"} size={18} />
            </LGToolbarButton>
          </div>
        </div>
      </div>
    </header>
  );
}
