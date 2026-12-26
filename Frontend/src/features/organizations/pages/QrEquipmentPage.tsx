import { allows, invalidateWorkflow, useWorkflowTime, validCount } from "../utils/workflow";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { UICard, UICardHeader } from "@/components/lg";
import { isAbortError } from "@/lib/queryCache";
import { useTheme } from "../../../hooks/useTheme";
import { getSystemSettings } from "../../settings/systemSettings";
import { formatDateTimeSetting } from "../../../utils/dateFormat";
import { HttpError } from "../../../services/http/HttpError";
import { RouteStatusView } from "../../../routes/RouteStatusView";
import { EquipmentApi } from "../api/EquipmentApi";
import { EquipmentBorrowApi } from "../api/EquipmentBorrowApi";
import { EquipmentCategoryApi } from "../api/EquipmentCategoryApi";
import { BorrowEquipmentModal } from "../components/BorrowEquipmentModal";
import { EditEquipmentModal } from "../components/EditEquipmentModal";
import { EquipmentQrModal } from "../components/EquipmentQrModal";
import { AuditHistoryModal } from "../components/AuditHistoryModal";
import {
  getBorrowStatusMeta,
  type EquipmentBorrowResponse,
  type EquipmentCategoryResponse,
  type EquipmentResponse,
  type EquipmentStatus,
} from "../types/OrganizationType";
import {
  buildEquipmentQrUrl,
  generateQrDataUrl,
} from "../utils/qrCodeUtils";
import {
  Badge,
  Button,
  ConfirmDialog,
  Icon,
  IconButton,
  Select,
  Spinner,
  TextField,
  Toast,
  type BadgeTone,
  type ToastType,
} from "../../../components/ui";

function getStatusBadge(status: EquipmentStatus): {
  label: string;
  tone: BadgeTone;
  icon: string;
} {
  switch (status) {
    case "AVAILABLE":
      return { label: "Sẵn sàng", tone: "success", icon: "check_circle" };
    case "BORROWED":
      return { label: "Đang mượn", tone: "warning", icon: "swap_horiz" };
    case "MAINTENANCE":
      return { label: "Bảo trì", tone: "info", icon: "sliders" };
    case "BROKEN":
      return { label: "Hư hỏng", tone: "danger", icon: "error" };
  }
}

export function QrEquipmentPage() {
  const { qrCode } = useParams<{ qrCode: string }>();
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  const [equipment, setEquipment] = useState<EquipmentResponse | null>(null);
  const [categories, setCategories] = useState<EquipmentCategoryResponse[]>([]);
  const [borrows, setBorrows] = useState<EquipmentBorrowResponse[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [loading, setLoading] = useState(Boolean(qrCode));
  const [error, setError] = useState<string | null>(
    qrCode ? null : "Mã QR không hợp lệ."
  );
  const [errorStatus, setErrorStatus] = useState<number | null>(
    qrCode ? null : 404
  );

  const [isBorrowOpen, setIsBorrowOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);
  const [pendingStatusAction, setPendingStatusAction] = useState<
    | { type: "single"; nextStatus: EquipmentStatus }
    | { type: "breakdown"; maintQty: number; brokenQty: number }
    | null
  >(null);
  const [returnStatusMap, setReturnStatusMap] = useState<
    Record<number, EquipmentStatus>
  >({});
  const [returnQtyMap, setReturnQtyMap] = useState<
    Record<number, { maint: string; broken: string }>
  >({});
  const [quickMaintQty, setQuickMaintQty] = useState<string>("0");
  const [quickBrokenQty, setQuickBrokenQty] = useState<string>("0");

  const [toast, setToast] = useState<{
    message: string;
    type: ToastType;
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: ToastType = "success") => {
      setToast({ message, type });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const durationSec = getSystemSettings().toastDurationSec;
    if (durationSec <= 0) return;
    const timer = window.setTimeout(() => setToast(null), durationSec * 1000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchEquipmentData = useCallback(
    async (code: string, signal?: AbortSignal) => {
      const res = await EquipmentApi.getByQrCodeGlobal(code, signal);
      if (res.success && res.data) {
        const eq = res.data;
        let qrUrl = "";
        try {
          qrUrl = await generateQrDataUrl(buildEquipmentQrUrl(eq.qr_code), 220);
        } catch {
          // Keep empty QR preview URL on generation error
        }

        let nextCategories: EquipmentCategoryResponse[] = [];
        let nextBorrows: EquipmentBorrowResponse[] = [];
        if (eq.can_manage) {
          const [catRes, borrowRes] = await Promise.all([
            EquipmentCategoryApi.getByLaboratory(
              eq.organization_id,
              eq.laboratory_id,
              { page: 0, size: 100 },
              signal
            ),
            EquipmentBorrowApi.getByOrganization(
              eq.organization_id,
              {
                equipment_id: eq.id,
                statuses: ["APPROVED", "HANDED_OVER", "OVERDUE"],
                page: 0,
                size: 20,
              },
              signal
            ),
          ]);
          if (catRes.success && catRes.data) {
            nextCategories = catRes.data.content;
          }
          if (borrowRes.success && borrowRes.data) {
            nextBorrows = borrowRes.data.content;
          }
        }
        return { eq, qrUrl, nextCategories, nextBorrows, errorMessage: null };
      }
      return {
        eq: null,
        qrUrl: "",
        nextCategories: [],
        nextBorrows: [],
        errorMessage: res.message || "Không tìm thấy thiết bị cho mã QR này.",
      };
    },
    []
  );

  const loadEquipment = useCallback(
    async (code: string, background = false) => {
      if (!background) setLoading(true);
      setError(null);
      setErrorStatus(null);
      try {
        const outcome = await fetchEquipmentData(code);
        if (outcome.eq) {
          setEquipment(outcome.eq);
          setQuickMaintQty(String(outcome.eq.maintenance_quantity ?? 0));
          setQuickBrokenQty(String(outcome.eq.broken_quantity ?? 0));
          setQrDataUrl(outcome.qrUrl);
          setCategories(outcome.nextCategories);
          setBorrows(outcome.nextBorrows);
          setReturnStatusMap((prev) => {
            const next = { ...prev };
            for (const b of outcome.nextBorrows) {
              if (!next[b.id]) next[b.id] = "AVAILABLE";
            }
            return next;
          });
        } else {
          setError(outcome.errorMessage);
          setErrorStatus(404);
        }
      } catch (err: unknown) {
        setErrorStatus(err instanceof HttpError ? err.status : null);
        setError(
          err instanceof Error
            ? err.message
            : "Không thể truy cập thông tin thiết bị từ mã QR này."
        );
      } finally {
        setLoading(false);
      }
    },
    [fetchEquipmentData]
  );

  useEffect(() => {
    if (!qrCode) return;
    const controller = new AbortController();
    fetchEquipmentData(qrCode, controller.signal)
      .then((outcome) => {
        if (controller.signal.aborted) return;
        if (outcome.eq) {
          setEquipment(outcome.eq);
          setQuickMaintQty(String(outcome.eq.maintenance_quantity ?? 0));
          setQuickBrokenQty(String(outcome.eq.broken_quantity ?? 0));
          setQrDataUrl(outcome.qrUrl);
          setCategories(outcome.nextCategories);
          setBorrows(outcome.nextBorrows);
          setError(null);
          setErrorStatus(null);
          setReturnStatusMap((prev) => {
            const next = { ...prev };
            for (const b of outcome.nextBorrows) {
              if (!next[b.id]) next[b.id] = "AVAILABLE";
            }
            return next;
          });
        } else {
          setError(outcome.errorMessage);
          setErrorStatus(404);
        }
      })
      .catch((err: unknown) => {
        if (isAbortError(err) || controller.signal.aborted) return;
        setErrorStatus(err instanceof HttpError ? err.status : null);
        setError(
          err instanceof Error
            ? err.message
            : "Không thể truy cập thông tin thiết bị từ mã QR này."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
    };
  }, [qrCode, fetchEquipmentData]);

  const nowMs = useWorkflowTime(borrows, () => {
    if (equipment) return loadEquipment(equipment.qr_code, true);
  });

  const executeQuickStatusChange = async (nextStatus: EquipmentStatus) => {
    if (!equipment || nextStatus === equipment.status) return;
    setStatusBusy(true);
    try {
      const res = await EquipmentApi.updateStatus(
        equipment.organization_id,
        equipment.laboratory_id,
        equipment.id,
        nextStatus
      );
      if (res.success && res.data) {
        setEquipment(res.data);
        invalidateWorkflow(equipment.organization_id);
        await loadEquipment(res.data.qr_code);
        showToast("Đã cập nhật trạng thái thiết bị!");
      } else {
        showToast(res.message || "Cập nhật trạng thái thất bại.", "error");
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Cập nhật trạng thái thất bại.",
        "error"
      );
    } finally {
      setStatusBusy(false);
    }
  };

  const handleQuickStatusChange = (nextStatus: EquipmentStatus) => {
    if (!equipment || nextStatus === equipment.status) return;
    if (
      equipment.status === "AVAILABLE" &&
      (nextStatus === "MAINTENANCE" || nextStatus === "BROKEN")
    ) {
      setPendingStatusAction({ type: "single", nextStatus });
      return;
    }
    void executeQuickStatusChange(nextStatus);
  };

  const executeQuickStatusBreakdownSave = async (
    mQty: number,
    bQty: number
  ) => {
    if (!equipment) return;
    setStatusBusy(true);
    try {
      const res = await EquipmentApi.updateStatusBreakdown(
        equipment.organization_id,
        equipment.laboratory_id,
        equipment.id,
        {
          maintenance_quantity: mQty,
          broken_quantity: bQty,
        }
      );
      if (res.success && res.data) {
        setEquipment(res.data);
        invalidateWorkflow(equipment.organization_id);
        await loadEquipment(res.data.qr_code);
        setQuickMaintQty(String(res.data.maintenance_quantity ?? 0));
        setQuickBrokenQty(String(res.data.broken_quantity ?? 0));
        showToast("Đã cập nhật phân bổ trạng thái theo số lượng!");
      } else {
        showToast(res.message || "Cập nhật trạng thái thất bại.", "error");
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Cập nhật trạng thái thất bại.",
        "error"
      );
    } finally {
      setStatusBusy(false);
    }
  };

  const handleQuickStatusBreakdownSave = async () => {
    if (!equipment) return;
    if (!validCount(quickMaintQty) || !validCount(quickBrokenQty)) {
      showToast("Số lượng phải là số nguyên không âm.", "error");
      return;
    }
    const mQty = Number(quickMaintQty);
    const bQty = Number(quickBrokenQty);
    if (equipment.borrowed_quantity + mQty + bQty > equipment.quantity) {
      showToast(
        `Tổng số đang mượn (${equipment.borrowed_quantity}) + bảo trì (${mQty}) + hư hỏng (${bQty}) không được vượt quá ${equipment.quantity}.`,
        "error"
      );
      return;
    }
    const prevUsable = Math.max(
      0,
      equipment.quantity -
        (equipment.maintenance_quantity ?? 0) -
        (equipment.broken_quantity ?? 0)
    );
    const nextUsable = Math.max(0, equipment.quantity - mQty - bQty);
    if (nextUsable < prevUsable) {
      setPendingStatusAction({
        type: "breakdown",
        maintQty: mQty,
        brokenQty: bQty,
      });
      return;
    }
    await executeQuickStatusBreakdownSave(mQty, bQty);
  };

  const handleHandOver = async (borrow: EquipmentBorrowResponse) => {
    if (!equipment || actionBusyId !== null || !allows(borrow, "HAND_OVER", nowMs)) return;
    setActionBusyId(borrow.id);
    try {
      const res = await EquipmentBorrowApi.handOver(
        equipment.organization_id,
        borrow.id
      );
      if (res.success) {
        showToast("Đã xác nhận bàn giao thiết bị!");
        invalidateWorkflow(equipment.organization_id);
        await loadEquipment(equipment.qr_code);
      } else {
        showToast(res.message || "Bàn giao thất bại.", "error");
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Bàn giao thất bại.",
        "error"
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const handleReturn = async (borrow: EquipmentBorrowResponse) => {
    if (!equipment || actionBusyId !== null || !allows(borrow, "RETURN", nowMs)) return;
    const isQuantityMulti =
      equipment.tracking_type === "QUANTITY" && borrow.quantity > 1;
    const qtyEntry = returnQtyMap[borrow.id] ?? { maint: "0", broken: "0" };
    if (isQuantityMulti && (!validCount(qtyEntry.maint) || !validCount(qtyEntry.broken))) {
      showToast("Số lượng phải là số nguyên không âm.", "error");
      return;
    }
    const mQty = Number(qtyEntry.maint);
    const bQty = Number(qtyEntry.broken);
    if (isQuantityMulti && mQty + bQty > borrow.quantity) {
      showToast(
        `Tổng số bảo trì và hư hỏng không được vượt quá ${borrow.quantity}.`,
        "error"
      );
      return;
    }
    const statusAfterReturn = returnStatusMap[borrow.id] ?? "AVAILABLE";
    const payload = isQuantityMulti
      ? { maintenance_quantity: mQty, broken_quantity: bQty }
      : statusAfterReturn;

    setActionBusyId(borrow.id);
    try {
      const res = await EquipmentBorrowApi.returnEquipment(
        equipment.organization_id,
        borrow.id,
        payload
      );
      if (res.success) {
        showToast("Đã xác nhận hoàn trả thiết bị!");
        invalidateWorkflow(equipment.organization_id);
        await loadEquipment(equipment.qr_code);
      } else {
        showToast(res.message || "Hoàn trả thất bại.", "error");
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Hoàn trả thất bại.",
        "error"
      );
    } finally {
      setActionBusyId(null);
    }
  };

  if (loading) {
    return (
      <div
        className="lg-root flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas-subtle px-4 text-ink"
        data-density="product"
      >
        <Spinner size="lg" className="text-accent-strong" />
        <p className="text-ui-body font-medium text-ink-2">
          Đang tra cứu thiết bị từ mã QR…
        </p>
      </div>
    );
  }

  if (error || !equipment) {
    const isForbidden = errorStatus === 403;
    const isNotFound = errorStatus === 404 || (!error && !equipment);
    const kind = isForbidden ? "forbidden" : isNotFound ? "not_found" : "error";
    const qrPath = qrCode ? `/qr/${qrCode}` : "/qr";

    return (
      <RouteStatusView
        layout="page"
        kind={kind}
        title={
          isForbidden
            ? "Không có quyền truy cập thiết bị"
            : isNotFound
            ? "Không tìm thấy thiết bị"
            : "Không thể tải thông tin thiết bị"
        }
        description={
          isForbidden
            ? error ||
              "Thiết bị này thuộc tổ chức mà tài khoản của bạn chưa tham gia."
            : isNotFound
            ? error || "Mã QR không tồn tại hoặc thiết bị đã bị xóa khỏi hệ thống."
            : error || "Đã xảy ra sự cố khi tra cứu thiết bị từ mã QR."
        }
        path={qrPath}
        actions={
          !isForbidden && !isNotFound && qrCode ? (
            <>
              <Button
                variant="outlined"
                icon="refresh"
                onClick={() => void loadEquipment(qrCode)}
              >
                Thử lại
              </Button>
              <Button
                variant="filled"
                icon="home"
                onClick={() => navigate("/")}
              >
                Về trang chủ
              </Button>
            </>
          ) : undefined
        }
      />
    );
  }

  const statusMeta = getStatusBadge(equipment.status);
  const canBorrow =
    equipment.laboratory_status === "ACTIVE" &&
    equipment.status === "AVAILABLE" &&
    equipment.available_quantity > 0;
  const individualHeld =
    equipment.tracking_type === "INDIVIDUAL" && equipment.borrowed_quantity > 0;
  const allUnitsHeld =
    equipment.borrowed_quantity > 0 &&
    (equipment.tracking_type === "INDIVIDUAL" ||
      equipment.borrowed_quantity >= equipment.quantity);

  return (
    <div
      className="lg-root min-h-dvh bg-canvas-subtle text-ink"
      data-density="product"
    >
      {/* Operational Top Header */}
      <header className="sticky top-0 z-sticky border-b border-hairline bg-surface px-app">
        <div className="mx-auto flex h-toolbar max-w-content items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="outlined"
              size="sm"
              icon="arrow_back"
              onClick={() =>
                navigate(`/laboratories/${equipment.organization_id}/equipments`)
              }
            >
              <span className="hidden sm:inline">Kho thiết bị</span>
              <span className="sm:hidden">Quay lại</span>
            </Button>
            <Icon name="chevron_right" size={14} className="shrink-0 text-ink-3" />
            <span className="truncate text-ui-headline text-ink">
              {equipment.name}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="text"
              size="sm"
              icon="home"
              onClick={() => navigate("/")}
            >
              <span className="hidden sm:inline">Trang chủ</span>
            </Button>
            <IconButton
              icon={isDark ? "sun" : "moon"}
              size="sm"
              variant="outlined"
              onClick={toggleTheme}
              ariaLabel={
                isDark
                  ? "Chuyển sang giao diện sáng"
                  : "Chuyển sang giao diện tối"
              }
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-content px-app py-6">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Left Main Column */}
          <div className="min-w-0 space-y-5">
            <UICard className="space-y-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={statusMeta.tone} icon={statusMeta.icon}>
                    {statusMeta.label}
                  </Badge>
                  <Badge tone="neutral">
                    {equipment.tracking_type === "INDIVIDUAL"
                      ? "Cá thể"
                      : "Theo số lượng"}
                  </Badge>
                  {equipment.category_name && (
                    <Badge tone="info">{equipment.category_name}</Badge>
                  )}
                  {equipment.laboratory_status === "INACTIVE" && (
                    <Badge tone="neutral">Phòng tạm ngưng</Badge>
                  )}
                </div>
                <h1 className="text-ui-large-title text-ink">
                  {equipment.name}
                </h1>
                <div className="flex items-center gap-1.5 text-ui-subhead text-ink-2">
                  <Icon
                    name="science"
                    size={15}
                    className="text-accent-strong"
                  />
                  <span>{equipment.laboratory_name}</span>
                </div>
              </div>

              <div
                className={`grid gap-3 border-y border-hairline py-4 ${
                  equipment.tracking_type === "QUANTITY"
                    ? "grid-cols-2 sm:grid-cols-5"
                    : "grid-cols-3"
                }`}
              >
                <div>
                  <div className="text-ui-caption text-ink-2">Tổng số</div>
                  <div className="mt-0.5 text-ui-metric tabular-nums text-ink">
                    {equipment.quantity}
                  </div>
                </div>
                <div>
                  <div className="text-ui-caption text-ink-2">Sẵn sàng</div>
                  <div className="mt-0.5 text-ui-metric tabular-nums text-success-text">
                    {equipment.available_quantity}
                  </div>
                </div>
                <div>
                  <div className="text-ui-caption text-ink-2">Đang mượn</div>
                  <div className="mt-0.5 text-ui-metric tabular-nums text-warning-text">
                    {equipment.borrowed_quantity}
                  </div>
                </div>
                {equipment.tracking_type === "QUANTITY" && (
                  <>
                    <div>
                      <div className="text-ui-caption text-ink-2">Bảo trì</div>
                      <div className="mt-0.5 text-ui-metric tabular-nums text-accent-strong">
                        {equipment.maintenance_quantity ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-ui-caption text-ink-2">Hư hỏng</div>
                      <div className="mt-0.5 text-ui-metric tabular-nums text-danger-text">
                        {equipment.broken_quantity ?? 0}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-1">
                <div className="text-ui-subhead text-ink">Mô tả thiết bị</div>
                <p className="whitespace-pre-wrap text-ui-body leading-relaxed text-ink-2">
                  {equipment.description ||
                    "Chưa có mô tả chi tiết cho thiết bị này."}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  {equipment.can_manage && (
                    <>
                      <Button
                        variant="outlined"
                        size="sm"
                        icon="history"
                        onClick={() => setIsHistoryOpen(true)}
                      >
                        Lịch sử
                      </Button>
                      <Button
                        variant="outlined"
                        size="sm"
                        icon="edit"
                        onClick={() => setIsEditOpen(true)}
                      >
                        Chỉnh sửa
                      </Button>
                    </>
                  )}
                </div>

                <Button
                  variant="filled"
                  icon="swap_horiz"
                  disabled={!canBorrow}
                  onClick={() => setIsBorrowOpen(true)}
                >
                  Đăng ký mượn thiết bị
                </Button>
              </div>
            </UICard>

            {/* Manager Active Borrows Queue */}
            {equipment.can_manage && (
              <UICard padded={false}>
                <div className="border-b border-hairline px-card-ui py-3.5">
                  <UICardHeader
                    title={`Phiếu mượn chờ bàn giao / hoàn trả (${borrows.length})`}
                    caption="Xử lý nhanh bàn giao và hoàn trả tại thiết bị"
                    className="mb-0"
                  />
                </div>
                {borrows.length === 0 ? (
                  <p className="px-card-ui py-6 text-ui-callout text-ink-2">
                    Không có phiếu mượn nào cần bàn giao hoặc hoàn trả.
                  </p>
                ) : (
                  <div className="divide-y divide-hairline">
                    {borrows.map((borrow) => {
                      const meta = getBorrowStatusMeta(borrow.status);
                      const busy = actionBusyId === borrow.id;
                      return (
                        <div
                          key={borrow.id}
                          className="flex flex-col justify-between gap-3 p-card-ui text-ui-callout sm:flex-row sm:items-center"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 text-ui-headline text-ink">
                              <span>
                                {borrow.creator_display_name ||
                                  borrow.creator_username}
                              </span>
                              <Badge tone={meta.tone} icon={meta.icon}>
                                {meta.label}
                              </Badge>
                            </div>
                            <div className="text-ui-caption tabular-nums text-ink-2">
                              Số lượng: {borrow.quantity} · Bắt đầu{" "}
                              {formatDateTimeSetting(borrow.start_at)} · Hạn trả:{" "}
                              {formatDateTimeSetting(borrow.end_at)}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {borrow.status === "APPROVED" && (
                              <Button
                                variant="filled"
                                size="sm"
                                icon="hand_over"
                                disabled={actionBusyId !== null || !allows(borrow, "HAND_OVER", nowMs)}
                                loading={busy}
                                onClick={() => void handleHandOver(borrow)}
                              >
                                Bàn giao
                              </Button>
                            )}
                            {(borrow.status === "HANDED_OVER" ||
                              borrow.status === "OVERDUE") && (
                              <>
                                {equipment.tracking_type === "QUANTITY" &&
                                borrow.quantity > 1 ? (
                                  <div className="flex flex-wrap items-end gap-2">
                                    <div className="w-24">
                                      <TextField
                                        label="SL bảo trì"
                                        type="number"
                                        min={0}
                                        max={borrow.quantity}
                                        value={
                                          returnQtyMap[borrow.id]?.maint ?? "0"
                                        }
                                        onChange={(e) =>
                                          setReturnQtyMap((prev) => ({
                                            ...prev,
                                            [borrow.id]: {
                                              maint: e.target.value,
                                              broken:
                                                prev[borrow.id]?.broken ?? "0",
                                            },
                                          }))
                                        }
                                      />
                                    </div>
                                    <div className="w-24">
                                      <TextField
                                        label="SL hư hỏng"
                                        type="number"
                                        min={0}
                                        max={borrow.quantity}
                                        value={
                                          returnQtyMap[borrow.id]?.broken ?? "0"
                                        }
                                        onChange={(e) =>
                                          setReturnQtyMap((prev) => ({
                                            ...prev,
                                            [borrow.id]: {
                                              maint:
                                                prev[borrow.id]?.maint ?? "0",
                                              broken: e.target.value,
                                            },
                                          }))
                                        }
                                      />
                                    </div>
                                  </div>
                                ) : (
                                  <Select
                                    size="sm"
                                    value={
                                      returnStatusMap[borrow.id] ?? "AVAILABLE"
                                    }
                                    onChange={(e) =>
                                      setReturnStatusMap((prev) => ({
                                        ...prev,
                                        [borrow.id]: e.target
                                          .value as EquipmentStatus,
                                      }))
                                    }
                                    options={[
                                      {
                                        value: "AVAILABLE",
                                        label: "Sẵn sàng",
                                      },
                                      {
                                        value: "MAINTENANCE",
                                        label: "Bảo trì",
                                      },
                                      { value: "BROKEN", label: "Hư hỏng" },
                                    ]}
                                  />
                                )}
                                <Button
                                  variant="filled"
                                  size="sm"
                                  icon="assignment_return"
                                  loading={busy}
                                  disabled={actionBusyId !== null || !allows(borrow, "RETURN", nowMs)}
                                  onClick={() => void handleReturn(borrow)}
                                >
                                  Hoàn trả
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </UICard>
            )}
          </div>

          {/* Right Rail: QR Card & Manager Quick Status */}
          <aside className="space-y-5">
            <UICard className="flex flex-col items-center gap-3 text-center">
              <div className="flex size-36 items-center justify-center rounded-ui-card border border-hairline bg-canvas p-2">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR ${equipment.qr_code}`}
                    className="size-full object-contain"
                  />
                ) : (
                  <Icon name="qr_code" size={48} className="text-ink-3" />
                )}
              </div>
              <div className="space-y-1">
                <div className="text-ui-subhead text-ink">Mã QR định danh</div>
                <div className="break-all font-mono text-ui-caption text-ink-2">
                  {equipment.qr_code}
                </div>
              </div>
              <Button
                variant="outlined"
                size="sm"
                icon="qr_code"
                onClick={() => setIsQrModalOpen(true)}
                className="w-full"
              >
                Xem & In tem QR
              </Button>
            </UICard>

            {equipment.can_manage && (
              <UICard className="space-y-4">
                <UICardHeader
                  title="Cập nhật trạng thái"
                  caption="Điều chỉnh nhanh tình trạng thiết bị"
                  className="mb-0"
                />
                {equipment.tracking_type === "QUANTITY" ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <TextField
                        label="SL bảo trì"
                        type="number"
                        min={0}
                        max={Math.max(
                          0,
                          equipment.quantity - equipment.borrowed_quantity
                        )}
                        disabled={statusBusy}
                        value={quickMaintQty}
                        onChange={(e) => setQuickMaintQty(e.target.value)}
                      />
                      <TextField
                        label="SL hư hỏng"
                        type="number"
                        min={0}
                        max={Math.max(
                          0,
                          equipment.quantity - equipment.borrowed_quantity
                        )}
                        disabled={statusBusy}
                        value={quickBrokenQty}
                        onChange={(e) => setQuickBrokenQty(e.target.value)}
                      />
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      icon="check"
                      loading={statusBusy}
                      onClick={() => void handleQuickStatusBreakdownSave()}
                      className="w-full"
                    >
                      Lưu phân bổ
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Select
                      label="Trạng thái hiện tại"
                      size="sm"
                      disabled={statusBusy || individualHeld}
                      value={equipment.status}
                      onChange={(e) =>
                        void handleQuickStatusChange(
                          e.target.value as EquipmentStatus
                        )
                      }
                      options={[
                        ...(!allUnitsHeld
                          ? [{ value: "AVAILABLE", label: "Sẵn sàng" }]
                          : []),
                        ...(equipment.status === "BORROWED"
                          ? [{ value: "BORROWED", label: "Đang được mượn" }]
                          : []),
                        { value: "MAINTENANCE", label: "Đang bảo trì" },
                        { value: "BROKEN", label: "Hư hỏng" },
                      ]}
                    />
                  </div>
                )}
              </UICard>
            )}
          </aside>
        </div>
      </main>

      {isBorrowOpen && (
        <BorrowEquipmentModal
          isOpen={isBorrowOpen}
          organizationId={equipment.organization_id}
          equipment={equipment}
          onClose={() => setIsBorrowOpen(false)}
          onCreated={() => loadEquipment(equipment.qr_code)}
          onShowToast={showToast}
        />
      )}

      {isEditOpen && (
        <EditEquipmentModal
          isOpen={isEditOpen}
          organizationId={equipment.organization_id}
          categories={categories}
          equipment={equipment}
          onClose={() => setIsEditOpen(false)}
          onSaved={async (msg, updated) => {
            showToast(msg);
            if (updated) {
              setEquipment(updated);
              setQuickMaintQty(String(updated.maintenance_quantity ?? 0));
              setQuickBrokenQty(String(updated.broken_quantity ?? 0));
            }
            invalidateWorkflow(equipment.organization_id);
            await loadEquipment(updated?.qr_code ?? equipment.qr_code, true);
          }}
        />
      )}

      <EquipmentQrModal
        isOpen={isQrModalOpen}
        equipment={equipment}
        onClose={() => setIsQrModalOpen(false)}
        onShowToast={showToast}
        onRegenerated={async (updated) => {
          setEquipment(updated);
          navigate(`/qr/${encodeURIComponent(updated.qr_code)}`, {
            replace: true,
          });
        }}
      />

      <AuditHistoryModal
        isOpen={isHistoryOpen}
        organizationId={equipment.organization_id}
        title={`Lịch sử thiết bị: ${equipment.name}`}
        subtitle={equipment.laboratory_name}
        filters={{ entity_type: "EQUIPMENT", entity_id: equipment.id }}
        equipments={[equipment]}
        categories={categories}
        onClose={() => setIsHistoryOpen(false)}
      />

      <ConfirmDialog
        isOpen={pendingStatusAction !== null}
        onClose={() => setPendingStatusAction(null)}
        onConfirm={async () => {
          if (!pendingStatusAction) return;
          if (pendingStatusAction.type === "single") {
            await executeQuickStatusChange(pendingStatusAction.nextStatus);
          } else {
            await executeQuickStatusBreakdownSave(
              pendingStatusAction.maintQty,
              pendingStatusAction.brokenQty
            );
          }
          setPendingStatusAction(null);
        }}
        title="Xác nhận cập nhật trạng thái thiết bị"
        description="Khi chuyển sang Bảo trì/Hư hỏng hoặc giảm số lượng dùng được, hệ thống sẽ tự động hủy các phiếu mượn chưa nhận không còn đủ số lượng."
        confirmLabel="Xác nhận cập nhật"
        tone="warning"
        loading={statusBusy}
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
}
