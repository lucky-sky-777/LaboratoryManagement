import {
  useId,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

export interface PaginationProps {
  page: number;
  totalPages: number;
  totalElements: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  disabled?: boolean;
  compact?: boolean;
  itemLabel?: string;
  className?: string;
}

function getPageWindow(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i);
  }
  const items: Array<number | "ellipsis"> = [0];
  const start = Math.max(1, current - 1);
  const end = Math.min(total - 2, current + 1);

  if (start > 1) {
    items.push("ellipsis");
  }
  for (let p = start; p <= end; p += 1) {
    items.push(p);
  }
  if (end < total - 2) {
    items.push("ellipsis");
  }
  items.push(total - 1);
  return items;
}

export function Pagination({
  page,
  totalPages,
  totalElements,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
  disabled = false,
  compact = false,
  itemLabel = "mục",
  className,
}: PaginationProps) {
  const jumpInputId = useId();
  const [draftPage, setDraftPage] = useState<string | null>(null);

  const minSize = pageSizeOptions[0] ?? 10;
  if (totalElements <= 0) {
    return null;
  }
  if (totalPages <= 1 && (!onPageSizeChange || totalElements <= minSize)) {
    return null;
  }

  const safePage = Math.max(0, Math.min(page, Math.max(0, totalPages - 1)));
  const from = safePage * pageSize + 1;
  const to = Math.min(totalElements, from + pageSize - 1);
  const pageItems = getPageWindow(safePage, totalPages);
  const displayedPage =
    disabled || draftPage === null ? String(safePage + 1) : draftPage;

  const compactInputWidth =
    totalPages >= 1000 ? "w-14" : totalPages >= 100 ? "w-12" : "w-10";
  const regularInputWidth =
    totalPages >= 1000 ? "w-16" : totalPages >= 100 ? "w-14" : "w-12";

  const handleJumpSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (disabled || totalPages <= 1) {
      return;
    }
    const raw = (draftPage ?? String(safePage + 1)).trim();
    setDraftPage(null);
    if (!raw) {
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) {
      return;
    }
    const targetPage = Math.max(1, Math.min(parsed, totalPages)) - 1;
    if (targetPage !== safePage) {
      onPageChange(targetPage);
    }
  };

  const handleJumpChange = (e: ChangeEvent<HTMLInputElement>) => {
    setDraftPage(e.target.value.replace(/\D+/g, ""));
  };

  const handleJumpKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (draftPage !== null) {
        e.preventDefault();
        e.stopPropagation();
      }
      setDraftPage(null);
      e.currentTarget.blur();
    }
  };

  const handleJumpBlur = (e: FocusEvent<HTMLInputElement>) => {
    if (!e.currentTarget.form?.contains(e.relatedTarget as Node | null)) {
      setDraftPage(null);
    }
  };

  const handleJumpFocus = (e: FocusEvent<HTMLInputElement>) => {
    e.currentTarget.select();
  };

  if (compact) {
    return (
      <div
        className={cn(
          "flex items-center justify-between gap-2 rounded-ui-control border border-hairline bg-canvas-subtle px-3 py-2",
          className
        )}
      >
        <span className="whitespace-nowrap text-ui-caption tabular-nums text-ink-2">
          {from}–{to} / {totalElements}
        </span>

        <nav aria-label="Phân trang" className="inline-flex items-center gap-1">
          <button
            type="button"
            disabled={disabled || safePage <= 0}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="Trang trước"
            className="grid size-7 cursor-pointer place-items-center rounded-ui-control border border-hairline text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name="chevron_left" size={14} />
          </button>

          {totalPages > 1 ? (
            <form
              onSubmit={handleJumpSubmit}
              aria-label="Nhảy đến trang"
              className="inline-flex items-center gap-1 px-0.5"
            >
              <input
                type="text"
                inputMode="numeric"
                enterKeyHint="go"
                autoComplete="off"
                spellCheck={false}
                disabled={disabled}
                value={displayedPage}
                placeholder={String(safePage + 1)}
                onChange={handleJumpChange}
                onKeyDown={handleJumpKeyDown}
                onBlur={handleJumpBlur}
                onFocus={handleJumpFocus}
                aria-label="Đến trang"
                title={`Nhập số trang (1–${totalPages}) và nhấn Enter`}
                className={cn(
                  "h-7 rounded-ui-control border border-hairline-strong bg-surface px-1 text-center text-ui-caption font-medium tabular-nums text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-accent-strong disabled:cursor-not-allowed disabled:opacity-40",
                  compactInputWidth
                )}
              />
              <span
                className="whitespace-nowrap text-ui-caption tabular-nums text-ink-2"
                aria-hidden="true"
              >
                /{totalPages}
              </span>
            </form>
          ) : (
            <span className="min-w-[42px] text-center text-ui-caption font-medium tabular-nums text-ink">
              {safePage + 1}/{Math.max(1, totalPages)}
            </span>
          )}

          <button
            type="button"
            disabled={disabled || safePage >= totalPages - 1}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Trang sau"
            className="grid size-7 cursor-pointer place-items-center rounded-ui-control border border-hairline text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name="chevron_right" size={14} />
          </button>
        </nav>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 rounded-ui-card border border-hairline bg-surface px-card-ui py-3 lg:flex-row",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-center gap-3 text-ui-callout text-ink-2 lg:justify-start">
        <span className="tabular-nums">
          Hiển thị <strong className="font-medium text-ink">{from}–{to}</strong> trong{" "}
          <strong className="font-medium text-ink">{totalElements}</strong> {itemLabel}
        </span>

        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-ui-caption text-ink-2">
            <span className="sr-only">Số mục mỗi trang</span>
            <select
              value={pageSize}
              disabled={disabled}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Số mục mỗi trang"
              className="h-7 cursor-pointer rounded-ui-control border border-hairline-strong bg-surface px-2 text-ui-caption tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} / trang
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 lg:justify-end">
          <nav aria-label="Phân trang" className="inline-flex items-center gap-1">
            <button
              type="button"
              disabled={disabled || safePage <= 0}
              onClick={() => onPageChange(safePage - 1)}
              aria-label="Trang trước"
              className="inline-flex h-8 cursor-pointer items-center justify-center rounded-ui-control border border-hairline bg-surface px-2 text-ui-callout text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="chevron_left" size={15} />
            </button>

            {pageItems.map((item, idx) =>
              item === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1.5 text-ui-callout text-ink-3 select-none"
                  aria-hidden="true"
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  disabled={disabled}
                  aria-current={item === safePage ? "page" : undefined}
                  aria-label={`Trang ${item + 1}`}
                  onClick={() => onPageChange(item)}
                  className={cn(
                    "inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-ui-control px-2 text-ui-callout font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong disabled:cursor-not-allowed disabled:opacity-40",
                    item === safePage
                      ? "bg-accent/[0.12] text-accent-strong font-semibold"
                      : "border border-transparent text-ink-2 hover:bg-ink/[0.05] hover:text-ink"
                  )}
                >
                  {item + 1}
                </button>
              )
            )}

            <button
              type="button"
              disabled={disabled || safePage >= totalPages - 1}
              onClick={() => onPageChange(safePage + 1)}
              aria-label="Trang sau"
              className="inline-flex h-8 cursor-pointer items-center justify-center rounded-ui-control border border-hairline bg-surface px-2 text-ui-callout text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="chevron_right" size={15} />
            </button>
          </nav>

          <form
            onSubmit={handleJumpSubmit}
            aria-label="Nhảy đến trang"
            className="inline-flex items-center gap-1.5"
          >
            <label
              htmlFor={jumpInputId}
              className="whitespace-nowrap text-ui-callout text-ink-2"
            >
              Đến trang
            </label>
            <input
              id={jumpInputId}
              type="text"
              inputMode="numeric"
              enterKeyHint="go"
              autoComplete="off"
              spellCheck={false}
              disabled={disabled}
              value={displayedPage}
              placeholder={String(safePage + 1)}
              onChange={handleJumpChange}
              onKeyDown={handleJumpKeyDown}
              onBlur={handleJumpBlur}
              onFocus={handleJumpFocus}
              title={`Nhập số trang từ 1 đến ${totalPages}`}
              className={cn(
                "h-8 rounded-ui-control border border-hairline-strong bg-surface px-2 text-center text-ui-callout font-medium tabular-nums text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-accent-strong disabled:cursor-not-allowed disabled:opacity-40",
                regularInputWidth
              )}
            />
            <button
              type="submit"
              disabled={disabled}
              aria-label="Đi đến trang"
              onMouseDown={(e) => e.preventDefault()}
              className="inline-flex h-8 cursor-pointer items-center justify-center rounded-ui-control border border-hairline-strong bg-surface px-2.5 text-ui-callout font-medium text-ink transition-colors hover:bg-ink/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
            >
              Đi
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
