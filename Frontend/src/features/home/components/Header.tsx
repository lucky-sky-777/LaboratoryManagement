import { useState, useRef, useEffect } from "react";
import type { UserProfile } from "../../auth/types/AuthType";
import { IconButton, Icon } from "../../../components/ui";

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

  // Close dropdowns when clicking outside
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

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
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
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#c1c9be]/40 bg-[#f8faf8]/95 px-3 md:px-5 backdrop-blur-md transition-colors">
      {/* Left: Navigation Icon (Hamburger) + Brand Identity */}
      <div className="flex items-center gap-2 sm:gap-3">
        <IconButton
          icon="menu"
          onClick={onToggleSidebar}
          aria-label="Thu gọn hoặc mở thanh điều hướng"
        />

        {/* Brand Logo & Name */}
        <div
          onClick={onNavigateHome}
          className="flex items-center gap-2.5 cursor-pointer select-none group"
          title="Trang chủ LabClass"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#0f6d3d] text-white shadow-xs transition-transform group-hover:scale-105">
            <Icon name="science" className="text-[20px]" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-[#191c19]">
              Lab<span className="text-[#0f6d3d]">Class</span>
            </span>
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#717971] hidden sm:block">
              Quản lý Phòng Thí Nghiệm
            </span>
          </div>
        </div>
      </div>

      {/* Middle: Search Bar */}
      <div className="mx-3 max-w-xl flex-1 hidden md:block">
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-3 flex items-center text-[#414942]">
            <Icon name="search" className="text-[20px]" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm kiếm phòng lab, tổ chức, mã phòng..."
            className="w-full h-11 rounded-full border border-transparent bg-[#ecefe9] py-2 pl-11 pr-10 text-sm text-[#191c19] placeholder-[#717971] transition-all duration-150 hover:bg-[#e6e9e3] hover:border-[#0f6d3d]/30 hover:ring-1 hover:ring-[#0f6d3d]/20 focus:border-[#0f6d3d] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f6d3d]/20"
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

      {/* Right: Actions & User Profile Avatar */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Add/Create Dropdown */}
        <div className="relative" ref={addMenuRef}>
          <IconButton
            variant="tonal"
            icon="add"
            onClick={() => setShowAddMenu((prev) => !prev)}
            aria-label="Tạo hoặc tham gia tổ chức"
          />

          {showAddMenu && (
            <div className="absolute right-0 mt-2 w-60 rounded-3xl border border-[#c1c9be]/50 bg-[#ffffff] p-2 shadow-xl z-40">
              <button
                type="button"
                onClick={() => {
                  setShowAddMenu(false);
                  onOpenJoinModal();
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm text-[#191c19] hover:bg-[#ecefe9] transition-colors"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#d2f6dc] text-[#0f6d3d]">
                  <Icon name="group_add" className="text-[18px]" />
                </div>
                <div>
                  <div className="font-medium">Tham gia tổ chức</div>
                  <div className="text-xs text-[#717971]">Nhập mã mời từ lab</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowAddMenu(false);
                  onOpenCreateModal();
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm text-[#191c19] hover:bg-[#ecefe9] transition-colors"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#d2f6dc] text-[#0f6d3d]">
                  <Icon name="add_business" className="text-[18px]" />
                </div>
                <div>
                  <div className="font-medium">Tạo tổ chức mới</div>
                  <div className="text-xs text-[#717971]">Thiết lập phòng lab hoặc nhóm</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Google Apps style Grid Icon Button */}
        <div className="hidden sm:block">
          <IconButton icon="apps" aria-label="Ứng dụng liên kết" />
        </div>

        {/* User Profile Avatar Dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setShowUserMenu((prev) => !prev)}
            aria-label="Tài khoản người dùng"
            className="flex items-center gap-2 rounded-full p-0.5 transition hover:ring-2 hover:ring-[#0f6d3d]/30 focus-visible:outline-none"
          >
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={displayName}
                className="h-9 w-9 rounded-full object-cover ring-2 ring-[#0f6d3d]/20"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0f6d3d] text-xs font-bold text-white shadow-xs">
                {userInitials || "U"}
              </div>
            )}
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-72 rounded-3xl border border-[#c1c9be]/50 bg-[#ffffff] p-3 shadow-xl z-40">
              <div className="flex items-center gap-3 border-b border-[#c1c9be]/30 pb-3 px-1">
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={displayName}
                    className="h-11 w-11 rounded-full object-cover ring-2 ring-[#0f6d3d]/20"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0f6d3d] text-sm font-bold text-white">
                    {userInitials || "U"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#191c19]">{displayName}</p>
                  <p className="truncate text-xs text-[#717971]">{user?.email || "Chưa có email"}</p>
                  <span className="mt-1 inline-flex items-center rounded-full bg-[#d2f6dc] px-2 py-0.5 text-[10px] font-medium text-[#00210d]">
                    Nghiên cứu viên
                  </span>
                </div>
              </div>

              <div className="py-2 text-xs text-[#191c19] space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    onNavigateProfile?.();
                  }}
                  className="flex w-full items-center gap-3 rounded-full px-3.5 py-2 hover:bg-[#ecefe9] text-[#191c19] transition-colors"
                >
                  <Icon name="person" className="text-[18px] text-[#717971]" />
                  <span className="font-medium text-sm">Hồ sơ cá nhân</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    onNavigateSettings?.();
                  }}
                  className="flex w-full items-center gap-3 rounded-full px-3.5 py-2 hover:bg-[#ecefe9] text-[#191c19] transition-colors"
                >
                  <Icon name="settings" className="text-[18px] text-[#717971]" />
                  <span className="font-medium text-sm">Cài đặt hệ thống</span>
                </button>
              </div>

              <div className="border-t border-[#c1c9be]/30 pt-1.5 px-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-[#ba1a1a] transition-colors hover:bg-[#ba1a1a]/8"
                >
                  <Icon name="logout" className="text-[18px] text-[#ba1a1a]" />
                  <span className="font-medium text-sm">Đăng xuất</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
