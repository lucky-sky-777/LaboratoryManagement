import { UICard, UICardHeader } from "@/components/lg";
import { Badge } from "../../../components/ui";
import type { OrganizationItemDTO } from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";
import { formatDateVN } from "../../../utils/dateFormat";

interface OrgOverviewTabProps {
  organization: OrganizationItemDTO;
  membersCount: number;
  labsCount: number;
  managersCount: number;
  regularCount: number;
  onCopyCode: () => void;
}

export function OrgOverviewTab({
  organization,
  membersCount,
  labsCount,
  managersCount,
  regularCount,
  onCopyCode,
}: OrgOverviewTabProps) {
  return (
    <div className="space-y-app-gap">
      {/* KPI Stats Row */}
      <div className="grid grid-cols-2 gap-app-gap xl:grid-cols-4">
        <UICard className="flex flex-col gap-1">
          <p className="text-ui-callout text-ink-2">Thành viên</p>
          <div className="flex items-baseline gap-2">
            <span className="text-ui-metric tabular-nums text-ink">
              {membersCount}
            </span>
            <span className="text-ui-subhead text-ink-2">người</span>
          </div>
          <p className="text-ui-subhead tabular-nums text-ink-3">
            {regularCount} thành viên thường
          </p>
        </UICard>

        <UICard className="flex flex-col gap-1">
          <p className="text-ui-callout text-ink-2">Quản trị viên</p>
          <div className="flex items-baseline gap-2">
            <span className="text-ui-metric tabular-nums text-ink">
              {managersCount}
            </span>
            <span className="text-ui-subhead text-ink-2">quản lý</span>
          </div>
          <p className="text-ui-subhead text-ink-3">
            Phụ trách quản trị & vận hành
          </p>
        </UICard>

        <UICard className="flex flex-col gap-1">
          <p className="text-ui-callout text-ink-2">Phòng thí nghiệm</p>
          <div className="flex items-baseline gap-2">
            <span className="text-ui-metric tabular-nums text-ink">
              {labsCount}
            </span>
            <span className="text-ui-subhead text-ink-2">phòng</span>
          </div>
          <p className="text-ui-subhead text-ink-3">
            {organization.privacy === "PUBLIC"
              ? "Tổ chức công khai"
              : "Tổ chức riêng tư"}
          </p>
        </UICard>

        <UICard className="flex flex-col gap-1">
          <p className="text-ui-callout text-ink-2">Vai trò của bạn</p>
          <p className="truncate text-ui-title-2 text-ink">
            {getRoleLabel(organization.user_role)}
          </p>
          <p className="text-ui-subhead tabular-nums text-ink-3">
            Gia nhập: {formatDateVN(organization.user_joined_at)}
          </p>
        </UICard>
      </div>

      {/* Overview Information Grid */}
      <div className="grid grid-cols-1 gap-app-gap lg:grid-cols-2">
        <UICard>
          <UICardHeader
            title="Giới thiệu & Mô tả tổ chức"
            className="border-b border-hairline pb-3"
          />
          <p className="whitespace-pre-wrap break-words text-ui-body leading-relaxed text-ink-2">
            {organization.description ||
              "Chưa có mô tả chi tiết cho tổ chức này. Quản trị viên có thể cập nhật trong tab Cài đặt."}
          </p>
        </UICard>

        <UICard>
          <UICardHeader
            title="Thông tin chi tiết"
            className="border-b border-hairline pb-3"
          />
          <dl className="divide-y divide-hairline">
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-ui-callout text-ink-2">Tên tổ chức</dt>
              <dd className="text-right text-ui-body font-medium text-ink break-words">
                {organization.name}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-ui-callout text-ink-2">Mã mời tham gia</dt>
              <dd className="flex items-center gap-2">
                <Badge tone="neutral" mono>
                  {organization.code}
                </Badge>
                <button
                  type="button"
                  onClick={onCopyCode}
                  className="cursor-pointer text-ui-subhead font-medium text-accent-strong hover:underline"
                >
                  Sao chép
                </button>
              </dd>
            </div>

            <div className="flex items-start justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-ui-callout text-ink-2">
                Người sáng lập
              </dt>
              <dd className="min-w-0 text-right text-ui-body font-medium text-ink break-words">
                {organization.creator_display_name || "Chủ nhiệm phòng"}
                {organization.creator_email && (
                  <span className="block text-ui-subhead font-normal text-ink-2 overflow-wrap-anywhere">
                    {organization.creator_email}
                  </span>
                )}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-ui-callout text-ink-2">Ngày thành lập</dt>
              <dd className="text-right text-ui-body font-medium tabular-nums text-ink">
                {formatDateVN(organization.created_at)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-ui-callout text-ink-2">Phạm vi truy cập</dt>
              <dd className="text-right text-ui-body font-medium text-ink">
                {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-ui-callout text-ink-2">Vai trò tài khoản</dt>
              <dd className="text-right text-ui-body font-medium text-ink">
                {getRoleLabel(organization.user_role)}
              </dd>
            </div>
          </dl>
        </UICard>
      </div>
    </div>
  );
}
