// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sidebar } from "../src/features/home/components/Sidebar";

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

function renderSidebar(overrides?: Partial<Parameters<typeof Sidebar>[0]>) {
  const props: Parameters<typeof Sidebar>[0] = {
    user: {
      id: 1,
      username: "nguyenvana",
      display_name: "Nguyễn Văn A",
      email: "vana@hikarilab.vn",
      avatar_url: "https://example.com/avatar.png",
      created_at: "2026-01-01T00:00:00Z",
    },
    onLogout: vi.fn(),
    organizations: [],
    isOpen: true,
    onCloseMobile: vi.fn(),
    selectedOrgId: null,
    activeOrg: null,
    activeTab: "overview",
    onSelectOrgTab: vi.fn(),
    onSelectOrg: vi.fn(),
    activeView: "all",
    onSelectView: vi.fn(),
    onOpenMobileMenu: vi.fn(),
    onOpenCreateModal: vi.fn(),
    onOpenJoinModal: vi.fn(),
    ...overrides,
  };

  const utils = render(<Sidebar {...props} />);
  return { ...utils, props };
}

describe("Sidebar account card and menu", () => {
  beforeEach(() => {
    installMatchMedia();
    localStorage.clear();
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 390,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("shows avatar, display name, and email underneath in the sidebar footer without a standalone settings button", () => {
    renderSidebar();

    expect(screen.queryByRole("button", { name: "Cài đặt hệ thống" })).toBeNull();

    const trigger = screen.getByRole("button", { name: "Mở menu tài khoản người dùng" });
    expect(trigger.textContent).toContain("Nguyễn Văn A");
    expect(trigger.textContent).toContain("vana@hikarilab.vn");

    const avatarImg = trigger.querySelector("img");
    expect(avatarImg?.getAttribute("src")).toBe("https://example.com/avatar.png");

    // Ensure open mobile drawer sits above the bottom tab bar (z-nav)
    const aside = screen.getByLabelText("Thanh điều hướng chính");
    expect(aside.className).toContain("z-overlay");
    expect(aside.className).toContain("lg:z-nav");
  });

  it("falls back to @username when email is missing", () => {
    renderSidebar({
      user: {
        id: 2,
        username: "labmember",
        display_name: "Thành viên Lab",
        email: "",
        avatar_url: "",
        created_at: "2026-01-01T00:00:00Z",
      },
    });

    const trigger = screen.getByRole("button", { name: "Mở menu tài khoản người dùng" });
    expect(trigger.textContent).toContain("Thành viên Lab");
    expect(trigger.textContent).toContain("@labmember");
  });

  it("opens the account dialog upward with profile, settings, mobile quick actions, and logout", () => {
    const { props } = renderSidebar();

    fireEvent.click(screen.getByRole("button", { name: "Mở menu tài khoản người dùng" }));
    const menu = screen.getByRole("menu", { name: "Tài khoản người dùng" });
    expect(menu.className).toContain("bottom-full");
    expect(menu.textContent).toContain("Nghiên cứu viên");
    expect(menu.textContent).toContain("vana@hikarilab.vn");

    fireEvent.click(screen.getByRole("menuitem", { name: "Hồ sơ cá nhân" }));
    expect(props.onSelectView).toHaveBeenCalledWith("profile");

    fireEvent.click(screen.getByRole("button", { name: "Mở menu tài khoản người dùng" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Cài đặt hệ thống" }));
    expect(props.onSelectView).toHaveBeenCalledWith("settings");

    fireEvent.click(screen.getByRole("button", { name: "Mở menu tài khoản người dùng" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Tham gia bằng mã" }));
    expect(props.onOpenJoinModal).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Mở menu tài khoản người dùng" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Tạo tổ chức mới" }));
    expect(props.onOpenCreateModal).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Mở menu tài khoản người dùng" }));
    const themeItem = screen.getByRole("menuitem", { name: /Giao diện (sáng|tối)/ });
    expect(themeItem.parentElement?.className).toContain("sm:hidden");

    fireEvent.click(screen.getByRole("menuitem", { name: "Đăng xuất" }));
    expect(props.onLogout).toHaveBeenCalledTimes(1);
  });

  it("closes only the account dialog on first Escape on mobile", () => {
    const { props } = renderSidebar();

    fireEvent.click(screen.getByRole("button", { name: "Mở menu tài khoản người dùng" }));
    expect(screen.getByRole("menu", { name: "Tài khoản người dùng" })).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu", { name: "Tài khoản người dùng" })).toBeNull();
    expect(props.onCloseMobile).not.toHaveBeenCalled();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(props.onCloseMobile).toHaveBeenCalledTimes(1);
  });

  it("keeps desktop icon rail and profile avatar visible when collapsed", () => {
    const { container } = renderSidebar({ isOpen: false });

    const aside = screen.getByLabelText("Thanh điều hướng chính");
    expect(aside.getAttribute("data-collapsed")).toBe("true");
    expect(aside.className).toContain("lg:w-sidebar-collapsed");
    expect(aside.className).not.toContain("lg:hidden");

    const scrim = container.querySelector('[aria-hidden="true"].bg-scrim');
    expect(scrim).not.toBeNull();
    expect(scrim?.className).toContain("opacity-0");
    expect(scrim?.className).toContain("pointer-events-none");

    expect(within(aside).getByRole("button", { name: "Tổng quan" })).toBeTruthy();
    const trigger = screen.getByRole("button", { name: "Mở menu tài khoản người dùng" });
    expect(trigger.querySelector("img")?.getAttribute("src")).toBe("https://example.com/avatar.png");
  });

  it("opens the account menu beside the collapsed rail and closes it on Escape", () => {
    renderSidebar({ isOpen: false });

    fireEvent.click(screen.getByRole("button", { name: "Mở menu tài khoản người dùng" }));
    const menu = screen.getByRole("menu", { name: "Tài khoản người dùng" });
    expect(menu.className).toContain("lg:left-full");
    expect(menu.className).toContain("lg:w-64");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu", { name: "Tài khoản người dùng" })).toBeNull();
  });
});
