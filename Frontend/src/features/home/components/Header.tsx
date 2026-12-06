import { useState, useRef, useEffect, useCallback } from "react";
import type { UserProfile } from "../../auth/types/AuthType";
import type { NotificationResponse } from "../../organizations/types/OrganizationType";
import { NotificationApi } from "../../organizations/api/NotificationApi";
import { Avatar, Badge, IconButton, Icon } from "../../../components/ui";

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

  const displayName = user?.display_name || user?.username || "Nghiên cứu viên";

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-md">
      <div className="flex h-15 items-center justify-between gap-3 px-3 sm:px-5">
        {/* Left: Sidebar Toggle + Brand Identity */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <IconButton
            icon="menu"
            size="md"
            onClick={onToggleSidebar}
            aria-expanded={isSidebarOpen}
            ariaLabel={
              isSidebarOpen ? "Thu gọn thanh điều hướng" : "Mở thanh điều hướng"
            }
          />

          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 text-left cursor-pointer transition-colors duration-150 hover:bg-[var(--color-surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40"
            title="Trang chủ HikariLab"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-brand)] text-white shadow-2xs">
              <Icon name="science" size={18} />
            </div>
            <div className="flex flex-col min-w-0">
              <span
                className="text-sm sm:text-base font-bold tracking-tight text-[var(--color-ink)] leading-none"
                translate="no"
              >
                Hikari<span className="text-[var(--color-brand)]">Lab</span>
              </span>
              <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)] hidden sm:block leading-none">
                Quản lý Phòng Thí Nghiệm
              </span>
            </div>
          </button>
        </div>

        {/* Middle: Desktop Search Bar */}
        <div className="hidden md:block flex-1 max-w-md mx-3">
          <div className="relative flex items-center">
            <Icon
              name="search"
              size={17}
              className="pointer-events-none absolute left-3 text-[var(--color-ink-muted)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm tổ chức, phòng lab, mã phòng…"
              aria-label="Tìm kiếm tổ chức hoặc phòng thí nghiệm"
              className="w-full h-9.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] pl-9.5 pr-9 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] transition-[border-color,background-color,box-shadow] duration-150 ease-[var(--ease-out)] hover:border-[var(--color-border-strong)] focus:border-[var(--color-brand)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
            />
            {searchQuery && (
              <div className="absolute right-1">
                <IconButton
                  icon="close"
                  size="sm"
                  onClick={() => onSearchChange("")}
                  ariaLabel="Xóa từ khóa tìm kiếm"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right: Mobile Search Toggle + Quick Actions + Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="md:hidden">
            <IconButton
              icon={showMobileSearch ? "close" : "search"}
              size="md"
              onClick={() => setShowMobileSearch((prev) => !prev)}
              ariaLabel={showMobileSearch ? "Đóng tìm kiếm" : "Tìm kiếm"}
            />
          </div>

          {/* Notifications Bell */}
          <div className="relative" ref={notifRef}>
            <div className="relative">
              <IconButton
                icon="notifications"
                size="md"
                onClick={() => {
                  setShowAddMenu(false);
                  setShowUserMenu(false);
                  setShowNotifications((prev) => {
                    const next = !prev;
                    if (next) void fetchNotifications();
                    return next;
                  });
                }}
                ariaLabel="Thông báo"
              />
              {unreadCount > 0 && (
                <span className="pointer-events-none absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-danger)] px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-[var(--color-surface)]">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </div>

            {showNotifications && (
              <div className="popover-panel origin-top-right absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-lg z-40">
                <div className="flex items-center justify-between px-2 py-2 border-b border-[var(--color-border)]">
                  <span className="text-xs font-bold text-[var(--color-ink)]">
                    Thông báo ({unreadCount} chưa đọc)
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        await NotificationApi.markAllAsRead();
                        await fetchNotifications();
                      }}
                      className="text-[11px] font-semibold text-[var(--color-brand)] hover:underline cursor-pointer"
                    >
                      Đọc tất cả
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-[var(--color-border)]">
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
                        className={`w-full text-left px-2.5 py-2.5 transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer ${
                          n.is_read
                            ? "opacity-75"
                            : "bg-[var(--color-brand-soft)]/30"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {!n.is_read && (
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--color-brand)]" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-[var(--color-ink)] leading-snug">
                              {n.content}
                            </p>
                            <p className="mt-1 text-[10px] text-[var(--color-ink-muted)] tabular-nums">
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
                    <div className="py-8 text-center text-xs text-[var(--color-ink-muted)]">
                      Chưa có thông báo nào.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Add / Join Dropdown */}
          <div className="relative" ref={addMenuRef}>
            <IconButton
              variant="tonal"
              icon="add"
              size="md"
              onClick={() => {
                setShowUserMenu(false);
                setShowAddMenu((prev) => !prev);
              }}
              aria-haspopup="menu"
              aria-expanded={showAddMenu}
              ariaLabel="Tạo hoặc tham gia tổ chức"
            />

            {showAddMenu && (
              <div
                role="menu"
                className="popover-panel origin-top-right absolute right-0 mt-2 w-64 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-lg z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowAddMenu(false);
                    onOpenJoinModal();
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors duration-150 cursor-pointer"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-info-bg)] text-[var(--color-info-ink)]">
                    <Icon name="group_add" size={17} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-sm leading-snug">
                      Tham gia tổ chức
                    </div>
                    <div className="text-xs text-[var(--color-ink-muted)] truncate">
                      Nhập mã mời phòng thí nghiệm
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowAddMenu(false);
                    onOpenCreateModal();
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors duration-150 cursor-pointer"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
                    <Icon name="add_business" size={17} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-sm leading-snug">
                      Tạo tổ chức mới
                    </div>
                    <div className="text-xs text-[var(--color-ink-muted)] truncate">
                      Thiết lập không gian làm việc mới
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* User Profile Menu */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => {
                setShowAddMenu(false);
                setShowUserMenu((prev) => !prev);
              }}
              aria-haspopup="menu"
              aria-expanded={showUserMenu}
              aria-label="Mở menu tài khoản người dùng"
              className="flex items-center gap-2 rounded-lg p-1 cursor-pointer transition-colors duration-150 hover:bg-[var(--color-surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40"
            >
              <Avatar src={user?.avatar_url} name={displayName} size="sm" />
              <span className="hidden lg:block max-w-[140px] truncate text-xs font-semibold text-[var(--color-ink)]">
                {displayName}
              </span>
              <Icon
                name="expand_more"
                size={15}
                className="hidden lg:block text-[var(--color-ink-muted)]"
              />
            </button>

            {showUserMenu && (
              <div
                role="menu"
                className="popover-panel origin-top-right absolute right-0 mt-2 w-72 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-lg z-40"
              >
                <div className="flex items-center gap-3 border-b border-[var(--color-border)] pb-3 px-2 pt-1">
                  <Avatar src={user?.avatar_url} name={displayName} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
                      {displayName}
                    </p>
                    <p className="truncate text-xs text-[var(--color-ink-muted)]">
                      {user?.email || `@${user?.username || "user"}`}
                    </p>
                    <div className="mt-1.5">
                      <Badge tone="brand">Nghiên cứu viên</Badge>
                    </div>
                  </div>
                </div>

                <div className="py-1.5 space-y-0.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowUserMenu(false);
                      onNavigateProfile?.();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors duration-150 cursor-pointer"
                  >
                    <Icon
                      name="person"
                      size={17}
                      className="text-[var(--color-ink-muted)]"
                    />
                    <span>Hồ sơ cá nhân</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowUserMenu(false);
                      onNavigateSettings?.();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors duration-150 cursor-pointer"
                  >
                    <Icon
                      name="settings"
                      size={17}
                      className="text-[var(--color-ink-muted)]"
                    />
                    <span>Cài đặt hệ thống</span>
                  </button>
                </div>

                <div className="border-t border-[var(--color-border)] pt-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowUserMenu(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-danger-ink)] hover:bg-[var(--color-danger-bg)] transition-colors duration-150 cursor-pointer"
                  >
                    <Icon name="logout" size={17} />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Mobile Search Row */}
      {showMobileSearch && (
        <div className="border-t border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 md:hidden">
          <div className="relative flex items-center">
            <Icon
              name="search"
              size={17}
              className="pointer-events-none absolute left-3 text-[var(--color-ink-muted)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm tổ chức, phòng lab, mã phòng…"
              aria-label="Tìm kiếm tổ chức hoặc phòng thí nghiệm"
              className="w-full h-9.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] pl-9.5 pr-9 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
            />
            {searchQuery && (
              <div className="absolute right-1">
                <IconButton
                  icon="close"
                  size="sm"
                  onClick={() => onSearchChange("")}
                  ariaLabel="Xóa từ khóa tìm kiếm"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
