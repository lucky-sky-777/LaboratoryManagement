// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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

  it("tracks forward, peer switch, and backward transition directions across org contexts", () => {
    const orgA = {
      id: 10,
      name: "Phòng Quang học",
      description: "",
      code: "OPT-01",
      privacy: "PRIVATE" as const,
      creator_user_id: 1,
      created_at: "2026-01-01T00:00:00Z",
      user_role: "OWNER" as const,
      user_joined_at: "2026-01-01T00:00:00Z",
      creator_display_name: "Nguyễn Văn A",
      creator_email: "vana@hikarilab.vn",
      creator_avatar_url: "",
      members_count: 5,
      pending_requests_count: 0,
    };
    const orgB = {
      ...orgA,
      id: 20,
      name: "Phòng Sinh học",
      code: "BIO-02",
    };

    const { rerender, props } = renderSidebar({
      organizations: [orgA, orgB],
      activeOrg: null,
      selectedOrgId: null,
    });

    const aside = screen.getByLabelText("Thanh điều hướng chính");
    expect(aside.getAttribute("data-sidebar-context")).toBe("personal");

    rerender(
      <Sidebar {...props} activeOrg={orgA} selectedOrgId={orgA.id} />
    );
    expect(aside.getAttribute("data-sidebar-context")).toBe("org-10");
    expect(aside.getAttribute("data-transition-direction")).toBe("forward");

    rerender(
      <Sidebar {...props} activeOrg={orgB} selectedOrgId={orgB.id} />
    );
    expect(aside.getAttribute("data-sidebar-context")).toBe("org-20");
    expect(aside.getAttribute("data-transition-direction")).toBe("switch");

    rerender(<Sidebar {...props} activeOrg={null} selectedOrgId={null} />);
    expect(aside.getAttribute("data-sidebar-context")).toBe("personal");
    expect(aside.getAttribute("data-transition-direction")).toBe("backward");
  });

  it("moves the shared sliding active pill to the current vertical nav item", async () => {
    const orgA = {
      id: 10,
      name: "Phòng Quang học",
      description: "",
      code: "OPT-01",
      privacy: "PRIVATE" as const,
      creator_user_id: 1,
      created_at: "2026-01-01T00:00:00Z",
      user_role: "OWNER" as const,
      user_joined_at: "2026-01-01T00:00:00Z",
      creator_display_name: "Nguyễn Văn A",
      creator_email: "vana@hikarilab.vn",
      creator_avatar_url: "",
      members_count: 5,
      pending_requests_count: 0,
    };

    const { rerender, props } = renderSidebar({
      activeView: "all",
      selectedOrgId: null,
      activeOrg: null,
    });

    const aside = screen.getByLabelText("Thanh điều hướng chính");
    expect(aside.querySelectorAll('[data-sidebar-active-pill="true"]').length).toBe(1);
    expect(
      within(aside)
        .getByRole("button", { name: "Tổng quan" })
        .querySelector('[data-sidebar-active-pill="true"]')
    ).not.toBeNull();

    rerender(<Sidebar {...props} activeView="borrows" />);
    expect(aside.querySelectorAll('[data-sidebar-active-pill="true"]').length).toBe(1);
    expect(
      within(aside)
        .getByRole("button", { name: "Mượn thiết bị" })
        .querySelector('[data-sidebar-active-pill="true"]')
    ).not.toBeNull();

    rerender(
      <Sidebar
        {...props}
        activeView="all"
        activeOrg={orgA}
        selectedOrgId={orgA.id}
        activeTab="overview"
      />
    );
    await waitFor(() => {
      expect(
        within(aside).getByRole("button", { name: "Tất cả tổ chức" })
      ).toBeTruthy();
    });
    const orgOverviewBtn = within(aside).getByRole("button", {
      name: "Tổng quan",
    });
    expect(
      orgOverviewBtn.querySelector('[data-sidebar-active-pill="true"]')
    ).not.toBeNull();

    rerender(
      <Sidebar
        {...props}
        activeView="all"
        activeOrg={orgA}
        selectedOrgId={orgA.id}
        activeTab="equipments"
      />
    );
    expect(aside.querySelectorAll('[data-sidebar-active-pill="true"]').length).toBe(1);
    expect(
      within(aside)
        .getByRole("button", { name: "Thiết bị" })
        .querySelector('[data-sidebar-active-pill="true"]')
    ).not.toBeNull();
  });
});
