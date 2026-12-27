// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LabOperationsRail } from "../src/features/home/components/LabOperationsRail";
import {
  formatBookingTimeWindow,
  getBorrowDeadlineInfo,
  groupBookingsIntoAgenda,
  prioritizeBorrows,
} from "../src/features/home/utils/labOperations";
import type {
  EquipmentBorrowResponse,
  LaboratoryBookingResponse,
  PersonalWorkspaceSummaryResponse,
} from "../src/features/organizations/types/OrganizationType";

function localIso(
  year: number,
  monthZeroBased: number,
  day: number,
  hour: number,
  minute = 0
): string {
  return new Date(year, monthZeroBased, day, hour, minute, 0, 0).toISOString();
}

const NOW = new Date(2026, 11, 27, 10, 0, 0, 0).getTime();

const SUMMARY: PersonalWorkspaceSummaryResponse = {
  joined_orgs_count: 3,
  managed_orgs_count: 1,
  member_orgs_count: 2,
  pending_join_requests_count: 0,
  pending_invites_count: 0,
  active_borrows_count: 5,
  overdue_borrows_count: 2,
  total_borrows_count: 12,
  active_bookings_count: 4,
  total_bookings_count: 9,
};

function makeBooking(
  overrides: Partial<LaboratoryBookingResponse>
): LaboratoryBookingResponse {
  return {
    id: 1,
    organization_id: 10,
    organization_name: "Viện Quang học",
    laboratory_id: 100,
    laboratory_name: "Phòng Laser A1",
    laboratory_location: "Tầng 3, Nhà B",
    laboratory_status: "ACTIVE",
    creator_user_id: 1,
    creator_username: "minh",
    start_at: localIso(2026, 11, 27, 9, 0),
    end_at: localIso(2026, 11, 27, 11, 30),
    status: "APPROVED",
    allowed_actions: [],
    created_at: localIso(2026, 11, 26, 12, 0),
    ...overrides,
  };
}

function makeBorrow(
  overrides: Partial<EquipmentBorrowResponse>
): EquipmentBorrowResponse {
  return {
    id: 1,
    organization_id: 20,
    organization_name: "Khoa Hóa lý",
    laboratory_id: 200,
    laboratory_name: "Phòng Phổ nghiệm",
    equipment_id: 500,
    equipment_name: "Máy quang phổ UV-Vis",
    equipment_qr_code: "QR-UV-500",
    equipment_tracking_type: "QUANTITY",
    quantity: 1,
    creator_user_id: 1,
    creator_username: "minh",
    start_at: localIso(2026, 11, 26, 9, 0),
    end_at: localIso(2026, 11, 27, 14, 0),
    status: "HANDED_OVER",
    allowed_actions: [],
    created_at: localIso(2026, 11, 25, 10, 0),
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
});

describe("labOperations helpers", () => {
  it("formats same-day 24h, 12h, and multi-day booking time windows", () => {
    expect(
      formatBookingTimeWindow(
        localIso(2026, 11, 27, 9, 0),
        localIso(2026, 11, 27, 11, 30),
        NOW,
        { dateFormat: "dd/MM/yyyy", timeFormat: "24h" }
      )
    ).toBe("09:00–11:30");

    expect(
      formatBookingTimeWindow(
        localIso(2026, 11, 27, 9, 0),
        localIso(2026, 11, 27, 11, 30),
        NOW,
        { dateFormat: "dd/MM/yyyy", timeFormat: "12h" }
      )
    ).toBe("09:00 AM–11:30 AM");

    expect(
      formatBookingTimeWindow(
        localIso(2026, 11, 27, 9, 0),
        localIso(2026, 11, 28, 17, 0),
        NOW,
        { dateFormat: "dd/MM/yyyy", timeFormat: "24h" }
      )
    ).toBe("09:00 27/12 – 17:00 28/12");
  });

  it("groups bookings chronologically into ongoing, today, tomorrow, and upcoming with live progress", () => {
    const bookings = [
      makeBooking({
        id: 4,
        start_at: localIso(2026, 11, 30, 13, 0),
        end_at: localIso(2026, 11, 30, 15, 0),
        status: "APPROVED",
      }),
      makeBooking({
        id: 2,
        start_at: localIso(2026, 11, 27, 14, 0),
        end_at: localIso(2026, 11, 27, 16, 0),
        status: "APPROVED",
      }),
      makeBooking({
        id: 3,
        start_at: localIso(2026, 11, 28, 8, 30),
        end_at: localIso(2026, 11, 28, 10, 0),
        status: "PENDING",
      }),
      makeBooking({
        id: 1,
        start_at: localIso(2026, 11, 27, 9, 0),
        end_at: localIso(2026, 11, 27, 11, 30),
        status: "IN_USE",
      }),
      makeBooking({
        id: 5,
        start_at: localIso(2026, 11, 26, 22, 0),
        end_at: localIso(2026, 11, 27, 9, 0),
        status: "IN_USE",
      }),
    ];

    const groups = groupBookingsIntoAgenda(bookings, NOW, {
      dateFormat: "dd/MM/yyyy",
      timeFormat: "24h",
    });

    expect(groups.map((g) => g.label)).toEqual([
      "Đang diễn ra",
      "Hôm nay",
      "Ngày mai",
      "Sắp tới",
    ]);

    expect(groups[0].items[0].isOvertime).toBe(true);
    expect(groups[0].items[0].sessionCue).toBe(
      "Quá giờ trả phòng · Quá hạn 1 giờ"
    );
    expect(groups[0].items[0].sessionProgress).toBe(1);

    expect(groups[1].dateLabel).toBe("27/12");
    expect(groups[1].items.map((i) => i.booking.id)).toEqual([1, 2]);
    expect(groups[1].items[0].timeWindow).toBe("09:00–11:30");
    expect(groups[1].items[0].durationLabel).toBe("2g30p");
    expect(groups[1].items[0].isLiveSession).toBe(true);
    expect(groups[1].items[0].sessionCue).toBe("Còn 1 giờ 30 phút");
    expect(groups[1].items[0].sessionProgress).toBeCloseTo(0.4, 2);

    expect(groups[2].dateLabel).toBe("28/12");
    expect(groups[2].items[0].timeWindow).toBe("08:30–10:00");

    expect(groups[3].items[0].itemDateLabel).toBe("30/12");
  });

  it("computes borrow deadlines, auto-promotes elapsed handed-over borrows, and sorts by urgency", () => {
    const overdueExplicit = makeBorrow({
      id: 1,
      status: "OVERDUE",
      end_at: localIso(2026, 11, 26, 9, 0),
    });
    const overdueElapsed = makeBorrow({
      id: 2,
      status: "HANDED_OVER",
      end_at: localIso(2026, 11, 27, 7, 0),
    });
    const dueSoonFourHours = makeBorrow({
      id: 3,
      status: "HANDED_OVER",
      end_at: localIso(2026, 11, 27, 14, 0),
    });
    const dueSoonMinutes = makeBorrow({
      id: 4,
      status: "HANDED_OVER",
      end_at: localIso(2026, 11, 27, 10, 45),
    });
    const active = makeBorrow({
      id: 5,
      status: "HANDED_OVER",
      end_at: localIso(2026, 11, 28, 14, 0),
    });
    const upcoming = makeBorrow({
      id: 6,
      status: "APPROVED",
      start_at: localIso(2026, 11, 27, 15, 0),
      end_at: localIso(2026, 11, 28, 15, 0),
    });
    const pending = makeBorrow({
      id: 7,
      status: "PENDING",
      start_at: localIso(2026, 11, 27, 11, 0),
      end_at: localIso(2026, 11, 28, 10, 0),
    });

    const elapsedInfo = getBorrowDeadlineInfo(overdueElapsed, NOW, {
      dateFormat: "dd/MM/yyyy",
      timeFormat: "24h",
    });
    expect(elapsedInfo.urgency).toBe("overdue");
    expect(elapsedInfo.effectiveStatus).toBe("OVERDUE");
    expect(elapsedInfo.relativeLabel).toBe("Quá hạn 3 giờ");

    expect(getBorrowDeadlineInfo(overdueExplicit, NOW).relativeLabel).toBe(
      "Quá hạn 1 ngày"
    );
    expect(getBorrowDeadlineInfo(dueSoonFourHours, NOW).relativeLabel).toBe(
      "Còn 4 giờ"
    );
    expect(getBorrowDeadlineInfo(dueSoonMinutes, NOW).relativeLabel).toBe(
      "Còn 45 phút"
    );
    expect(getBorrowDeadlineInfo(upcoming, NOW).relativeLabel).toBe(
      "Nhận sau 5 giờ"
    );

    const prioritized = prioritizeBorrows(
      [
        pending,
        active,
        upcoming,
        dueSoonFourHours,
        overdueElapsed,
        dueSoonMinutes,
        overdueExplicit,
      ],
      NOW
    );

    expect(prioritized.map((p) => p.borrow.id)).toEqual([
      1, 2, 4, 3, 5, 6, 7,
    ]);
    expect(prioritized.map((p) => p.deadline.urgency)).toEqual([
      "overdue",
      "overdue",
      "due_soon",
      "due_soon",
      "active",
      "upcoming",
      "pending",
    ]);
  });
});

describe("LabOperationsRail", () => {
  it("renders operational telemetry, grouped agenda, and urgency-sorted borrows with navigation callbacks", () => {
    const onNavigateBookings = vi.fn();
    const onNavigateBorrows = vi.fn();
    const onOpenOrgBookings = vi.fn();
    const onOpenOrgBorrows = vi.fn();

    const bookings = [
      makeBooking({
        id: 11,
        organization_id: 10,
        laboratory_name: "Phòng Quang học B2",
        laboratory_location: "Phòng 302",
        start_at: localIso(2026, 11, 27, 9, 0),
        end_at: localIso(2026, 11, 27, 11, 30),
        status: "IN_USE",
      }),
      makeBooking({
        id: 12,
        organization_id: 15,
        laboratory_name: "Phòng Hóa phân tích",
        laboratory_location: "Tầng 2",
        start_at: localIso(2026, 11, 28, 13, 0),
        end_at: localIso(2026, 11, 28, 15, 0),
        status: "APPROVED",
      }),
    ];

    const borrows = [
      makeBorrow({
        id: 21,
        organization_id: 20,
        equipment_name: "Cân phân tích",
        quantity: 1,
        status: "HANDED_OVER",
        end_at: localIso(2026, 11, 27, 14, 0),
      }),
      makeBorrow({
        id: 22,
        organization_id: 25,
        equipment_name: "Dao động ký số",
        quantity: 2,
        status: "OVERDUE",
        end_at: localIso(2026, 11, 26, 9, 0),
      }),
    ];

    const { container } = render(
      <LabOperationsRail
        summary={SUMMARY}
        bookings={bookings}
        borrows={borrows}
        now={NOW}
        dateFormat="dd/MM/yyyy"
        timeFormat="24h"
        onNavigateBookings={onNavigateBookings}
        onNavigateBorrows={onNavigateBorrows}
        onOpenOrgBookings={onOpenOrgBookings}
        onOpenOrgBorrows={onOpenOrgBorrows}
      />
    );

    // Telemetry strip
    expect(screen.getByText("Lịch phòng")).toBeTruthy();
    expect(screen.getByText("Đang mượn", { selector: "div" })).toBeTruthy();
    const overdueTelemetryButton = screen.getByRole("button", {
      name: /Quá hạn\s*2/,
    });
    expect(overdueTelemetryButton.textContent).toContain("Quá hạn");
    expect(overdueTelemetryButton.className).toContain("bg-danger/[0.04]");
    expect(
      overdueTelemetryButton.querySelector("span.text-danger-text")
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Lịch phòng\s*4/ }));
    expect(onNavigateBookings).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Đang mượn\s*5/ }));
    expect(onNavigateBorrows).toHaveBeenCalledTimes(1);

    // Grouped booking agenda
    expect(screen.getByText("Hôm nay")).toBeTruthy();
    expect(screen.getByText("Ngày mai")).toBeTruthy();
    expect(screen.getByText("09:00–11:30")).toBeTruthy();
    expect(screen.getByText("Viện Quang học · Phòng 302")).toBeTruthy();

    fireEvent.click(
      container.querySelector('[data-booking-id="11"]') as HTMLButtonElement
    );
    expect(onOpenOrgBookings).toHaveBeenCalledWith(10);

    // Urgency-sorted equipment borrows (overdue first)
    const borrowButtons = Array.from(
      container.querySelectorAll<HTMLButtonElement>("[data-borrow-id]")
    );
    expect(borrowButtons.map((el) => el.dataset.borrowId)).toEqual(["22", "21"]);
    expect(borrowButtons[0].dataset.urgency).toBe("overdue");
    expect(borrowButtons[0].textContent).toContain("Dao động ký số");
    expect(borrowButtons[0].textContent).toContain("×2");
    expect(borrowButtons[0].textContent).toContain("Quá hạn 1 ngày");
    expect(borrowButtons[1].textContent).toContain("Còn 4 giờ");

    fireEvent.click(borrowButtons[0]);
    expect(onOpenOrgBorrows).toHaveBeenCalledWith(25);
  });

  it("renders clean empty states when there are no bookings or borrows", () => {
    render(
      <LabOperationsRail
        summary={{
          ...SUMMARY,
          active_bookings_count: 0,
          active_borrows_count: 0,
          overdue_borrows_count: 0,
          total_bookings_count: 0,
          total_borrows_count: 0,
        }}
        bookings={[]}
        borrows={[]}
        now={NOW}
        onNavigateBookings={vi.fn()}
        onNavigateBorrows={vi.fn()}
        onOpenOrgBookings={vi.fn()}
        onOpenOrgBorrows={vi.fn()}
      />
    );

    expect(
      screen.getByText("Không có lịch đặt phòng nào đang hoạt động.")
    ).toBeTruthy();
    expect(
      screen.getByText("Không có thiết bị nào đang mượn hoặc chờ duyệt.")
    ).toBeTruthy();
  });
});
