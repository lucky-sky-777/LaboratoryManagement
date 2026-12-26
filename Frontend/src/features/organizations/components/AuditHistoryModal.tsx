import { useEffect, useMemo, useState, type ReactNode } from "react";
import { isAbortError } from "@/lib/queryCache";
import { getSystemSettings } from "../../settings/systemSettings";
import { formatDateTimeSetting } from "../../../utils/dateFormat";
import { AuditLogApi } from "../api/AuditLogApi";
import {
  createEmptyPage,
  getBookingStatusMeta,
  getBorrowStatusMeta,
  type AuditLogResponse,
  type EquipmentBorrowStatus,
  type EquipmentCategoryResponse,
  type EquipmentResponse,
  type LaboratoryBookingStatus,
  type Page,
} from "../types/OrganizationType";
import {
  Badge,
  Button,
  Drawer,
  EmptyState,
  Icon,
  Pagination,
  Spinner,
  type BadgeTone,
} from "../../../components/ui";

interface AuditHistoryModalProps {
  isOpen: boolean;
  organizationId: number;
  title: string;
  subtitle?: string;
  filters?: {
    lab_id?: number;
    entity_type?: string;
    entity_id?: number;
  };
  equipments?: EquipmentResponse[];
  categories?: EquipmentCategoryResponse[];
  onClose: () => void;
}

const ACTION_META: Record<
  string,
  { label: string; tone: BadgeTone; icon: string }
> = {
  EQUIPMENT_CREATED: { label: "Thêm thiết bị", tone: "success", icon: "add" },
  EQUIPMENT_UPDATED: {
    label: "Cập nhật thiết bị",
    tone: "info",
    icon: "edit",
  },
  EQUIPMENT_STATUS_CHANGED: {
    label: "Đổi trạng thái thiết bị",
    tone: "warning",
    icon: "sliders",
  },
  EQUIPMENT_QUANTITY_CHANGED: {
    label: "Đổi số lượng thiết bị",
    tone: "info",
    icon: "sliders",
  },
  EQUIPMENT_QR_REGENERATED: {
    label: "Cấp lại mã QR thiết bị",
    tone: "warning",
    icon: "qr_code",
  },
  EQUIPMENT_DELETED: {
    label: "Xóa thiết bị",
    tone: "danger",
    icon: "delete",
  },
  BORROW_CREATED: {
    label: "Đăng ký mượn thiết bị",
    tone: "brand",
    icon: "schedule",
  },
  BORROW_APPROVED: {
    label: "Duyệt mượn thiết bị",
    tone: "info",
    icon: "check_circle",
  },
  BORROW_REJECTED: {
    label: "Từ chối mượn thiết bị",
    tone: "danger",
    icon: "close",
  },
  BORROW_CANCELLED: {
    label: "Hủy mượn thiết bị",
    tone: "neutral",
    icon: "error",
  },
  BORROW_HANDED_OVER: {
    label: "Bàn giao thiết bị",
    tone: "brand",
    icon: "hand_over",
  },
  BORROW_RETURNED: {
    label: "Hoàn trả thiết bị",
    tone: "success",
    icon: "assignment_return",
  },
  BORROW_EXPIRED: { label: "Phiếu mượn hết hạn", tone: "neutral", icon: "schedule" },
  BORROW_OVERDUE: {
    label: "Quá hạn trả thiết bị",
    tone: "danger",
    icon: "warning",
  },
  BOOKING_CREATED: {
    label: "Đăng ký mượn phòng",
    tone: "brand",
    icon: "calendar_today",
  },
  BOOKING_APPROVED: {
    label: "Duyệt mượn phòng",
    tone: "info",
    icon: "check_circle",
  },
  BOOKING_REJECTED: {
    label: "Từ chối mượn phòng",
    tone: "danger",
    icon: "close",
  },
  BOOKING_CANCELLED: {
    label: "Hủy mượn phòng",
    tone: "neutral",
    icon: "error",
  },
  BOOKING_STARTED: {
    label: "Nhận phòng",
    tone: "brand",
    icon: "login",
  },
  BOOKING_COMPLETED: {
    label: "Trả phòng",
    tone: "success",
    icon: "logout",
  },
  BOOKING_EXPIRED: {
    label: "Hết hạn mượn phòng",
    tone: "danger",
    icon: "warning",
  },
};

const EQUIPMENT_STATUS_META: Record<
  string,
  { label: string; tone: BadgeTone; icon: string }
> = {
  AVAILABLE: { label: "Sẵn sàng", tone: "success", icon: "check_circle" },
  BORROWED: { label: "Đang mượn", tone: "warning", icon: "swap_horiz" },
  MAINTENANCE: { label: "Bảo trì", tone: "info", icon: "sliders" },
  BROKEN: { label: "Hư hỏng", tone: "danger", icon: "error" },
};

const TRACKING_TYPE_LABELS: Record<string, string> = {
  INDIVIDUAL: "Cá thể",
  QUANTITY: "Theo số lượng",
};

const FIELD_LABELS: Record<string, string> = {
  laboratory_id: "Phòng thí nghiệm",
  equipment_id: "Thiết bị",
  name: "Tên thiết bị",
  status: "Trạng thái",
  quantity: "Số lượng",
  returned_good: "Trả bình thường",
  returned_maintenance: "Trả cần bảo trì",
  returned_broken: "Trả hư hỏng",
  cancel_reason: "Lý do hủy",
  handed_over_at: "Bàn giao",
  returned_at: "Hoàn trả",
  started_at: "Nhận phòng",
  finished_at: "Trả phòng",
  maintenance_quantity: "SL bảo trì",
  broken_quantity: "SL hư hỏng",
  tracking_type: "Hình thức theo dõi",
  category_id: "Danh mục",
  qr_code: "Mã QR",
  start_at: "Bắt đầu",
  end_at: "Kết thúc / Hẹn trả",
  reject_reason: "Lý do từ chối",
};

const FIELD_ORDER = [
  "laboratory_id",
  "equipment_id",
  "name",
  "status",
  "quantity",
  "tracking_type",
  "category_id",
  "start_at",
  "end_at",
  "reject_reason",
  "cancel_reason",
  "returned_good",
  "returned_maintenance",
  "returned_broken",
];

function normalizeSnapshot(value: unknown): Record<string, unknown> | null {
  if (!value) return null;
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
    return null;
  }
  if (typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function formatDateTime(value: unknown): string {
  if (typeof value !== "string" && typeof value !== "number") {
    return "Không có";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return formatDateTimeSetting(date);
}

function isEmptyValue(value: unknown): boolean {
  return value === null || value === undefined || value === "";
}

function isEqualSnapshotValue(a: unknown, b: unknown): boolean {
  if (isEmptyValue(a) && isEmptyValue(b)) return true;
  if (a === b) return true;
  if (
    typeof a === "object" &&
    typeof b === "object" &&
    a !== null &&
    b !== null
  ) {
    return JSON.stringify(a) === JSON.stringify(b);
  }
  return false;
}

function getOrderedKeys(
  first: Record<string, unknown> | null,
  second: Record<string, unknown> | null
): string[] {
  const keySet = new Set<string>([
    ...Object.keys(first ?? {}),
    ...Object.keys(second ?? {}),
  ]);
  const ordered = FIELD_ORDER.filter((k) => keySet.has(k));
  const extras = Array.from(keySet).filter((k) => !FIELD_ORDER.includes(k));
  return [...ordered, ...extras];
}

function getStatusBadgeMeta(
  status: string,
  entityType: string
): { label: string; tone: BadgeTone; icon: string } | null {
  if (entityType === "EQUIPMENT_BORROW") {
    const meta = getBorrowStatusMeta(status as EquipmentBorrowStatus);
    if (meta) return meta;
  }
  if (entityType === "LABORATORY_BOOKING") {
    const meta = getBookingStatusMeta(status as LaboratoryBookingStatus);
    if (meta) return meta;
  }
  if (EQUIPMENT_STATUS_META[status]) {
    return EQUIPMENT_STATUS_META[status];
  }
  return getBorrowStatusMeta(status as EquipmentBorrowStatus) ?? null;
}

function renderFieldValue(
  key: string,
  value: unknown,
  entityType: string,
  equipmentMap: Map<number, EquipmentResponse>,
  categoryMap: Map<number, EquipmentCategoryResponse>
): ReactNode {
  if (key === "category_id") {
    if (isEmptyValue(value)) {
      return <span className="text-ink-2">Không phân loại</span>;
    }
    const catId = Number(value);
    const cat = Number.isFinite(catId) ? categoryMap.get(catId) : undefined;
    return <span>{cat ? cat.name : `Danh mục #${value}`}</span>;
  }

  if (key === "equipment_id") {
    if (isEmptyValue(value)) {
      return <span className="italic text-ink-2">Không có</span>;
    }
    const eqId = Number(value);
    const eq = Number.isFinite(eqId) ? equipmentMap.get(eqId) : undefined;
    return <span>{eq ? eq.name : `Thiết bị #${value}`}</span>;
  }

  if (isEmptyValue(value)) {
    return <span className="italic text-ink-2">Không có</span>;
  }

  if (key === "status" && typeof value === "string") {
    const meta = getStatusBadgeMeta(value, entityType);
    if (meta) {
      return (
        <Badge tone={meta.tone} icon={meta.icon}>
          {meta.label}
        </Badge>
      );
    }
  }

  if (key === "tracking_type" && typeof value === "string") {
    return <span>{TRACKING_TYPE_LABELS[value] || value}</span>;
  }

  if (key === "start_at" || key === "end_at") {
    return <span className="tabular-nums">{formatDateTime(value)}</span>;
  }

  if (key === "quantity" && typeof value === "number") {
    return <span className="tabular-nums font-medium">{value}</span>;
  }

  if (typeof value === "boolean") {
    return <span>{value ? "Có" : "Không"}</span>;
  }

  if (Array.isArray(value)) {
    return <span>{value.map((v) => String(v)).join(", ")}</span>;
  }

  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    return (
      <span>
        {entries
          .map(([k, v]) => `${FIELD_LABELS[k] || k}: ${String(v ?? "")}`)
          .join(" · ")}
      </span>
    );
  }

  return <span className="break-words">{String(value)}</span>;
}

function getSubjectLabel(
  log: AuditLogResponse,
  oldVal: Record<string, unknown> | null,
  newVal: Record<string, unknown> | null,
  equipmentMap: Map<number, EquipmentResponse>
): string | null {
  if (log.entity_type === "EQUIPMENT") {
    const name =
      (typeof newVal?.name === "string" && newVal.name) ||
      (typeof oldVal?.name === "string" && oldVal.name) ||
      equipmentMap.get(log.entity_id)?.name;
    return name || `Thiết bị #${log.entity_id}`;
  }

  if (log.entity_type === "EQUIPMENT_BORROW") {
    const rawEqId = newVal?.equipment_id ?? oldVal?.equipment_id;
    const eqId = Number(rawEqId);
    if (Number.isFinite(eqId) && eqId > 0) {
      const eqName = equipmentMap.get(eqId)?.name || `Thiết bị #${eqId}`;
      return `${eqName} · Phiếu #${log.entity_id}`;
    }
    return `Phiếu mượn thiết bị #${log.entity_id}`;
  }

  if (log.entity_type === "LABORATORY_BOOKING") {
    return log.laboratory_name
      ? `${log.laboratory_name} · Phiếu #${log.entity_id}`
      : `Phiếu mượn phòng #${log.entity_id}`;
  }

  return null;
}

function AuditLogDetails({
  log,
  oldVal,
  newVal,
  equipmentMap,
  categoryMap,
}: {
  log: AuditLogResponse;
  oldVal: Record<string, unknown> | null;
  newVal: Record<string, unknown> | null;
  equipmentMap: Map<number, EquipmentResponse>;
  categoryMap: Map<number, EquipmentCategoryResponse>;
}) {
  if (!oldVal && !newVal) return null;

  // Update / transition: show changed fields cleanly
  if (oldVal && newVal) {
    const allKeys = getOrderedKeys(oldVal, newVal);
    const changedKeys = allKeys.filter(
      (k) => !isEqualSnapshotValue(oldVal[k], newVal[k])
    );

    const showTimeContext =
      (log.entity_type === "EQUIPMENT_BORROW" ||
        log.entity_type === "LABORATORY_BOOKING") &&
      (!changedKeys.includes("quantity") ||
        !changedKeys.includes("start_at") ||
        !changedKeys.includes("end_at"));

    return (
      <div className="space-y-1.5 pt-1">
        {changedKeys.length > 0 ? (
          <div className="divide-y divide-hairline rounded-ui-control border border-hairline bg-surface text-ui-callout">
            {changedKeys.map((key) => {
              const label = FIELD_LABELS[key] || key.replace(/_/g, " ");
              const showOnlyNew =
                key === "reject_reason" &&
                isEmptyValue(oldVal[key]) &&
                !isEmptyValue(newVal[key]);

              return (
                <div
                  key={key}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2.5 py-2"
                >
                  <span className="text-ui-caption text-ink-2">{label}</span>
                  {showOnlyNew ? (
                    <div className="text-right font-medium text-danger-text">
                      {renderFieldValue(
                        key,
                        newVal[key],
                        log.entity_type,
                        equipmentMap,
                        categoryMap
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 text-ink">
                      <span className="text-ink-2">
                        {renderFieldValue(
                          key,
                          oldVal[key],
                          log.entity_type,
                          equipmentMap,
                          categoryMap
                        )}
                      </span>
                      <Icon
                        name="arrow_forward"
                        size={12}
                        className="shrink-0 text-ink-3"
                      />
                      <span className="font-medium text-ink">
                        {renderFieldValue(
                          key,
                          newVal[key],
                          log.entity_type,
                          equipmentMap,
                          categoryMap
                        )}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-ui-control border border-hairline bg-surface px-2.5 py-2 text-ui-caption text-ink-2">
            Cập nhật thông tin chi tiết thiết bị
          </div>
        )}

        {showTimeContext && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-0.5 text-ui-caption tabular-nums text-ink-2">
            {newVal.quantity !== undefined && (
              <span>
                SL: <strong className="text-ink">{String(newVal.quantity)}</strong>
              </span>
            )}
            {Boolean(newVal.start_at) && Boolean(newVal.end_at) && (
              <span>
                Thời gian: {formatDateTime(newVal.start_at)} –{" "}
                {formatDateTime(newVal.end_at)}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // Created or Deleted: show clean structured key-value grid
  const snapshot = (newVal ?? oldVal)!;
  const isDeleted = Boolean(oldVal && !newVal);
  const displayKeys = getOrderedKeys(snapshot, null).filter((key) => {
    if (log.entity_type === "EQUIPMENT" && key === "name") return false;
    if (log.entity_type === "EQUIPMENT_BORROW" && key === "equipment_id")
      return false;
    if (log.entity_type === "LABORATORY_BOOKING" && key === "laboratory_id")
      return false;
    return true;
  });

  if (displayKeys.length === 0) return null;

  return (
    <div className="pt-1">
      <div className="space-y-2 rounded-ui-control border border-hairline bg-surface p-2.5">
        {isDeleted && (
          <div className="text-ui-caption text-danger-text">
            Thông tin trước khi xóa
          </div>
        )}
        <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-ui-callout sm:grid-cols-2">
          {displayKeys.map((key) => (
            <div key={key} className="flex items-center justify-between gap-2">
              <span className="shrink-0 text-ui-caption text-ink-2">
                {FIELD_LABELS[key] || key.replace(/_/g, " ")}:
              </span>
              <div className="min-w-0 text-right font-medium text-ink">
                {renderFieldValue(
                  key,
                  snapshot[key],
                  log.entity_type,
                  equipmentMap,
                  categoryMap
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AuditHistoryModal({
  isOpen,
  organizationId,
  title,
  subtitle,
  filters,
  equipments = [],
  categories = [],
  onClose,
}: AuditHistoryModalProps) {
  const [logsPage, setLogsPage] = useState<Page<AuditLogResponse>>(() =>
    createEmptyPage(getSystemSettings().defaultPageSize)
  );
  const [pageSize, setPageSize] = useState<number>(
    () => getSystemSettings().defaultPageSize
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const logs = logsPage.content;

  const equipmentMap = useMemo(() => {
    const map = new Map<number, EquipmentResponse>();
    for (const eq of equipments) {
      map.set(eq.id, eq);
    }
    return map;
  }, [equipments]);

  const categoryMap = useMemo(() => {
    const map = new Map<number, EquipmentCategoryResponse>();
    for (const cat of categories) {
      map.set(cat.id, cat);
    }
    return map;
  }, [categories]);

  const labIdFilter = filters?.lab_id;
  const entityTypeFilter = filters?.entity_type;
  const entityIdFilter = filters?.entity_id;

  const filterKey = `${isOpen}|${organizationId}|${labIdFilter ?? ""}|${entityTypeFilter ?? ""}|${entityIdFilter ?? ""}`;
  const [pageState, setPageState] = useState({ key: filterKey, page: 0 });
  const page = pageState.key === filterKey ? pageState.page : 0;
  const setPage = (nextPage: number) => setPageState({ key: filterKey, page: nextPage });

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    const queryFilters = {
      lab_id: labIdFilter,
      entity_type: entityTypeFilter,
      entity_id: entityIdFilter,
      page,
      size: pageSize,
    };

    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      setLoading(true);
      setError(null);
      AuditLogApi.getByOrganization(
        organizationId,
        queryFilters,
        controller.signal
      )
        .then((res) => {
          if (controller.signal.aborted) return;
          if (res.success && res.data) {
            setLogsPage(res.data);
          } else {
            setError(res.message || "Không thể tải lịch sử hoạt động.");
          }
        })
        .catch((err: unknown) => {
          if (isAbortError(err) || controller.signal.aborted) return;
          setError(
            err instanceof Error
              ? err.message
              : "Không thể tải lịch sử hoạt động."
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    });

    return () => {
      controller.abort();
    };
  }, [
    isOpen,
    organizationId,
    labIdFilter,
    entityTypeFilter,
    entityIdFilter,
    page,
    pageSize,
  ]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon="history"
      maxWidthClass="max-w-xl"
      footer={
        <Button variant="outlined" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      {(logsPage.totalPages > 1 || logsPage.totalElements > 10) && (
        <div className="mb-3 flex flex-col gap-2 rounded-ui-control border border-hairline bg-canvas-subtle px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <Pagination
              compact
              page={logsPage.number}
              totalPages={logsPage.totalPages}
              totalElements={logsPage.totalElements}
              pageSize={logsPage.size}
              disabled={loading}
              onPageChange={setPage}
              className="border-0 bg-transparent p-0"
            />
          </div>
          {logsPage.totalElements > 10 && (
            <div className="flex shrink-0 items-center justify-end">
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(0);
                }}
                aria-label="Số sự kiện mỗi trang"
                className="h-8 cursor-pointer rounded-ui-control border border-hairline-strong bg-surface px-2 text-ui-caption tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-accent-strong"
              >
                <option value={10}>10 / trang</option>
                <option value={20}>20 / trang</option>
                <option value={50}>50 / trang</option>
              </select>
            </div>
          )}
        </div>
      )}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-ui-callout text-ink-2">
          <Spinner size="md" className="text-accent-strong" />
          <span>Đang tải lịch sử hoạt động…</span>
        </div>
      ) : error ? (
        <div className="rounded-ui-control bg-danger/[0.12] p-4 text-ui-callout text-danger-text">
          {error}
        </div>
      ) : logs.length === 0 ? (
        <EmptyState
          icon="history"
          title="Chưa có lịch sử hoạt động"
          description="Các thao tác tạo, sửa, mượn và trả thiết bị sẽ được ghi nhận tại đây."
          className="py-8"
        />
      ) : (
        <div className="space-y-2.5">
          {logs.map((log) => {
            const actionMeta = ACTION_META[log.action] ?? {
              label: log.action,
              tone: "brand" as BadgeTone,
              icon: "history",
            };
            const oldVal = normalizeSnapshot(log.old_value);
            const newVal = normalizeSnapshot(log.new_value);
            const subjectLabel = getSubjectLabel(
              log,
              oldVal,
              newVal,
              equipmentMap
            );

            return (
              <div
                key={log.id}
                className="space-y-2 rounded-ui-control bg-canvas-subtle p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={actionMeta.tone} icon={actionMeta.icon}>
                      {actionMeta.label}
                    </Badge>
                    {log.laboratory_name && (
                      <Badge tone="neutral">{log.laboratory_name}</Badge>
                    )}
                  </div>
                  <span className="text-ui-caption tabular-nums text-ink-2">
                    {formatDateTimeSetting(log.created_at)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-ui-callout text-ink-2">
                  {subjectLabel && (
                    <span className="font-medium text-ink">
                      {subjectLabel}
                    </span>
                  )}
                  <span>
                    Người thực hiện:{" "}
                    <strong className="text-ink">
                      {log.actor_display_name ||
                        log.actor_username ||
                        "Hệ thống (tự động)"}
                    </strong>
                  </span>
                </div>

                <AuditLogDetails
                  log={log}
                  oldVal={oldVal}
                  newVal={newVal}
                  equipmentMap={equipmentMap}
                  categoryMap={categoryMap}
                />
              </div>
            );
          })}
        </div>
      )}
    </Drawer>
  );
}
