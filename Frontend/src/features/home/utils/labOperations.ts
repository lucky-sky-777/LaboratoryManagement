import type {
  DateFormatOption,
  TimeFormatOption,
} from "../../settings/systemSettings";
import type {
  EquipmentBorrowResponse,
  EquipmentBorrowStatus,
  LaboratoryBookingResponse,
} from "../../organizations/types/OrganizationType";
import {
  formatShortDateVN,
  formatTimeSetting,
  parseDateValue,
} from "../../../utils/dateFormat";

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const DUE_SOON_THRESHOLD_MS = 4 * HOUR_MS;

export interface LabTimeFormatOptions {
  dateFormat?: DateFormatOption;
  timeFormat?: TimeFormatOption;
}

export type BookingAgendaGroupKey =
  | "ongoing"
  | "today"
  | "tomorrow"
  | "upcoming"
  | "past";

export interface BookingAgendaItem {
  booking: LaboratoryBookingResponse;
  timeWindow: string;
  durationLabel: string | null;
  itemDateLabel: string | null;
  isLiveSession: boolean;
  isOvertime: boolean;
  sessionCue: string | null;
  sessionProgress: number;
}

export interface BookingAgendaGroup {
  key: BookingAgendaGroupKey;
  label: string;
  dateLabel: string | null;
  items: BookingAgendaItem[];
}

export type BorrowDeadlineUrgency =
  | "overdue"
  | "due_soon"
  | "active"
  | "upcoming"
  | "pending";

export interface BorrowDeadlineInfo {
  urgency: BorrowDeadlineUrgency;
  effectiveStatus: EquipmentBorrowStatus;
  isOverdue: boolean;
  relativeLabel: string;
  exactDueLabel: string;
  showProgress: boolean;
  progress: number;
}

export interface PrioritizedBorrowItem {
  borrow: EquipmentBorrowResponse;
  deadline: BorrowDeadlineInfo;
}

const GROUP_ORDER: readonly BookingAgendaGroupKey[] = [
  "ongoing",
  "today",
  "tomorrow",
  "upcoming",
  "past",
];

const GROUP_LABELS: Record<BookingAgendaGroupKey, string> = {
  ongoing: "Đang diễn ra",
  today: "Hôm nay",
  tomorrow: "Ngày mai",
  upcoming: "Sắp tới",
  past: "Trước đó",
};

const URGENCY_RANK: Record<BorrowDeadlineUrgency, number> = {
  overdue: 0,
  due_soon: 1,
  active: 2,
  upcoming: 3,
  pending: 4,
};

function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0.04;
  return Math.min(1, Math.max(0.04, value));
}

function getTimestampOrInfinity(value?: string | null): number {
  const parsed = parseDateValue(value);
  return parsed ? parsed.getTime() : Number.POSITIVE_INFINITY;
}

export function getCalendarDayDiff(target: Date, reference: Date): number {
  const targetStart = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  ).getTime();
  const refStart = new Date(
    reference.getFullYear(),
    reference.getMonth(),
    reference.getDate()
  ).getTime();
  return Math.round((targetStart - refStart) / DAY_MS);
}

export function formatDurationCompact(
  startAt: string,
  endAt: string
): string | null {
  const start = parseDateValue(startAt);
  const end = parseDateValue(endAt);
  if (!start || !end) return null;
  const diffMs = end.getTime() - start.getTime();
  if (diffMs <= 0) return null;

  const totalMinutes = Math.round(diffMs / MINUTE_MS);
  if (totalMinutes < 60) {
    return `${Math.max(1, totalMinutes)}p`;
  }
  if (totalMinutes < 24 * 60) {
    const hours = Math.floor(totalMinutes / 60);
    const remMinutes = totalMinutes % 60;
    return remMinutes === 0 ? `${hours}g` : `${hours}g${remMinutes}p`;
  }

  const days = Math.floor(totalMinutes / (24 * 60));
  const remHours = Math.floor((totalMinutes % (24 * 60)) / 60);
  if (days < 3 && remHours > 0) {
    return `${days}n ${remHours}g`;
  }
  return `${days} ngày`;
}

export function formatBookingTimeWindow(
  startAt: string,
  endAt: string,
  nowMs: number,
  options?: LabTimeFormatOptions
): string {
  const start = parseDateValue(startAt);
  if (!start) return "—";
  const startTime = formatTimeSetting(start, options?.timeFormat);
  const end = parseDateValue(endAt);
  if (!end) return startTime;
  const endTime = formatTimeSetting(end, options?.timeFormat);

  if (getCalendarDayDiff(start, end) === 0) {
    return `${startTime}–${endTime}`;
  }

  const referenceDate = new Date(nowMs);
  const startDate = formatShortDateVN(start, {
    dateFormat: options?.dateFormat,
    referenceDate,
  });
  const endDate = formatShortDateVN(end, {
    dateFormat: options?.dateFormat,
    referenceDate,
  });
  return `${startTime} ${startDate} – ${endTime} ${endDate}`;
}

export function formatRelativeTimeVN(
  deltaMs: number,
  mode: "remaining" | "overdue" | "starts_in"
): string {
  const absMs = Math.max(0, Math.abs(deltaMs));

  if (mode === "remaining") {
    if (absMs < MINUTE_MS) return "Còn dưới 1 phút";
    if (absMs < HOUR_MS) {
      return `Còn ${Math.ceil(absMs / MINUTE_MS)} phút`;
    }
    if (absMs < 2 * HOUR_MS) {
      const remMins = Math.floor((absMs - HOUR_MS) / MINUTE_MS);
      return remMins >= 5 ? `Còn 1 giờ ${remMins} phút` : "Còn 1 giờ";
    }
    if (absMs < DAY_MS) {
      return `Còn ${Math.floor(absMs / HOUR_MS)} giờ`;
    }
    return `Còn ${Math.floor(absMs / DAY_MS)} ngày`;
  }

  if (mode === "overdue") {
    if (absMs < MINUTE_MS) return "Vừa quá hạn";
    if (absMs < HOUR_MS) {
      return `Quá hạn ${Math.max(1, Math.floor(absMs / MINUTE_MS))} phút`;
    }
    if (absMs < DAY_MS) {
      return `Quá hạn ${Math.max(1, Math.floor(absMs / HOUR_MS))} giờ`;
    }
    return `Quá hạn ${Math.max(1, Math.floor(absMs / DAY_MS))} ngày`;
  }

  if (absMs < MINUTE_MS) return "Nhận sau dưới 1 phút";
  if (absMs < HOUR_MS) {
    return `Nhận sau ${Math.ceil(absMs / MINUTE_MS)} phút`;
  }
  if (absMs < DAY_MS) {
    return `Nhận sau ${Math.max(1, Math.floor(absMs / HOUR_MS))} giờ`;
  }
  return `Nhận sau ${Math.max(1, Math.floor(absMs / DAY_MS))} ngày`;
}

export function groupBookingsIntoAgenda(
  bookings: readonly LaboratoryBookingResponse[],
  nowMs: number,
  options?: LabTimeFormatOptions
): BookingAgendaGroup[] {
  const sorted = [...bookings].sort((a, b) => {
    const startDiff =
      getTimestampOrInfinity(a.start_at) - getTimestampOrInfinity(b.start_at);
    if (startDiff !== 0) return startDiff;
    const endDiff =
      getTimestampOrInfinity(a.end_at) - getTimestampOrInfinity(b.end_at);
    if (endDiff !== 0) return endDiff;
    return a.id - b.id;
  });

  const nowDate = new Date(nowMs);
  const tomorrowDate = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate() + 1
  );

  const buckets: Record<BookingAgendaGroupKey, BookingAgendaItem[]> = {
    ongoing: [],
    today: [],
    tomorrow: [],
    upcoming: [],
    past: [],
  };

  for (const booking of sorted) {
    const startDate = parseDateValue(booking.start_at);
    const endDate = parseDateValue(booking.end_at);
    const endMs = endDate ? endDate.getTime() : Number.NaN;
    const dayDiff = startDate ? getCalendarDayDiff(startDate, nowDate) : null;

    let groupKey: BookingAgendaGroupKey;
    if (dayDiff === null) {
      groupKey = "upcoming";
    } else if (dayDiff < 0 && booking.status === "IN_USE") {
      groupKey = "ongoing";
    } else if (dayDiff === 0) {
      groupKey = "today";
    } else if (dayDiff === 1) {
      groupKey = "tomorrow";
    } else if (dayDiff > 1) {
      groupKey = "upcoming";
    } else {
      groupKey = "past";
    }

    const isMultiDay =
      startDate !== null &&
      endDate !== null &&
      getCalendarDayDiff(startDate, endDate) !== 0;

    const itemDateLabel =
      (groupKey === "upcoming" ||
        groupKey === "past" ||
        groupKey === "ongoing") &&
      startDate !== null &&
      !isMultiDay
        ? formatShortDateVN(startDate, {
            dateFormat: options?.dateFormat,
            referenceDate: nowDate,
          })
        : null;

    const isLiveSession = booking.status === "IN_USE";
    const isOvertime =
      isLiveSession && Number.isFinite(endMs) && endMs <= nowMs;

    let sessionCue: string | null = null;
    let sessionProgress = 0;

    if (isLiveSession) {
      if (isOvertime) {
        sessionCue = `Quá giờ trả phòng · ${formatRelativeTimeVN(
          nowMs - endMs,
          "overdue"
        )}`;
        sessionProgress = 1;
      } else if (Number.isFinite(endMs)) {
        sessionCue = formatRelativeTimeVN(endMs - nowMs, "remaining");
        const refStart = parseDateValue(booking.started_at || booking.start_at);
        const refStartMs = refStart ? refStart.getTime() : Number.NaN;
        if (Number.isFinite(refStartMs) && endMs > refStartMs) {
          sessionProgress = clampProgress(
            (nowMs - refStartMs) / (endMs - refStartMs)
          );
        } else {
          sessionProgress = 0.04;
        }
      } else {
        sessionProgress = 0.04;
      }
    }

    buckets[groupKey].push({
      booking,
      timeWindow: formatBookingTimeWindow(
        booking.start_at,
        booking.end_at,
        nowMs,
        options
      ),
      durationLabel: formatDurationCompact(booking.start_at, booking.end_at),
      itemDateLabel,
      isLiveSession,
      isOvertime,
      sessionCue,
      sessionProgress,
    });
  }

  return GROUP_ORDER.filter((key) => buckets[key].length > 0).map((key) => ({
    key,
    label: GROUP_LABELS[key],
    dateLabel:
      key === "today"
        ? formatShortDateVN(nowDate, {
            dateFormat: options?.dateFormat,
            referenceDate: nowDate,
          })
        : key === "tomorrow"
        ? formatShortDateVN(tomorrowDate, {
            dateFormat: options?.dateFormat,
            referenceDate: nowDate,
          })
        : null,
    items: buckets[key],
  }));
}

function formatExactDueLabel(
  endDate: Date | null,
  nowDate: Date,
  options?: LabTimeFormatOptions
): string {
  if (!endDate) return "Chưa rõ hạn trả";
  const time = formatTimeSetting(endDate, options?.timeFormat);
  const dayDiff = getCalendarDayDiff(endDate, nowDate);
  if (dayDiff === 0) return `Hạn ${time} hôm nay`;
  if (dayDiff === 1) return `Hạn ${time} ngày mai`;
  const shortDate = formatShortDateVN(endDate, {
    dateFormat: options?.dateFormat,
    referenceDate: nowDate,
  });
  return `Hạn ${time}, ${shortDate}`;
}

export function getBorrowDeadlineInfo(
  borrow: EquipmentBorrowResponse,
  nowMs: number,
  options?: LabTimeFormatOptions
): BorrowDeadlineInfo {
  const nowDate = new Date(nowMs);
  const startDate = parseDateValue(borrow.start_at);
  const endDate = parseDateValue(borrow.end_at);
  const startMs = startDate ? startDate.getTime() : Number.NaN;
  const endMs = endDate ? endDate.getTime() : Number.NaN;
  const exactDueLabel = formatExactDueLabel(endDate, nowDate, options);

  const isOverdue =
    borrow.status === "OVERDUE" ||
    (borrow.status === "HANDED_OVER" &&
      Number.isFinite(endMs) &&
      endMs <= nowMs);

  if (isOverdue) {
    return {
      urgency: "overdue",
      effectiveStatus: "OVERDUE",
      isOverdue: true,
      relativeLabel: Number.isFinite(endMs)
        ? formatRelativeTimeVN(nowMs - endMs, "overdue")
        : "Quá hạn",
      exactDueLabel,
      showProgress: true,
      progress: 1,
    };
  }

  if (borrow.status === "HANDED_OVER") {
    if (!Number.isFinite(endMs)) {
      return {
        urgency: "active",
        effectiveStatus: borrow.status,
        isOverdue: false,
        relativeLabel: "Đang mượn",
        exactDueLabel,
        showProgress: true,
        progress: 0.04,
      };
    }

    const remainingMs = endMs - nowMs;
    const refStart = parseDateValue(borrow.handed_over_at || borrow.start_at);
    const refStartMs = refStart ? refStart.getTime() : startMs;
    const progress =
      Number.isFinite(refStartMs) && endMs > refStartMs
        ? clampProgress((nowMs - refStartMs) / (endMs - refStartMs))
        : 0.04;

    return {
      urgency: remainingMs <= DUE_SOON_THRESHOLD_MS ? "due_soon" : "active",
      effectiveStatus: borrow.status,
      isOverdue: false,
      relativeLabel: formatRelativeTimeVN(remainingMs, "remaining"),
      exactDueLabel,
      showProgress: true,
      progress,
    };
  }

  if (borrow.status === "APPROVED") {
    let relativeLabel = "Đã quá khung nhận";
    if (Number.isFinite(startMs) && startMs > nowMs) {
      relativeLabel = formatRelativeTimeVN(startMs - nowMs, "starts_in");
    } else if (Number.isFinite(endMs) && endMs > nowMs) {
      relativeLabel = "Sẵn sàng nhận thiết bị";
    }

    return {
      urgency: "upcoming",
      effectiveStatus: borrow.status,
      isOverdue: false,
      relativeLabel,
      exactDueLabel,
      showProgress: false,
      progress: 0,
    };
  }

  let relativeLabel = "Chờ duyệt";
  if (Number.isFinite(endMs) && endMs > nowMs) {
    relativeLabel = `Chờ duyệt · ${formatRelativeTimeVN(
      endMs - nowMs,
      "remaining"
    )}`;
  } else if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    relativeLabel = "Chờ duyệt bàn giao";
  }

  return {
    urgency: "pending",
    effectiveStatus: borrow.status,
    isOverdue: false,
    relativeLabel,
    exactDueLabel,
    showProgress: false,
    progress: 0,
  };
}

export function prioritizeBorrows(
  borrows: readonly EquipmentBorrowResponse[],
  nowMs: number,
  options?: LabTimeFormatOptions
): PrioritizedBorrowItem[] {
  return borrows
    .map((borrow) => ({
      borrow,
      deadline: getBorrowDeadlineInfo(borrow, nowMs, options),
    }))
    .sort((a, b) => {
      const rankDiff =
        URGENCY_RANK[a.deadline.urgency] - URGENCY_RANK[b.deadline.urgency];
      if (rankDiff !== 0) return rankDiff;

      const useEnd = URGENCY_RANK[a.deadline.urgency] <= 2;
      const timeDiff = useEnd
        ? getTimestampOrInfinity(a.borrow.end_at) -
          getTimestampOrInfinity(b.borrow.end_at)
        : getTimestampOrInfinity(a.borrow.start_at) -
          getTimestampOrInfinity(b.borrow.start_at);
      if (timeDiff !== 0) return timeDiff;

      return a.borrow.id - b.borrow.id;
    });
}
