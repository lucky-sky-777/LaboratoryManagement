import { useState, useRef, useEffect } from "react";
import type { UserProfile } from "../../auth/types/AuthType";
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
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  const addMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (addMenuRef.current && !addMenuRef.current.contains(target)) {
        setShowAddMenu(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setShowUserMenu(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowAddMenu(false);
        setShowUserMenu(false);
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
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-md"
      >
        Chuyển đến nội dung chính
      </a>

      <header className="sticky top-0 z-30 w-full border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between gap-3 px-3 sm:px-5">
          {/* Left: Sidebar toggle + Brand Identity */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <IconButton
              icon="menu"
              size="md"
              onClick={onToggleSidebar}
              aria-expanded={isSidebarOpen}
              ariaLabel={
                isSidebarOpen
                  ? "Thu gọn thanh điều hướng"
                  : "Mở thanh điều hướng"
              }
            />

            <button
              type="button"
              onClick={onNavigateHome}
              title="Trang chủ LabClass"
              className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 text-left cursor-pointer select-none group transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
                <Icon name="science" size={19} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-base font-bold tracking-tight text-ink leading-tight">
                  Lab<span className="text-primary">Class</span>
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-ink-muted hidden sm:block truncate">
                  Quản lý Phòng Thí Nghiệm
                </span>
              </div>
            </button>
          </div>

          {/* Center: Desktop Search Bar */}
          <div className="mx-3 max-w-lg flex-1 hidden md:block">
            <div className="relative flex items-center">
              <div className="pointer-events-none absolute left-3.5 flex items-center text-ink-muted">
                <Icon name="search" size={18} />
              </div>
              <input
                type="search"
                aria-label="Tìm kiếm tổ chức hoặc phòng thí nghiệm"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Tìm kiếm tổ chức, mã phòng, người tạo…"
                className="w-full h-10 rounded-xl border border-border bg-surface-subtle pl-10 pr-9 text-sm text-ink placeholder:text-ink-muted transition-[background-color,border-color,box-shadow] duration-150 hover:border-border-strong focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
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

          {/* Right: Mobile Search Toggle, Quick Actions & User Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="md:hidden">
              <IconButton
                icon={showMobileSearch ? "close" : "search"}
                size="md"
                onClick={() => setShowMobileSearch((prev) => !prev)}
                ariaLabel={showMobileSearch ? "Đóng tìm kiếm" : "Tìm kiếm tổ chức"}
                aria-expanded={showMobileSearch}
              />
            </div>

            {/* Quick Add Dropdown */}
            <div className="relative" ref={addMenuRef}>
              <IconButton
                variant="tonal"
                icon="add"
                size="md"
                onClick={() => {
                  setShowUserMenu(false);
                  setShowAddMenu((prev) => !prev);
                }}
                ariaLabel="Tạo hoặc tham gia tổ chức"
                aria-expanded={showAddMenu}
                aria-haspopup="menu"
              />

              {showAddMenu && (
                <div
                  role="menu"
                  aria-label="Tác vụ tổ chức"
                  className="absolute right-0 mt-2 w-64 rounded-2xl border border-border bg-surface p-1.5 shadow-[var(--shadow-popover)] z-40 animate-popover-in"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowAddMenu(false);
                      onOpenJoinModal();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-surface-subtle transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-info-soft text-info">
                      <Icon name="group_add" size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs sm:text-sm">Tham gia tổ chức</div>
                      <div className="text-[11px] text-ink-muted">Nhập mã mời từ phòng lab</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowAddMenu(false);
                      onOpenCreateModal();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-surface-subtle transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                      <Icon name="add_business" size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs sm:text-sm">Tạo tổ chức mới</div>
                      <div className="text-[11px] text-ink-muted">Thiết lập không gian làm việc</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setShowAddMenu(false);
                  setShowUserMenu((prev) => !prev);
                }}
                aria-label="Tài khoản người dùng"
                aria-expanded={showUserMenu}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full p-0.5 cursor-pointer transition-[box-shadow,transform] duration-150 hover:ring-2 hover:ring-primary/25 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <Avatar src={user?.avatar_url} name={displayName} size="md" />
              </button>

              {showUserMenu && (
                <div
                  role="menu"
                  aria-label="Tùy chọn tài khoản"
                  className="absolute right-0 mt-2 w-72 rounded-2xl border border-border bg-surface p-2 shadow-[var(--shadow-popover)] z-40 animate-popover-in"
                >
                  <div className="flex items-center gap-3 border-b border-border pb-3 px-2 pt-1">
                    <Avatar src={user?.avatar_url} name={displayName} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">{displayName}</p>
                      <p className="truncate text-xs text-ink-muted">
                        {user?.email || "Chưa thiết lập email"}
                      </p>
                      <div className="mt-1.5">
                        <Badge variant="primary" size="sm">
                          @{user?.username || "user"}
                        </Badge>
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
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-surface-subtle transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      <Icon name="person" size={18} className="text-ink-muted" />
                      <span>Hồ sơ cá nhân</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowUserMenu(false);
                        onNavigateSettings?.();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-surface-subtle transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      <Icon name="settings" size={18} className="text-ink-muted" />
                      <span>Cài đặt hệ thống</span>
                    </button>
                  </div>

                  <div className="border-t border-border pt-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowUserMenu(false);
                        onLogout();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
                    >
                      <Icon name="logout" size={18} className="text-danger" />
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
          <div className="border-t border-border bg-surface px-3 py-2.5 md:hidden">
            <div className="relative flex items-center">
              <div className="pointer-events-none absolute left-3 flex items-center text-ink-muted">
                <Icon name="search" size={18} />
              </div>
              <input
                type="search"
                aria-label="Tìm kiếm tổ chức hoặc phòng thí nghiệm"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Tìm tổ chức, mã phòng…"
                className="w-full h-10 rounded-xl border border-border bg-surface-subtle pl-9 pr-9 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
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
    </>
  );
}
