import { UICard } from "@/components/lg";
import { cn } from "@/lib/cn";

const ROW_TITLE_WIDTHS = ["w-44", "w-52", "w-40", "w-48"] as const;
const ROW_SUB_WIDTHS = ["w-64", "w-56", "w-72", "w-60"] as const;
const CELL_WIDTHS = ["w-36", "w-28", "w-24", "w-20", "w-28", "w-20"] as const;
const CELL_ALT_WIDTHS = ["w-44", "w-32", "w-20", "w-24", "w-24", "w-16"] as const;

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("lg-skeleton h-4", className)} aria-hidden="true" />
  );
}

export interface OrgDirectorySkeletonProps {
  layout?: "list" | "grid";
  count?: number;
  label?: string;
}

export function OrgDirectorySkeleton({
  layout = "list",
  count,
  label = "Đang tải danh sách tổ chức…",
}: OrgDirectorySkeletonProps) {
  const itemCount = count ?? (layout === "list" ? 5 : 4);
  const items = Array.from({ length: itemCount }, (_, i) => i);

  if (layout === "grid") {
    return (
      <div
        role="status"
        aria-busy="true"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        <span className="sr-only">{label}</span>
        {items.map((idx) => (
          <UICard
            key={idx}
            as="div"
            className="flex flex-col justify-between gap-3.5"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Skeleton className="size-9 shrink-0 rounded-ui-control" />
                  <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
                    <Skeleton
                      className={cn(
                        "h-4",
                        ROW_TITLE_WIDTHS[idx % ROW_TITLE_WIDTHS.length]
                      )}
                    />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="size-7 shrink-0 rounded-ui-control" />
              </div>

              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-5 w-24 rounded-ui-control" />
                <Skeleton className="h-3 w-28" />
              </div>

              <div className="space-y-1.5">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-hairline pt-2.5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-3 w-10" />
                <Skeleton className="hidden h-3 w-20 sm:block" />
              </div>
              <div className="flex items-center gap-1">
                <Skeleton className="size-7 rounded-ui-control" />
                <Skeleton className="size-7 rounded-ui-control" />
              </div>
            </div>
          </UICard>
        ))}
      </div>
    );
  }

  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <UICard padded={false}>
        <div className="divide-y divide-hairline">
          {items.map((idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Skeleton className="size-9 shrink-0 rounded-ui-control" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Skeleton
                      className={cn(
                        "h-4",
                        ROW_TITLE_WIDTHS[idx % ROW_TITLE_WIDTHS.length]
                      )}
                    />
                    <Skeleton className="h-5 w-20 rounded-ui-control" />
                  </div>
                  <Skeleton
                    className={cn(
                      "h-3 max-w-full",
                      ROW_SUB_WIDTHS[idx % ROW_SUB_WIDTHS.length]
                    )}
                  />
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-end gap-1.5">
                <Skeleton className="h-8 w-16 rounded-ui-control" />
                <Skeleton className="size-7 rounded-ui-control" />
              </div>
            </div>
          ))}
        </div>
      </UICard>
    </div>
  );
}

export interface ListRowsSkeletonProps {
  rows?: number;
  withAvatar?: boolean;
  actions?: number;
  label?: string;
}

export function ListRowsSkeleton({
  rows = 4,
  withAvatar = true,
  actions = 1,
  label = "Đang tải dữ liệu…",
}: ListRowsSkeletonProps) {
  const rowItems = Array.from({ length: rows }, (_, i) => i);
  const actionItems = Array.from({ length: actions }, (_, i) => i);

  return (
    <div
      role="status"
      aria-busy="true"
      className="divide-y divide-hairline"
    >
      <span className="sr-only">{label}</span>
      {rowItems.map((idx) => (
        <div
          key={idx}
          className="flex flex-col justify-between gap-4 p-card-ui sm:flex-row sm:items-center"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            {withAvatar && (
              <Skeleton className="size-9 shrink-0 rounded-pill" />
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton
                  className={cn(
                    "h-4",
                    ROW_TITLE_WIDTHS[idx % ROW_TITLE_WIDTHS.length]
                  )}
                />
                <Skeleton className="h-5 w-16 rounded-ui-control" />
              </div>
              <Skeleton
                className={cn(
                  "h-3 max-w-full",
                  ROW_SUB_WIDTHS[idx % ROW_SUB_WIDTHS.length]
                )}
              />
              <Skeleton className="h-3 w-36" />
            </div>
          </div>

          {actions > 0 && (
            <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
              {actionItems.map((ai) => (
                <Skeleton
                  key={ai}
                  className="h-7 w-20 rounded-ui-control"
                />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export interface TableSkeletonProps {
  columns?: number;
  rows?: number;
  label?: string;
}

export function TableSkeleton({
  columns = 5,
  rows = 5,
  label = "Đang tải dữ liệu…",
}: TableSkeletonProps) {
  const colItems = Array.from({ length: columns }, (_, i) => i);
  const rowItems = Array.from({ length: rows }, (_, i) => i);
  const mobileRowItems = Array.from({ length: Math.min(rows, 4) }, (_, i) => i);

  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>

      {/* Desktop Table */}
      <div className="hidden md:block lg-table__scroll">
        <table className="lg-table" aria-hidden="true">
          <thead>
            <tr>
              {colItems.map((colIdx) => (
                <th
                  key={colIdx}
                  scope="col"
                  data-align={colIdx === columns - 1 ? "end" : undefined}
                >
                  <Skeleton
                    className={cn(
                      "h-3",
                      colIdx === columns - 1 ? "ml-auto w-16" : "w-20"
                    )}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowItems.map((rowIdx) => (
              <tr key={rowIdx}>
                {colItems.map((colIdx) => {
                  const isLast = colIdx === columns - 1;
                  const widths =
                    rowIdx % 2 === 0 ? CELL_WIDTHS : CELL_ALT_WIDTHS;
                  const widthClass = widths[colIdx % widths.length];
                  return (
                    <td
                      key={colIdx}
                      data-align={isLast ? "end" : undefined}
                    >
                      <Skeleton
                        className={cn(
                          "h-3.5",
                          isLast ? "ml-auto w-20 rounded-ui-control" : widthClass
                        )}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Rows */}
      <div className="divide-y divide-hairline md:hidden">
        {mobileRowItems.map((idx) => (
          <div key={idx} className="space-y-2.5 p-card-ui">
            <div className="flex items-start justify-between gap-3">
              <Skeleton
                className={cn(
                  "h-4",
                  ROW_TITLE_WIDTHS[idx % ROW_TITLE_WIDTHS.length]
                )}
              />
              <Skeleton className="h-5 w-16 shrink-0 rounded-ui-control" />
            </div>
            <Skeleton className="h-3 w-3/4" />
            <div className="flex items-center justify-between gap-2 pt-1">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-7 w-20 rounded-ui-control" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface DetailViewSkeletonProps {
  label?: string;
}

export function DetailViewSkeleton({
  label = "Đang tải thông tin tổ chức…",
}: DetailViewSkeletonProps) {
  return (
    <div role="status" aria-busy="true" className="space-y-5">
      <span className="sr-only">{label}</span>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-8 w-28 rounded-ui-control" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <UICard key={idx} as="div" className="space-y-2 p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-14" />
          </UICard>
        ))}
      </div>

      <UICard padded={false}>
        <ListRowsSkeleton rows={4} withAvatar actions={1} label={label} />
      </UICard>
    </div>
  );
}
