import { Link } from "react-router";
import { UICard } from "@/components/lg";
import { Badge, Icon } from "../../../components/ui";

interface AuthShowcasePanelProps {
  mode: "signin" | "signup";
}

export function AuthShowcasePanel({ mode }: AuthShowcasePanelProps) {
  return (
    <aside className="hidden lg:flex flex-col justify-between border-r border-hairline lg-lab-grid p-10 xl:p-14">
      <Link
        to="/"
        className="inline-flex w-fit items-center gap-2.5 rounded-ui-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-ui-control bg-accent-fill text-accent-ink">
          <Icon name="science" size={16} />
        </span>
        <span
          className="text-ui-title-3 font-semibold text-ink"
          translate="no"
        >
          HikariLab
        </span>
      </Link>

      <div className="my-auto w-full max-w-md space-y-6 py-8">
        <h2 className="text-ui-large-title leading-tight text-ink">
          {mode === "signin" ? (
            <>
              Vận hành phòng lab chính xác.{" "}
              <span className="text-ink-2">
                Từ lịch đặt phòng đến từng thiết bị QR.
              </span>
            </>
          ) : (
            <>
              Một không gian cho mọi phòng lab.{" "}
              <span className="text-ink-2">
                Kết nối tổ chức, thiết bị và lịch nghiên cứu.
              </span>
            </>
          )}
        </h2>

        <div aria-hidden="true">
        <UICard
          as="div"
          padded={false}
          className="overflow-hidden shadow-elev-2"
        >
          <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
            <div className="min-w-0">
              <div className="font-mono text-ui-caption text-ink-3">
                LAB-B204
              </div>
              <div className="truncate text-ui-headline text-ink">
                Phòng Quang học &amp; Laser
              </div>
            </div>
            <Badge tone="success" dot>Đang hoạt động</Badge>
          </div>

          <div className="divide-y divide-hairline">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="font-mono text-ui-caption tabular-nums text-ink-2">
                  08:30–10:30
                </div>
                <div className="truncate text-ui-callout font-medium text-ink">
                  Đo phổ hấp thụ UV-Vis
                </div>
              </div>
              <Badge tone="info" dot className="shrink-0">
                Đang dùng
              </Badge>
            </div>

            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="font-mono text-ui-caption tabular-nums text-ink-2">
                  13:30–16:00
                </div>
                <div className="truncate text-ui-callout font-medium text-ink">
                  Hiệu chuẩn máy ly tâm
                </div>
              </div>
              <Badge tone="neutral" dot={false} className="shrink-0">
                Đã duyệt
              </Badge>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-hairline bg-canvas-subtle px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-ui-control border border-hairline bg-surface text-ink">
                <Icon name="qr_code" size={18} />
              </span>
              <div className="min-w-0">
                <div className="truncate text-ui-callout font-medium text-ink">
                  Máy quang phổ UV-1900i
                </div>
                <div className="font-mono text-ui-caption text-ink-3">
                  EQ-OPT-014
                </div>
              </div>
            </div>
            <span className="shrink-0 font-mono text-ui-caption font-medium tabular-nums text-success-text">
              3/4 khả dụng
            </span>
          </div>
        </UICard>
        </div>
      </div>

      <div className="text-ui-caption text-ink-3">
        HikariLab · Quản lý phòng thí nghiệm &amp; thiết bị
      </div>
    </aside>
  );
}
