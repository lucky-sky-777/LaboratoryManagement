import type { OrganizationItemDTO } from "../types/organization";
import { isManagerRole, getRoleLabel } from "../types/organization";
import { formatDate, formatNumber, getInitials } from "../../../utils/formatters";
import { Badge, Button, Icon, IconButton, type BadgeVariant } from "../../../components/ui";

interface OrganizationCardProps {
  organization: OrganizationItemDTO;
  onEnter: (org: OrganizationItemDTO) => void;
  onCopyCode?: (code: string) => void;
  onViewRequests?: (org: OrganizationItemDTO) => void;
  onViewMembers?: (org: OrganizationItemDTO) => void;
  onEditOrg?: (org: OrganizationItemDTO) => void;
}

const ACCENT_MAP: Record<
  NonNullable<OrganizationItemDTO["theme_color"]>,
  { bar: string; monogram: string }
> = {
  emerald: { bar: "bg-[#0f6d3d]", monogram: "bg-[#0f6d3d]" },
  blue: { bar: "bg-[#0369a1]", monogram: "bg-[#0369a1]" },
  indigo: { bar: "bg-[#334155]", monogram: "bg-[#334155]" },
  purple: { bar: "bg-[#475569]", monogram: "bg-[#475569]" },
  amber: { bar: "bg-[#9a5b00]", monogram: "bg-[#9a5b00]" },
  teal: { bar: "bg-[#0f766e]", monogram: "bg-[#0f766e]" },
};

function getRoleBadgeVariant(role: OrganizationItemDTO["user_role"]): BadgeVariant {
  switch (role) {
    case "OWNER":
      return "warning";
    case "ORGANIZATION_MANAGER":
      return "primary";
    case "LABORATORY_MANAGER":
      return "info";
    case "MEMBER":
    default:
      return "neutral";
  }
}

export function OrganizationCard({
  organization,
  onEnter,
  onCopyCode,
  onViewRequests,
  onViewMembers,
  onEditOrg,
}: OrganizationCardProps) {
  const isManager = isManagerRole(organization.user_role);
  const canEdit =
    organization.user_role === "OWNER" ||
    organization.user_role === "ORGANIZATION_MANAGER";

  const accent =
    ACCENT_MAP[organization.theme_color || "emerald"] || ACCENT_MAP.emerald;
  const initials = getInitials(organization.name, "LB");
  const creatorName = organization.creator_display_name || "Chủ nhiệm phòng";
  const joinedDate = formatDate(organization.user_joined_at, "Mới tham gia");

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)] hover-lift hover:border-border-strong overflow-hidden">
      {/* Crisp 3px Top Accent Bar */}
      <div className={`h-1 w-full ${accent.bar}`} aria-hidden="true" />

      {/* Main Card Content */}
      <div className="flex-1 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3.5">
          {/* Header Row: Monogram + Title + Privacy */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-2xs ${accent.monogram}`}
                aria-hidden="true"
              >
                {initials}
              </div>

              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onEnter(organization)}
                  className="text-left block w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-md"
                >
                  <h3 className="line-clamp-2 text-base font-bold leading-snug text-ink group-hover:text-primary transition-colors break-words">
                    {organization.name}
                  </h3>
                </button>

                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onCopyCode?.(organization.code)}
                    title={`Sao chép mã tổ chức ${organization.code}`}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-secondary hover:bg-surface-hover hover:text-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <span>{organization.code}</span>
                    <Icon name="content_copy" size={11} className="text-ink-muted" />
                  </button>

                  <Badge variant={getRoleBadgeVariant(organization.user_role)} size="sm">
                    {getRoleLabel(organization.user_role)}
                  </Badge>
                </div>
              </div>
            </div>

            <Badge
              variant={organization.privacy === "PUBLIC" ? "success" : "neutral"}
              icon={organization.privacy === "PUBLIC" ? "public" : "lock"}
              size="sm"
            >
              {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
            </Badge>
          </div>

          {/* Description */}
          <p className="line-clamp-2 text-xs text-ink-secondary leading-relaxed min-h-[2.25rem]">
            {organization.description || "Chưa có mô tả cho tổ chức này."}
          </p>
        </div>

        <div className="space-y-3">
          {/* Compact Metadata Grid */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface-subtle/60 px-3 py-2.5 text-xs">
            <div className="min-w-0">
              <span className="text-[11px] text-ink-muted block">Người tạo</span>
              <span className="font-semibold text-ink truncate block mt-0.5">
                {creatorName}
              </span>
            </div>
            <div className="border-l border-border pl-3 min-w-0">
              <span className="text-[11px] text-ink-muted block">Thành viên</span>
              <span className="font-bold text-ink tabular-nums block mt-0.5">
                {formatNumber(organization.members_count)} người
              </span>
            </div>
          </div>

          {/* Actionable Pending Requests Banner */}
          {isManager &&
          organization.pending_requests_count &&
          organization.pending_requests_count > 0 ? (
            <button
              type="button"
              onClick={() => onViewRequests?.(organization)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-warning/30 bg-warning-soft/75 px-3 py-2 text-left transition-colors hover:bg-warning-soft cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning/40"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="h-2 w-2 rounded-full bg-warning shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-warning-ink truncate tabular-nums">
                  {organization.pending_requests_count} yêu cầu chờ duyệt
                </span>
              </span>
              <span className="text-xs font-bold text-warning-ink shrink-0 flex items-center gap-0.5">
                <span>Duyệt</span>
                <Icon name="chevron_right" size={14} />
              </span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Card Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-border bg-surface-subtle/40 px-4 py-2.5">
        <div className="flex items-center gap-1 min-w-0">
          {onViewMembers && (
            <IconButton
              icon="group"
              size="sm"
              onClick={() => onViewMembers(organization)}
              ariaLabel={`Thành viên của ${organization.name}`}
              title="Danh sách thành viên"
            />
          )}
          {canEdit && onEditOrg && (
            <IconButton
              icon="settings"
              size="sm"
              onClick={() => onEditOrg(organization)}
              ariaLabel={`Cấu hình ${organization.name}`}
              title="Cấu hình tổ chức"
            />
          )}
          <span className="text-[11px] text-ink-muted tabular-nums ml-1 truncate hidden sm:inline">
            {joinedDate}
          </span>
        </div>

        <Button
          variant="filled"
          trailingIcon="arrow_forward"
          size="sm"
          onClick={() => onEnter(organization)}
        >
          Vào tổ chức
        </Button>
      </div>
    </article>
  );
}
