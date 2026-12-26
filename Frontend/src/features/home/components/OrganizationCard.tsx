import { useState, useRef, useEffect } from "react";
import { UICard } from "@/components/lg";
import { cn } from "@/lib/cn";
import type { OrganizationItemDTO } from "../types/organization";
import { getRoleLabel } from "../types/organization";
import { Avatar, Badge, Icon, IconButton } from "../../../components/ui";
import type { BadgeTone } from "../../../components/ui";
import { formatDateVN } from "../../../utils/dateFormat";

interface OrganizationCardProps {
  organization: OrganizationItemDTO;
  layout?: "grid" | "list";
  showPendingBadges?: boolean;
  onEnter: (org: OrganizationItemDTO) => void;
  onCopyCode?: (code: string) => void;
  onViewRequests?: (org: OrganizationItemDTO) => void;
  onTogglePin?: (id: number) => void;
  onViewMembers?: (org: OrganizationItemDTO) => void;
  onEditOrg?: (org: OrganizationItemDTO) => void;
}

function getRoleTone(role: OrganizationItemDTO["user_role"]): BadgeTone {
  switch (role) {
    case "OWNER":
      return "warning";
    case "ORGANIZATION_MANAGER":
      return "info";
    case "LABORATORY_MANAGER":
      return "info";
    case "MEMBER":
      return "neutral";
  }
}

export function OrganizationCard({
  organization,
  layout = "grid",
  showPendingBadges = true,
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
  const pendingRequests = showPendingBadges
    ? organization.pending_requests_count ?? 0
    : 0;

  const formattedJoinedDate = organization.user_joined_at
    ? formatDateVN(organization.user_joined_at)
    : "Mới tham gia";

  const isPublic = organization.privacy === "PUBLIC";
  const privacyLabel = isPublic ? "Công khai" : "Riêng tư";
  const privacyIcon = isPublic ? "public" : "lock";

  const hasMenuActions = Boolean(
    onTogglePin || onCopyCode || onViewMembers || (canManageOrg && onEditOrg)
  );

  const renderOverflowMenu = () => {
    if (!hasMenuActions) return null;
    return (
      <div className="relative shrink-0" ref={menuRef}>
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
        />

        {showMenu && (
          <div
            role="menu"
            className="lg-menu absolute right-0 top-full z-popover mt-1.5 w-48 rounded-ui-card border border-hairline-strong bg-surface shadow-elev-2"
          >
            {onTogglePin && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowMenu(false);
                  onTogglePin(organization.id);
                }}
                className="lg-menu__item cursor-pointer"
              >
                <Icon name="push_pin" size={16} />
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
                className="lg-menu__item cursor-pointer"
              >
                <Icon name="content_copy" size={16} />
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
                className="lg-menu__item cursor-pointer"
              >
                <Icon name="group" size={16} />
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
                className="lg-menu__item cursor-pointer"
              >
                <Icon name="edit" size={16} />
                <span>Chỉnh sửa tổ chức</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  if (layout === "list") {
    return (
      <div
        className={cn(
          "relative flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-ink/[0.02] sm:flex-row sm:items-center",
          showMenu && "z-raised"
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar
            src={organization.creator_avatar_url}
            name={organization.name}
            size="md"
            rounded="lg"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onEnter(organization)}
                className="cursor-pointer truncate text-left text-ui-headline text-ink transition-colors hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong rounded"
              >
                {organization.name}
              </button>
              {organization.is_pinned && (
                <Icon
                  name="push_pin"
                  size={13}
                  className="shrink-0 text-accent-strong"
                  aria-label="Đã ghim"
                />
              )}
              <Badge tone={getRoleTone(organization.user_role)}>
                {getRoleLabel(organization.user_role)}
              </Badge>
              {canManageOrg && pendingRequests > 0 && (
                <button
                  type="button"
                  onClick={() => onViewRequests?.(organization)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded bg-warning/[0.14] px-1.5 py-0.5 text-ui-caption font-medium tabular-nums text-warning-text hover:bg-warning/[0.22]"
                >
                  <Icon name="how_to_reg" size={12} />
                  {pendingRequests} chờ duyệt
                </button>
              )}
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-ui-caption text-ink-2">
              <button
                type="button"
                onClick={() => onCopyCode?.(organization.code)}
                title="Sao chép mã tổ chức"
                className="inline-flex cursor-pointer items-center gap-1 font-mono text-ink-2 hover:text-ink"
              >
                <span>{organization.code}</span>
                <Icon name="content_copy" size={11} className="text-ink-3" />
              </button>
              <span aria-hidden="true">·</span>
              <span
                className="inline-flex items-center text-ink-2"
                title={privacyLabel}
              >
                <Icon name={privacyIcon} size={13} className="text-ink-3" />
                <span className="sr-only">{privacyLabel}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span
                className="inline-flex items-center gap-1 tabular-nums"
                title={`${organization.members_count} thành viên`}
              >
                <Icon name="group" size={13} className="text-ink-3" />
                <span>{organization.members_count}</span>
                <span className="sr-only"> thành viên</span>
              </span>
              <span aria-hidden="true" className="hidden md:inline">
                ·
              </span>
              <span
                className="hidden min-w-0 items-center gap-1 md:inline-flex"
                title={`Chủ sở hữu: ${creatorName}`}
              >
                <Icon name="person" size={13} className="text-ink-3" />
                <span className="truncate">{creatorName}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => onEnter(organization)}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-ui-control border border-hairline-strong bg-surface px-2.5 text-ui-callout font-medium text-ink transition-colors hover:bg-ink/[0.04]"
          >
            <span>Mở</span>
            <Icon name="arrow_forward" size={14} className="text-ink-2" />
          </button>
          {renderOverflowMenu()}
        </div>
      </div>
    );
  }

  return (
    <UICard
      as="article"
      className={cn(
        "relative flex flex-col justify-between gap-3.5 transition-colors duration-fast hover:border-hairline-strong",
        showMenu && "z-raised"
      )}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onEnter(organization)}
            className="group flex min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-ui-control text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
          >
            <Avatar
              src={organization.creator_avatar_url}
              name={organization.name}
              size="md"
              rounded="lg"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-ui-title-3 text-ink transition-colors duration-fast group-hover:text-accent-strong">
                  {organization.name}
                </h3>
                {organization.is_pinned && (
                  <Icon
                    name="push_pin"
                    size={13}
                    className="shrink-0 text-accent-strong"
                    aria-label="Đã ghim"
                  />
                )}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 truncate text-ui-caption text-ink-2">
                <span className="font-mono tabular-nums">
                  {organization.code}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className="inline-flex shrink-0 items-center text-ink-2"
                  title={privacyLabel}
                >
                  <Icon name={privacyIcon} size={13} className="text-ink-3" />
                  <span className="sr-only">{privacyLabel}</span>
                </span>
              </div>
            </div>
          </button>

          {renderOverflowMenu()}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={getRoleTone(organization.user_role)}>
            {getRoleLabel(organization.user_role)}
          </Badge>
          <span
            className="inline-flex min-w-0 items-center gap-1 text-ui-caption text-ink-2"
            title={`Chủ sở hữu: ${creatorName}`}
          >
            <Icon name="person" size={13} className="text-ink-3" />
            <span className="truncate">{creatorName}</span>
          </span>
        </div>

        <p className="line-clamp-2 text-ui-callout leading-relaxed text-ink-2">
          {organization.description || "Chưa có mô tả cho tổ chức này."}
        </p>

        {canManageOrg && pendingRequests > 0 && (
          <button
            type="button"
            onClick={() => onViewRequests?.(organization)}
            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-ui-control bg-warning/[0.12] px-3 py-1.5 text-left text-ui-callout font-medium text-warning-text transition-colors duration-fast hover:bg-warning/[0.18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <Icon name="how_to_reg" size={14} className="shrink-0" />
              <span className="truncate tabular-nums">
                {pendingRequests} yêu cầu chờ duyệt
              </span>
            </span>
            <Icon name="chevron_right" size={14} className="shrink-0" />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-hairline pt-2.5">
        <div className="flex min-w-0 items-center gap-3 text-ui-caption tabular-nums text-ink-2">
          <span
            className="inline-flex items-center gap-1"
            title={`${organization.members_count} thành viên`}
          >
            <Icon name="group" size={13} className="text-ink-3" />
            <span>{organization.members_count}</span>
            <span className="sr-only"> thành viên</span>
          </span>
          <span className="hidden truncate sm:inline">{formattedJoinedDate}</span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {onCopyCode && (
            <IconButton
              icon="content_copy"
              size="sm"
              onClick={() => onCopyCode(organization.code)}
              ariaLabel={`Sao chép mã ${organization.code}`}
              title="Sao chép mã tổ chức"
            />
          )}

          <IconButton
            icon="arrow_forward"
            size="sm"
            onClick={() => onEnter(organization)}
            ariaLabel={`Vào tổ chức ${organization.name}`}
            title="Vào tổ chức"
            className="text-accent-strong"
          />
        </div>
      </div>
    </UICard>
  );
}
