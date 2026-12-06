import { useMemo } from "react";
import type { EquipmentResponse } from "../types/OrganizationType";
import { Badge, Button, Modal } from "../../../components/ui";

interface EquipmentQrModalProps {
  isOpen: boolean;
  equipment: EquipmentResponse | null;
  onClose: () => void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

/**
 * Generates a deterministic 21x21 QR-like visual matrix from the qr_code string
 * with standard 7x7 finder patterns so every equipment has a clean scannable-style badge.
 */
function buildVisualMatrix(seed: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash & 1) === 1;
    }
  }
  return grid;
}

export function EquipmentQrModal({
  isOpen,
  equipment,
  onClose,
  onShowToast,
}: EquipmentQrModalProps) {
  const matrix = useMemo(
    () => buildVisualMatrix(equipment?.qr_code || "equipment"),
    [equipment?.qr_code]
  );

  if (!equipment) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(equipment.qr_code);
      onShowToast("Đã sao chép mã QR thiết bị!");
    } catch {
      onShowToast(`Mã QR: ${equipment.qr_code}`, "info");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Mã QR thiết bị"
      subtitle={equipment.name}
      icon="qr_code"
      iconTone="brand"
      maxWidthClass="max-w-sm"
      footer={
        <>
          <Button variant="outlined" icon="content_copy" onClick={handleCopy}>
            Sao chép mã
          </Button>
          <Button variant="filled" onClick={onClose}>
            Đóng
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="rounded-2xl border border-[var(--color-border)] bg-white p-4 shadow-xs">
          <svg
            viewBox="0 0 21 21"
            className="h-44 w-44 text-[#111814]"
            shapeRendering="crispEdges"
            aria-label={`QR code ${equipment.qr_code}`}
          >
            <rect width="21" height="21" fill="#FFFFFF" />
            {matrix.map((row, r) =>
              row.map((on, c) =>
                on ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c}
                    y={r}
                    width={1}
                    height={1}
                    fill="currentColor"
                  />
                ) : null
              )
            )}
          </svg>
        </div>

        <div className="space-y-1.5 w-full">
          <div className="text-xs text-[var(--color-ink-muted)]">
            Phòng: <strong className="text-[var(--color-ink)]">{equipment.laboratory_name}</strong>
          </div>
          <div className="flex justify-center">
            <Badge tone="neutral" mono>
              {equipment.qr_code}
            </Badge>
          </div>
          <p className="text-[11px] text-[var(--color-ink-muted)]">
            Dùng mã QR này để tra cứu nhanh thiết bị trong tổ chức.
          </p>
        </div>
      </div>
    </Modal>
  );
}
