import { useEffect, useState } from "react";
import { EquipmentApi } from "../api/EquipmentApi";
import type { EquipmentResponse } from "../types/OrganizationType";
import {
  buildEquipmentQrUrl,
  buildQrStickerDataUrl,
  generateQrDataUrl,
} from "../utils/qrCodeUtils";
import {
  Badge,
  Button,
  ConfirmDialog,
  Modal,
  Spinner,
} from "../../../components/ui";

interface EquipmentQrModalProps {
  isOpen: boolean;
  equipment: EquipmentResponse | null;
  onClose: () => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
  onRegenerated?: (updated: EquipmentResponse) => Promise<void> | void;
}

export function EquipmentQrModal({
  isOpen,
  equipment,
  onClose,
  onShowToast,
  onRegenerated,
}: EquipmentQrModalProps) {
  const [qrResult, setQrResult] = useState<{
    code: string;
    url: string;
  } | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const qrUrl = equipment ? buildEquipmentQrUrl(equipment.qr_code) : "";
  const qrDataUrl =
    equipment && qrResult?.code === equipment.qr_code ? qrResult.url : "";
  const generating = Boolean(
    isOpen && equipment?.qr_code && qrResult?.code !== equipment.qr_code
  );

  useEffect(() => {
    if (!isOpen || !equipment?.qr_code) return;
    let active = true;
    const targetCode = equipment.qr_code;
    generateQrDataUrl(buildEquipmentQrUrl(targetCode), 300)
      .then((url) => {
        if (active) setQrResult({ code: targetCode, url });
      })
      .catch(() => {
        if (active) setQrResult({ code: targetCode, url: "" });
      });
    return () => {
      active = false;
    };
  }, [isOpen, equipment?.qr_code]);

  if (!equipment) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(equipment.qr_code);
      onShowToast("Đã sao chép mã QR thiết bị!");
    } catch {
      onShowToast(`Mã QR: ${equipment.qr_code}`, "info");
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl);
      onShowToast("Đã sao chép liên kết QR thiết bị!");
    } catch {
      onShowToast(qrUrl, "info");
    }
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const stickerUrl = await buildQrStickerDataUrl(equipment);
      const link = document.createElement("a");
      const safeName = equipment.name
        .toLowerCase()
        .replace(/[^a-z0-9\u00C0-\u024F]+/gi, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40);
      link.download = `qr-${safeName || "equipment"}-${equipment.id}.png`;
      link.href = stickerUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onShowToast("Đã tải ảnh tem QR thiết bị!");
    } catch {
      onShowToast("Không thể tạo ảnh tem QR.", "error");
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = async () => {
    try {
      const stickerUrl = await buildQrStickerDataUrl(equipment);
      const win = window.open("", "_blank", "width=480,height=640");
      if (!win) {
        onShowToast(
          "Trình duyệt đã chặn cửa sổ in. Vui lòng cho phép popup.",
          "error"
        );
        return;
      }
      win.document.write(`<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <title>In tem QR - ${equipment.name.replace(/</g, "&lt;")}</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #ffffff;
        font-family: system-ui, -apple-system, sans-serif;
      }
      img {
        width: 340px;
        max-width: 90vw;
        height: auto;
      }
      @media print {
        body { min-height: auto; padding: 12mm; }
      }
    </style>
  </head>
  <body>
    <img id="sticker" src="${stickerUrl}" alt="QR Sticker" />
    <script>
      const img = document.getElementById('sticker');
      img.onload = () => { setTimeout(() => { window.print(); }, 150); };
    </script>
  </body>
</html>`);
      win.document.close();
    } catch {
      onShowToast("Không thể chuẩn bị trang in tem QR.", "error");
    }
  };

  const handleConfirmRegenerate = async () => {
    setRegenerating(true);
    try {
      const res = await EquipmentApi.regenerateQrCode(
        equipment.organization_id,
        equipment.laboratory_id,
        equipment.id
      );
      if (res.success && res.data) {
        setConfirmRegenerate(false);
        onShowToast("Đã cấp lại mã QR mới cho thiết bị!");
        await onRegenerated?.(res.data);
      } else {
        onShowToast(res.message || "Cấp lại mã QR thất bại.", "error");
      }
    } catch (err: unknown) {
      onShowToast(
        err instanceof Error ? err.message : "Cấp lại mã QR thất bại.",
        "error"
      );
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Tem mã QR thiết bị"
        subtitle={equipment.name}
        icon="qr_code"
        iconTone="brand"
        maxWidthClass="max-w-md"
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div>
              {equipment.can_manage && (
                <Button
                  variant="danger-text"
                  size="sm"
                  icon="refresh"
                  onClick={() => setConfirmRegenerate(true)}
                >
                  Cấp lại mã QR
                </Button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outlined"
                size="sm"
                icon="print"
                onClick={handlePrint}
              >
                In tem
              </Button>
              <Button
                variant="outlined"
                size="sm"
                icon="download"
                loading={downloading}
                onClick={handleDownloadPng}
              >
                Tải PNG
              </Button>
              <Button variant="filled" size="sm" onClick={onClose}>
                Đóng
              </Button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="rounded-2xl border border-[var(--color-border)] bg-white p-4 shadow-xs flex items-center justify-center min-h-[212px] min-w-[212px]">
            {generating || !qrDataUrl ? (
              <Spinner size="md" className="text-[var(--color-brand)]" />
            ) : (
              <img
                src={qrDataUrl}
                alt={`QR code ${equipment.qr_code}`}
                className="h-44 w-44 object-contain"
              />
            )}
          </div>

          <div className="space-y-2 w-full">
            <div className="text-xs text-[var(--color-ink-muted)]">
              Phòng:{" "}
              <strong className="text-[var(--color-ink)]">
                {equipment.laboratory_name}
              </strong>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <Badge tone="neutral" mono>
                {equipment.qr_code}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button
                variant="text"
                size="sm"
                icon="content_copy"
                onClick={handleCopyCode}
              >
                Sao chép mã
              </Button>
              <Button
                variant="text"
                size="sm"
                icon="open_in_new"
                onClick={handleCopyLink}
              >
                Sao chép liên kết
              </Button>
            </div>

            <p className="text-[11px] text-[var(--color-ink-muted)] leading-relaxed">
              Quét mã bằng camera điện thoại hoặc trình quét trong ứng dụng để
              mở trực tiếp trang thiết bị và thực hiện mượn/bàn giao/hoàn trả.
            </p>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmRegenerate}
        onClose={() => setConfirmRegenerate(false)}
        onConfirm={handleConfirmRegenerate}
        title="Cấp lại mã QR thiết bị?"
        description={`Mã QR mới sẽ được tạo cho "${equipment.name}".\nTem QR cũ đang dán trên thiết bị sẽ không còn sử dụng được nữa.`}
        confirmLabel="Cấp lại mã QR"
        tone="warning"
        loading={regenerating}
      />
    </>
  );
}
