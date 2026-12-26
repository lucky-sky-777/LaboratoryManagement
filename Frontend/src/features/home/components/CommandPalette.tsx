import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { OrganizationItemDTO } from "../types/organization";
import { getRoleLabel } from "../types/organization";
import { Icon } from "../../../components/ui";

interface CommandItem {
  id: string;
  group: "navigation" | "organizations" | "actions";
  label: string;
  description?: string;
  icon: string;
  badge?: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  organizations: OrganizationItemDTO[];
  onNavigate: (path: string) => void;
  onOpenCreateOrg: () => void;
  onOpenJoinOrg: () => void;
  onOpenQrScanner: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const GROUP_LABELS: Record<CommandItem["group"], string> = {
  navigation: "Điều hướng",
  organizations: "Tổ chức của bạn",
  actions: "Thao tác nhanh",
};

export function CommandPalette({
  isOpen,
  onClose,
  organizations,
  onNavigate,
  onOpenCreateOrg,
  onOpenJoinOrg,
  onOpenQrScanner,
  isDark,
  onToggleTheme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items: CommandItem[] = useMemo(() => {
    const navItems: CommandItem[] = [
      {
        id: "nav-home",
        group: "navigation",
        label: "Tổng quan & Tổ chức",
        description: "Trang chủ không gian làm việc",
        icon: "home",
        onSelect: () => onNavigate("/"),
      },
      {
        id: "nav-borrows",
        group: "navigation",
        label: "Phiếu mượn thiết bị của tôi",
        description: "Theo dõi phiếu mượn trên tất cả tổ chức",
        icon: "swap_horiz",
        onSelect: () => onNavigate("/borrows"),
      },
      {
        id: "nav-bookings",
        group: "navigation",
        label: "Phiếu đặt phòng của tôi",
        description: "Theo dõi lịch đặt phòng thí nghiệm",
        icon: "calendar_today",
        onSelect: () => onNavigate("/bookings"),
      },
      {
        id: "nav-requests",
        group: "navigation",
        label: "Yêu cầu gia nhập",
        description: "Phê duyệt và theo dõi yêu cầu tham gia",
        icon: "how_to_reg",
        onSelect: () => onNavigate("/requests"),
      },
      {
        id: "nav-invites",
        group: "navigation",
        label: "Lời mời tham gia",
        description: "Phản hồi lời mời từ các tổ chức",
        icon: "mail",
        onSelect: () => onNavigate("/invites"),
      },
      {
        id: "nav-profile",
        group: "navigation",
        label: "Hồ sơ cá nhân",
        description: "Cập nhật tên, email và mật khẩu",
        icon: "person",
        onSelect: () => onNavigate("/profile"),
      },
      {
        id: "nav-settings",
        group: "navigation",
        label: "Cài đặt hệ thống",
        description: "Giao diện, mật độ bảng, phân trang, QR, đồng bộ & sao lưu",
        icon: "settings",
        onSelect: () => onNavigate("/settings"),
      },
    ];

    const orgItems: CommandItem[] = organizations.map((org) => ({
      id: `org-${org.id}`,
      group: "organizations",
      label: org.name,
      description: getRoleLabel(org.user_role),
      badge: org.code,
      icon: "domain",
      onSelect: () => onNavigate(`/laboratories/${org.id}`),
    }));

    const actionItems: CommandItem[] = [
      {
        id: "act-qr",
        group: "actions",
        label: "Quét mã QR thiết bị",
        description: "Tra cứu nhanh, mượn hoặc bàn giao thiết bị bằng QR",
        icon: "qr_code",
        onSelect: onOpenQrScanner,
      },
      {
        id: "act-join",
        group: "actions",
        label: "Tham gia tổ chức bằng mã",
        description: "Nhập mã mời 6–8 ký tự để gửi yêu cầu",
        icon: "group_add",
        onSelect: onOpenJoinOrg,
      },
      {
        id: "act-create",
        group: "actions",
        label: "Tạo tổ chức mới",
        description: "Khởi tạo không gian tổ chức và phòng thí nghiệm",
        icon: "add_business",
        onSelect: onOpenCreateOrg,
      },
      {
        id: "act-theme",
        group: "actions",
        label: isDark
          ? "Chuyển sang giao diện sáng"
          : "Chuyển sang giao diện tối",
        description: "Thay đổi chế độ màu toàn hệ thống",
        icon: isDark ? "sun" : "moon",
        onSelect: onToggleTheme,
      },
    ];

    return [...orgItems, ...navItems, ...actionItems];
  }, [
    organizations,
    isDark,
    onNavigate,
    onOpenQrScanner,
    onOpenJoinOrg,
    onOpenCreateOrg,
    onToggleTheme,
  ]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.badge && item.badge.toLowerCase().includes(q))
    );
  }, [items, query]);

  const safeActiveIndex =
    filteredItems.length === 0
      ? -1
      : Math.min(activeIndex, filteredItems.length - 1);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (filteredItems.length > 0) {
          setActiveIndex((prev) => (prev + 1) % filteredItems.length);
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (filteredItems.length > 0) {
          setActiveIndex(
            (prev) => (prev - 1 + filteredItems.length) % filteredItems.length
          );
        }
      } else if (e.key === "Enter" && safeActiveIndex >= 0) {
        e.preventDefault();
        const chosen = filteredItems[safeActiveIndex];
        if (chosen) {
          onClose();
          chosen.onSelect();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, filteredItems, safeActiveIndex, onClose]);

  if (!isOpen) return null;

  const grouped = (["organizations", "actions", "navigation"] as const)
    .map((groupKey) => ({
      group: groupKey,
      label: GROUP_LABELS[groupKey],
      items: filteredItems.filter((item) => item.group === groupKey),
    }))
    .filter((g) => g.items.length > 0);

  let runningIndex = -1;

  return (
    <div
      className="lg-root fixed inset-0 z-modal flex items-start justify-center bg-scrim px-4 pt-[12vh] overscroll-contain"
      data-density="product"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm và điều hướng nhanh"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-ui-window border border-hairline-strong bg-surface shadow-elev-3">
        <div className="flex items-center gap-2.5 border-b border-hairline px-4 py-3">
          <Icon name="search" size={18} className="shrink-0 text-ink-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Tìm tổ chức, chuyển trang hoặc thao tác nhanh…"
            aria-label="Tìm kiếm nhanh"
            className="w-full bg-transparent text-ui-body text-ink placeholder:text-ink-3 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="cursor-pointer rounded-ui-control px-1.5 py-0.5 text-ui-caption text-ink-2 hover:bg-ink/[0.06]"
            >
              Xóa
            </button>
          )}
          <kbd className="hidden rounded border border-hairline bg-canvas-subtle px-1.5 py-0.5 text-ui-caption font-mono text-ink-3 sm:inline-block">
            Esc
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto overscroll-contain p-2">
          {grouped.length === 0 ? (
            <div className="py-10 text-center text-ui-callout text-ink-2">
              Không tìm thấy kết quả phù hợp cho &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-3">
              {grouped.map((section) => (
                <div key={section.group}>
                  <div className="px-2.5 pb-1 text-ui-caption font-semibold uppercase tracking-wider text-ink-3">
                    {section.label}
                  </div>
                  <div className="space-y-0.5">
                    {section.items.map((item) => {
                      runningIndex += 1;
                      const isActive = runningIndex === safeActiveIndex;
                      const currentIdx = runningIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(currentIdx)}
                          onClick={() => {
                            onClose();
                            item.onSelect();
                          }}
                          className={cn(
                            "flex w-full cursor-pointer items-center gap-3 rounded-ui-control px-2.5 py-2 text-left transition-colors duration-fast",
                            isActive
                              ? "bg-accent/[0.1] text-ink"
                              : "text-ink hover:bg-ink/[0.04]"
                          )}
                        >
                          <Icon
                            name={item.icon}
                            size={17}
                            className={
                              isActive
                                ? "shrink-0 text-accent-strong"
                                : "shrink-0 text-ink-2"
                            }
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-ui-body font-medium text-ink">
                              {item.label}
                            </div>
                            {item.description && (
                              <div className="truncate text-ui-caption text-ink-2">
                                {item.description}
                              </div>
                            )}
                          </div>
                          {item.badge && (
                            <span className="shrink-0 rounded border border-hairline bg-canvas-subtle px-1.5 py-0.5 font-mono text-ui-caption text-ink-2">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-hairline bg-canvas-subtle px-4 py-2 text-ui-caption text-ink-3">
          <span>↑↓ Di chuyển · ↵ Chọn</span>
          <span>Esc Đóng</span>
        </div>
      </div>
    </div>
  );
}
