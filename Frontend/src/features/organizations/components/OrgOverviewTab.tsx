import { UICard, UICardHeader } from "@/components/lg";
import { Badge, Button, Icon } from "../../../components/ui";
import type { OrganizationItemDTO } from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";
import { formatDateVN } from "../../../utils/dateFormat";
import type { OrganizationDetailTab } from "./OrganizationDetailView";

interface OrgOverviewTabProps {
  organization: OrganizationItemDTO;
  membersCount: number;
  labsCount: number;
  equipmentsCount?: number;
  pendingTotalCount?: number;
  managersCount: number;
  regularCount: number;
  onCopyCode: () => void;
  onNavigateTab?: (tab: OrganizationDetailTab) => void;
}

export function OrgOverviewTab({
  organization,
  membersCount,
  labsCount,
  equipmentsCount = 0,
  pendingTotalCount = 0,
  managersCount,
  regularCount,
  onCopyCode,
  onNavigateTab,
}: OrgOverviewTabProps) {
  return (
    <div className="space-y-app-gap">
      {/* Clickable KPI Stats Row */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateTab?.("labs")}
          className="lg-ui-card lg-ui-card--pad flex cursor-pointer flex-col gap-1 text-left transition-colors hover:border-hairline-strong"
        >
          <div className="flex items-center justify-between text-ui-callout text-ink-2">
            <span>Phòng thí nghiệm</span>
            <Icon name="science" size={16} className="text-ink-3" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-ui-metric tabular-nums text-ink">
              {labsCount}
            </span>
            <span className="text-ui-subhead text-ink-2">phòng</span>
          </div>
          <p className="text-ui-caption text-ink-3">
            Xem phòng & đặt lịch →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab?.("equipments")}
          className="lg-ui-card lg-ui-card--pad flex cursor-pointer flex-col gap-1 text-left transition-colors hover:border-hairline-strong"
        >
          <div className="flex items-center justify-between text-ui-callout text-ink-2">
            <span>Thiết bị</span>
            <Icon name="devices" size={16} className="text-ink-3" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-ui-metric tabular-nums text-ink">
              {equipmentsCount}
            </span>
            <span className="text-ui-subhead text-ink-2">thiết bị</span>
          </div>
          <p className="text-ui-caption text-ink-3">
            Kho thiết bị & đăng ký mượn →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab?.("members")}
          className="lg-ui-card lg-ui-card--pad flex cursor-pointer flex-col gap-1 text-left transition-colors hover:border-hairline-strong"
        >
          <div className="flex items-center justify-between text-ui-callout text-ink-2">
            <span>Thành viên</span>
            <Icon name="group" size={16} className="text-ink-3" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-ui-metric tabular-nums text-ink">
              {membersCount}
            </span>
            <span className="text-ui-subhead text-ink-2">người</span>
          </div>
          <p className="text-ui-caption tabular-nums text-ink-3">
            {managersCount} quản lý · {regularCount} thành viên
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab?.("bookings")}
          className="lg-ui-card lg-ui-card--pad flex cursor-pointer flex-col gap-1 text-left transition-colors hover:border-hairline-strong"
        >
          <div className="flex items-center justify-between text-ui-callout text-ink-2">
            <span>Phiếu đang chờ</span>
            <Icon name="schedule" size={16} className="text-ink-3" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-ui-metric tabular-nums text-ink">
              {pendingTotalCount}
            </span>
            <span className="text-ui-subhead text-ink-2">yêu cầu</span>
          </div>
          <p className="text-ui-caption text-ink-3">
            Đặt phòng, mượn thiết bị, gia nhập →
          </p>
        </button>
      </div>

      {/* Quick Actions Bar */}
      {onNavigateTab && (
        <UICard className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="text-ui-subhead font-medium text-ink-2">
            Lối tắt vận hành
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outlined"
              size="sm"
              icon="calendar_today"
              onClick={() => onNavigateTab("bookings")}
            >
              Phiếu đặt phòng
            </Button>
            <Button
              variant="outlined"
              size="sm"
              icon="swap_horiz"
              onClick={() => onNavigateTab("borrows")}
            >
              Phiếu mượn thiết bị
            </Button>
            <Button
              variant="outlined"
              size="sm"
              icon="devices"
              onClick={() => onNavigateTab("equipments")}
            >
              Danh mục thiết bị
            </Button>
            <Button
              variant="outlined"
              size="sm"
              icon="settings"
              onClick={() => onNavigateTab("settings")}
            >
              Cài đặt tổ chức
            </Button>
          </div>
        </UICard>
      )}

      {/* Overview Information Grid */}
      <div className="grid grid-cols-1 gap-app-gap lg:grid-cols-2">
        <UICard>
          <UICardHeader
            title="Giới thiệu & Mô tả tổ chức"
            className="border-b border-hairline pb-3"
          />
          <p className="whitespace-pre-wrap break-words text-ui-body leading-relaxed text-ink-2">
            {organization.description ||
              "Chưa có mô tả chi tiết cho tổ chức này. Quản trị viên có thể cập nhật trong mục Cài đặt tổ chức."}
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
