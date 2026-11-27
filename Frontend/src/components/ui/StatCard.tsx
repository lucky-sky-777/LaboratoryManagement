import { Icon } from "./Icon";

export interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  icon?: string;
  iconTone?: "primary" | "info" | "warning" | "success" | "neutral";
  valueClassName?: string;
}

const ICON_TONE_CLASSES: Record<NonNullable<StatCardProps["iconTone"]>, string> = {
  primary: "bg-primary-soft text-primary",
  info: "bg-info-soft text-on-info-soft",
  warning: "bg-warning-soft text-on-warning-soft",
  success: "bg-success-soft text-on-success-soft",
  neutral: "bg-muted text-muted-foreground",
};

/**
 * Clean Swiss-grid KPI metric card for dashboards and summary bars.
 */
export function StatCard({
  label,
  value,
  unit,
  subtitle,
  icon,
  iconTone = "primary",
  valueClassName = "text-foreground",
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs transition-colors hover:border-border-strong">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-subtle-foreground uppercase tracking-wider">
          {label}
        </span>
        {icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ICON_TONE_CLASSES[iconTone]}`}
          >
            <Icon name={icon} size={18} />
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className={`text-2xl font-bold tracking-tight ${valueClassName}`}>
          {value}
        </span>
        {unit && <span className="text-xs text-subtle-foreground">{unit}</span>}
      </div>
      {subtitle && (
        <div className="mt-2 text-xs text-subtle-foreground truncate">{subtitle}</div>
      )}
    </div>
  );
}
