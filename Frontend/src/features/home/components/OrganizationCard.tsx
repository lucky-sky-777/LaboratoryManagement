import { useState, useRef, useEffect } from "react";
import { UICard } from "@/components/lg";
import { cn } from "@/lib/cn";
import type { OrganizationItemDTO } from "../types/organization";
import { getRoleLabel } from "../types/organization";
import {
  Badge,
  Icon,
  IconButton,
  OrganizationMonogram,
} from "../../../components/ui";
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

  const privacyLabel =
    organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư";

  const hasMenuActions = Boolean(
    onTogglePin || onCopyCode || onViewMembers || (canManageOrg && onEditOrg)
  );

  const renderOverflowMenu = () => {
    if (!hasMenuActions) return null;
    return (
      <div className="relative z-raised shrink-0" ref={menuRef}>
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

  const renderCodeMeta = () => {
    if (!onCopyCode) {
      return (
        <span className="font-mono tabular-nums text-ink-2">
          {organization.code}
        </span>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onCopyCode(organization.code)}
        title="Sao chép mã tổ chức"
        aria-label={`Sao chép mã ${organization.code}`}
        className="group/code pointer-events-auto relative z-raised inline-flex cursor-pointer items-center gap-1 rounded font-mono tabular-nums text-ink-2 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
      >
        <span>{organization.code}</span>
        <Icon
          name="content_copy"
          size={11}
          className="text-ink-3 opacity-0 transition-opacity group-hover/code:opacity-100 group-focus-visible/code:opacity-100"
        />
      </button>
    );
  };

  if (layout === "list") {
    return (
      <div
        className={cn(
          "group relative flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-ink/[0.025]",
          showMenu && "z-raised"
        )}
      >
        <button
          type="button"
          onClick={() => onEnter(organization)}
          aria-label={`Mở tổ chức ${organization.name}`}
          className="absolute inset-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-strong"
        />

        <div className="pointer-events-none relative flex min-w-0 flex-1 items-center gap-3">
          <OrganizationMonogram
            name={organization.name}
            seed={organization.code || organization.id}
            size="lg"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-ui-headline text-ink transition-colors group-hover:text-accent-strong">
                {organization.name}
              </span>
              {organization.is_pinned && (
                <Icon
                  name="push_pin"
                  size={12}
                  className="shrink-0 text-accent-strong"
                  aria-label="Đã ghim"
                />
              )}
              <Badge tone={getRoleTone(organization.user_role)}>
                {getRoleLabel(organization.user_role)}
              </Badge>
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-ui-caption text-ink-2">
              {renderCodeMeta()}
              <span aria-hidden="true" className="text-ink-4">
                ·
              </span>
              <span>{privacyLabel}</span>
              <span aria-hidden="true" className="text-ink-4">
                ·
              </span>
              <span className="tabular-nums">
                {organization.members_count} thành viên
              </span>
              <span aria-hidden="true" className="hidden text-ink-4 md:inline">
                ·
              </span>
              <span
                className="hidden min-w-0 truncate md:inline"
                title={`Chủ sở hữu: ${creatorName}`}
              >
                {creatorName}
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-raised flex shrink-0 items-center gap-1.5">
          {canManageOrg && pendingRequests > 0 && (
            <button
              type="button"
              onClick={() => onViewRequests?.(organization)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-ui-control bg-warning/[0.14] px-2 py-1 text-ui-caption font-medium tabular-nums text-warning-text transition-colors hover:bg-warning/[0.22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
            >
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-pill bg-warning"
              />
              <span>{pendingRequests} chờ duyệt</span>
            </button>
          )}
          <Icon
            name="chevron_right"
            size={15}
            aria-hidden="true"
            className="hidden text-ink-3 opacity-0 transition-opacity group-hover:opacity-100 sm:block"
          />
          {renderOverflowMenu()}
        </div>
      </div>
    );
  }

  return (
    <UICard
      as="article"
      className={cn(
        "group relative flex flex-col justify-between gap-3.5 transition-colors duration-fast hover:border-hairline-strong",
        showMenu && "z-raised"
      )}
    >
      <button
        type="button"
        onClick={() => onEnter(organization)}
        aria-label={`Mở tổ chức ${organization.name}`}
        className="absolute inset-0 cursor-pointer rounded-ui-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
      />

      <div className="pointer-events-none relative space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <OrganizationMonogram
              name={organization.name}
              seed={organization.code || organization.id}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-ui-title-3 text-ink transition-colors duration-fast group-hover:text-accent-strong">
                  {organization.name}
                </h3>
                {organization.is_pinned && (
                  <Icon
                    name="push_pin"
                    size={12}
                    className="shrink-0 text-accent-strong"
                    aria-label="Đã ghim"
                  />
                )}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 truncate text-ui-caption text-ink-2">
                {renderCodeMeta()}
                <span aria-hidden="true" className="text-ink-4">
                  ·
                </span>
                <span className="truncate">{privacyLabel}</span>
              </div>
            </div>
          </div>

          <div className="pointer-events-auto">{renderOverflowMenu()}</div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={getRoleTone(organization.user_role)}>
            {getRoleLabel(organization.user_role)}
          </Badge>
          <span className="text-ui-caption tabular-nums text-ink-2">
            {organization.members_count} thành viên
          </span>
        </div>

        {organization.description?.trim() && (
          <p className="line-clamp-2 text-ui-callout leading-relaxed text-ink-2">
            {organization.description}
          </p>
        )}

        {canManageOrg && pendingRequests > 0 && (
          <button
            type="button"
            onClick={() => onViewRequests?.(organization)}
            className="pointer-events-auto relative z-raised flex w-full cursor-pointer items-center justify-between gap-2 rounded-ui-control bg-warning/[0.12] px-3 py-1.5 text-left text-ui-callout font-medium text-warning-text transition-colors duration-fast hover:bg-warning/[0.18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-pill bg-warning"
              />
              <span className="truncate tabular-nums">
                {pendingRequests} yêu cầu chờ duyệt
              </span>
            </span>
            <Icon name="chevron_right" size={14} className="shrink-0" />
          </button>
        )}
      </div>

      <div className="pointer-events-none relative flex items-center justify-between gap-2 border-t border-hairline pt-2.5 text-ui-caption text-ink-2">
        <span className="truncate" title={`Chủ sở hữu: ${creatorName}`}>
          {creatorName}
        </span>
        <span className="shrink-0 tabular-nums">{formattedJoinedDate}</span>
      </div>
    </UICard>
  );
}
