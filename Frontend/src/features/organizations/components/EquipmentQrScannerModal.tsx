import { useCallback, useEffect, useRef, useState } from "react";
import { SegmentedControl } from "@/components/lg";
import jsQR from "jsqr";
import { EquipmentApi } from "../api/EquipmentApi";
import { EquipmentBorrowApi } from "../api/EquipmentBorrowApi";
import {
  getBorrowStatusMeta,
  type EquipmentBorrowResponse,
  type EquipmentResponse,
  type EquipmentStatus,
} from "../types/OrganizationType";
import {
  decodeQrFromImageFile,
  extractQrCodeFromPayload,
} from "../utils/qrCodeUtils";
import {
  getSystemSettings,
  triggerQrScanFeedback,
} from "../../settings/systemSettings";
import { formatDateTimeSetting } from "../../../utils/dateFormat";
import {
  Badge,
  Button,
  Icon,
  Modal,
  Select,
  Spinner,
  TextField,
  type BadgeTone,
} from "../../../components/ui";

type ScanMode = "camera" | "image" | "manual";

interface EquipmentQrScannerModalProps {
  isOpen: boolean;
  organizationId?: number;
  onClose: () => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
  onBorrow?: (eq: EquipmentResponse) => void;
  onViewDetail?: (eq: EquipmentResponse) => void;
  onEdit?: (eq: EquipmentResponse) => void;
  onChanged?: () => Promise<void> | void;
}

function getStatusBadge(status: EquipmentStatus): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "AVAILABLE":
      return { label: "Sẵn sàng", tone: "success" };
    case "BORROWED":
      return { label: "Đang mượn", tone: "warning" };
    case "MAINTENANCE":
      return { label: "Bảo trì", tone: "info" };
    case "BROKEN":
      return { label: "Hư hỏng", tone: "danger" };
  }
}

export function EquipmentQrScannerModal({
  isOpen,
  organizationId,
  onClose,
  onShowToast,
  onBorrow,
  onViewDetail,
  onEdit,
  onChanged,
}: EquipmentQrScannerModalProps) {
  const [mode, setMode] = useState<ScanMode>(
    () => getSystemSettings().defaultQrScanMode
  );
  const [manualInput, setManualInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [result, setResult] = useState<EquipmentResponse | null>(null);

  const [activeBorrows, setActiveBorrows] = useState<EquipmentBorrowResponse[]>(
    []
  );
  const [loadingBorrows, setLoadingBorrows] = useState(false);
  const [actioningBorrowId, setActioningBorrowId] = useState<number | null>(
    null
  );
  const [returnStatusMap, setReturnStatusMap] = useState<
    Record<number, EquipmentStatus>
  >({});
  const [returnQtyMap, setReturnQtyMap] = useState<
    Record<number, { maint: string; broken: string }>
  >({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastScannedRef = useRef<string>("");

  const stopCameraStream = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    stopCameraStream();
    setCameraReady(false);
  }, [stopCameraStream]);

  const loadActiveBorrowsForEquipment = useCallback(
    async (eq: EquipmentResponse) => {
      if (!eq.can_manage) {
        setActiveBorrows([]);
        return;
      }
      setLoadingBorrows(true);
      try {
        const res = await EquipmentBorrowApi.getByOrganization(
          eq.organization_id,
          {
            equipment_id: eq.id,
            statuses: ["APPROVED", "HANDED_OVER", "OVERDUE"],
            page: 0,
            size: 20,
          }
        );
        if (res.success && res.data) {
          const actionable = res.data.content;
          setActiveBorrows(actionable);
          setReturnStatusMap((prev) => {
            const next = { ...prev };
            for (const b of actionable) {
              if (!next[b.id]) next[b.id] = "AVAILABLE";
            }
            return next;
          });
        }
      } catch {
        setActiveBorrows([]);
      } finally {
        setLoadingBorrows(false);
      }
    },
    []
  );

  const lookupByPayload = useCallback(
    async (rawPayload: string) => {
      const code = extractQrCodeFromPayload(rawPayload);
      if (!code) {
        setError("Vui lòng nhập hoặc quét mã QR hợp lệ.");
        return;
      }

      setLoading(true);
      setError(null);
      setResult(null);
      setActiveBorrows([]);

      try {
        const res = organizationId
          ? await EquipmentApi.getByQrCode(organizationId, code)
          : await EquipmentApi.getByQrCodeGlobal(code);

        if (res.success && res.data) {
          setResult(res.data);
          stopCamera();
          await loadActiveBorrowsForEquipment(res.data);
        } else {
          setError(res.message || "Không tìm thấy thiết bị với mã QR này.");
        }
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Không tìm thấy thiết bị với mã QR này."
        );
      } finally {
        setLoading(false);
      }
    },
    [organizationId, stopCamera, loadActiveBorrowsForEquipment]
  );

  useEffect(() => {
    if (!isOpen || mode !== "camera" || result !== null) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    lastScannedRef.current = "";

    const startCamera = async () => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        if (!cancelled) {
          setCameraError(
            "Trình duyệt hoặc kết nối hiện tại không hỗ trợ truy cập camera. Hãy dùng tab Tải ảnh QR hoặc Nhập mã."
          );
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraError(null);
          setCameraReady(true);
        }

        const tick = () => {
          if (cancelled) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (
            video &&
            canvas &&
            video.readyState === video.HAVE_ENOUGH_DATA &&
            video.videoWidth > 0 &&
            video.videoHeight > 0
          ) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(
                0,
                0,
                canvas.width,
                canvas.height
              );
              const decoded = jsQR(
                imgData.data,
                imgData.width,
                imgData.height,
                { inversionAttempts: "dontInvert" }
              );
              if (decoded && decoded.data) {
                const payload = decoded.data.trim();
                if (payload && payload !== lastScannedRef.current) {
                  lastScannedRef.current = payload;
                  triggerQrScanFeedback();
                  void lookupByPayload(payload);
                  return;
                }
              }
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };

        rafRef.current = requestAnimationFrame(tick);
      } catch (err: unknown) {
        if (!cancelled) {
          const message =
            err instanceof Error && err.name === "NotAllowedError"
              ? "Bạn chưa cấp quyền truy cập camera. Vui lòng cấp quyền hoặc chọn Tải ảnh QR / Nhập mã."
              : "Không thể mở camera trên thiết bị này. Hãy thử tải ảnh QR hoặc nhập mã thủ công.";
          setCameraError(message);
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [isOpen, mode, result, stopCameraStream, lookupByPayload]);

  const handleClose = () => {
    stopCamera();
    setMode(getSystemSettings().defaultQrScanMode);
    setResult(null);
    setError(null);
    setCameraError(null);
    setManualInput("");
    setActiveBorrows([]);
    onClose();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const decoded = await decodeQrFromImageFile(file);
      if (!decoded) {
        setError(
          "Không nhận diện được mã QR trong hình ảnh. Hãy chọn ảnh rõ nét hơn."
        );
        setLoading(false);
        return;
      }
      await lookupByPayload(decoded);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Không thể xử lý tệp hình ảnh."
      );
      setLoading(false);
    }
  };

  const handleHandOver = async (borrow: EquipmentBorrowResponse) => {
    if (!result) return;
    setActioningBorrowId(borrow.id);
    try {
      const res = await EquipmentBorrowApi.handOver(
        result.organization_id,
        borrow.id
      );
      if (res.success) {
        onShowToast("Đã xác nhận bàn giao thiết bị!");
        await lookupByPayload(result.qr_code);
        await onChanged?.();
      } else {
        onShowToast(res.message || "Bàn giao thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Bàn giao thất bại.",
        "error"
      );
    } finally {
      setActioningBorrowId(null);
    }
  };

  const handleReturn = async (borrow: EquipmentBorrowResponse) => {
    if (!result) return;
    const isQuantityMulti =
      result.tracking_type === "QUANTITY" && borrow.quantity > 1;
    const qtyEntry = returnQtyMap[borrow.id] ?? { maint: "0", broken: "0" };
    const mQty = Math.max(0, Math.floor(Number(qtyEntry.maint) || 0));
    const bQty = Math.max(0, Math.floor(Number(qtyEntry.broken) || 0));
    if (isQuantityMulti && mQty + bQty > borrow.quantity) {
      onShowToast(
        `Tổng số bảo trì và hư hỏng không được vượt quá ${borrow.quantity}.`,
        "error"
      );
      return;
    }

    const statusAfterReturn = returnStatusMap[borrow.id] ?? "AVAILABLE";
    const payload = isQuantityMulti
      ? { maintenance_quantity: mQty, broken_quantity: bQty }
      : statusAfterReturn;

    setActioningBorrowId(borrow.id);
    try {
      const res = await EquipmentBorrowApi.returnEquipment(
        result.organization_id,
        borrow.id,
        payload
      );
      if (res.success) {
        onShowToast("Đã xác nhận hoàn trả thiết bị!");
        await lookupByPayload(result.qr_code);
        await onChanged?.();
      } else {
        onShowToast(res.message || "Hoàn trả thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Hoàn trả thất bại.",
        "error"
      );
    } finally {
      setActioningBorrowId(null);
    }
  };

  const canBorrowResult =
    result !== null &&
    result.laboratory_status === "ACTIVE" &&
    result.status === "AVAILABLE" &&
    result.available_quantity > 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Quét & tra cứu mã QR thiết bị"
      subtitle="Quét bằng camera, tải ảnh tem QR hoặc nhập chuỗi mã định danh"
      icon="qr_code"
      iconTone="brand"
      maxWidthClass="max-w-lg"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div>
            {result && (
              <Button
                variant="text"
                size="sm"
                icon="refresh"
                onClick={() => {
                  setResult(null);
                  setError(null);
                  setCameraError(null);
                  setCameraReady(false);
                  setActiveBorrows([]);
                  lastScannedRef.current = "";
                }}
              >
                Quét mã khác
              </Button>
            )}
          </div>
          <Button variant="outlined" onClick={handleClose}>
            Đóng
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Mode Switcher */}
        <SegmentedControl<ScanMode>
          aria-label="Chế độ quét mã QR"
          size="sm"
          block
          value={mode}
          onChange={(nextMode) => {
            setMode(nextMode);
            setError(null);
            if (nextMode !== "camera") {
              stopCamera();
            } else {
              setCameraError(null);
              setCameraReady(false);
            }
          }}
          options={[
            { value: "camera", label: "Camera" },
            { value: "image", label: "Ảnh QR" },
            { value: "manual", label: "Nhập mã" },
          ]}
        />

        {/* Camera Mode */}
        {mode === "camera" && !result && (
          <div className="space-y-2.5">
            {cameraError ? (
              <div className="space-y-2 rounded-ui-control bg-warning/[0.14] p-4 text-ui-callout text-warning-text">
                <div className="flex items-center gap-1.5 font-medium">
                  <Icon name="warning" size={15} />
                  <span>Không thể bật camera</span>
                </div>
                <p>{cameraError}</p>
              </div>
            ) : (
              <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-ui-card border border-hairline bg-ink">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className="size-full object-cover"
                />
                <canvas ref={canvasRef} className="hidden" />
                {!cameraReady && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-scrim text-ui-callout text-canvas">
                    <Spinner size="md" />
                    <span>Đang khởi động camera…</span>
                  </div>
                )}
                {cameraReady && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="size-44 rounded-ui-card border-2 border-canvas/85 ring-4 ring-scrim" />
                  </div>
                )}
              </div>
            )}
            <p className="text-center text-ui-caption text-ink-2">
              Đưa tem mã QR thiết bị vào khung ngắm để tự động nhận diện.
            </p>
          </div>
        )}

        {/* Image Upload Mode */}
        {mode === "image" && !result && (
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-ui-card border border-dashed border-hairline-strong bg-canvas-subtle px-4 py-8 text-center transition-colors hover:bg-ink/[0.04]"
            >
              <div className="flex size-10 items-center justify-center rounded-pill bg-ink/[0.06] text-ink-2">
                <Icon name="upload" size={20} />
              </div>
              <div className="text-ui-headline text-ink">
                Chọn ảnh chứa mã QR thiết bị
              </div>
              <div className="text-ui-caption text-ink-2">
                Hỗ trợ ảnh PNG, JPG, WebP chụp từ tem QR hoặc tải về từ hệ
                thống
              </div>
            </button>
          </div>
        )}

        {/* Manual Input Mode */}
        {mode === "manual" && !result && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void lookupByPayload(manualInput);
            }}
            className="flex items-end gap-2"
          >
            <div className="flex-1">
              <TextField
                label="Mã QR hoặc liên kết QR"
                value={manualInput}
                onChange={(e) => {
                  setManualInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Dán mã UUID hoặc URL /qr/..."
                leadingIcon="qr_code"
              />
            </div>
            <Button
              type="submit"
              variant="filled"
              icon="search"
              loading={loading}
            >
              Tra cứu
            </Button>
          </form>
        )}

        {loading && (
          <div className="flex items-center justify-center gap-2 py-4 text-ui-callout text-ink-2">
            <Spinner size="sm" className="text-accent-strong" />
            <span>Đang tra cứu thông tin thiết bị…</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-ui-control bg-danger/[0.12] p-3 text-ui-callout text-danger-text"
          >
            <Icon name="error" size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Result Card */}
        {result && (
          <div className="space-y-3 rounded-ui-card border border-hairline bg-canvas-subtle p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-ui-headline text-ink">{result.name}</div>
                <div className="text-ui-subhead text-ink-2">
                  {result.laboratory_name}
                  {result.category_name ? ` · ${result.category_name}` : ""}
                </div>
              </div>
              <Badge tone={getStatusBadge(result.status).tone} dot>
                {getStatusBadge(result.status).label}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-ui-callout text-ink-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="tabular-nums">
                  Khả dụng:{" "}
                  <strong className="text-ink">
                    {result.available_quantity} / {result.quantity}
                  </strong>
                </span>
                {result.tracking_type === "QUANTITY" &&
                  result.maintenance_quantity > 0 && (
                    <Badge tone="info">
                      Bảo trì: {result.maintenance_quantity}
                    </Badge>
                  )}
                {result.tracking_type === "QUANTITY" &&
                  result.broken_quantity > 0 && (
                    <Badge tone="danger">
                      Hư hỏng: {result.broken_quantity}
                    </Badge>
                  )}
              </div>
              <Badge tone="neutral" mono>
                {result.qr_code}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {onBorrow && (
                <Button
                  variant="filled"
                  size="sm"
                  icon="swap_horiz"
                  disabled={!canBorrowResult}
                  onClick={() => {
                    handleClose();
                    onBorrow(result);
                  }}
                >
                  Mượn thiết bị
                </Button>
              )}
              {onViewDetail && (
                <Button
                  variant="outlined"
                  size="sm"
                  icon="visibility"
                  onClick={() => {
                    handleClose();
                    onViewDetail(result);
                  }}
                >
                  Chi tiết
                </Button>
              )}
              {result.can_manage && onEdit && (
                <Button
                  variant="outlined"
                  size="sm"
                  icon="edit"
                  onClick={() => {
                    handleClose();
                    onEdit(result);
                  }}
                >
                  Chỉnh sửa
                </Button>
              )}
            </div>

            {/* Quick Manager Handover / Return from QR scan */}
            {result.can_manage && (
              <div className="space-y-2 border-t border-hairline pt-2.5">
                <div className="text-ui-subhead text-ink">
                  Xử lý nhanh phiếu mượn liên quan
                </div>
                {loadingBorrows ? (
                  <div className="flex items-center gap-2 text-ui-callout text-ink-2">
                    <Spinner size="sm" />
                    <span>Đang tải phiếu mượn…</span>
                  </div>
                ) : activeBorrows.length === 0 ? (
                  <p className="text-ui-caption text-ink-2">
                    Không có phiếu mượn nào đang chờ bàn giao hoặc chờ hoàn trả
                    cho thiết bị này.
                  </p>
                ) : (
                  <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                    {activeBorrows.map((borrow) => {
                      const meta = getBorrowStatusMeta(borrow.status);
                      const busy = actioningBorrowId === borrow.id;
                      return (
                        <div
                          key={borrow.id}
                          className="space-y-2 rounded-ui-control border border-hairline bg-surface p-2.5 text-ui-callout"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate font-medium text-ink">
                                {borrow.creator_display_name ||
                                  borrow.creator_username}{" "}
                                · SL: {borrow.quantity}
                              </div>
                              <div className="text-ui-caption tabular-nums text-ink-2">
                                Hạn trả:{" "}
                                {formatDateTimeSetting(borrow.end_at)}
                              </div>
                            </div>
                            <Badge tone={meta.tone} icon={meta.icon}>
                              {meta.label}
                            </Badge>
                          </div>

                          {borrow.status === "APPROVED" && (
                            <div className="flex justify-end">
                              <Button
                                variant="filled"
                                size="sm"
                                icon="hand_over"
                                loading={busy}
                                onClick={() => void handleHandOver(borrow)}
                              >
                                Xác nhận bàn giao
                              </Button>
                            </div>
                          )}

                          {(borrow.status === "HANDED_OVER" ||
                            borrow.status === "OVERDUE") && (
                            <div className="flex flex-wrap items-end justify-end gap-2">
                              {result.tracking_type === "QUANTITY" &&
                              borrow.quantity > 1 ? (
                                <>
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
                                </>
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
                                      label: "Tình trạng: Sẵn sàng",
                                    },
                                    {
                                      value: "MAINTENANCE",
                                      label: "Tình trạng: Bảo trì",
                                    },
                                    {
                                      value: "BROKEN",
                                      label: "Tình trạng: Hư hỏng",
                                    },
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
                                Xác nhận hoàn trả
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
