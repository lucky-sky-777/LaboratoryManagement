import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { UICard } from "@/components/lg";
import { cn } from "@/lib/cn";
import { useTheme } from "../hooks/useTheme";
import {
  Badge,
  Button,
  Icon,
  IconButton,
  type BadgeTone,
} from "../components/ui";

export type RouteStatusKind = "not_found" | "forbidden" | "error";

export interface RouteStatusViewProps {
  kind: RouteStatusKind;
  code?: string;
  title?: string;
  description?: string;
  path?: string;
  hint?: ReactNode;
  actions?: ReactNode;
  layout?: "page" | "embedded";
  className?: string;
}

const STATUS_CONFIG: Record<
  RouteStatusKind,
  {
    code: string;
    icon: string;
    badgeTone: BadgeTone;
    badgeLabel: string;
    iconBoxClass: string;
    title: string;
    description: string;
  }
> = {
  not_found: {
    code: "404",
    icon: "search_off",
    badgeTone: "neutral",
    badgeLabel: "Không tìm thấy",
    iconBoxClass: "bg-ink/[0.06] text-ink-2",
    title: "Không tìm thấy trang",
    description:
      "Đường dẫn bạn truy cập không tồn tại, đã bị xóa hoặc đã được di chuyển.",
  },
  forbidden: {
    code: "403",
    icon: "lock",
    badgeTone: "warning",
    badgeLabel: "Không có quyền",
    iconBoxClass: "bg-warning/[0.14] text-warning-text",
    title: "Bạn không có quyền truy cập",
    description:
      "Tài khoản hiện tại không đủ quyền để xem hoặc thao tác tại trang này.",
  },
  error: {
    code: "Lỗi",
    icon: "error",
    badgeTone: "danger",
    badgeLabel: "Không thể tải",
    iconBoxClass: "bg-danger/[0.12] text-danger-text",
    title: "Không thể tải trang",
    description:
      "Đã xảy ra sự cố khi tải dữ liệu cho đường dẫn này. Vui lòng thử lại sau.",
  },
};

export function RouteStatusView({
  kind,
  code,
  title,
  description,
  path,
  hint,
  actions,
  layout = "page",
  className,
}: RouteStatusViewProps) {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const config = STATUS_CONFIG[kind];

  const resolvedCode = code ?? config.code;
  const resolvedTitle = title ?? config.title;
  const resolvedDescription = description ?? config.description;

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  const defaultActions = (
    <>
      <Button variant="outlined" icon="arrow_back" onClick={handleGoBack}>
        Quay lại
      </Button>
      <Button variant="filled" icon="home" onClick={() => navigate("/")}>
        Về trang chủ
      </Button>
    </>
  );

  const Heading = layout === "page" ? "h1" : "h2";

  const content = (
    <div
      className={cn(
        "mx-auto flex max-w-lg flex-col items-center text-center",
        layout === "embedded" ? "py-10 px-4" : "py-4"
      )}
    >
      <div
        className={cn(
          "mb-4 flex size-14 items-center justify-center rounded-pill",
          config.iconBoxClass
        )}
      >
        <Icon name={config.icon} size={26} />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
        <span className="font-mono text-ui-title-3 font-semibold tabular-nums text-ink-2">
          {resolvedCode}
        </span>
        <Badge tone={config.badgeTone} icon={config.icon}>
          {config.badgeLabel}
        </Badge>
      </div>

      <Heading
        className={cn(
          "text-ink",
          layout === "page" ? "text-ui-title-1" : "text-ui-title-2"
        )}
      >
        {resolvedTitle}
      </Heading>

      <p className="mt-2 max-w-[44ch] text-ui-body leading-relaxed text-ink-2">
        {resolvedDescription}
      </p>

      {path && (
        <div className="mt-4 max-w-full rounded-ui-control border border-hairline bg-canvas-subtle px-3 py-1.5 font-mono text-ui-caption text-ink-2 break-all">
          {path}
        </div>
      )}

      {hint && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-ui-callout text-ink-2">
          {hint}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        {actions ?? defaultActions}
      </div>
    </div>
  );

  if (layout === "embedded") {
    return (
      <UICard className={cn("w-full", className)}>
        {content}
      </UICard>
    );
  }

  return (
    <div
      className={cn(
        "lg-root flex min-h-dvh flex-col bg-canvas-subtle text-ink",
        className
      )}
      data-density="product"
    >
      <header className="flex h-toolbar shrink-0 items-center justify-between border-b border-hairline bg-surface px-app">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex min-w-0 cursor-pointer items-center gap-2 rounded-ui-control px-1.5 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-ui-control bg-accent-fill text-accent-ink">
            <Icon name="science" size={16} />
          </span>
          <span
            className="truncate text-ui-title-3 font-semibold text-ink"
            translate="no"
          >
            HikariLab
          </span>
        </button>

        <IconButton
          icon={isDark ? "sun" : "moon"}
          size="sm"
          variant="outlined"
          onClick={toggleTheme}
          ariaLabel={
            isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"
          }
        />
      </header>

      <main className="flex flex-1 items-center justify-center p-app">
        <UICard className="w-full max-w-lg shadow-elev-1">{content}</UICard>
      </main>
    </div>
  );
}

export function NotFoundPage() {
  const location = useLocation();
  return (
    <RouteStatusView
      kind="not_found"
      layout="page"
      path={`${location.pathname}${location.search}`}
    />
  );
}
