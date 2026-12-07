import { useState, useRef, useEffect } from "react";
import { Glass, UICard } from "@/components/lg";
import { cn } from "@/lib/cn";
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
    <UICard
      as="article"
      className={cn(
        "relative flex flex-col justify-between gap-4 transition-shadow duration-fast ease-lg-out hover:shadow-elev-2",
        showMenu && "z-raised"
      )}
    >
      {/* Top Identity Row */}
      <div className="space-y-3">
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
                <h3 className="truncate text-ui-title-3 text-ink group-hover:text-accent-strong transition-colors duration-fast">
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
              <div className="mt-0.5 flex items-center gap-1.5 truncate text-ui-subhead text-ink-2">
                <span className="font-mono tabular-nums">
                  {organization.code}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
                </span>
              </div>
            </div>
          </button>

          {hasMenuActions && (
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
                <Glass
                  variant="thick"
                  shape="card"
                  role="menu"
                  className="lg-menu absolute right-0 top-full z-popover mt-1.5 w-48 rounded-ui-card shadow-elev-2"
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
                </Glass>
              )}
            </div>
          )}
        </div>

        {/* Role & Creator */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={getRoleTone(organization.user_role)}>
            {getRoleLabel(organization.user_role)}
          </Badge>
          <span className="truncate text-ui-subhead text-ink-2">
            {creatorName}
          </span>
        </div>

        {/* Description */}
        <p className="line-clamp-2 text-ui-callout leading-relaxed text-ink-2">
          {organization.description || "Chưa có mô tả cho tổ chức này."}
        </p>

        {/* Pending Requests Alert */}
        {canManageOrg && pendingRequests > 0 && (
          <button
            type="button"
            onClick={() => onViewRequests?.(organization)}
            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-ui-control bg-warning/[0.12] px-3 py-2 text-left text-ui-callout font-medium text-warning-text transition-colors duration-fast hover:bg-warning/[0.18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <Icon name="how_to_reg" size={15} className="shrink-0" />
              <span className="truncate tabular-nums">
                {pendingRequests} yêu cầu chờ duyệt
              </span>
            </span>
            <Icon name="chevron_right" size={14} className="shrink-0" />
          </button>
        )}
      </div>

      {/* Footer Metadata & Actions */}
      <div className="flex items-center justify-between gap-2 border-t border-hairline pt-3">
        <div className="flex min-w-0 items-center gap-3 text-ui-subhead tabular-nums text-ink-2">
          <span className="inline-flex items-center gap-1">
            <Icon name="group" size={14} className="text-ink-3" />
            {organization.members_count} thành viên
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

          {onViewMembers && (
            <IconButton
              icon="group"
              size="sm"
              onClick={() => onViewMembers(organization)}
              ariaLabel={`Thành viên của ${organization.name}`}
              title="Danh sách thành viên"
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
              />
              {pendingRequests > 0 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1 right-1 size-1.5 rounded-pill bg-warning"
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
            className="text-accent-strong"
          />
        </div>
      </div>
    </UICard>
  );
}
