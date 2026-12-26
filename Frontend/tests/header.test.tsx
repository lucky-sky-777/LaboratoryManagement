// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Header, type BreadcrumbSegment } from "../src/features/home/components/Header";

vi.mock("../src/features/organizations/api/NotificationApi", () => ({
  NotificationApi: {
    getUnreadCount: vi.fn().mockResolvedValue({ success: true, data: { unread_count: 2 } }),
    getMyNotifications: vi.fn().mockResolvedValue({
      success: true,
      data: {
        content: [],
        number: 0,
        size: 10,
        totalElements: 0,
        totalPages: 0,
        first: true,
        last: true,
        empty: true,
      },
    }),
    markAllAsRead: vi.fn().mockResolvedValue({ success: true }),
    markAsRead: vi.fn().mockResolvedValue({ success: true }),
  },
}));

function installMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function renderHeader(overrides?: Partial<Parameters<typeof Header>[0]>) {
  const props: Parameters<typeof Header>[0] = {
    onToggleSidebar: vi.fn(),
    isSidebarOpen: false,
    breadcrumbs: [
      { label: "HikariLab", onClick: vi.fn() },
      { label: "Viện Công nghệ Sinh học", onClick: vi.fn() },
      { label: "Phiếu mượn thiết bị" },
    ] satisfies BreadcrumbSegment[],
    onOpenCommandPalette: vi.fn(),
    onOpenQrScanner: vi.fn(),
    onOpenCreateModal: vi.fn(),
    onOpenJoinModal: vi.fn(),
    ...overrides,
  };

  const utils = render(<Header {...props} />);
  return { ...utils, props };
}

describe("Header responsive behavior", () => {
  beforeEach(() => {
    installMatchMedia();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("collapses ancestor and parent breadcrumbs progressively by breakpoint", () => {
    renderHeader();

    const rootBtn = screen.getByRole("button", { name: "HikariLab" });
    const parentBtn = screen.getByRole("button", { name: "Viện Công nghệ Sinh học" });
    const currentText = screen.getByText("Phiếu mượn thiết bị");

    expect(rootBtn.parentElement?.className).toContain("hidden");
    expect(rootBtn.parentElement?.className).toContain("xl:flex");
    expect(parentBtn.parentElement?.className).toContain("hidden");
    expect(parentBtn.parentElement?.className).toContain("sm:flex");
    expect(currentText.getAttribute("aria-current")).toBe("page");
    expect(currentText.parentElement?.className).not.toContain("hidden");
  });

  it("no longer renders the user account menu trigger in the header", () => {
    renderHeader();
    expect(screen.queryByRole("button", { name: "Mở menu tài khoản người dùng" })).toBeNull();
  });

  it("uses viewport-safe fixed positioning for notifications popover on mobile and closes on Escape", async () => {
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "Thông báo" }));
    const notifTitle = await screen.findByText("Thông báo");
    const notifPanel = notifTitle.closest("div.fixed");
    expect(notifPanel).not.toBeNull();
    expect(notifPanel?.className).toContain("inset-x-3");
    expect(notifPanel?.className).toContain("sm:absolute");
    expect(notifPanel?.className).toContain("sm:w-96");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByText("Chưa đọc")).toBeNull();
  });

  it("adapts command palette and QR button widths for tablet/laptop", () => {
    renderHeader();

    const searchDesktop = screen.getByRole("button", { name: "Mở bảng tìm kiếm nhanh" });
    expect(searchDesktop.className).toContain("md:flex");
    expect(searchDesktop.className).toContain("w-44");
    expect(searchDesktop.className).toContain("xl:w-64");

    const qrBtn = screen.getByRole("button", { name: "Quét mã QR thiết bị" });
    expect(qrBtn.className).toContain("w-8");
    expect(qrBtn.className).toContain("sm:w-auto");
  });
});
