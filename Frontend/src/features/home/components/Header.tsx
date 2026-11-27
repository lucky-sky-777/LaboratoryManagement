import { useState, useRef, useEffect } from "react";
import type { UserProfile } from "../../auth/types/AuthType";
import { IconButton, Icon, Badge } from "../../../components/ui";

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

  const addMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside or pressing Escape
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
  const userInitials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-card/85 px-3 md:px-5 backdrop-blur-md transition-colors">
      {/* Left: Navigation Toggle + Brand Identity */}
      <div className="flex items-center gap-2 sm:gap-3">
        <IconButton
          icon="menu"
          onClick={onToggleSidebar}
          aria-expanded={isSidebarOpen}
          aria-label="Thu gọn hoặc mở thanh điều hướng"
        />

        <button
          type="button"
          onClick={onNavigateHome}
          title="Trang chủ LabClass"
          className="flex items-center gap-2.5 cursor-pointer select-none group rounded-xl p-1 -m-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-on-primary shadow-xs transition-transform group-hover:scale-105">
            <Icon name="science" size={20} />
          </div>
          <div className="flex flex-col text-left">
            <span className="text-base font-bold tracking-tight text-foreground leading-none">
              Lab<span className="text-primary">Class</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-subtle-foreground hidden sm:block mt-0.5">
              Quản lý Phòng Thí Nghiệm
            </span>
          </div>
        </button>
      </div>

      {/* Middle: Search Bar */}
      <div className="mx-3 max-w-xl flex-1 hidden md:block">
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-3.5 flex items-center text-subtle-foreground">
            <Icon name="search" size={18} />
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Tìm kiếm phòng lab, tổ chức, mã phòng"
            placeholder="Tìm kiếm phòng lab, tổ chức, mã phòng..."
            className="w-full h-10 rounded-xl border border-border bg-muted/70 py-2 pl-10 pr-10 text-sm text-foreground placeholder:text-subtle-foreground transition-all duration-150 hover:bg-muted hover:border-border-strong focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
          {searchQuery && (
            <div className="absolute right-1">
              <IconButton
                icon="close"
                size="sm"
                onClick={() => onSearchChange("")}
                aria-label="Xóa từ khóa tìm kiếm"
              />
            </div>
          )}
        </div>
      </div>

      {/* Right: Quick Actions & User Profile */}
      <div className="flex items-center gap-2">
        {/* Add/Join Dropdown */}
        <div className="relative" ref={addMenuRef}>
          <IconButton
            variant="tonal"
            icon="add"
            onClick={() => {
              setShowAddMenu((prev) => !prev);
              setShowUserMenu(false);
            }}
            aria-expanded={showAddMenu}
            aria-haspopup="menu"
            aria-label="Tạo hoặc tham gia tổ chức"
          />

          {showAddMenu && (
            <div
              role="menu"
              aria-label="Thao tác tổ chức"
              className="absolute right-0 mt-2 w-64 rounded-2xl border border-border bg-card p-1.5 shadow-xl z-40 animate-scale-in"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowAddMenu(false);
                  onOpenJoinModal();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-foreground hover:bg-muted transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-info-soft text-on-info-soft">
                  <Icon name="group_add" size={18} />
                </div>
                <div>
                  <div className="font-semibold text-sm">Tham gia tổ chức</div>
                  <div className="text-xs text-subtle-foreground">
                    Nhập mã mời từ lab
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
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-foreground hover:bg-muted transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Icon name="add_business" size={18} />
                </div>
                <div>
                  <div className="font-semibold text-sm">Tạo tổ chức mới</div>
                  <div className="text-xs text-subtle-foreground">
                    Thiết lập phòng lab hoặc nhóm
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* User Profile Avatar Dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => {
              setShowUserMenu((prev) => !prev);
              setShowAddMenu(false);
            }}
            aria-expanded={showUserMenu}
            aria-haspopup="menu"
            aria-label="Tài khoản người dùng"
            className="flex items-center gap-2 rounded-full p-0.5 cursor-pointer transition hover:ring-2 hover:ring-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={displayName}
                className="h-9 w-9 rounded-full object-cover ring-1 ring-border"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary shadow-xs">
                {userInitials || "U"}
              </div>
            )}
          </button>

          {showUserMenu && (
            <div
              role="menu"
              aria-label="Menu tài khoản"
              className="absolute right-0 mt-2 w-72 rounded-2xl border border-border bg-card p-2 shadow-xl z-40 animate-scale-in"
            >
              <div className="flex items-center gap-3 border-b border-border pb-3 px-2 pt-1">
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={displayName}
                    className="h-11 w-11 rounded-full object-cover ring-1 ring-border shrink-0"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary">
                    {userInitials || "U"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-subtle-foreground">
                    {user?.email || "Chưa có email"}
                  </p>
                  <div className="mt-1.5">
                    <Badge variant="primary">Nghiên cứu viên</Badge>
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
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Icon name="person" size={18} className="text-subtle-foreground" />
                  <span>Hồ sơ cá nhân</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowUserMenu(false);
                    onNavigateSettings?.();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Icon name="settings" size={18} className="text-subtle-foreground" />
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
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive-soft cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive"
                >
                  <Icon name="logout" size={18} className="text-destructive" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
