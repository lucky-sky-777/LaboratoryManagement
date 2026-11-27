const SUFFIXES = new Set(["jr", "jr.", "sr", "sr.", "ii", "iii", "iv"]);

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const longDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
});

const numberFormatter = new Intl.NumberFormat("vi-VN");

/**
 * Extract safe, grapheme-aware 1-2 character initials from a name or identifier.
 */
export function getInitials(name?: string | null, fallback = "U"): string {
  const cleaned = (name ?? "").trim();
  if (!cleaned) return fallback;

  const words = cleaned
    .split(/\s+/)
    .filter((w) => w.length > 0 && !SUFFIXES.has(w.toLowerCase()));

  if (words.length === 0) return fallback;

  const segmenter =
    typeof Intl !== "undefined" && "Segmenter" in Intl
      ? new Intl.Segmenter("vi", { granularity: "grapheme" })
      : null;

  const firstChar = (word: string): string => {
    if (segmenter) {
      for (const seg of segmenter.segment(word)) {
        if (/[\p{L}\p{N}]/u.test(seg.segment)) {
          return seg.segment;
        }
      }
      const iter = segmenter.segment(word)[Symbol.iterator]();
      const first = iter.next();
      return first.done ? "" : first.value.segment;
    }
    return word.charAt(0);
  };

  if (words.length === 1) {
    const ch = firstChar(words[0]);
    return (ch || fallback).toUpperCase();
  }

  const first = firstChar(words[0]);
  const last = firstChar(words[words.length - 1]);
  const combined = `${first}${last}`.trim();
  return (combined || fallback).toUpperCase();
}

export function formatDate(iso?: string | null, fallback = "—"): string {
  if (!iso) return fallback;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  return dateFormatter.format(date);
}

export function formatLongDate(iso?: string | null, fallback = "Không xác định"): string {
  if (!iso) return fallback;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  return longDateFormatter.format(date);
}

export function formatDateTime(iso?: string | null, fallback = "—"): string {
  if (!iso) return fallback;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  return dateTimeFormatter.format(date);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "0";
  return numberFormatter.format(value);
}
