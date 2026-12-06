import { useState, useRef, useEffect } from "react";
import type { OrganizationItemDTO } from "../types/organization";
import { getRoleLabel } from "../types/organization";
import { Avatar, Badge, Icon, IconButton } from "../../../components/ui";
import type { BadgeTone } from "../../../components/ui";

interface OrganizationCardProps {
  organization: OrganizationItemDTO;
  onEnter: (org: OrganizationItemDTO) => void;
  onCopyCode?: (code: string) => void;
  onViewRequests?: (org: OrganizationItemDTO) => void;
  onTogglePin?: (id: number) => void;
  onViewMembers?: (org: OrganizationItemDTO) => void;
  onEditOrg?: (org: OrganizationItemDTO) => void;
}

interface ThemeBannerStyle {
  bannerClass: string;
  avatarBgClass: string;
}

function getThemeBannerStyle(
  theme?: OrganizationItemDTO["theme_color"]
): ThemeBannerStyle {
  switch (theme) {
    case "emerald":
      return {
        bannerClass: "bg-gradient-to-br from-[#0F6D3D] via-[#0D5F35] to-[#084526]",
        avatarBgClass: "bg-[#084526] text-white",
      };
    case "blue":
      return {
        bannerClass: "bg-gradient-to-br from-[#1967D2] via-[#1356B5] to-[#0B3D87]",
        avatarBgClass: "bg-[#0B5384] text-white",
      };
    case "indigo":
      return {
        bannerClass: "bg-gradient-to-br from-[#3949AB] via-[#2C4B8B] to-[#1F3466]",
        avatarBgClass: "bg-[#2C4B8B] text-white",
      };
    case "purple":
      return {
        bannerClass: "bg-gradient-to-br from-[#9B3B5A] via-[#8C3B4A] to-[#682635]",
        avatarBgClass: "bg-[#8C3B4A] text-white",
      };
    case "amber":
      return {
        bannerClass: "bg-gradient-to-br from-[#B06500] via-[#8A5300] to-[#683E00]",
        avatarBgClass: "bg-[#8A5300] text-white",
      };
    case "teal":
      return {
        bannerClass: "bg-gradient-to-br from-[#00796B] via-[#0B6666] to-[#074A4A]",
        avatarBgClass: "bg-[#0B6666] text-white",
      };
    default:
      return {
        bannerClass: "bg-gradient-to-br from-[#435048] via-[#344039] to-[#242D28]",
        avatarBgClass: "bg-[#435048] text-white",
      };
  }
}

function getRoleTone(role: OrganizationItemDTO["user_role"]): BadgeTone {
  switch (role) {
    case "OWNER":
      return "warning";
    case "ORGANIZATION_MANAGER":
      return "brand";
    case "LABORATORY_MANAGER":
      return "info";
    case "MEMBER":
      return "neutral";
  }
}

export function OrganizationCard({
  organization,
  onEnter,
  onCopyCode,
  onViewRequests,
  onTogglePin,
  onViewMembers,
  onEditOrg,
}: OrganizationCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showMenu) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showMenu]);

  const canManageOrg =
    organization.user_role === "OWNER" ||
    organization.user_role === "ORGANIZATION_MANAGER";
  const creatorName = organization.creator_display_name || "Chủ nhiệm phòng";
  const pendingRequests = organization.pending_requests_count ?? 0;
  const { bannerClass, avatarBgClass } = getThemeBannerStyle(
    organization.theme_color
  );

  const formattedJoinedDate = organization.user_joined_at
    ? new Date(organization.user_joined_at).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "Mới tham gia";

  const hasMenuActions = Boolean(
    onTogglePin || onCopyCode || onViewMembers || (canManageOrg && onEditOrg)
  );

  return (
    <article
      className={`hover-lift relative flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xs ${
        showMenu ? "z-30" : ""
      }`}
    >
      {/* Colored Classroom Banner Header */}
      <div className="relative flex h-[108px] flex-col justify-between px-4 pt-3.5 pb-3 text-white">
        {/* Background Layer + Decorative Geometric SVG */}
        <div
          className={`absolute inset-0 overflow-hidden rounded-t-[11px] ${bannerClass}`}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 260 120"
            preserveAspectRatio="xMaxYMin slice"
            fill="none"
            className="pointer-events-none absolute inset-y-0 right-0 h-full w-auto opacity-[0.14]"
          >
            <circle cx="210" cy="24" r="56" fill="currentColor" />
            <circle
              cx="148"
              cy="96"
              r="42"
              stroke="currentColor"
              strokeWidth="12"
            />
            <path
              d="M90 120C115 72 162 46 260 44"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Top Row: Title + Subtitle + 3-Dot Overflow Menu */}
        <div className="relative z-30 flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onEnter(organization)}
            className="group min-w-0 flex-1 rounded text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <h3 className="truncate text-[17px] font-bold leading-snug text-white group-hover:underline">
              {organization.name}
            </h3>
            <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-white/85">
              <span className="font-mono font-medium">{organization.code}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">
                {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
              </span>
              {organization.is_pinned && (
                <Icon
                  name="push_pin"
                  size={12}
                  className="ml-0.5 shrink-0 text-white/95"
                  aria-label="Đã ghim"
                />
              )}
            </div>
          </button>

          {hasMenuActions && (
            <div className="relative shrink-0 -mr-1.5 -mt-1" ref={menuRef}>
              <IconButton
                icon="more_vert"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu((prev) => !prev);
                }}
                aria-haspopup="menu"
                aria-expanded={showMenu}
                ariaLabel={`Tùy chọn cho ${organization.name}`}
                className="!rounded-full !text-white/90 hover:!bg-white/15 hover:!text-white active:!bg-white/25 focus-visible:!ring-white/60"
              />

              {showMenu && (
                <div
                  role="menu"
                  className="popover-panel origin-top-right absolute right-0 mt-1 w-48 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 text-[var(--color-ink)] shadow-lg z-40"
                >
                  {onTogglePin && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowMenu(false);
                        onTogglePin(organization.id);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
                    >
                      <Icon
                        name="push_pin"
                        size={15}
                        className={
                          organization.is_pinned
                            ? "text-[var(--color-brand)]"
                            : "text-[var(--color-ink-muted)]"
                        }
                      />
                      <span>
                        {organization.is_pinned ? "Bỏ ghim tổ chức" : "Ghim lên đầu"}
                      </span>
                    </button>
                  )}

                  {onCopyCode && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowMenu(false);
                        onCopyCode(organization.code);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
                    >
                      <Icon
                        name="content_copy"
                        size={15}
                        className="text-[var(--color-ink-muted)]"
                      />
                      <span>Sao chép mã phòng</span>
                    </button>
                  )}

                  {onViewMembers && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowMenu(false);
                        onViewMembers(organization);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
                    >
                      <Icon
                        name="group"
                        size={15}
                        className="text-[var(--color-ink-muted)]"
                      />
                      <span>Xem thành viên</span>
                    </button>
                  )}

                  {canManageOrg && onEditOrg && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowMenu(false);
                        onEditOrg(organization);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
                    >
                      <Icon
                        name="edit"
                        size={15}
                        className="text-[var(--color-ink-muted)]"
                      />
                      <span>Chỉnh sửa tổ chức</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom-left of Banner: Creator Name */}
        <div className="relative z-10 pr-20">
          <p className="truncate text-xs font-medium text-white/95">
            {creatorName}
          </p>
        </div>

        {/* Overlapping Circular Creator Avatar */}
        <div className="pointer-events-none absolute right-4 -bottom-8 z-20">
          <Avatar
            src={organization.creator_avatar_url}
            name={creatorName}
            size="xl"
            bgClassName={avatarBgClass}
            className="!h-16 !w-16 !text-lg ring-2 ring-[var(--color-surface)] shadow-sm"
          />
        </div>
      </div>

      {/* Airy White Body */}
      <div className="flex flex-1 flex-col justify-between px-4 pt-3.5 pb-3.5 min-h-[124px]">
        <div>
          {/* Role Badge Row (right padding clears overlapping 64px avatar) */}
          <div className="flex items-center gap-2 pr-18">
            <Badge tone={getRoleTone(organization.user_role)}>
              {getRoleLabel(organization.user_role)}
            </Badge>
          </div>

          {/* Description */}
          <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[var(--color-ink-secondary)]">
            {organization.description || "Chưa có mô tả cho tổ chức này."}
          </p>
        </div>

        {/* Bottom Metadata & Pending Requests Alert */}
        <div className="mt-3 space-y-2">
          {canManageOrg && pendingRequests > 0 && (
            <button
              type="button"
              onClick={() => onViewRequests?.(organization)}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-2.5 py-1.5 text-left text-xs font-semibold text-[var(--color-danger-ink)] transition-colors duration-150 hover:bg-[#FAD7D5] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-danger)]/40"
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Icon name="how_to_reg" size={14} className="shrink-0" />
                <span className="truncate tabular-nums">
                  {pendingRequests} yêu cầu chờ duyệt
                </span>
              </span>
              <Icon name="chevron_right" size={14} className="shrink-0" />
            </button>
          )}

          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--color-ink-muted)] tabular-nums">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--color-ink-secondary)]">
              <Icon
                name="group"
                size={13}
                className="text-[var(--color-ink-muted)]"
              />
              {organization.members_count} thành viên
            </span>
            <span className="shrink-0">{formattedJoinedDate}</span>
          </div>
        </div>
      </div>

      {/* Minimal Classroom Icon-Action Footer */}
      <div className="flex items-center justify-between gap-2 rounded-b-[11px] border-t border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5">
        <div className="flex items-center gap-1.5 min-w-0 pl-1 text-xs text-[var(--color-ink-muted)]">
          <Icon
            name={organization.privacy === "PUBLIC" ? "public" : "lock"}
            size={13}
            className="shrink-0"
          />
          <span className="font-mono text-[11px] font-medium truncate text-[var(--color-ink-secondary)]">
            {organization.code}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {onCopyCode && (
            <IconButton
              icon="content_copy"
              size="sm"
              onClick={() => onCopyCode(organization.code)}
              ariaLabel={`Sao chép mã ${organization.code}`}
              title="Sao chép mã tổ chức"
              className="!rounded-full"
            />
          )}

          {onViewMembers && (
            <IconButton
              icon="group"
              size="sm"
              onClick={() => onViewMembers(organization)}
              ariaLabel={`Thành viên của ${organization.name}`}
              title="Danh sách thành viên"
              className="!rounded-full"
            />
          )}

          {canManageOrg && onViewRequests && (
            <div className="relative">
              <IconButton
                icon="how_to_reg"
                size="sm"
                onClick={() => onViewRequests(organization)}
                ariaLabel={`Yêu cầu gia nhập ${organization.name}`}
                title={
                  pendingRequests > 0
                    ? `${pendingRequests} yêu cầu chờ duyệt`
                    : "Yêu cầu gia nhập"
                }
                className="!rounded-full"
              />
              {pendingRequests > 0 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1 right-1 h-2 w-2 rounded-full bg-[var(--color-danger)] ring-2 ring-[var(--color-surface)]"
                />
              )}
            </div>
          )}

          <IconButton
            icon="arrow_forward"
            size="sm"
            onClick={() => onEnter(organization)}
            ariaLabel={`Vào tổ chức ${organization.name}`}
            title="Vào tổ chức"
            className="!rounded-full text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] hover:text-[var(--color-brand-ink)]"
          />
        </div>
      </div>
    </article>
  );
}
