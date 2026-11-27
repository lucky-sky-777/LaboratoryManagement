import { useState } from "react";

export interface AvatarProps {
  src?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  rounded?: "full" | "lg";
  bgClassName?: string;
  className?: string;
}

const SIZE_MAP = {
  xs: { box: "h-7 w-7 text-[10px]", px: 28 },
  sm: { box: "h-8 w-8 text-xs", px: 32 },
  md: { box: "h-9 w-9 text-xs", px: 36 },
  lg: { box: "h-11 w-11 text-sm", px: 44 },
  xl: { box: "h-14 w-14 text-lg", px: 56 },
};

function extractInitials(name?: string | null): string {
  const cleaned = (name || "").trim();
  if (!cleaned) return "U";

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return Array.from(words[0]).slice(0, 2).join("").toUpperCase();
  }
  const first = Array.from(words[0])[0] || "";
  const last = Array.from(words[words.length - 1])[0] || "";
  return `${first}${last}`.toUpperCase();
}

export function Avatar({
  src,
  name,
  size = "md",
  rounded = "full",
  bgClassName = "bg-[var(--color-brand)] text-white",
  className = "",
}: AvatarProps) {
  const [imgError, setImgError] = useState(false);
  const { box, px } = SIZE_MAP[size];
  const radiusClass = rounded === "full" ? "rounded-full" : "rounded-xl";
  const displayName = name || "Người dùng";

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={displayName}
        width={px}
        height={px}
        loading="lazy"
        onError={() => setImgError(true)}
        className={`${box} ${radiusClass} shrink-0 object-cover border border-[var(--color-border)] ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${box} ${radiusClass} ${bgClassName} flex shrink-0 items-center justify-center font-semibold select-none ${className}`}
    >
      {extractInitials(name)}
    </div>
  );
}
