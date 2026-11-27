import type { OrganizationItemDTO } from "../types/organization";
import { isManagerRole, getRoleLabel } from "../types/organization";
import { Badge, Button, Icon, type BadgeVariant } from "../../../components/ui";

interface OrganizationCardProps {
  organization: OrganizationItemDTO;
  onEnter: (org: OrganizationItemDTO) => void;
  onCopyCode?: (code: string) => void;
  onViewRequests?: (org: OrganizationItemDTO) => void;
  onTogglePin?: (id: number) => void;
  onViewMembers?: (org: OrganizationItemDTO) => void;
  onEditOrg?: (org: OrganizationItemDTO) => void;
}

const ROLE_BADGE_VARIANT: Record<
  OrganizationItemDTO["user_role"],
  BadgeVariant
> = {
  OWNER: "warning",
  ORGANIZATION_MANAGER: "primary",
  LABORATORY_MANAGER: "info",
  MEMBER: "neutral",
};

const THEME_GRADIENTS: Record<
  NonNullable<OrganizationItemDTO["theme_color"]>,
  string
> = {
  emerald: "from-emerald-600 via-emerald-700 to-emerald-900",
  blue: "from-blue-600 via-blue-700 to-blue-900",
  indigo: "from-indigo-600 via-indigo-700 to-indigo-900",
  purple: "from-violet-600 via-violet-700 to-violet-900",
  amber: "from-amber-600 via-amber-700 to-amber-900",
  teal: "from-teal-600 via-teal-700 to-teal-900",
};

export function OrganizationCard({
  organization,
  onEnter,
  onCopyCode,
  onViewRequests,
}: OrganizationCardProps) {
  const isManager = isManagerRole(organization.user_role);

  const bannerGradient = organization.theme_color
    ? THEME_GRADIENTS[organization.theme_color]
    : "from-slate-600 via-slate-700 to-slate-900";

  const creatorName = organization.creator_display_name || "Chủ nhiệm phòng";
  const creatorInitials = creatorName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const formattedJoinedDate = organization.user_joined_at
    ? new Date(organization.user_joined_at).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "Mới tham gia";

  return (
    <article className="group relative flex flex-col justify-between rounded-2xl border border-border bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
      {/* Top Banner */}
      <div
        className={`relative flex h-36 flex-col justify-between rounded-t-2xl p-4 bg-gradient-to-br ${bannerGradient} text-white overflow-hidden`}
      >
        {/* Subtle geometric accent */}
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -right-4 -bottom-10 h-24 w-24 rounded-full bg-black/10" />

        {/* Privacy & Code Pills */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-black/25 backdrop-blur-md text-white border border-white/20">
              <Icon
                name={organization.privacy === "PUBLIC" ? "public" : "lock"}
                size={13}
              />
              <span>
                {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
              </span>
            </span>

            <span className="font-mono text-[11px] font-bold tracking-wider bg-black/25 backdrop-blur-md px-2.5 py-0.5 rounded-full text-white border border-white/20">
              {organization.code}
            </span>
          </div>
        </div>

        {/* Title */}
        <div className="relative z-10 mt-1">
          <button
            type="button"
            onClick={() => onEnter(organization)}
            className="group/title block w-full text-left rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            <h3 className="line-clamp-2 text-base sm:text-lg font-bold leading-snug tracking-tight text-white transition-opacity group-hover/title:opacity-90">
              {organization.name}
            </h3>
          </button>
        </div>

        {/* Creator Info */}
        <div className="relative z-10 flex items-end justify-between pt-1">
          <div className="truncate pr-2">
            <span className="text-[10px] uppercase tracking-wider text-white/75 block">
              Người tạo
            </span>
            <span className="truncate text-xs font-semibold text-white">
              {creatorName}
            </span>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white/90 bg-slate-900 text-xs font-bold text-white shadow-sm">
            {creatorInitials}
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4 space-y-3.5">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <Badge variant={ROLE_BADGE_VARIANT[organization.user_role]}>
              {getRoleLabel(organization.user_role)}
            </Badge>

            <span className="text-[11px] text-subtle-foreground">
              Gia nhập: {formattedJoinedDate}
            </span>
          </div>

          <p className="line-clamp-2 text-xs text-muted-foreground leading-relaxed min-h-[2.4rem]">
            {organization.description || "Chưa có mô tả cho tổ chức này."}
          </p>
        </div>

        {/* Quick Stats Strip */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/70 border border-border/60 p-2.5 text-center">
          <div>
            <div className="text-base font-bold text-foreground">
              {organization.members_count}
            </div>
            <div className="text-[10px] font-medium text-subtle-foreground uppercase tracking-wide">
              Thành viên
            </div>
          </div>
          <div className="border-l border-border">
            <div className="text-base font-bold text-foreground">
              {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
            </div>
            <div className="text-[10px] font-medium text-subtle-foreground uppercase tracking-wide">
              Phạm vi
            </div>
          </div>
        </div>

        {/* Pending Join Requests Alert Button */}
        {isManager &&
        organization.pending_requests_count &&
        organization.pending_requests_count > 0 ? (
          <button
            type="button"
            onClick={() => onViewRequests && onViewRequests(organization)}
            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-destructive/20 bg-destructive-soft px-3 py-2 text-left transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-destructive text-[11px] text-white font-bold">
                !
              </span>
              <span className="text-xs font-semibold text-on-destructive-soft truncate">
                {organization.pending_requests_count} yêu cầu chờ duyệt
              </span>
            </div>
            <span className="text-xs font-bold text-destructive shrink-0">
              Duyệt ngay →
            </span>
          </button>
        ) : null}
      </div>

      {/* Card Footer */}
      <div className="flex items-center justify-between border-t border-border bg-muted/35 px-4 py-3 rounded-b-2xl">
        <button
          type="button"
          onClick={() => onCopyCode?.(organization.code)}
          title="Sao chép mã tổ chức"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-muted-foreground bg-card px-2.5 py-1 rounded-lg border border-border hover:border-border-strong hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>{organization.code}</span>
          <Icon name="content_copy" size={12} className="text-subtle-foreground" />
        </button>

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
