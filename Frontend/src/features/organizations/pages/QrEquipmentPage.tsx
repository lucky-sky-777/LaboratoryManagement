import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { UICard, UICardHeader } from "@/components/lg";
import { useTheme } from "../../../hooks/useTheme";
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
  EmptyState,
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

  const [isBorrowOpen, setIsBorrowOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);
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
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchEquipmentData = useCallback(async (code: string) => {
    const res = await EquipmentApi.getByQrCodeGlobal(code);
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
            eq.laboratory_id
          ),
          EquipmentBorrowApi.getByOrganization(eq.organization_id, {
            equipment_id: eq.id,
          }),
        ]);
        if (catRes.success && catRes.data) {
          nextCategories = catRes.data;
        }
        if (borrowRes.success && borrowRes.data) {
          nextBorrows = borrowRes.data.filter(
            (b) =>
              b.status === "APPROVED" ||
              b.status === "HANDED_OVER" ||
              b.status === "OVERDUE"
          );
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
  }, []);

  const loadEquipment = useCallback(
    async (code: string) => {
      setLoading(true);
      setError(null);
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
        }
      } catch (err: unknown) {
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
    let active = true;
    fetchEquipmentData(qrCode)
      .then((outcome) => {
        if (!active) return;
        if (outcome.eq) {
          setEquipment(outcome.eq);
          setQuickMaintQty(String(outcome.eq.maintenance_quantity ?? 0));
          setQuickBrokenQty(String(outcome.eq.broken_quantity ?? 0));
          setQrDataUrl(outcome.qrUrl);
          setCategories(outcome.nextCategories);
          setBorrows(outcome.nextBorrows);
          setError(null);
          setReturnStatusMap((prev) => {
            const next = { ...prev };
            for (const b of outcome.nextBorrows) {
              if (!next[b.id]) next[b.id] = "AVAILABLE";
            }
            return next;
          });
        } else {
          setError(outcome.errorMessage);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không thể truy cập thông tin thiết bị từ mã QR này."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [qrCode, fetchEquipmentData]);

  const handleQuickStatusChange = async (nextStatus: EquipmentStatus) => {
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

  const handleQuickStatusBreakdownSave = async () => {
    if (!equipment) return;
    const mQty = Math.max(0, Math.floor(Number(quickMaintQty) || 0));
    const bQty = Math.max(0, Math.floor(Number(quickBrokenQty) || 0));
    if (equipment.borrowed_quantity + mQty + bQty > equipment.quantity) {
      showToast(
        `Tổng số đang mượn (${equipment.borrowed_quantity}) + bảo trì (${mQty}) + hư hỏng (${bQty}) không được vượt quá ${equipment.quantity}.`,
        "error"
      );
      return;
    }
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

  const handleHandOver = async (borrow: EquipmentBorrowResponse) => {
    if (!equipment) return;
    setActionBusyId(borrow.id);
    try {
      const res = await EquipmentBorrowApi.handOver(
        equipment.organization_id,
        borrow.id
      );
      if (res.success) {
        showToast("Đã xác nhận bàn giao thiết bị!");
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
    if (!equipment) return;
    const isQuantityMulti =
      equipment.tracking_type === "QUANTITY" && borrow.quantity > 1;
    const qtyEntry = returnQtyMap[borrow.id] ?? { maint: "0", broken: "0" };
    const mQty = Math.max(0, Math.floor(Number(qtyEntry.maint) || 0));
    const bQty = Math.max(0, Math.floor(Number(qtyEntry.broken) || 0));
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
    return (
      <div
        className="lg-root flex min-h-dvh items-center justify-center bg-canvas-subtle p-4 text-ink"
        data-density="product"
      >
        <UICard className="w-full max-w-md">
          <EmptyState
            icon="qr_code"
            tone="danger"
            title="Không tìm thấy thiết bị"
            description={
              error ||
              "Mã QR không tồn tại hoặc bạn không thuộc tổ chức sở hữu thiết bị này."
            }
            actions={
              <Button
                variant="filled"
                icon="arrow_back"
                onClick={() => navigate("/")}
              >
                Về trang chủ
              </Button>
            }
          />
        </UICard>
      </div>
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
      className="lg-root min-h-dvh bg-canvas-subtle px-app py-6 text-ink"
      data-density="product"
    >
      <div className="mx-auto max-w-content space-y-app-gap">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outlined"
            size="sm"
            icon="arrow_back"
            onClick={() =>
              navigate(`/laboratories/${equipment.organization_id}/equipments`)
            }
          >
            Mở danh sách thiết bị tổ chức
          </Button>
          <div className="flex items-center gap-2">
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
            <Button
              variant="text"
              size="sm"
              icon="home"
              onClick={() => navigate("/")}
            >
              Trang chủ
            </Button>
          </div>
        </div>

        <UICard className="space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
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
              </div>
              <h1 className="text-ui-title-1 text-ink">{equipment.name}</h1>
              <div className="flex items-center gap-1.5 text-ui-subhead text-ink-2">
                <Icon
                  name="science"
                  size={14}
                  className="text-accent-strong"
                />
                <span>{equipment.laboratory_name}</span>
                {equipment.laboratory_status === "INACTIVE" && (
                  <Badge tone="neutral">Phòng tạm ngưng</Badge>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-center gap-1 rounded-ui-card border border-hairline bg-canvas p-2.5">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR ${equipment.qr_code}`}
                  className="size-24 object-contain"
                />
              ) : (
                <Icon name="qr_code" size={40} />
              )}
              <Button
                variant="text"
                size="sm"
                onClick={() => setIsQrModalOpen(true)}
              >
                Tem QR / In
              </Button>
            </div>
          </div>

          <p className="whitespace-pre-wrap text-ui-body leading-relaxed text-ink-2">
            {equipment.description || "Chưa có mô tả chi tiết cho thiết bị này."}
          </p>

          <div
            className={`grid gap-app-gap border-y border-hairline py-4 ${
              equipment.tracking_type === "QUANTITY"
                ? "grid-cols-2 sm:grid-cols-5"
                : "grid-cols-3"
            }`}
          >
            <div className="text-center">
              <div className="text-ui-subhead text-ink-2">Tổng số</div>
              <div className="mt-1 text-ui-metric tabular-nums text-ink">
                {equipment.quantity}
              </div>
            </div>
            <div className="text-center">
              <div className="text-ui-subhead text-ink-2">Sẵn sàng</div>
              <div className="mt-1 text-ui-metric tabular-nums text-success-text">
                {equipment.available_quantity}
              </div>
            </div>
            <div className="text-center">
              <div className="text-ui-subhead text-ink-2">Đang mượn</div>
              <div className="mt-1 text-ui-metric tabular-nums text-warning-text">
                {equipment.borrowed_quantity}
              </div>
            </div>
            {equipment.tracking_type === "QUANTITY" && (
              <>
                <div className="text-center">
                  <div className="text-ui-subhead text-ink-2">Bảo trì</div>
                  <div className="mt-1 text-ui-metric tabular-nums text-accent-strong">
                    {equipment.maintenance_quantity ?? 0}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-ui-subhead text-ink-2">Hư hỏng</div>
                  <div className="mt-1 text-ui-metric tabular-nums text-danger-text">
                    {equipment.broken_quantity ?? 0}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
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
              <Button
                variant="outlined"
                icon="qr_code"
                onClick={() => setIsQrModalOpen(true)}
              >
                Xem & In tem QR
              </Button>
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

        {equipment.can_manage && (
          <UICard className="space-y-5">
            <UICardHeader
              title="Quản lý nhanh thiết bị"
              caption="Cập nhật trạng thái và xử lý bàn giao / hoàn trả"
              className="mb-0"
            />
            {equipment.tracking_type === "QUANTITY" ? (
              <div className="space-y-2.5">
                <div className="text-ui-subhead text-ink">
                  Cập nhật nhanh trạng thái theo số lượng
                </div>
                <div className="flex flex-wrap items-end gap-2.5">
                  <div className="w-32">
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
                  </div>
                  <div className="w-32">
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
                  >
                    Lưu phân bổ
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-ui-subhead text-ink">
                  Cập nhật nhanh trạng thái
                </span>
                <div className="w-56">
                  <Select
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
              </div>
            )}

            <div className="space-y-2.5 border-t border-hairline pt-4">
              <div className="text-ui-headline text-ink">
                Phiếu mượn đang chờ bàn giao / hoàn trả ({borrows.length})
              </div>
              {borrows.length === 0 ? (
                <p className="text-ui-callout text-ink-2">
                  Không có phiếu mượn nào cần bàn giao hoặc hoàn trả.
                </p>
              ) : (
                <div className="divide-y divide-hairline rounded-ui-control border border-hairline">
                  {borrows.map((borrow) => {
                    const meta = getBorrowStatusMeta(borrow.status);
                    const busy = actionBusyId === borrow.id;
                    return (
                      <div
                        key={borrow.id}
                        className="flex flex-col justify-between gap-2 p-3 text-ui-callout sm:flex-row sm:items-center"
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
                          <div className="text-ui-subhead tabular-nums text-ink-2">
                            Số lượng: {borrow.quantity} · Hạn trả:{" "}
                            {new Date(borrow.end_at).toLocaleString("vi-VN")}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {borrow.status === "APPROVED" && (
                            <Button
                              variant="filled"
                              size="sm"
                              icon="hand_over"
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
                                    { value: "AVAILABLE", label: "Sẵn sàng" },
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
            </div>
          </UICard>
        )}
      </div>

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
            } else {
              await loadEquipment(equipment.qr_code);
            }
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
