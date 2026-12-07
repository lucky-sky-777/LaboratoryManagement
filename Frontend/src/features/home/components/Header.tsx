import { useState, useRef, useEffect, useCallback } from "react";
import { Glass, SearchField, ToolbarButton, ToolbarGroup } from "@/components/lg";
import { useTheme } from "../../../hooks/useTheme";
import type { UserProfile } from "../../auth/types/AuthType";
import type { NotificationResponse } from "../../organizations/types/OrganizationType";
import { NotificationApi } from "../../organizations/api/NotificationApi";
import { Avatar, Badge, Icon } from "../../../components/ui";

interface HeaderProps {
  user: UserProfile | null;
  onLogout: () => void;
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenCreateModal: () => void;
  onOpenJoinModal: () => void;
  onNavigateHome?: () => void;
  onNavigateSettings?: () => void;
  onNavigateProfile?: () => void;
}

export function Header({
  user,
  onLogout,
  onToggleSidebar,
  isSidebarOpen,
  searchQuery,
  onSearchChange,
  onOpenCreateModal,
  onOpenJoinModal,
  onNavigateHome,
  onNavigateSettings,
  onNavigateProfile,
}: HeaderProps) {
  const { isDark, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);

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
    const loadCount = () => {
      NotificationApi.getUnreadCount()
        .then((res) => {
          if (active && res.success && res.data) {
            setUnreadCount(res.data.unread_count);
          }
        })
        .catch(() => {
          // Ignore
        });
    };
    const initTimer = setTimeout(loadCount, 0);
    const interval = setInterval(loadCount, 30000);
    return () => {
      active = false;
      clearTimeout(initTimer);
      clearInterval(interval);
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
      className="lg-toolbar flex-col items-stretch gap-0 py-0"
      data-scrolled={scrolled ? "" : undefined}
    >
      <div className="flex h-toolbar items-center justify-between gap-3">
        {/* Leading: Sidebar Toggle + Brand */}
        <div className="flex min-w-0 items-center gap-2">
          <ToolbarButton
            onClick={onToggleSidebar}
            aria-expanded={isSidebarOpen}
            aria-label={
              isSidebarOpen ? "Thu gọn thanh điều hướng" : "Mở thanh điều hướng"
            }
            className="lg-hit cursor-pointer"
          >
            <Icon name="menu" size={18} />
          </ToolbarButton>

          <button
            type="button"
            onClick={onNavigateHome}
            className={`flex items-center gap-2 rounded-ui-control px-2 py-1 text-left cursor-pointer transition-colors duration-fast hover:bg-ink/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong ${
              isSidebarOpen ? "lg:hidden" : ""
            }`}
            title="Trang chủ HikariLab"
          >
            <Icon name="science" size={18} className="text-accent-strong" />
            <span className="text-ui-title-2 text-ink" translate="no">
              HikariLab
            </span>
          </button>
        </div>

        {/* Center: Search Field */}
        <div className="hidden flex-1 max-w-md md:block">
          <SearchField
            value={searchQuery}
            onChange={onSearchChange}
            placeholder="Tìm tổ chức, phòng lab, mã phòng…"
          />
        </div>

        {/* Trailing: Glass Toolbar Group + Profile Menu */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="md:hidden">
            <ToolbarButton
              onClick={() => setShowMobileSearch((prev) => !prev)}
              aria-label={showMobileSearch ? "Đóng tìm kiếm" : "Tìm kiếm"}
              pressed={showMobileSearch}
              className="lg-hit cursor-pointer"
            >
              <Icon name={showMobileSearch ? "close" : "search"} size={18} />
            </ToolbarButton>
          </div>

          <ToolbarGroup label="Công cụ nhanh">
            <ToolbarButton
              onClick={toggleTheme}
              aria-label={
                isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"
              }
              title={isDark ? "Giao diện sáng" : "Giao diện tối"}
              className="cursor-pointer"
            >
              <Icon name={isDark ? "sun" : "moon"} size={18} />
            </ToolbarButton>

            {/* Notifications Bell */}
            <div className="relative" ref={notifRef}>
              <ToolbarButton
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
                className="relative cursor-pointer"
              >
                <Icon name="notifications" size={18} />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1.5 right-1.5 size-2 rounded-pill bg-accent-fill"
                  />
                )}
              </ToolbarButton>

              {showNotifications && (
                <Glass
                  variant="thick"
                  shape="card"
                  className="absolute right-0 top-full z-popover mt-2 w-80 rounded-ui-card p-2 shadow-elev-2 sm:w-96"
                >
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
                          await NotificationApi.markAllAsRead();
                          await fetchNotifications();
                        }}
                        className="cursor-pointer text-ui-subhead text-accent-strong hover:underline"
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
                              await NotificationApi.markAsRead(n.id);
                              await fetchNotifications();
                            }
                          }}
                          className={`w-full cursor-pointer rounded-ui-control px-2.5 py-2.5 text-left transition-colors hover:bg-ink/[0.04] ${
                            n.is_read ? "opacity-70" : "bg-accent/[0.06]"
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
                              <p className="mt-1 text-ui-caption tabular-nums text-ink-2">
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
                </Glass>
              )}
            </div>

            {/* Quick Add / Join */}
            <div className="relative" ref={addMenuRef}>
              <ToolbarButton
                onClick={() => {
                  setShowUserMenu(false);
                  setShowNotifications(false);
                  setShowAddMenu((prev) => !prev);
                }}
                aria-haspopup="menu"
                aria-expanded={showAddMenu}
                aria-label="Tạo hoặc tham gia tổ chức"
                pressed={showAddMenu}
                className="cursor-pointer"
              >
                <Icon name="add" size={18} />
              </ToolbarButton>

              {showAddMenu && (
                <Glass
                  variant="thick"
                  shape="card"
                  role="menu"
                  aria-label="Thao tác tổ chức"
                  className="lg-menu absolute right-0 top-full z-popover mt-2 w-60 rounded-ui-card shadow-elev-2"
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
                    <Icon name="group_add" size={18} />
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
                    <Icon name="add_business" size={18} />
                    <span>Tạo tổ chức mới</span>
                  </button>
                </Glass>
              )}
            </div>
          </ToolbarGroup>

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
              className="lg-press lg-hit flex cursor-pointer items-center gap-2 rounded-pill p-1 pr-2 transition-colors duration-fast hover:bg-ink/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
            >
              <Avatar src={user?.avatar_url} name={displayName} size="sm" />
              <span className="hidden max-w-[140px] truncate text-ui-subhead text-ink lg:block">
                {displayName}
              </span>
              <Icon
                name="expand_more"
                size={14}
                className="hidden text-ink-2 lg:block"
              />
            </button>

            {showUserMenu && (
              <Glass
                variant="thick"
                shape="card"
                role="menu"
                aria-label="Tài khoản người dùng"
                className="lg-menu absolute right-0 top-full z-popover mt-2 w-68 rounded-ui-card p-1.5 shadow-elev-2"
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
                    <Icon name="person" size={18} />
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
                    <Icon name="settings" size={18} />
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
                  <Icon name="logout" size={18} />
                  <span>Đăng xuất</span>
                </button>
              </Glass>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Mobile Search Row */}
      {showMobileSearch && (
        <div className="border-t border-hairline py-2 md:hidden">
          <SearchField
            value={searchQuery}
            onChange={onSearchChange}
            placeholder="Tìm tổ chức, phòng lab, mã phòng…"
          />
        </div>
      )}
    </header>
  );
}
