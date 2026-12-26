import QRCode from "qrcode";
import jsQR from "jsqr";
import type { EquipmentResponse } from "../types/OrganizationType";
import { getSystemSettings } from "../../settings/systemSettings";

/**
 * Builds the canonical URL encoded into physical equipment QR stickers.
 * Scanning with any phone camera opens `/qr/{qrCode}` directly inside the app.
 */
export function buildEquipmentQrUrl(qrCode: string): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/qr/${encodeURIComponent(qrCode)}`;
}

/**
 * Extracts the equipment QR UUID from either a full `/qr/{code}` URL or a raw UUID string.
 */
export function extractQrCodeFromPayload(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const match = trimmed.match(/\/qr\/([^/?#]+)/i);
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1]).trim();
    } catch {
      return match[1].trim();
    }
  }
  return trimmed;
}

/**
 * Generates a real ISO/IEC 18004 QR code PNG data URL.
 */
export async function generateQrDataUrl(
  value: string,
  width = 320
): Promise<string> {
  const { qrErrorCorrectionLevel } = getSystemSettings();
  return QRCode.toDataURL(value, {
    errorCorrectionLevel: qrErrorCorrectionLevel,
    margin: 2,
    width,
    color: {
      dark: "#111322",
      light: "#FFFFFF",
    },
  });
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.length > 0) {
    const lastIdx = lines.length - 1;
    let last = lines[lastIdx];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) {
      last = last.slice(0, -1);
    }
    if (words.join(" ").length > lines.join(" ").length) {
      lines[lastIdx] = `${last}…`;
    }
  }

  let y = startY;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

/**
 * Renders a high-resolution printable PNG sticker containing the real QR code,
 * equipment name, laboratory name, and UUID code.
 */
export async function buildQrStickerDataUrl(
  equipment: EquipmentResponse
): Promise<string> {
  const { qrErrorCorrectionLevel, qrStickerShowUuid } = getSystemSettings();
  const width = 560;
  const qrSize = 380;
  const paddingX = 40;
  const topPadding = 36;
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, buildEquipmentQrUrl(equipment.qr_code), {
    errorCorrectionLevel: qrErrorCorrectionLevel,
    margin: 2,
    width: qrSize,
    color: {
      dark: "#111322",
      light: "#FFFFFF",
    },
  });

  const height = qrStickerShowUuid ? 610 : 576;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return qrCanvas.toDataURL("image/png");
  }

  // White card background + crisp border
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#DCE0EE";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  // Header label
  ctx.fillStyle = "#0071E3";
  ctx.font = "bold 16px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("TEM THIẾT BỊ PHÒNG THÍ NGHIỆM", width / 2, topPadding + 10);

  // Real QR Code
  const qrX = (width - qrSize) / 2;
  const qrY = topPadding + 28;
  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

  // Equipment name
  ctx.fillStyle = "#111322";
  ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
  const afterNameY = drawWrappedText(
    ctx,
    equipment.name,
    width / 2,
    qrY + qrSize + 34,
    width - paddingX * 2,
    28,
    2
  );

  // Laboratory name
  ctx.fillStyle = "#434861";
  ctx.font = "600 16px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    equipment.laboratory_name,
    width / 2,
    Math.min(afterNameY + 12, qrStickerShowUuid ? height - 62 : height - 28)
  );

  // UUID code (optional)
  if (qrStickerShowUuid) {
    ctx.fillStyle = "#656B85";
    ctx.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(equipment.qr_code, width / 2, height - 30);
  }

  return canvas.toDataURL("image/png");
}

/**
 * Decodes a real QR code from an uploaded image file using jsQR.
 */
export async function decodeQrFromImageFile(
  file: File
): Promise<string | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Không thể đọc tệp hình ảnh."));
      image.src = objectUrl;
    });

    const maxDim = 1600;
    const baseScale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const scales = [baseScale, baseScale * 0.65, baseScale * 0.4];

    for (const scale of scales) {
      const w = Math.max(64, Math.round(img.width * scale));
      const h = Math.max(64, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) continue;

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const imageData = ctx.getImageData(0, 0, w, h);
      const result = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "attemptBoth",
      });
      if (result && result.data) {
        return result.data;
      }
    }

    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
