import { useState } from "react";
import { getInitials } from "../../utils/formatters";

export interface AvatarProps {
  src?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  rounded?: "full" | "xl";
  bgClassName?: string;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<AvatarProps["size"]>, { box: string; px: number }> = {
  xs: { box: "h-7 w-7 text-[10px]", px: 28 },
  sm: { box: "h-8 w-8 text-xs", px: 32 },
  md: { box: "h-10 w-10 text-xs", px: 40 },
  lg: { box: "h-11 w-11 text-sm", px: 44 },
  xl: { box: "h-14 w-14 text-lg", px: 56 },
};

export function Avatar({
  src,
  name,
  size = "md",
  rounded = "full",
  bgClassName = "bg-primary text-white",
  className = "",
}: AvatarProps) {
  const [hasError, setHasError] = useState(false);
  const { box, px } = SIZE_MAP[size];
  const radiusClass = rounded === "full" ? "rounded-full" : "rounded-xl";
  const initials = getInitials(name);

  if (src && !hasError) {
    return (
      <img
        src={src}
        alt={name || "Ảnh đại diện"}
        width={px}
        height={px}
        onError={() => setHasError(true)}
        className={`${box} ${radiusClass} object-cover shrink-0 ring-1 ring-border ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center font-bold shrink-0 select-none ${box} ${radiusClass} ${bgClassName} ${className}`}
    >
      {initials}
    </div>
  );
}
