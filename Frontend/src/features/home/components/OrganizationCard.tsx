import type { OrganizationItemDTO } from "../types/organization";
import { isManagerRole, getRoleLabel } from "../types/organization";
import { Button, Icon } from "../../../components/ui";

interface OrganizationCardProps {
  organization: OrganizationItemDTO;
  onEnter: (org: OrganizationItemDTO) => void;
  onCopyCode?: (code: string) => void;
  onViewRequests?: (org: OrganizationItemDTO) => void;
  onTogglePin?: (id: number) => void;
  onViewMembers?: (org: OrganizationItemDTO) => void;
  onEditOrg?: (org: OrganizationItemDTO) => void;
}

export function OrganizationCard({
  organization,
  onEnter,
  onViewRequests,
}: OrganizationCardProps) {
  const isManager = isManagerRole(organization.user_role);

  // Role Badge Styling
  const getRoleBadgeStyle = (role: OrganizationItemDTO["user_role"]) => {
    switch (role) {
      case "OWNER":
        return "bg-[#ffdf99] text-[#261900]";
      case "ORGANIZATION_MANAGER":
        return "bg-[#d2f6dc] text-[#00210d]";
      case "LABORATORY_MANAGER":
        return "bg-[#c0e9f8] text-[#001f27]";
      case "MEMBER":
        return "bg-[#ecefe9] text-[#414942]";
    }
  };

  // Themed Gradients
  const getThemeGradient = (theme?: OrganizationItemDTO["theme_color"]) => {
    switch (theme) {
      case "emerald":
        return "from-[#0f6d3d] via-[#09522c] to-[#04331a]";
      case "blue":
        return "from-[#006399] via-[#004b75] to-[#003250]";
      case "indigo":
        return "from-[#3e5aa9] via-[#2d4380] to-[#1a2d59]";
      case "purple":
        return "from-[#7c4d7e] via-[#603962] to-[#442345]";
      case "amber":
        return "from-[#875200] via-[#693f00] to-[#4b2c00]";
      case "teal":
        return "from-[#006a6a] via-[#005050] to-[#003737]";
      default:
        return "from-[#4f6354] via-[#3a4b3e] to-[#27342b]";
    }
  };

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
    <div className="group relative flex flex-col justify-between rounded-3xl border border-[#c1c9be]/40 bg-[#ffffff] shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md z-10">
      {/* Top Banner */}
      <div
        className={`relative flex h-38 flex-col justify-between rounded-t-3xl p-4 bg-gradient-to-br ${getThemeGradient(
          organization.theme_color
        )} text-white`}
      >
        {/* Subtle decorative background pattern */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-3xl">
          <div className="pointer-events-none absolute -right-6 -bottom-6 opacity-10">
            <svg className="h-32 w-32" fill="currentColor" viewBox="0 0 24 24">
              <path d="M19 8l-4 4h3c0 3.31-2.69 6-6 6-1.01 0-1.97-.25-2.8-.7l-1.46 1.46C8.97 19.54 10.43 20 12 20c4.42 0 8-3.58 8-8h3l-4-4zM6 12c0-3.31 2.69-6 6-6 1.01 0 1.97.25 2.8.7l1.46-1.46C15.03 4.46 13.57 4 12 4c-4.42 0-8 3.58-8 8H1l4 4 4-4H6z" />
            </svg>
          </div>
        </div>

        {/* Top Header Row: Chips */}
        <div className="flex items-start justify-between gap-2 z-10">
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Privacy Chip */}
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide bg-black/25 backdrop-blur-md text-white border border-white/20">
              <Icon
                name={organization.privacy === "PUBLIC" ? "public" : "lock"}
                className="text-[14px]"
              />
              <span>{organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}</span>
            </span>

            {/* Code Chip */}
            <span className="font-mono text-[11px] font-bold tracking-wider bg-black/25 backdrop-blur-md px-2.5 py-0.5 rounded-full text-white border border-white/20">
              {organization.code}
            </span>
          </div>
        </div>

        {/* Title */}
        <div className="z-10 mt-1">
          <button
            type="button"
            onClick={() => onEnter(organization)}
            className="group/title block text-left"
          >
            <h3 className="line-clamp-2 text-lg font-bold leading-tight tracking-tight text-white transition-opacity group-hover/title:opacity-90">
              {organization.name}
            </h3>
          </button>
        </div>

        {/* Bottom Banner Row: Creator Display Name & Overlapping Avatar */}
        <div className="flex items-end justify-between z-10 pt-1">
          <div className="truncate pr-2">
            <span className="text-[10px] uppercase tracking-wider text-white/70 block">
              Người tạo
            </span>
            <span className="truncate text-xs font-semibold text-white drop-shadow-xs">
              {creatorName}
            </span>
          </div>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#191c19] text-xs font-bold text-white shadow-md">
            {creatorInitials}
          </div>
        </div>
      </div>

      {/* Middle Card Content */}
      <div className="flex flex-1 flex-col justify-between p-4 space-y-3.5">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            {/* Role Chip */}
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide ${getRoleBadgeStyle(
                organization.user_role
              )}`}
            >
              {getRoleLabel(organization.user_role)}
            </span>

            <span className="text-[11px] text-[#717971]">
              Gia nhập: {formattedJoinedDate}
            </span>
          </div>

          {/* Description */}
          <p className="line-clamp-2 text-xs text-[#414942] leading-relaxed">
            {organization.description || "Chưa có mô tả cho tổ chức này."}
          </p>
        </div>

        {/* Statistics container */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#f2f5ef] p-2.5 text-center">
          <div>
            <div className="text-base font-bold text-[#191c19]">{organization.members_count}</div>
            <div className="text-[10px] font-medium text-[#717971]">Thành viên</div>
          </div>
          <div className="border-l border-[#c1c9be]/50">
            <div className="text-base font-bold text-[#191c19] capitalize">
              {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
            </div>
            <div className="text-[10px] font-medium text-[#717971]">Phạm vi</div>
          </div>
        </div>

        {/* Notification Banner for Pending Join Requests */}
        {isManager && organization.pending_requests_count && organization.pending_requests_count > 0 ? (
          <div
            onClick={() => onViewRequests && onViewRequests(organization)}
            className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl bg-[#ffdad6] p-2.5 transition hover:brightness-95"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ba1a1a] text-xs text-white font-bold">
                !
              </span>
              <span className="text-xs font-semibold text-[#410002]">
                {organization.pending_requests_count} yêu cầu tham gia chờ duyệt
              </span>
            </div>
            <span className="text-xs font-bold text-[#ba1a1a] underline">Duyệt ngay →</span>
          </div>
        ) : null}
      </div>

      {/* Card Footer */}
      <div className="flex items-center justify-between border-t border-[#c1c9be]/30 bg-[#f8faf8] px-4 py-3 rounded-b-3xl">
        <div className="flex items-center gap-1.5 text-xs text-[#717971]">
          <span className="font-mono text-[11px] font-semibold text-[#414942] bg-[#ffffff] px-2.5 py-1 rounded-full border border-[#c1c9be]/50">
            Mã: {organization.code}
          </span>
        </div>

        {/* Button */}
        <Button
          variant="filled"
          trailingIcon="arrow_forward"
          size="sm"
          onClick={() => onEnter(organization)}
        >
          Vào tổ chức
        </Button>
      </div>
    </div>
  );
}
