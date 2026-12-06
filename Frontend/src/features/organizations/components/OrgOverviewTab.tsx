import { Badge, Icon } from "../../../components/ui";
import type { OrganizationItemDTO } from "../types/OrganizationType";
import { getRoleLabel } from "../types/OrganizationType";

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
    <div className="space-y-6">
      {/* KPI Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
              Thành viên
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
              <Icon name="group" size={17} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[var(--color-ink)]">
              {membersCount}
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">người</span>
          </div>
          <div className="mt-2 text-xs text-[var(--color-ink-muted)] tabular-nums">
            {regularCount} thành viên thường
          </div>
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
              Quản trị viên
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-info-bg)] text-[var(--color-info-ink)]">
              <Icon name="admin_panel_settings" size={17} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[var(--color-ink)]">
              {managersCount}
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">
              chủ sở hữu / quản lý
            </span>
          </div>
          <div className="mt-2 text-xs text-[var(--color-ink-muted)]">
            Phụ trách quản trị & vận hành
          </div>
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
              Phòng thí nghiệm
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
              <Icon name="science" size={17} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[var(--color-ink)]">
              {labsCount}
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">phòng</span>
          </div>
          <div className="mt-2 text-xs text-[var(--color-ink-muted)]">
            {organization.privacy === "PUBLIC"
              ? "Tổ chức công khai"
              : "Tổ chức riêng tư"}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
              Vai trò của bạn
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-warning-bg)] text-[var(--color-warning-ink)]">
              <Icon name="person" size={17} />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-base font-bold text-[var(--color-ink)] truncate block">
              {getRoleLabel(organization.user_role)}
            </span>
          </div>
          <div className="mt-2 text-xs text-[var(--color-ink-muted)] tabular-nums">
            Gia nhập:{" "}
            {new Date(organization.user_joined_at).toLocaleDateString("vi-VN")}
          </div>
        </div>
      </div>

      {/* Overview Information Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-3">
          <h2 className="text-sm font-semibold text-[var(--color-ink)] border-b border-[var(--color-border)] pb-3">
            Giới thiệu & Mô tả tổ chức
          </h2>
          <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed whitespace-pre-wrap break-words">
            {organization.description ||
              "Chưa có mô tả chi tiết cho tổ chức này. Quản trị viên có thể cập nhật trong mục Cấu hình tổ chức."}
          </p>
        </section>

        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-4">
          <h2 className="text-sm font-semibold text-[var(--color-ink)] border-b border-[var(--color-border)] pb-3">
            Thông tin chi tiết
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="min-w-0">
              <dt className="text-[var(--color-ink-muted)] font-medium">
                Tên tổ chức
              </dt>
              <dd className="font-semibold text-[var(--color-ink)] mt-1 break-words">
                {organization.name}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[var(--color-ink-muted)] font-medium">
                Mã mời tham gia
              </dt>
              <dd className="flex items-center gap-2 mt-1">
                <Badge tone="neutral" mono>
                  {organization.code}
                </Badge>
                <button
                  type="button"
                  onClick={onCopyCode}
                  className="text-xs font-semibold text-[var(--color-brand)] hover:underline cursor-pointer"
                >
                  Sao chép
                </button>
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[var(--color-ink-muted)] font-medium">
                Người sáng lập / Chủ nhiệm
              </dt>
              <dd className="font-semibold text-[var(--color-ink)] mt-1 break-words">
                {organization.creator_display_name || "Chủ nhiệm phòng"}
                {organization.creator_email && (
                  <span className="block text-[var(--color-ink-muted)] font-normal overflow-wrap-anywhere">
                    {organization.creator_email}
                  </span>
                )}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[var(--color-ink-muted)] font-medium">
                Ngày thành lập
              </dt>
              <dd className="font-semibold text-[var(--color-ink)] mt-1 tabular-nums">
                {new Date(organization.created_at).toLocaleDateString("vi-VN", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                })}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[var(--color-ink-muted)] font-medium">
                Phạm vi truy cập
              </dt>
              <dd className="font-semibold text-[var(--color-ink)] mt-1">
                {organization.privacy === "PUBLIC" ? "Công khai" : "Riêng tư"}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[var(--color-ink-muted)] font-medium">
                Vai trò tài khoản
              </dt>
              <dd className="font-semibold text-[var(--color-ink)] mt-1">
                {getRoleLabel(organization.user_role)}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
