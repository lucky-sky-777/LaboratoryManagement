import type { OrganizationItemDTO } from "../types/organization";
import { isManagerRole, getRoleLabel } from "../types/organization";
import { Badge, Button, Icon, IconButton } from "../../../components/ui";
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

function getAccentStripColor(theme?: OrganizationItemDTO["theme_color"]) {
  switch (theme) {
    case "emerald":
      return "bg-[#0F6D3D]";
    case "blue":
      return "bg-[#0B5384]";
    case "indigo":
      return "bg-[#2C4B8B]";
    case "purple":
      return "bg-[#8C3B4A]";
    case "amber":
      return "bg-[#8A5300]";
    case "teal":
      return "bg-[#0B6666]";
    default:
      return "bg-[#435048]";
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
}: OrganizationCardProps) {
  const isManager = isManagerRole(organization.user_role);
  const creatorName = organization.creator_display_name || "Chủ nhiệm phòng";

  const orgInitials = organization.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => Array.from(w)[0] || "")
    .join("")
    .toUpperCase();

  const formattedJoinedDate = organization.user_joined_at
    ? new Date(organization.user_joined_at).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "Mới tham gia";

  const pendingRequests = organization.pending_requests_count ?? 0;

  return (
    <article className="hover-lift flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xs">
      {/* Top 3px Color Accent */}
      <div className={`h-1 w-full ${getAccentStripColor(organization.theme_color)}`} />

      {/* Main Content */}
      <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
        <div className="space-y-3">
          {/* Header Row: Monogram + Badges */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ${getAccentStripColor(
                  organization.theme_color
                )}`}
              >
                {orgInitials || "LB"}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    tone={organization.privacy === "PUBLIC" ? "brand" : "warning"}
                    icon={organization.privacy === "PUBLIC" ? "public" : "lock"}
                  >
                    {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
                  </Badge>
                  <Badge tone="neutral" mono>
                    {organization.code}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Organization Title */}
          <div>
            <button
              type="button"
              onClick={() => onEnter(organization)}
              className="group block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]/40 rounded"
            >
              <h3 className="line-clamp-2 text-base font-bold leading-snug text-[var(--color-ink)] group-hover:text-[var(--color-brand)] transition-colors duration-150">
                {organization.name}
              </h3>
            </button>
            <p className="mt-1.5 line-clamp-2 text-xs text-[var(--color-ink-muted)] leading-relaxed min-h-[2.4rem]">
              {organization.description || "Chưa có mô tả cho tổ chức này."}
            </p>
          </div>
        </div>

        {/* Metadata & Pending Request Alert */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-border)] px-3 py-2 text-xs">
            <Badge tone={getRoleTone(organization.user_role)}>
              {getRoleLabel(organization.user_role)}
            </Badge>
            <div className="flex items-center gap-3 text-[var(--color-ink-secondary)] tabular-nums">
              <span className="inline-flex items-center gap-1 font-medium">
                <Icon
                  name="group"
                  size={14}
                  className="text-[var(--color-ink-muted)]"
                />
                {organization.members_count} thành viên
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--color-ink-muted)]">
            <span className="truncate">
              Người tạo:{" "}
              <strong className="font-medium text-[var(--color-ink-secondary)]">
                {creatorName}
              </strong>
            </span>
            <span className="shrink-0 tabular-nums">{formattedJoinedDate}</span>
          </div>

          {isManager && pendingRequests > 0 && (
            <button
              type="button"
              onClick={() => onViewRequests?.(organization)}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3 py-2 text-left text-xs font-semibold text-[var(--color-danger-ink)] transition-colors duration-150 hover:bg-[#FAD7D5] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-danger)]/40"
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Icon name="how_to_reg" size={14} className="shrink-0" />
                <span className="truncate tabular-nums">
                  {pendingRequests} yêu cầu chờ duyệt
                </span>
              </span>
              <span className="shrink-0 inline-flex items-center gap-0.5 underline">
                Duyệt ngay
                <Icon name="chevron_right" size={14} />
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5">
        <div className="flex items-center gap-1 min-w-0">
          <span className="font-mono text-xs font-semibold text-[var(--color-ink-secondary)] truncate">
            {organization.code}
          </span>
          {onCopyCode && (
            <IconButton
              icon="content_copy"
              size="sm"
              onClick={() => onCopyCode(organization.code)}
              ariaLabel={`Sao chép mã ${organization.code}`}
              title="Sao chép mã tổ chức"
            />
          )}
        </div>

        <Button
          variant="filled"
          size="sm"
          trailingIcon="arrow_forward"
          onClick={() => onEnter(organization)}
        >
          Vào tổ chức
        </Button>
      </div>
    </article>
  );
}
