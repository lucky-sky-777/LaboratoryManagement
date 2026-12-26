import { useEffect, useMemo, useRef, useState } from "react";
import {
  SearchField,
  SegmentedControl,
  Switch,
  UICard,
  UICardHeader,
} from "@/components/lg";
import { cn } from "@/lib/cn";
import { clearQueryCache, getQueryCacheStats } from "@/lib/queryCache";
import {
  useTheme,
  getSavedThemePreference,
  type ThemePreference,
} from "../../../hooks/useTheme";
import { ACCESS_TOKEN, REFRESH_TOKEN } from "../../../constants/StorageKey";
import { AuthApi } from "../../auth/api/AuthApi";
import type { UserProfile } from "../../auth/types/AuthType";
import {
  DEFAULT_SYSTEM_SETTINGS,
  clearPinnedOrgIds,
  computeAccessibleAccent,
  isValidHexColor,
  loadPinnedOrgIds,
  parseTokenExpiryMs,
  sanitizeSystemSettings,
  subscribePinnedOrgIds,
  useSystemSettings,
  type AccentColor,
  type BookingDurationHours,
  type BorrowDurationHours,
  type DataRefreshIntervalSec,
  type DateFormatOption,
  type DefaultLandingRoute,
  type DefaultOrgFilter,
  type DefaultOrgSort,
  type DefaultWorkflowScope,
  type FontScale,
  type NotifPollIntervalSec,
  type PageSizeOption,
  type QrErrorCorrectionOption,
  type QrScanModeOption,
  type StartOffsetMinutes,
  type SystemSettings,
  type TableDensity,
  type TimeFormatOption,
  type ToastDurationSec,
} from "../systemSettings";
import {
  resetSyncedUserSettings,
  syncUserSettingsNow,
  useSettingsSyncStatus,
} from "../settingsSync";
import {
  formatDateTimePreview,
  formatDateTimeSetting,
} from "../../../utils/dateFormat";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Icon,
  PageHeader,
  Select,
} from "../../../components/ui";

type SettingsSectionId =
  | "all"
  | "appearance"
  | "navigation"
  | "format"
  | "workflow_qr"
  | "notifications"
  | "data_security";

interface SystemSettingsViewProps {
  user: UserProfile | null;
  onBack: () => void;
  onNavigateProfile: () => void;
  onLogout: () => Promise<void> | void;
  onDataCacheCleared?: () => Promise<void> | void;
  onApplyDefaultLayout?: (layout: "list" | "grid") => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

const SECTION_ITEMS: Array<{
  id: Exclude<SettingsSectionId, "all">;
  label: string;
  description: string;
  icon: string;
}> = [
  {
    id: "appearance",
    label: "Giao diện & Trợ năng",
    description: "Chủ đề sáng/tối, màu nhấn, cỡ chữ, mật độ bảng và chuyển động",
    icon: "sliders",
  },
  {
    id: "navigation",
    label: "Điều hướng & Danh sách",
    description: "Trang khởi đầu, huy hiệu, phím tắt và mặc định phân trang",
    icon: "dashboard",
  },
  {
    id: "format",
    label: "Định dạng ngày giờ",
    description: "Chuẩn hiển thị ngày và định dạng đồng hồ 24h hoặc 12h",
    icon: "schedule",
  },
  {
    id: "workflow_qr",
    label: "Mượn/Trả, Đặt phòng & QR",
    description: "Thời lượng mặc định, xác nhận thao tác và tùy chọn tem/máy quét QR",
    icon: "qr_code",
  },
  {
    id: "notifications",
    label: "Thông báo & Đồng bộ",
    description: "Thời gian hiển thị toast, tần suất cập nhật và cảnh báo trình duyệt",
    icon: "notifications",
  },
  {
    id: "data_security",
    label: "Dữ liệu cục bộ & Bảo mật",
    description: "Bộ nhớ đệm, sao lưu cấu hình JSON, phiên đăng nhập và môi trường",
    icon: "shield_person",
  },
];

const ACCENT_OPTIONS: Array<{
  value: Exclude<AccentColor, "custom">;
  label: string;
}> = [
  { value: "cobalt", label: "Cobalt" },
  { value: "teal", label: "Ngọc" },
  { value: "indigo", label: "Tím chàm" },
  { value: "slate", label: "Đơn sắc" },
];

const SECTION_KEYWORDS: Record<Exclude<SettingsSectionId, "all">, string> = {
  appearance:
    "giao dien sang toi he thong theme dark mode light mau nhan accent tuy chon thu cong color picker hex rgb co chu font mat do bang density do tuong phan contrast giam chuyen dong motion bo cuc luoi the compact sidebar thanh dieu huong",
  navigation:
    "dieu huong danh sach trang mac dinh dang nhap huy hieu badge dem yeu cau cho duyet so luong phim tat ctrl k cmd k command palette phan trang so muc trang sap xep bo loc to chuc pham vi phieu muon dat phong",
  format:
    "dinh dang ngay gio date time format viet nam iso 24h 12h am pm dong ho xem truoc",
  workflow_qr:
    "muon tra dat phong quy trinh thoi luong bat dau mac dinh xac nhan huy phieu confirm qr code ma quet camera anh nhap ma muc sua loi ecc uuid tem nhan am bao rung",
  notifications:
    "thong bao toast tu dong dong xem thu chua doc chu ky cap nhat dong bo polling lam moi tu dong tab an trinh duyet browser notification quyen permission",
  data_security:
    "du lieu cuc bo bo nho dem cache lam moi xoa ghim pinned sao luu xuat nhap json khoi phuc mac dinh reset phien dang nhap jwt token dang xuat ho so mat khau moi truong camera audio clipboard localstorage",
};

function matchesQuery(query: string, sectionId: Exclude<SettingsSectionId, "all">, text: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    text.toLowerCase().includes(q) ||
    SECTION_KEYWORDS[sectionId].includes(q)
  );
}

function getBrowserNotifPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export function SystemSettingsView({
  user,
  onBack,
  onNavigateProfile,
  onLogout,
  onDataCacheCleared,
  onApplyDefaultLayout,
  onShowToast,
}: SystemSettingsViewProps) {
  const { settings, updateSettings, replaceSettings } = useSystemSettings();
  const syncStatus = useSettingsSyncStatus();
  const { preference, theme, setTheme } = useTheme();

  const [activeSection, setActiveSection] = useState<SettingsSectionId>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [cacheStats, setCacheStats] = useState(() => getQueryCacheStats());
  const [pinnedCount, setPinnedCount] = useState(() => loadPinnedOrgIds().size);
  const [notifPermission, setNotifPermission] = useState<
    NotificationPermission | "unsupported"
  >(getBrowserNotifPermission);
  const [tokenExpiryMs, setTokenExpiryMs] = useState<number | null>(() =>
    parseTokenExpiryMs(
      typeof window !== "undefined" ? localStorage.getItem(ACCESS_TOKEN) : null
    )
  );
  const [refreshingSession, setRefreshingSession] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [confirmClearCacheOpen, setConfirmClearCacheOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmClearPinsOpen, setConfirmClearPinsOpen] = useState(false);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [hexError, setHexError] = useState<string | null>(null);

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [previewDate] = useState(() => new Date());

  const displayedHex = hexDraft ?? settings.customAccentHex;

  useEffect(() => {
    return subscribePinnedOrgIds(() => {
      setPinnedCount(loadPinnedOrgIds().size);
    });
  }, []);

  const handlePatch = (patch: Partial<SystemSettings>, message?: string) => {
    updateSettings(patch);
    if (patch.compactCards !== undefined) {
      onApplyDefaultLayout?.(patch.compactCards ? "grid" : "list");
    }
    onShowToast(message ?? "Đã lưu cài đặt hệ thống.", "info");
  };

  const handleThemeChange = (next: ThemePreference) => {
    setTheme(next);
    onShowToast("Đã cập nhật chủ đề giao diện.", "info");
  };

  const handleToggleBrowserNotifications = async (checked: boolean) => {
    if (!checked) {
      handlePatch(
        { browserNotificationsEnabled: false },
        "Đã tắt thông báo trình duyệt."
      );
      return;
    }

    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifPermission("unsupported");
      onShowToast(
        "Trình duyệt hiện tại không hỗ trợ thông báo màn hình.",
        "error"
      );
      return;
    }

    if (Notification.permission === "granted") {
      setNotifPermission("granted");
      handlePatch(
        { browserNotificationsEnabled: true },
        "Đã bật thông báo trình duyệt."
      );
      return;
    }

    if (Notification.permission === "denied") {
      setNotifPermission("denied");
      onShowToast(
        "Quyền thông báo đang bị chặn trong cài đặt trình duyệt.",
        "error"
      );
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
      if (result === "granted") {
        handlePatch(
          { browserNotificationsEnabled: true },
          "Đã cấp quyền và bật thông báo trình duyệt."
        );
      } else {
        handlePatch(
          { browserNotificationsEnabled: false },
          "Bạn chưa cấp quyền thông báo trình duyệt."
        );
      }
    } catch {
      onShowToast("Không thể yêu cầu quyền thông báo.", "error");
    }
  };

  const handleClearCache = async () => {
    setClearingCache(true);
    try {
      clearQueryCache();
      setCacheStats(getQueryCacheStats());
      await onDataCacheCleared?.();
      setCacheStats(getQueryCacheStats());
      onShowToast("Đã xóa bộ nhớ đệm và đồng bộ lại dữ liệu mới nhất.");
    } finally {
      setClearingCache(false);
      setConfirmClearCacheOpen(false);
    }
  };

  const handleClearPins = () => {
    clearPinnedOrgIds();
    setPinnedCount(0);
    setConfirmClearPinsOpen(false);
    onShowToast("Đã bỏ ghim tất cả tổ chức.", "info");
  };

  const handleExportSettings = () => {
    try {
      const payload = {
        app: "HikariLab",
        version: 1,
        exported_at: new Date().toISOString(),
        themeMode: getSavedThemePreference(),
        settings,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "hikarilab-settings.json";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onShowToast("Đã xuất tệp cài đặt hikarilab-settings.json.");
    } catch {
      onShowToast("Không thể xuất tệp cài đặt.", "error");
    }
  };

  const handleImportSettings = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const record =
        parsed && typeof parsed === "object"
          ? (parsed as Record<string, unknown>)
          : null;
      if (!record) {
        onShowToast("Tệp cài đặt JSON không hợp lệ.", "error");
        return;
      }
      const candidateSettings =
        record.settings && typeof record.settings === "object"
          ? record.settings
          : record;
      const sanitized = sanitizeSystemSettings(candidateSettings);
      replaceSettings(sanitized);
      onApplyDefaultLayout?.(sanitized.compactCards ? "grid" : "list");

      if (
        record.themeMode === "light" ||
        record.themeMode === "dark" ||
        record.themeMode === "system"
      ) {
        setTheme(record.themeMode);
      }
      onShowToast("Đã nhập và áp dụng cấu hình cài đặt thành công.");
    } catch {
      onShowToast("Không thể đọc tệp JSON cài đặt.", "error");
    }
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      const ok = await resetSyncedUserSettings({ preservePinnedOrgs: true });
      onApplyDefaultLayout?.(
        DEFAULT_SYSTEM_SETTINGS.compactCards ? "grid" : "list"
      );
      setConfirmResetOpen(false);
      if (ok) {
        onShowToast(
          "Đã khôi phục toàn bộ cài đặt về mặc định và đồng bộ tài khoản.",
          "info"
        );
      } else {
        onShowToast(
          "Đã khôi phục cục bộ nhưng chưa đồng bộ được lên máy chủ.",
          "error"
        );
      }
    } finally {
      setResetting(false);
    }
  };

  const handleManualSync = async () => {
    const ok = await syncUserSettingsNow();
    if (ok) {
      onShowToast("Đã đồng bộ cài đặt qua tài khoản.");
    } else {
      onShowToast("Đồng bộ cài đặt thất bại. Vui lòng thử lại.", "error");
    }
  };

  const handleRefreshSession = async () => {
    setRefreshingSession(true);
    try {
      const res = await AuthApi.refresh();
      if (res.success && res.data?.access_token) {
        localStorage.setItem(ACCESS_TOKEN, res.data.access_token);
        if (res.data.refresh_token) {
          localStorage.setItem(REFRESH_TOKEN, res.data.refresh_token);
        }
        setTokenExpiryMs(parseTokenExpiryMs(res.data.access_token));
        onShowToast("Đã làm mới phiên đăng nhập thành công.");
      } else {
        onShowToast(res.message || "Không thể làm mới phiên.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Làm mới phiên thất bại.",
        "error"
      );
    } finally {
      setRefreshingSession(false);
    }
  };

  const dateTimePreview = useMemo(
    () =>
      formatDateTimePreview(
        previewDate,
        settings.dateFormat,
        settings.timeFormat
      ),
    [previewDate, settings.dateFormat, settings.timeFormat]
  );

  const capabilities = useMemo(() => {
    if (typeof window === "undefined") {
      return [];
    }
    const hasCamera = Boolean(navigator.mediaDevices?.getUserMedia);
    const hasNotif = "Notification" in window;
    const hasAudio = Boolean(
      window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
    );
    const hasClipboard = Boolean(navigator.clipboard?.writeText);
    const hasStorage = (() => {
      try {
        const testKey = "__hikarilab_probe__";
        localStorage.setItem(testKey, "1");
        localStorage.removeItem(testKey);
        return true;
      } catch {
        return false;
      }
    })();

    return [
      { label: "Camera quét QR", ok: hasCamera },
      { label: "Thông báo trình duyệt", ok: hasNotif },
      { label: "Âm báo quét QR (Web Audio)", ok: hasAudio },
      { label: "Sao chép Clipboard", ok: hasClipboard },
      { label: "Lưu trữ cục bộ (LocalStorage)", ok: hasStorage },
    ];
  }, []);

  const visibleSections = useMemo(() => {
    const q = searchQuery.trim();
    return SECTION_ITEMS.filter((sec) => {
      if (q) {
        return matchesQuery(q, sec.id, `${sec.label} ${sec.description}`);
      }
      return activeSection === "all" || activeSection === sec.id;
    });
  }, [activeSection, searchQuery]);

  const modifiedCount = useMemo(() => {
    let count = 0;
    const keys = Object.keys(DEFAULT_SYSTEM_SETTINGS) as Array<
      keyof SystemSettings
    >;
    for (const key of keys) {
      if (settings[key] !== DEFAULT_SYSTEM_SETTINGS[key]) {
        count += 1;
      }
    }
    if (preference !== "system") count += 1;
    return count;
  }, [settings, preference]);

  const customContrast = useMemo(
    () => computeAccessibleAccent(settings.customAccentHex, theme),
    [settings.customAccentHex, theme]
  );

  const handleSelectCustomHex = (rawHex: string, notify = false) => {
    const normalized = rawHex.trim().toUpperCase();
    if (!isValidHexColor(normalized)) {
      setHexDraft(normalized);
      setHexError("Nhập mã màu hợp lệ dạng #RRGGBB (VD: #0EA5E9).");
      return;
    }
    setHexDraft(null);
    setHexError(null);
    updateSettings({ accentColor: "custom", customAccentHex: normalized });
    if (notify) {
      onShowToast(`Đã áp dụng màu nhấn ${normalized}.`, "info");
    }
  };

  const apiOrigin = import.meta.env.VITE_API_URL || "Proxy cùng nguồn (/api)";

  return (
    <div className="mx-auto max-w-content space-y-5 pb-10">
      <PageHeader
        title="Cài đặt hệ thống"
        description="Tùy chỉnh giao diện, hiển thị, mặc định quy trình, thông báo, đồng bộ và dữ liệu tài khoản trên mọi thiết bị"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {modifiedCount > 0 && (
              <Badge tone="info" icon="sliders">
                {modifiedCount} tùy chỉnh
              </Badge>
            )}
            <Button
              variant="outlined"
              size="sm"
              icon="refresh"
              loading={syncStatus.state === "syncing"}
              onClick={() => void handleManualSync()}
            >
              Đồng bộ ngay
            </Button>
            <Button
              variant="outlined"
              size="sm"
              icon="lock_reset"
              onClick={() => setConfirmResetOpen(true)}
            >
              Khôi phục mặc định
            </Button>
            <Button
              variant="outlined"
              size="sm"
              icon="arrow_back"
              onClick={onBack}
            >
              Tổng quan
            </Button>
          </div>
        }
      />

      {/* Account Sync Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-ui-card border border-hairline bg-surface px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-ui-callout">
          <Badge
            tone={
              syncStatus.state === "synced"
                ? "success"
                : syncStatus.state === "syncing"
                ? "info"
                : syncStatus.state === "error"
                ? "danger"
                : syncStatus.state === "offline"
                ? "warning"
                : "neutral"
            }
            icon={
              syncStatus.state === "synced"
                ? "check_circle"
                : syncStatus.state === "syncing"
                ? "refresh"
                : syncStatus.state === "error"
                ? "error"
                : syncStatus.state === "offline"
                ? "warning"
                : "schedule"
            }
          >
            {syncStatus.state === "synced"
              ? "Đã đồng bộ tài khoản"
              : syncStatus.state === "syncing"
              ? "Đang đồng bộ…"
              : syncStatus.state === "error"
              ? "Lỗi đồng bộ"
              : syncStatus.state === "offline"
              ? "Ngoại tuyến"
              : "Chưa đồng bộ"}
          </Badge>
          {syncStatus.error ? (
            <span className="text-danger-text">{syncStatus.error}</span>
          ) : (
            <span className="tabular-nums text-ink-2">
              {syncStatus.lastSyncedAt
                ? `Cập nhật gần nhất: ${formatDateTimeSetting(syncStatus.lastSyncedAt)}${
                    syncStatus.version > 0 ? ` · Phiên bản #${syncStatus.version}` : ""
                  }`
                : "Thay đổi sẽ tự động lưu lên tài khoản khi đăng nhập."}
            </span>
          )}
        </div>
        <span className="text-ui-caption text-ink-3">
          Quyền thông báo trình duyệt được cấp riêng trên từng thiết bị
        </span>
      </div>

      {/* Search + Mobile Category Chips */}
      <div className="flex flex-col gap-3 lg:hidden">
        <SearchField
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Tìm cài đặt (màu nhấn, QR, phân trang, đồng bộ…)"
        />
        {!searchQuery.trim() && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSection("all")}
              className={cn(
                "cursor-pointer rounded-ui-control px-2.5 py-1.5 text-ui-callout font-medium transition-colors",
                activeSection === "all"
                  ? "bg-accent/[0.12] text-accent-strong"
                  : "border border-hairline bg-surface text-ink-2 hover:bg-ink/[0.04]"
              )}
            >
              Tất cả
            </button>
            {SECTION_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-ui-control px-2.5 py-1.5 text-ui-callout font-medium transition-colors",
                  activeSection === item.id
                    ? "bg-accent/[0.12] text-accent-strong"
                    : "border border-hairline bg-surface text-ink-2 hover:bg-ink/[0.04]"
                )}
              >
                <Icon name={item.icon} size={14} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Desktop Category Rail */}
        <aside className="hidden space-y-3 lg:sticky lg:top-16 lg:block">
          <SearchField
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Tìm cài đặt…"
          />

          <UICard padded={false} className="p-1.5">
            <nav aria-label="Danh mục cài đặt" className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveSection("all");
                }}
                aria-current={
                  !searchQuery.trim() && activeSection === "all"
                    ? "true"
                    : undefined
                }
                className={cn(
                  "flex w-full cursor-pointer items-center gap-2.5 rounded-ui-control px-2.5 py-2 text-left text-ui-callout font-medium transition-colors",
                  !searchQuery.trim() && activeSection === "all"
                    ? "bg-accent/[0.1] text-accent-strong"
                    : "text-ink-2 hover:bg-ink/[0.05] hover:text-ink"
                )}
              >
                <Icon name="apps" size={16} />
                <span className="flex-1 truncate">Tất cả cài đặt</span>
              </button>

              {SECTION_ITEMS.map((item) => {
                const isActive =
                  !searchQuery.trim() && activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveSection(item.id);
                    }}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-2.5 rounded-ui-control px-2.5 py-2 text-left text-ui-callout font-medium transition-colors",
                      isActive
                        ? "bg-accent/[0.1] text-accent-strong"
                        : "text-ink-2 hover:bg-ink/[0.05] hover:text-ink"
                    )}
                  >
                    <Icon name={item.icon} size={16} />
                    <span className="flex-1 truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </UICard>

          <p className="px-2 text-ui-caption leading-relaxed text-ink-3">
            Cài đặt được lưu cục bộ để áp dụng ngay và tự động đồng bộ qua tài
            khoản trên mọi thiết bị.
          </p>
        </aside>

        {/* Settings Panels */}
        <div className="min-w-0 space-y-5">
          {visibleSections.length === 0 && (
            <UICard>
              <EmptyState
                icon="search_off"
                title="Không tìm thấy cài đặt phù hợp"
                description={`Không có tùy chọn nào khớp với "${searchQuery}". Hãy thử từ khóa khác.`}
                actions={
                  <Button variant="outlined" onClick={() => setSearchQuery("")}>
                    Xóa từ khóa
                  </Button>
                }
              />
            </UICard>
          )}

          {/* 1. Appearance & Accessibility */}
          {visibleSections.some((s) => s.id === "appearance") && (
            <UICard padded={false} className="overflow-hidden">
              <div className="border-b border-hairline px-card-ui py-4">
                <UICardHeader
                  title="Giao diện & Trợ năng"
                  caption="Chủ đề màu sắc, điểm nhấn, tỷ lệ hiển thị và tùy chọn tiếp cận"
                  className="mb-0"
                />
              </div>

              <div className="divide-y divide-hairline">
                {/* Theme 3-way */}
                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Chủ đề giao diện
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Chọn sáng, tối hoặc tự động theo thiết lập hệ điều hành
                      (hiện tại:{" "}
                      {theme === "dark" ? "Tối" : "Sáng"}).
                    </p>
                  </div>
                  <SegmentedControl<ThemePreference>
                    aria-label="Chủ đề giao diện"
                    size="sm"
                    value={preference}
                    onChange={handleThemeChange}
                    options={[
                      { value: "light", label: "Sáng" },
                      { value: "dark", label: "Tối" },
                      { value: "system", label: "Hệ thống" },
                    ]}
                  />
                </div>

                {/* Accent color */}
                <div className="space-y-3 p-card-ui">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="text-ui-body font-medium text-ink">
                        Màu nhấn giao diện
                      </div>
                      <p className="text-ui-callout text-ink-2">
                        Chọn bảng màu có sẵn hoặc tự chọn mã màu thủ công (tự
                        cân chỉnh tương phản dễ đọc).
                      </p>
                    </div>
                    <div
                      role="radiogroup"
                      aria-label="Màu nhấn giao diện"
                      className="flex flex-wrap items-center gap-2"
                    >
                      {ACCENT_OPTIONS.map((opt) => {
                        const selected = settings.accentColor === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() =>
                              handlePatch(
                                { accentColor: opt.value },
                                `Đã chuyển màu nhấn sang ${opt.label}.`
                              )
                            }
                            className={cn(
                              "inline-flex cursor-pointer items-center gap-2 rounded-ui-control border px-2.5 py-1.5 text-ui-callout font-medium transition-colors",
                              selected
                                ? "border-accent-strong bg-accent/[0.08] text-ink"
                                : "border-hairline-strong bg-surface text-ink-2 hover:bg-ink/[0.04] hover:text-ink"
                            )}
                          >
                            <span
                              data-accent={opt.value}
                              aria-hidden="true"
                              className="size-3.5 rounded-pill bg-accent-fill"
                            />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        role="radio"
                        aria-checked={settings.accentColor === "custom"}
                        onClick={() =>
                          handlePatch(
                            { accentColor: "custom" },
                            `Đã bật màu nhấn tùy chọn (${settings.customAccentHex}).`
                          )
                        }
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-2 rounded-ui-control border px-2.5 py-1.5 text-ui-callout font-medium transition-colors",
                          settings.accentColor === "custom"
                            ? "border-accent-strong bg-accent/[0.08] text-ink"
                            : "border-hairline-strong bg-surface text-ink-2 hover:bg-ink/[0.04] hover:text-ink"
                        )}
                      >
                        {settings.accentColor === "custom" ? (
                          <span
                            aria-hidden="true"
                            className="size-3.5 rounded-pill bg-accent-fill ring-1 ring-inset ring-hairline-strong"
                          />
                        ) : (
                          <Icon name="sliders" size={14} className="text-ink-3" />
                        )}
                        <span>Tùy chọn</span>
                      </button>
                    </div>
                  </div>

                  {settings.accentColor === "custom" && (
                    <div className="space-y-2.5 rounded-ui-control border border-hairline bg-canvas-subtle p-3.5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <label className="inline-flex cursor-pointer items-center gap-2">
                            <span className="sr-only">Chọn màu nhấn thủ công</span>
                            <input
                              type="color"
                              value={settings.customAccentHex}
                              onChange={(e) =>
                                handleSelectCustomHex(e.target.value, false)
                              }
                              aria-label="Bộ chọn màu nhấn thủ công"
                              className="h-8 w-11 cursor-pointer rounded-ui-control border border-hairline-strong bg-surface p-0.5"
                            />
                          </label>

                          <div className="flex items-center gap-1.5">
                            <label
                              htmlFor="custom-accent-hex-input"
                              className="text-ui-caption text-ink-2"
                            >
                              Mã HEX
                            </label>
                            <input
                              id="custom-accent-hex-input"
                              type="text"
                              value={displayedHex}
                              spellCheck={false}
                              maxLength={7}
                              placeholder="#RRGGBB"
                              onChange={(e) => {
                                const raw = e.target.value;
                                const prefixed =
                                  raw && !raw.startsWith("#") ? `#${raw}` : raw;
                                handleSelectCustomHex(prefixed, false);
                              }}
                              onBlur={() => {
                                setHexDraft(null);
                                setHexError(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && isValidHexColor(displayedHex)) {
                                  handleSelectCustomHex(displayedHex, true);
                                }
                              }}
                              className="h-8 w-28 rounded-ui-control border border-hairline-strong bg-surface px-2.5 font-mono text-ui-callout text-ink focus:outline-none focus:ring-2 focus:ring-accent-strong"
                            />
                          </div>

                          <span
                            title={`Độ tương phản chữ liên kết: ${customContrast.strongContrast.toFixed(1)}:1 · Nút chính: ${customContrast.fillContrast.toFixed(1)}:1`}
                          >
                            <Badge
                              tone={
                                customContrast.strongContrast >= 4.5 &&
                                customContrast.fillContrast >= 4.5
                                  ? "success"
                                  : "warning"
                              }
                              mono
                            >
                              Tương phản {customContrast.strongContrast.toFixed(1)}:1
                            </Badge>
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-ui-callout font-medium text-accent-strong">
                            Liên kết mẫu
                          </span>
                          <span className="inline-flex h-7 items-center rounded-ui-control bg-accent-fill px-3 text-ui-caption font-medium text-accent-ink">
                            Nút chính
                          </span>
                        </div>
                      </div>

                      {hexError && (
                        <p
                          role="alert"
                          className="text-ui-caption text-danger-text"
                        >
                          {hexError}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Font scale */}
                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Cỡ chữ giao diện
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Điều chỉnh tỷ lệ chữ toàn ứng dụng cho dễ đọc hoặc xem
                      nhiều thông tin hơn.
                    </p>
                  </div>
                  <SegmentedControl<FontScale>
                    aria-label="Cỡ chữ giao diện"
                    size="sm"
                    value={settings.fontScale}
                    onChange={(val) => handlePatch({ fontScale: val })}
                    options={[
                      { value: "sm", label: "Nhỏ" },
                      { value: "md", label: "Chuẩn" },
                      { value: "lg", label: "Lớn" },
                    ]}
                  />
                </div>

                {/* Table density */}
                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Mật độ bảng dữ liệu
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Thay đổi chiều cao dòng cho bảng phòng thí nghiệm, thiết
                      bị, phiếu mượn và thành viên.
                    </p>
                  </div>
                  <SegmentedControl<TableDensity>
                    aria-label="Mật độ bảng dữ liệu"
                    size="sm"
                    value={settings.tableDensity}
                    onChange={(val) => handlePatch({ tableDensity: val })}
                    options={[
                      { value: "compact", label: "Gọn" },
                      { value: "default", label: "Chuẩn" },
                      { value: "comfy", label: "Thoải mái" },
                    ]}
                  />
                </div>

                {/* Org layout */}
                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Bố cục danh sách tổ chức mặc định
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Chọn kiểu hiển thị khi mở trang tổng quan không gian làm
                      việc.
                    </p>
                  </div>
                  <SegmentedControl<"list" | "grid">
                    aria-label="Bố cục danh sách tổ chức mặc định"
                    size="sm"
                    value={settings.compactCards ? "grid" : "list"}
                    onChange={(val) =>
                      handlePatch({ compactCards: val === "grid" })
                    }
                    options={[
                      { value: "list", label: "Danh sách" },
                      { value: "grid", label: "Lưới thẻ" },
                    ]}
                  />
                </div>

                <div className="p-card-ui">
                  <Switch
                    checked={settings.sidebarDefaultOpen}
                    onChange={(checked) =>
                      handlePatch({ sidebarDefaultOpen: checked })
                    }
                    label="Mở sẵn thanh điều hướng trên máy tính"
                    description="Tự động mở rộng menu bên trái khi tải ứng dụng trên màn hình lớn."
                  />
                </div>

                <div className="p-card-ui">
                  <Switch
                    checked={settings.highContrast}
                    onChange={(checked) =>
                      handlePatch({ highContrast: checked })
                    }
                    label="Tăng độ tương phản (High Contrast)"
                    description="Làm đậm đường viền, nhãn phụ và màu trạng thái để dễ quan sát hơn."
                  />
                </div>

                <div className="p-card-ui">
                  <Switch
                    checked={settings.reduceMotion}
                    onChange={(checked) =>
                      handlePatch({ reduceMotion: checked })
                    }
                    label="Giảm hiệu ứng chuyển động"
                    description="Tắt hoặc rút gọn hoạt ảnh chuyển cảnh và hiệu ứng tải shimmer."
                  />
                </div>
              </div>
            </UICard>
          )}

          {/* 2. Navigation & Lists */}
          {visibleSections.some((s) => s.id === "navigation") && (
            <UICard padded={false} className="overflow-hidden">
              <div className="border-b border-hairline px-card-ui py-4">
                <UICardHeader
                  title="Điều hướng & Danh sách"
                  caption="Thiết lập mặc định khi đăng nhập, bộ lọc, sắp xếp và phân trang"
                  className="mb-0"
                />
              </div>

              <div className="divide-y divide-hairline">
                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Trang mở sau khi đăng nhập
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Áp dụng khi đăng nhập trực tiếp mà không có đường dẫn chuyển
                      tiếp trước đó.
                    </p>
                  </div>
                  <div className="w-full sm:w-56">
                    <Select
                      size="sm"
                      aria-label="Trang mở sau khi đăng nhập"
                      value={settings.defaultLandingRoute}
                      onChange={(e) =>
                        handlePatch({
                          defaultLandingRoute: e.target
                            .value as DefaultLandingRoute,
                        })
                      }
                      options={[
                        { value: "/", label: "Tổng quan & Tổ chức" },
                        { value: "/borrows", label: "Phiếu mượn thiết bị" },
                        { value: "/bookings", label: "Phiếu đặt phòng lab" },
                        { value: "/requests", label: "Yêu cầu gia nhập" },
                        { value: "/invites", label: "Lời mời tham gia" },
                      ]}
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Số mục mặc định mỗi trang
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Áp dụng khi mở các danh sách tổ chức, phòng, thiết bị,
                      thành viên, phiếu mượn/đặt và nhật ký.
                    </p>
                  </div>
                  <SegmentedControl<"10" | "20" | "50">
                    aria-label="Số mục mặc định mỗi trang"
                    size="sm"
                    value={String(settings.defaultPageSize) as "10" | "20" | "50"}
                    onChange={(val) =>
                      handlePatch({
                        defaultPageSize: Number(val) as PageSizeOption,
                      })
                    }
                    options={[
                      { value: "10", label: "10" },
                      { value: "20", label: "20" },
                      { value: "50", label: "50" },
                    ]}
                  />
                </div>

                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Sắp xếp tổ chức mặc định
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Thứ tự mặc định của danh sách tổ chức trên trang tổng quan.
                    </p>
                  </div>
                  <div className="w-full sm:w-56">
                    <Select
                      size="sm"
                      aria-label="Sắp xếp tổ chức mặc định"
                      value={settings.defaultOrgSort}
                      onChange={(e) =>
                        handlePatch({
                          defaultOrgSort: e.target.value as DefaultOrgSort,
                        })
                      }
                      options={[
                        { value: "name", label: "Tên A–Z" },
                        { value: "members", label: "Số lượng thành viên" },
                        { value: "joined_at", label: "Mới tham gia" },
                      ]}
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Bộ lọc vai trò tổ chức mặc định
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Nhóm tổ chức được chọn sẵn khi truy cập không gian cá nhân.
                    </p>
                  </div>
                  <div className="w-full sm:w-56">
                    <Select
                      size="sm"
                      aria-label="Bộ lọc vai trò tổ chức mặc định"
                      value={settings.defaultOrgFilter}
                      onChange={(e) =>
                        handlePatch({
                          defaultOrgFilter: e.target.value as DefaultOrgFilter,
                        })
                      }
                      options={[
                        { value: "all", label: "Tất cả tổ chức" },
                        { value: "managed", label: "Tổ chức tôi quản lý" },
                        { value: "joined", label: "Tổ chức là thành viên" },
                      ]}
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Phạm vi phiếu trong tổ chức mặc định
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Áp dụng khi mở tab Phiếu mượn thiết bị và Phiếu đặt phòng
                      bên trong tổ chức.
                    </p>
                  </div>
                  <SegmentedControl<DefaultWorkflowScope>
                    aria-label="Phạm vi phiếu mặc định"
                    size="sm"
                    value={settings.defaultWorkflowScope}
                    onChange={(val) =>
                      handlePatch({ defaultWorkflowScope: val })
                    }
                    options={[
                      { value: "AUTO", label: "Theo vai trò" },
                      { value: "MINE", label: "Chỉ của tôi" },
                    ]}
                  />
                </div>

                <div className="p-card-ui">
                  <Switch
                    checked={settings.showPendingBadges}
                    onChange={(checked) =>
                      handlePatch({ showPendingBadges: checked })
                    }
                    label="Hiển thị bộ đếm yêu cầu chờ duyệt"
                    description="Hiện số lượng yêu cầu gia nhập chờ duyệt trên thanh điều hướng, dải cảnh báo và thẻ tổ chức."
                  />
                </div>

                <div className="p-card-ui">
                  <Switch
                    checked={settings.showNavCounts}
                    onChange={(checked) =>
                      handlePatch({ showNavCounts: checked })
                    }
                    label="Hiển thị số lượng mục trên thanh điều hướng"
                    description="Hiện bộ đếm phòng lab, thiết bị, thành viên và phiếu đang mở cạnh tên mục menu."
                  />
                </div>

                <div className="p-card-ui">
                  <Switch
                    checked={settings.enableCommandPaletteShortcut}
                    onChange={(checked) =>
                      handlePatch({ enableCommandPaletteShortcut: checked })
                    }
                    label="Bật phím tắt tìm kiếm nhanh (Ctrl/Cmd + K)"
                    description="Cho phép nhấn Ctrl + K hoặc Cmd + K để mở bảng tìm kiếm và điều hướng nhanh."
                  />
                </div>
              </div>
            </UICard>
          )}

          {/* 3. Date & Time Format */}
          {visibleSections.some((s) => s.id === "format") && (
            <UICard padded={false} className="overflow-hidden">
              <div className="border-b border-hairline px-card-ui py-4">
                <UICardHeader
                  title="Định dạng ngày giờ"
                  caption="Áp dụng đồng nhất cho lịch đặt phòng, hạn trả thiết bị, lời mời và nhật ký hoạt động"
                  className="mb-0"
                />
              </div>

              <div className="divide-y divide-hairline">
                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Định dạng ngày
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Chọn chuẩn ngày Việt Nam, quốc tế hoặc ISO khoa học.
                    </p>
                  </div>
                  <SegmentedControl<DateFormatOption>
                    aria-label="Định dạng ngày"
                    size="sm"
                    value={settings.dateFormat}
                    onChange={(val) => handlePatch({ dateFormat: val })}
                    options={[
                      { value: "dd/MM/yyyy", label: "DD/MM/YYYY" },
                      { value: "MM/dd/yyyy", label: "MM/DD/YYYY" },
                      { value: "yyyy-MM-dd", label: "YYYY-MM-DD" },
                    ]}
                  />
                </div>

                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Định dạng giờ
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Chọn hiển thị đồng hồ 24 giờ hoặc 12 giờ (AM/PM).
                    </p>
                  </div>
                  <SegmentedControl<TimeFormatOption>
                    aria-label="Định dạng giờ"
                    size="sm"
                    value={settings.timeFormat}
                    onChange={(val) => handlePatch({ timeFormat: val })}
                    options={[
                      { value: "24h", label: "24 giờ" },
                      { value: "12h", label: "12 giờ" },
                    ]}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 bg-canvas-subtle p-card-ui">
                  <span className="text-ui-callout text-ink-2">
                    Xem trước hiển thị
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="neutral" mono>
                      {dateTimePreview.date}
                    </Badge>
                    <Badge tone="info" mono>
                      {dateTimePreview.dateTime}
                    </Badge>
                  </div>
                </div>
              </div>
            </UICard>
          )}

          {/* 4. Workflow & QR */}
          {visibleSections.some((s) => s.id === "workflow_qr") && (
            <UICard padded={false} className="overflow-hidden">
              <div className="border-b border-hairline px-card-ui py-4">
                <UICardHeader
                  title="Mượn/Trả, Đặt phòng & Mã QR"
                  caption="Gợi ý khung thời gian mặc định khi tạo phiếu và cấu hình quét/in tem mã QR"
                  className="mb-0"
                />
              </div>

              <div className="divide-y divide-hairline">
                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Độ trễ thời điểm bắt đầu mặc định
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Tự điền thời gian bắt đầu sau thời điểm hiện tại khi mở
                      biểu mẫu mượn hoặc đặt phòng.
                    </p>
                  </div>
                  <SegmentedControl<"15" | "30" | "60">
                    aria-label="Độ trễ bắt đầu mặc định"
                    size="sm"
                    value={
                      String(settings.defaultStartOffsetMinutes) as
                        | "15"
                        | "30"
                        | "60"
                    }
                    onChange={(val) =>
                      handlePatch({
                        defaultStartOffsetMinutes: Number(
                          val
                        ) as StartOffsetMinutes,
                      })
                    }
                    options={[
                      { value: "15", label: "+15 phút" },
                      { value: "30", label: "+30 phút" },
                      { value: "60", label: "+60 phút" },
                    ]}
                  />
                </div>

                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Thời lượng đặt phòng mặc định
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Khoảng thời gian gợi ý khi tạo phiếu đăng ký sử dụng phòng
                      thí nghiệm.
                    </p>
                  </div>
                  <div className="w-full sm:w-48">
                    <Select
                      size="sm"
                      aria-label="Thời lượng đặt phòng mặc định"
                      value={String(settings.defaultBookingDurationHours)}
                      onChange={(e) =>
                        handlePatch({
                          defaultBookingDurationHours: Number(
                            e.target.value
                          ) as BookingDurationHours,
                        })
                      }
                      options={[
                        { value: "1", label: "1 giờ" },
                        { value: "2", label: "2 giờ" },
                        { value: "4", label: "4 giờ" },
                        { value: "8", label: "8 giờ" },
                      ]}
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Thời lượng mượn thiết bị mặc định
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Hạn trả gợi ý khi tạo phiếu đăng ký mượn thiết bị.
                    </p>
                  </div>
                  <div className="w-full sm:w-48">
                    <Select
                      size="sm"
                      aria-label="Thời lượng mượn thiết bị mặc định"
                      value={String(settings.defaultBorrowDurationHours)}
                      onChange={(e) =>
                        handlePatch({
                          defaultBorrowDurationHours: Number(
                            e.target.value
                          ) as BorrowDurationHours,
                        })
                      }
                      options={[
                        { value: "2", label: "2 giờ" },
                        { value: "4", label: "4 giờ" },
                        { value: "24", label: "1 ngày (24 giờ)" },
                        { value: "72", label: "3 ngày" },
                        { value: "168", label: "7 ngày" },
                      ]}
                    />
                  </div>
                </div>

                <div className="p-card-ui">
                  <Switch
                    checked={settings.confirmBeforeCancel}
                    onChange={(checked) =>
                      handlePatch({ confirmBeforeCancel: checked })
                    }
                    label="Hỏi xác nhận trước khi hủy phiếu / yêu cầu"
                    description="Hiển thị hộp thoại xác nhận khi hủy yêu cầu gia nhập, phiếu mượn thiết bị hoặc phiếu đặt phòng của bạn."
                  />
                </div>

                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Chế độ mở mặc định trình quét QR
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Hữu ích khi sử dụng máy tính không có webcam để mở sẵn tab
                      ảnh QR hoặc nhập mã.
                    </p>
                  </div>
                  <SegmentedControl<QrScanModeOption>
                    aria-label="Chế độ mở mặc định trình quét QR"
                    size="sm"
                    value={settings.defaultQrScanMode}
                    onChange={(val) => handlePatch({ defaultQrScanMode: val })}
                    options={[
                      { value: "camera", label: "Camera" },
                      { value: "image", label: "Ảnh QR" },
                      { value: "manual", label: "Nhập mã" },
                    ]}
                  />
                </div>

                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Mức sửa lỗi khi tạo & in tem QR
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Mức Q/H giúp tem chịu trầy xước, bụi hoặc hóa chất trong
                      môi trường phòng lab tốt hơn.
                    </p>
                  </div>
                  <SegmentedControl<QrErrorCorrectionOption>
                    aria-label="Mức sửa lỗi mã QR"
                    size="sm"
                    value={settings.qrErrorCorrectionLevel}
                    onChange={(val) =>
                      handlePatch({ qrErrorCorrectionLevel: val })
                    }
                    options={[
                      { value: "M", label: "M (15%)" },
                      { value: "Q", label: "Q (25%)" },
                      { value: "H", label: "H (30%)" },
                    ]}
                  />
                </div>

                <div className="p-card-ui">
                  <Switch
                    checked={settings.qrStickerShowUuid}
                    onChange={(checked) =>
                      handlePatch({ qrStickerShowUuid: checked })
                    }
                    label="Hiển thị chuỗi mã UUID trên tem QR in/tải về"
                    description="In kèm mã định danh UUID ở cuối tem để nhập tay khi không quét được camera."
                  />
                </div>

                <div className="p-card-ui">
                  <Switch
                    checked={settings.qrScanFeedback}
                    onChange={(checked) =>
                      handlePatch({ qrScanFeedback: checked })
                    }
                    label="Phản hồi âm thanh & rung khi quét QR thành công"
                    description="Phát tiếng bíp nhẹ và rung ngắn (nếu thiết bị hỗ trợ) khi camera nhận diện mã QR."
                  />
                </div>
              </div>
            </UICard>
          )}

          {/* 5. Notifications & Sync */}
          {visibleSections.some((s) => s.id === "notifications") && (
            <UICard padded={false} className="overflow-hidden">
              <div className="border-b border-hairline px-card-ui py-4">
                <UICardHeader
                  title="Thông báo & Đồng bộ dữ liệu"
                  caption="Cấu hình phản hồi nhanh, lọc thông báo và chu kỳ tự động làm mới dữ liệu"
                  className="mb-0"
                />
              </div>

              <div className="divide-y divide-hairline">
                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Thời gian tự đóng thông báo nhanh (Toast)
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Chọn thời lượng hiển thị thông báo nổi hoặc giữ lại tới khi
                      tự bấm đóng.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <SegmentedControl<"3" | "5" | "8" | "0">
                      aria-label="Thời gian tự đóng toast"
                      size="sm"
                      value={
                        String(settings.toastDurationSec) as
                          | "3"
                          | "5"
                          | "8"
                          | "0"
                      }
                      onChange={(val) =>
                        handlePatch({
                          toastDurationSec: Number(val) as ToastDurationSec,
                        })
                      }
                      options={[
                        { value: "3", label: "3s" },
                        { value: "5", label: "5s" },
                        { value: "8", label: "8s" },
                        { value: "0", label: "Giữ lại" },
                      ]}
                    />
                    <Button
                      variant="outlined"
                      size="sm"
                      onClick={() =>
                        onShowToast(
                          "Đây là thông báo nhanh theo thời gian bạn đã chọn.",
                          "success"
                        )
                      }
                    >
                      Xem thử
                    </Button>
                  </div>
                </div>

                <div className="p-card-ui">
                  <Switch
                    checked={settings.notifUnreadOnlyDefault}
                    onChange={(checked) =>
                      handlePatch({ notifUnreadOnlyDefault: checked })
                    }
                    label="Mặc định chỉ lọc thông báo chưa đọc"
                    description="Khi mở hộp chuông thông báo, bật sẵn bộ lọc Chưa đọc."
                  />
                </div>

                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Chu kỳ kiểm tra thông báo mới
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Tần suất hỏi số lượng thông báo chưa đọc từ máy chủ.
                    </p>
                  </div>
                  <div className="w-full sm:w-48">
                    <Select
                      size="sm"
                      aria-label="Chu kỳ kiểm tra thông báo mới"
                      value={String(settings.notifPollIntervalSec)}
                      onChange={(e) =>
                        handlePatch({
                          notifPollIntervalSec: Number(
                            e.target.value
                          ) as NotifPollIntervalSec,
                        })
                      }
                      options={[
                        { value: "0", label: "Tắt tự động" },
                        { value: "15", label: "Mỗi 15 giây" },
                        { value: "30", label: "Mỗi 30 giây" },
                        { value: "60", label: "Mỗi 1 phút" },
                        { value: "120", label: "Mỗi 2 phút" },
                      ]}
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="text-ui-body font-medium text-ink">
                      Chu kỳ tự làm mới dữ liệu danh sách
                    </div>
                    <p className="text-ui-callout text-ink-2">
                      Áp dụng cho tổng quan cá nhân, danh sách phiếu mượn và đặt
                      phòng đang mở.
                    </p>
                  </div>
                  <div className="w-full sm:w-48">
                    <Select
                      size="sm"
                      aria-label="Chu kỳ tự làm mới dữ liệu"
                      value={String(settings.dataRefreshIntervalSec)}
                      onChange={(e) =>
                        handlePatch({
                          dataRefreshIntervalSec: Number(
                            e.target.value
                          ) as DataRefreshIntervalSec,
                        })
                      }
                      options={[
                        { value: "0", label: "Tắt tự động" },
                        { value: "30", label: "Mỗi 30 giây" },
                        { value: "60", label: "Mỗi 1 phút" },
                        { value: "120", label: "Mỗi 2 phút" },
                        { value: "300", label: "Mỗi 5 phút" },
                      ]}
                    />
                  </div>
                </div>

                <div className="p-card-ui">
                  <Switch
                    checked={settings.pausePollingWhenHidden}
                    onChange={(checked) =>
                      handlePatch({ pausePollingWhenHidden: checked })
                    }
                    label="Tạm dừng đồng bộ khi tab trình duyệt ẩn"
                    description="Giảm băng thông và pin khi bạn chuyển sang cửa sổ hoặc tab khác."
                  />
                </div>

                <div className="p-card-ui">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <Switch
                        checked={
                          settings.browserNotificationsEnabled &&
                          notifPermission === "granted"
                        }
                        disabled={notifPermission === "unsupported"}
                        onChange={(checked) =>
                          void handleToggleBrowserNotifications(checked)
                        }
                        label={
                          <span className="inline-flex flex-wrap items-center gap-2">
                            <span>Thông báo màn hình trình duyệt</span>
                            <Badge
                              tone={
                                notifPermission === "granted"
                                  ? "success"
                                  : notifPermission === "denied"
                                  ? "danger"
                                  : "neutral"
                              }
                            >
                              {notifPermission === "granted"
                                ? "Đã cấp quyền"
                                : notifPermission === "denied"
                                ? "Bị chặn"
                                : notifPermission === "unsupported"
                                ? "Không hỗ trợ"
                                : "Chưa cấp quyền"}
                            </Badge>
                          </span>
                        }
                        description="Hiển thị thông báo hệ thống khi có thông báo mới trong lúc tab đang ở nền."
                      />
                    </div>
                  </div>
                </div>
              </div>
            </UICard>
          )}

          {/* 6. Local Data, Session & System Info */}
          {visibleSections.some((s) => s.id === "data_security") && (
            <div className="space-y-app-gap">
              <UICard padded={false} className="overflow-hidden">
                <div className="border-b border-hairline px-card-ui py-4">
                  <UICardHeader
                    title="Dữ liệu cục bộ & Sao lưu cài đặt"
                    caption="Quản lý bộ nhớ đệm, tổ chức đã ghim và xuất/nhập tệp cấu hình JSON"
                    className="mb-0"
                  />
                </div>

                <div className="divide-y divide-hairline">
                  <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                    <div>
                      <div className="text-ui-body font-medium text-ink">
                        Bộ nhớ đệm truy vấn tạm thời
                      </div>
                      <p className="text-ui-callout tabular-nums text-ink-2">
                        Đang lưu {cacheStats.entries} bản ghi đệm ·{" "}
                        {cacheStats.inFlight} yêu cầu đang tải.
                      </p>
                    </div>
                    <Button
                      variant="outlined"
                      size="sm"
                      icon="refresh"
                      loading={clearingCache}
                      onClick={() => setConfirmClearCacheOpen(true)}
                    >
                      Xóa đệm & tải lại
                    </Button>
                  </div>

                  <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                    <div>
                      <div className="text-ui-body font-medium text-ink">
                        Tổ chức đã ghim lên đầu
                      </div>
                      <p className="text-ui-callout tabular-nums text-ink-2">
                        {pinnedCount > 0
                          ? `Bạn đang ghim ${pinnedCount} tổ chức (được lưu bền vững trên trình duyệt).`
                          : "Chưa có tổ chức nào được ghim."}
                      </p>
                    </div>
                    <Button
                      variant="outlined"
                      size="sm"
                      icon="push_pin"
                      disabled={pinnedCount === 0}
                      onClick={() => setConfirmClearPinsOpen(true)}
                    >
                      Bỏ ghim tất cả
                    </Button>
                  </div>

                  <div className="flex flex-col justify-between gap-3 p-card-ui sm:flex-row sm:items-center">
                    <div>
                      <div className="text-ui-body font-medium text-ink">
                        Sao lưu & khôi phục cài đặt (JSON)
                      </div>
                      <p className="text-ui-callout text-ink-2">
                        Xuất cấu hình hiện tại để dùng chung trên máy khác hoặc
                        nhập lại từ tệp sao lưu.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={importInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={(e) => void handleImportSettings(e)}
                        className="hidden"
                      />
                      <Button
                        variant="outlined"
                        size="sm"
                        icon="download"
                        onClick={handleExportSettings}
                      >
                        Xuất JSON
                      </Button>
                      <Button
                        variant="outlined"
                        size="sm"
                        icon="upload"
                        onClick={() => importInputRef.current?.click()}
                      >
                        Nhập JSON
                      </Button>
                    </div>
                  </div>
                </div>
              </UICard>

              <UICard padded={false} className="overflow-hidden">
                <div className="border-b border-hairline px-card-ui py-4">
                  <UICardHeader
                    title="Tài khoản & Phiên đăng nhập"
                    caption="Trạng thái xác thực hiện tại và lối tắt bảo mật tài khoản"
                    className="mb-0"
                  />
                </div>

                <dl className="divide-y divide-hairline px-card-ui">
                  <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-ui-callout">
                    <dt className="text-ink-2">Tài khoản</dt>
                    <dd className="flex items-center gap-2 font-medium text-ink">
                      <span>{user?.display_name || user?.username || "—"}</span>
                      {user?.username && (
                        <Badge tone="neutral" mono>
                          @{user.username}
                        </Badge>
                      )}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-ui-callout">
                    <dt className="text-ink-2">Phương thức đăng nhập</dt>
                    <dd className="font-medium text-ink">
                      {user?.provider === "GOOGLE"
                        ? "Google OAuth"
                        : user?.provider === "MEZON"
                        ? "Mezon OAuth"
                        : "Tài khoản hệ thống (INTERNAL)"}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-ui-callout">
                    <dt className="text-ink-2">Xác thực email</dt>
                    <dd>
                      {user?.email_verified ? (
                        <Badge tone="success">Đã xác thực</Badge>
                      ) : (
                        <Badge tone="warning">Chưa xác thực</Badge>
                      )}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-ui-callout">
                    <dt className="text-ink-2">Hạn Access Token hiện tại</dt>
                    <dd className="tabular-nums text-ink">
                      {tokenExpiryMs
                        ? formatDateTimeSetting(tokenExpiryMs)
                        : "Không xác định"}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-canvas-subtle px-card-ui py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outlined"
                      size="sm"
                      icon="person"
                      onClick={onNavigateProfile}
                    >
                      Hồ sơ & Đổi mật khẩu
                    </Button>
                    <Button
                      variant="outlined"
                      size="sm"
                      icon="refresh"
                      loading={refreshingSession}
                      onClick={() => void handleRefreshSession()}
                    >
                      Làm mới phiên
                    </Button>
                  </div>
                  <Button
                    variant="danger-text"
                    size="sm"
                    icon="logout"
                    onClick={() => setConfirmLogoutOpen(true)}
                  >
                    Đăng xuất
                  </Button>
                </div>
              </UICard>

              <UICard padded={false} className="overflow-hidden">
                <div className="border-b border-hairline px-card-ui py-4">
                  <UICardHeader
                    title="Chẩn đoán trình duyệt & Môi trường"
                    caption="Kiểm tra khả năng thiết bị phục vụ quét mã QR, thông báo và lưu cài đặt"
                    className="mb-0"
                  />
                </div>

                <dl className="divide-y divide-hairline px-card-ui">
                  <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-ui-callout">
                    <dt className="text-ink-2">Nguồn kết nối API</dt>
                    <dd className="font-mono text-ui-caption text-ink">
                      {apiOrigin}
                    </dd>
                  </div>
                  {capabilities.map((cap) => (
                    <div
                      key={cap.label}
                      className="flex items-center justify-between gap-2 py-2.5 text-ui-callout"
                    >
                      <dt className="text-ink-2">{cap.label}</dt>
                      <dd>
                        <Badge tone={cap.ok ? "success" : "warning"}>
                          {cap.ok ? "Sẵn sàng" : "Không khả dụng"}
                        </Badge>
                      </dd>
                    </div>
                  ))}
                </dl>
              </UICard>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmClearCacheOpen}
        onClose={() => setConfirmClearCacheOpen(false)}
        onConfirm={() => void handleClearCache()}
        title="Xóa bộ nhớ đệm và tải lại?"
        description="Bộ nhớ đệm truy vấn tạm thời sẽ bị xóa và ứng dụng sẽ tải lại dữ liệu mới nhất từ máy chủ."
        confirmLabel="Xóa đệm & tải lại"
        tone="warning"
        loading={clearingCache}
      />

      <ConfirmDialog
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={handleConfirmReset}
        title="Khôi phục cài đặt mặc định?"
        description="Toàn bộ tùy chỉnh giao diện, hiển thị, mặc định quy trình, thông báo và QR trên trình duyệt này sẽ quay về giá trị ban đầu."
        confirmLabel="Khôi phục mặc định"
        tone="warning"
        loading={resetting}
      />

      <ConfirmDialog
        isOpen={confirmClearPinsOpen}
        onClose={() => setConfirmClearPinsOpen(false)}
        onConfirm={handleClearPins}
        title="Bỏ ghim tất cả tổ chức?"
        description="Các tổ chức đã ghim sẽ trở lại thứ tự sắp xếp thông thường trên trang tổng quan."
        confirmLabel="Bỏ ghim tất cả"
        tone="warning"
      />

      <ConfirmDialog
        isOpen={confirmLogoutOpen}
        onClose={() => setConfirmLogoutOpen(false)}
        onConfirm={async () => {
          setLoggingOut(true);
          try {
            await onLogout();
          } finally {
            setLoggingOut(false);
            setConfirmLogoutOpen(false);
          }
        }}
        title="Đăng xuất khỏi thiết bị này?"
        description="Phiên đăng nhập hiện tại sẽ được thu hồi và bạn sẽ quay về trang đăng nhập."
        confirmLabel="Đăng xuất"
        tone="danger"
        loading={loggingOut}
      />
    </div>
  );
}
