import { cn } from "@/lib/cn";

export type OrganizationMonogramSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface OrganizationMonogramProps {
  name: string;
  seed?: string | number | null;
  size?: OrganizationMonogramSize;
  className?: string;
}

const SIZE_MAP: Record<OrganizationMonogramSize, string> = {
  xs: "size-5 rounded text-[0.625rem]",
  sm: "size-6 rounded-ui-control text-ui-caption",
  md: "size-7 rounded-ui-control text-ui-caption",
  lg: "size-9 rounded-ui-control text-ui-subhead",
  xl: "size-10 rounded-ui-control text-ui-subhead",
};

const TONE_PALETTE = [
  "bg-accent/[0.11] text-accent-strong ring-1 ring-inset ring-accent/[0.18]",
  "bg-surface-3 text-ink ring-1 ring-inset ring-hairline-strong",
  "bg-success/[0.11] text-success-text ring-1 ring-inset ring-success/[0.2]",
  "bg-warning/[0.12] text-warning-text ring-1 ring-inset ring-warning/[0.22]",
] as const;

function getOrganizationInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "LB";
  if (words.length === 1) {
    return Array.from(words[0]).slice(0, 2).join("").toUpperCase();
  }
  const first = Array.from(words[0])[0] || "";
  const second = Array.from(words[1])[0] || "";
  return `${first}${second}`.toUpperCase();
}

function getOrganizationMonogramTone(
  seed: string | number | null | undefined,
  fallbackName: string
): string {
  const key = String(seed ?? fallbackName).trim() || "hikarilab";
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return TONE_PALETTE[hash % TONE_PALETTE.length];
}

export function OrganizationMonogram({
  name,
  seed,
  size = "lg",
  className,
}: OrganizationMonogramProps) {
  const initials = getOrganizationInitials(name);
  const toneClass = getOrganizationMonogramTone(seed, name);

  return (
    <span
      aria-hidden="true"
      data-org-monogram="true"
      className={cn(
        "flex shrink-0 select-none items-center justify-center font-semibold leading-none tracking-tight",
        SIZE_MAP[size],
        toneClass,
        className
      )}
    >
      {initials}
    </span>
  );
}
