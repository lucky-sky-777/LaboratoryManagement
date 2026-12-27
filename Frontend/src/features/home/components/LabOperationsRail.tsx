import { useEffect, useMemo, useState } from "react";
import { UICard } from "@/components/lg";
import { cn } from "@/lib/cn";
import { Badge, Icon } from "../../../components/ui";
import {
  useSystemSettings,
  type DateFormatOption,
  type TimeFormatOption,
} from "../../settings/systemSettings";
import {
  getBookingStatusMeta,
  getBorrowStatusMeta,
  type EquipmentBorrowResponse,
  type LaboratoryBookingResponse,
  type LaboratoryBookingStatus,
  type PersonalWorkspaceSummaryResponse,
} from "../../organizations/types/OrganizationType";
import {
  groupBookingsIntoAgenda,
  prioritizeBorrows,
  type BorrowDeadlineUrgency,
} from "../utils/labOperations";

export interface LabOperationsRailProps {
  summary: PersonalWorkspaceSummaryResponse;
  bookings: LaboratoryBookingResponse[];
  borrows: EquipmentBorrowResponse[];
  onNavigateBookings: () => void;
  onNavigateBorrows: () => void;
  onOpenOrgBookings: (orgId: number) => void;
  onOpenOrgBorrows: (orgId: number) => void;
  now?: number;
  dateFormat?: DateFormatOption;
  timeFormat?: TimeFormatOption;
}

const BOOKING_RAIL_CLASS: Record<LaboratoryBookingStatus, string> = {
  IN_USE: "bg-accent",
  APPROVED: "bg-info/60",
  PENDING: "bg-warning",
  COMPLETED: "bg-success",
  EXPIRED: "bg-danger",
  REJECTED: "bg-danger",
  CANCELLED: "bg-ink-4",
};

const BORROW_RAIL_CLASS: Record<BorrowDeadlineUrgency, string> = {
  overdue: "bg-danger",
  due_soon: "bg-warning",
  active: "bg-accent",
  upcoming: "bg-info/60",
  pending: "bg-warning",
};

const DEADLINE_TEXT_CLASS: Record<BorrowDeadlineUrgency, string> = {
  overdue: "font-semibold text-danger-text",
  due_soon: "font-semibold text-warning-text",
  active: "font-medium text-accent-strong",
  upcoming: "font-medium text-ink-2",
  pending: "text-ink-2",
};

export function LabOperationsRail({
  summary,
  bookings,
  borrows,
  onNavigateBookings,
  onNavigateBorrows,
  onOpenOrgBookings,
  onOpenOrgBorrows,
  now,
  dateFormat,
  timeFormat,
}: LabOperationsRailProps) {
  const { settings } = useSystemSettings();
  const [liveNow, setLiveNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (now !== undefined) return;
    const updateNow = () => setLiveNow(Date.now());
    const intervalId = window.setInterval(updateNow, 60_000);
    window.addEventListener("focus", updateNow);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", updateNow);
    };
  }, [now]);

  const effectiveNow = now ?? liveNow;
  const resolvedDateFormat = dateFormat ?? settings.dateFormat;
  const resolvedTimeFormat = timeFormat ?? settings.timeFormat;

  const agendaGroups = useMemo(
    () =>
      groupBookingsIntoAgenda(bookings, effectiveNow, {
        dateFormat: resolvedDateFormat,
        timeFormat: resolvedTimeFormat,
      }),
    [bookings, effectiveNow, resolvedDateFormat, resolvedTimeFormat]
  );

  const prioritizedBorrows = useMemo(
    () =>
      prioritizeBorrows(borrows, effectiveNow, {
        dateFormat: resolvedDateFormat,
        timeFormat: resolvedTimeFormat,
      }),
    [borrows, effectiveNow, resolvedDateFormat, resolvedTimeFormat]
  );

  const hasOverdue = summary.overdue_borrows_count > 0;

  return (
    <aside className="space-y-4">
      {/* Lab Operational Telemetry Strip */}
      <UICard
        padded={false}
        className="grid grid-cols-3 divide-x divide-hairline overflow-hidden"
      >
        <button
          type="button"
          onClick={onNavigateBookings}
          className="cursor-pointer px-3.5 py-3 text-left transition-colors hover:bg-ink/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-strong"
        >
          <div className="truncate text-ui-caption text-ink-2">Lịch phòng</div>
          <div className="mt-0.5 font-mono text-ui-title-1 tabular-nums text-ink">
            {summary.active_bookings_count}
          </div>
        </button>

        <button
          type="button"
          onClick={onNavigateBorrows}
          className="cursor-pointer px-3.5 py-3 text-left transition-colors hover:bg-ink/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-strong"
        >
          <div className="truncate text-ui-caption text-ink-2">Đang mượn</div>
          <div className="mt-0.5 font-mono text-ui-title-1 tabular-nums text-ink">
            {summary.active_borrows_count}
          </div>
        </button>

        <button
          type="button"
          onClick={onNavigateBorrows}
          className={cn(
            "cursor-pointer px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-strong",
            hasOverdue
              ? "bg-danger/[0.04] hover:bg-danger/[0.08]"
              : "hover:bg-ink/[0.03]"
          )}
        >
          <div className="flex items-center gap-1.5 text-ui-caption text-ink-2">
            {hasOverdue && (
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-pill bg-danger"
              />
            )}
            <span className={cn("truncate", hasOverdue && "text-danger-text")}>
              Quá hạn
            </span>
          </div>
          <div
            className={cn(
              "mt-0.5 font-mono text-ui-title-1 tabular-nums",
              hasOverdue ? "text-danger-text" : "text-ink"
            )}
          >
            {summary.overdue_borrows_count}
          </div>
        </button>
      </UICard>

      {/* Lab Booking Agenda */}
      <UICard padded={false} className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <Icon name="calendar_today" size={15} className="text-ink-2" />
            <h2 className="truncate text-ui-headline text-ink">
              Lịch đặt phòng
            </h2>
          </div>
          <button
            type="button"
            onClick={onNavigateBookings}
            className="shrink-0 cursor-pointer text-ui-caption font-medium text-accent-strong hover:underline"
          >
            Xem tất cả ({summary.total_bookings_count})
          </button>
        </div>

        {agendaGroups.length > 0 ? (
          <div>
            {agendaGroups.map((group, groupIndex) => {
              const hasLiveInGroup = group.items.some(
                (item) => item.isLiveSession
              );
              return (
                <section key={group.key} aria-label={group.label}>
                  <div
                    className={cn(
                      "flex items-center justify-between border-b border-hairline bg-canvas-subtle/70 px-4 py-1.5",
                      groupIndex > 0 && "border-t border-hairline"
                    )}
                  >
                    <span className="flex items-center gap-1.5 text-ui-caption font-semibold text-ink-2">
                      {(group.key === "ongoing" ||
                        (group.key === "today" && hasLiveInGroup)) && (
                        <span
                          aria-hidden="true"
                          className="size-1.5 shrink-0 rounded-pill bg-accent"
                        />
                      )}
                      <span>{group.label}</span>
                    </span>
                    {group.dateLabel && (
                      <span className="font-mono text-ui-caption tabular-nums text-ink-3">
                        {group.dateLabel}
                      </span>
                    )}
                  </div>

                  <div className="divide-y divide-hairline">
                    {group.items.map((item) => {
                      const b = item.booking;
                      const meta = getBookingStatusMeta(b.status);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          data-booking-id={b.id}
                          data-booking-status={b.status}
                          onClick={() => onOpenOrgBookings(b.organization_id)}
                          className="flex w-full cursor-pointer items-stretch gap-3 px-4 py-2.5 text-left transition-colors hover:bg-ink/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-strong"
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "w-1 shrink-0 self-stretch rounded-pill",
                              BOOKING_RAIL_CLASS[b.status]
                            )}
                          />

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0 truncate font-mono text-ui-caption font-semibold tabular-nums text-ink">
                                <span>{item.timeWindow}</span>
                                {item.itemDateLabel && (
                                  <span className="font-normal text-ink-3">
                                    {" "}
                                    · {item.itemDateLabel}
                                  </span>
                                )}
                                {item.durationLabel && (
                                  <span className="font-normal text-ink-3">
                                    {" "}
                                    · {item.durationLabel}
                                  </span>
                                )}
                              </div>
                              <Badge
                                tone={meta.tone}
                                dot={
                                  b.status === "PENDING" ||
                                  b.status === "IN_USE"
                                }
                                className="shrink-0"
                              >
                                {meta.label}
                              </Badge>
                            </div>

                            <div className="truncate text-ui-callout font-medium text-ink">
                              {b.laboratory_name}
                            </div>

                            <div className="truncate text-ui-caption text-ink-2">
                              {b.laboratory_location
                                ? `${b.organization_name} · ${b.laboratory_location}`
                                : b.organization_name}
                            </div>

                            {item.isLiveSession && (
                              <div className="space-y-1 pt-0.5">
                                {item.sessionCue && (
                                  <div
                                    className={cn(
                                      "text-ui-caption tabular-nums",
                                      item.isOvertime
                                        ? "font-medium text-danger-text"
                                        : "text-accent-strong"
                                    )}
                                  >
                                    {item.sessionCue}
                                  </div>
                                )}
                                <div className="h-1 w-full overflow-hidden rounded-pill bg-ink/[0.08]">
                                  <span
                                    className={cn(
                                      "block h-full origin-left rounded-pill",
                                      item.isOvertime
                                        ? "bg-danger"
                                        : "bg-accent"
                                    )}
                                    style={{
                                      transform: `scaleX(${item.sessionProgress})`,
                                    }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="px-4 py-6 text-center text-ui-callout text-ink-3">
            Không có lịch đặt phòng nào đang hoạt động.
          </div>
        )}
      </UICard>

      {/* Equipment Borrow Deadline Tracker */}
      <UICard padded={false} className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <Icon name="swap_horiz" size={15} className="text-ink-2" />
            <h2 className="truncate text-ui-headline text-ink">
              Mượn thiết bị
            </h2>
          </div>
          <button
            type="button"
            onClick={onNavigateBorrows}
            className="shrink-0 cursor-pointer text-ui-caption font-medium text-accent-strong hover:underline"
          >
            Xem tất cả ({summary.total_borrows_count})
          </button>
        </div>

        {prioritizedBorrows.length > 0 ? (
          <div className="divide-y divide-hairline">
            {prioritizedBorrows.map(({ borrow: b, deadline }) => {
              const meta = getBorrowStatusMeta(deadline.effectiveStatus);
              return (
                <button
                  key={b.id}
                  type="button"
                  data-borrow-id={b.id}
                  data-urgency={deadline.urgency}
                  onClick={() => onOpenOrgBorrows(b.organization_id)}
                  className={cn(
                    "flex w-full cursor-pointer items-stretch gap-3 px-4 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-strong",
                    deadline.isOverdue
                      ? "bg-danger/[0.05] hover:bg-danger/[0.08]"
                      : "hover:bg-ink/[0.03]"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "w-1 shrink-0 self-stretch rounded-pill",
                      BORROW_RAIL_CLASS[deadline.urgency]
                    )}
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 truncate text-ui-callout font-medium text-ink">
                        <span>{b.equipment_name}</span>{" "}
                        <span className="font-mono text-ui-caption font-normal tabular-nums text-ink-2">
                          ×{b.quantity}
                        </span>
                      </div>
                      <Badge
                        tone={meta.tone}
                        dot={
                          deadline.effectiveStatus === "PENDING" ||
                          deadline.effectiveStatus === "HANDED_OVER" ||
                          deadline.effectiveStatus === "OVERDUE"
                        }
                        className="shrink-0"
                      >
                        {meta.label}
                      </Badge>
                    </div>

                    <div className="truncate text-ui-caption text-ink-2">
                      {b.laboratory_name
                        ? `${b.laboratory_name} · ${b.organization_name}`
                        : b.organization_name}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span
                        className={cn(
                          "inline-flex min-w-0 items-center gap-1 text-ui-caption tabular-nums",
                          DEADLINE_TEXT_CLASS[deadline.urgency]
                        )}
                      >
                        <Icon
                          name={deadline.isOverdue ? "warning" : "schedule"}
                          size={12}
                        />
                        <span className="truncate">
                          {deadline.relativeLabel}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-ui-caption tabular-nums text-ink-3">
                        {deadline.exactDueLabel}
                      </span>
                    </div>

                    {deadline.showProgress && (
                      <div className="h-1 w-full overflow-hidden rounded-pill bg-ink/[0.08]">
                        <span
                          className={cn(
                            "block h-full origin-left rounded-pill",
                            BORROW_RAIL_CLASS[deadline.urgency]
                          )}
                          style={{ transform: `scaleX(${deadline.progress})` }}
                        />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="px-4 py-6 text-center text-ui-callout text-ink-3">
            Không có thiết bị nào đang mượn hoặc chờ duyệt.
          </div>
        )}
      </UICard>
    </aside>
  );
}
