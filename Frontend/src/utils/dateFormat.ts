import {
  getSystemSettings,
  type DateFormatOption,
  type TimeFormatOption,
} from "../features/settings/systemSettings";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatDateParts(date: Date, dateFormat: DateFormatOption): string {
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = String(date.getFullYear());

  switch (dateFormat) {
    case "MM/dd/yyyy":
      return `${month}/${day}/${year}`;
    case "yyyy-MM-dd":
      return `${year}-${month}-${day}`;
    case "dd/MM/yyyy":
    default:
      return `${day}/${month}/${year}`;
  }
}

function formatTimeParts(date: Date, timeFormat: TimeFormatOption): string {
  const hours24 = date.getHours();
  const minutes = pad2(date.getMinutes());
  if (timeFormat === "12h") {
    const period = hours24 >= 12 ? "PM" : "AM";
    const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
    return `${pad2(hours12)}:${minutes} ${period}`;
  }
  return `${pad2(hours24)}:${minutes}`;
}

export function parseDateValue(value?: string | number | Date | null): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  const dmyMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmyMatch) {
    const d = new Date(
      Number(dmyMatch[3]),
      Number(dmyMatch[2]) - 1,
      Number(dmyMatch[1])
    );
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const dmyTimeMatch = trimmed.match(
    /^(\d{2}):(\d{2}),?\s+(\d{2})\/(\d{2})\/(\d{4})$/
  );
  if (dmyTimeMatch) {
    const d = new Date(
      Number(dmyTimeMatch[5]),
      Number(dmyTimeMatch[4]) - 1,
      Number(dmyTimeMatch[3]),
      Number(dmyTimeMatch[1]),
      Number(dmyTimeMatch[2])
    );
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats a date using the user's configured date format preference.
 */
export function formatDateVN(
  value?: string | number | Date | null,
  overrideFormat?: DateFormatOption
): string {
  if (value === null || value === undefined || value === "") return "—";
  const parsed = parseDateValue(value);
  if (!parsed) {
    return typeof value === "string" ? value.trim() || "—" : "—";
  }
  const dateFormat = overrideFormat ?? getSystemSettings().dateFormat;
  return formatDateParts(parsed, dateFormat);
}

/**
 * Formats a date and time using the user's configured date and time format preferences.
 */
export function formatDateTimeSetting(
  value?: string | number | Date | null,
  override?: { dateFormat?: DateFormatOption; timeFormat?: TimeFormatOption }
): string {
  if (value === null || value === undefined || value === "") return "—";
  const parsed = parseDateValue(value);
  if (!parsed) {
    return typeof value === "string" ? value.trim() || "—" : "—";
  }
  const settings = getSystemSettings();
  const dateFormat = override?.dateFormat ?? settings.dateFormat;
  const timeFormat = override?.timeFormat ?? settings.timeFormat;
  return `${formatTimeParts(parsed, timeFormat)}, ${formatDateParts(parsed, dateFormat)}`;
}

/**
 * Formats a time portion using the user's configured time format preference (24h or 12h).
 */
export function formatTimeSetting(
  value?: string | number | Date | null,
  overrideTimeFormat?: TimeFormatOption
): string {
  if (value === null || value === undefined || value === "") return "—";
  const parsed = parseDateValue(value);
  if (!parsed) {
    return typeof value === "string" ? value.trim() || "—" : "—";
  }
  const timeFormat = overrideTimeFormat ?? getSystemSettings().timeFormat;
  return formatTimeParts(parsed, timeFormat);
}

/**
 * Formats a compact date (omitting the year when matching referenceDate's year).
 */
export function formatShortDateVN(
  value?: string | number | Date | null,
  options?: { dateFormat?: DateFormatOption; referenceDate?: Date }
): string {
  if (value === null || value === undefined || value === "") return "—";
  const parsed = parseDateValue(value);
  if (!parsed) {
    return typeof value === "string" ? value.trim() || "—" : "—";
  }
  const dateFormat = options?.dateFormat ?? getSystemSettings().dateFormat;
  const reference = options?.referenceDate ?? new Date();
  if (parsed.getFullYear() !== reference.getFullYear()) {
    return formatDateParts(parsed, dateFormat);
  }
  const day = pad2(parsed.getDate());
  const month = pad2(parsed.getMonth() + 1);
  switch (dateFormat) {
    case "MM/dd/yyyy":
      return `${month}/${day}`;
    case "yyyy-MM-dd":
      return `${month}-${day}`;
    case "dd/MM/yyyy":
    default:
      return `${day}/${month}`;
  }
}

/**
 * Formats a date into Vietnamese long form when needed, or falls back to configured date format.
 */
export function formatDateTimePreview(
  date: Date,
  dateFormat: DateFormatOption,
  timeFormat: TimeFormatOption
): { date: string; dateTime: string } {
  return {
    date: formatDateParts(date, dateFormat),
    dateTime: `${formatTimeParts(date, timeFormat)}, ${formatDateParts(date, dateFormat)}`,
  };
}
