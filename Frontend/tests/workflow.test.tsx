// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { allows, conflicts, validCount } from "../src/features/organizations/utils/workflow";
import { EquipmentBorrowApi } from "../src/features/organizations/api/EquipmentBorrowApi";
import { LaboratoryBookingApi } from "../src/features/organizations/api/LaboratoryBookingApi";
import { BorrowEquipmentModal } from "../src/features/organizations/components/BorrowEquipmentModal";
import { BookLaboratoryModal } from "../src/features/organizations/components/BookLaboratoryModal";
import type { EquipmentResponse, LaboratoryBookingResponse, LaboratoryResponse } from "../src/features/organizations/types/OrganizationType";

const start = Date.parse("2030-01-01T08:00:00Z");
const end = start + 3600000;
const room = { status: "APPROVED", laboratory_status: "ACTIVE", start_at: new Date(start).toISOString(),
  end_at: new Date(end).toISOString(), allowed_actions: ["CHECK_IN", "CANCEL"] } as LaboratoryBookingResponse;
const props = { isOpen: true, organizationId: 1, onCreated: vi.fn(), onClose: vi.fn(), onShowToast: vi.fn() };

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("workflow", () => {
  it("uses half-open intervals", () => {
    expect(allows(room, "CHECK_IN", start - 1)).toBe(false);
    expect(allows(room, "CHECK_IN", start)).toBe(true);
    expect(allows(room, "CHECK_IN", end)).toBe(false);
    expect(allows(room, "CANCEL", start)).toBe(false);
    expect(allows({ ...room, can_manage: true }, "CANCEL", start)).toBe(true);
    expect(allows({ ...room, laboratory_status: "INACTIVE" }, "CHECK_IN", start)).toBe(false);
    expect(allows({ ...room, allowed_actions: [] }, "CHECK_IN", start)).toBe(false);
    expect(allows({ ...room, status: "IN_USE", allowed_actions: ["CHECK_OUT"] }, "CHECK_OUT", end)).toBe(true);
  });

  it("blocks overlaps and rooms still occupied after the scheduled end", () => {
    expect(conflicts([room], end, end + 1, start)).toBe(false);
    expect(conflicts([room], end - 1, end + 1, start)).toBe(true);
    expect(conflicts([{ ...room, status: "IN_USE" }], end + 100, end + 200, end)).toBe(true);
  });

  it.each(["", " ", "-1", "1.5", "2147483648", "1e3"])("rejects invalid quantity %s", raw => {
    expect(validCount(raw)).toBe(false);
  });

  it("uses scheduled availability for the input limit", async () => {
    vi.spyOn(EquipmentBorrowApi, "availability").mockResolvedValue({
      success: true, code: 200, time: "", message: "",
      data: { total_quantity: 5, usable_quantity: 5, available_now: 2, available_in_window: 5, can_request: true }
    });
    const equipment = { id: 1, name: "Pipette", laboratory_status: "ACTIVE", status: "AVAILABLE",
      quantity: 5, available_quantity: 2, tracking_type: "QUANTITY" } as EquipmentResponse;
    render(<BorrowEquipmentModal {...props} equipment={equipment} />);
    await waitFor(() => expect(screen.getByRole("spinbutton").getAttribute("max")).toBe("5"), { timeout: 5000 });
  });

  it("does not present a failed room schedule as an empty one", async () => {
    vi.spyOn(LaboratoryBookingApi, "getLaboratorySchedule").mockRejectedValue(new Error("offline"));
    render(<BookLaboratoryModal {...props} laboratory={{ id: 1, name: "Lab", status: "ACTIVE" } as LaboratoryResponse} />);
    expect(await screen.findByText(/Không tải được lịch phòng/)).toBeTruthy();
    expect(screen.queryByText(/Phòng hiện chưa có lịch/)).toBeNull();
  });
});
