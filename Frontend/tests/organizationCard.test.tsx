// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Badge, OrganizationMonogram } from "../src/components/ui";
import { OrganizationCard } from "../src/features/home/components/OrganizationCard";
import type { OrganizationItemDTO } from "../src/features/home/types/organization";

const SAMPLE_ORG: OrganizationItemDTO = {
  id: 42,
  name: "Phòng Quang học",
  description: "Nghiên cứu laser và phổ học ứng dụng.",
  code: "OPT-42",
  privacy: "PUBLIC",
  creator_user_id: 1,
  created_at: "2026-01-10T08:00:00Z",
  user_role: "OWNER",
  user_joined_at: "2026-02-15T08:00:00Z",
  creator_display_name: "TS. Nguyễn Minh",
  creator_email: "minh@hikarilab.vn",
  creator_avatar_url: "https://example.com/creator.png",
  members_count: 14,
  pending_requests_count: 3,
  is_pinned: false,
};

afterEach(() => {
  cleanup();
});

describe("Badge dot discipline", () => {
  it("omits the status dot by default for static labels", () => {
    const { container } = render(<Badge tone="warning">Chủ sở hữu</Badge>);
    const el = container.querySelector(".lg-badge");
    expect(el?.getAttribute("data-dot")).toBe("false");
  });

  it("renders the status dot when explicitly enabled without an icon", () => {
    const { container } = render(
      <Badge tone="danger" dot>
        Quá hạn
      </Badge>
    );
    const el = container.querySelector(".lg-badge");
    expect(el?.getAttribute("data-dot")).toBeNull();
  });

  it("suppresses the dot when an icon is provided", () => {
    const { container } = render(
      <Badge tone="info" dot icon="schedule">
        Chờ duyệt
      </Badge>
    );
    const el = container.querySelector(".lg-badge");
    expect(el?.getAttribute("data-dot")).toBe("false");
  });
});

describe("OrganizationMonogram", () => {
  it("produces consistent initials and deterministic tone for the same seed", () => {
    const first = render(
      <OrganizationMonogram name="Phòng Quang học" seed="OPT-42" size="md" />
    );
    const firstEl = first.container.querySelector('[data-org-monogram="true"]');
    expect(firstEl?.textContent).toBe("PQ");
    const firstToneTokens = (firstEl?.className ?? "")
      .split(" ")
      .filter((cls) => /^(bg-|ring-|text-(?:accent|ink|success|warning))/.test(cls));
    expect(firstToneTokens.length).toBeGreaterThan(0);
    first.unmount();

    const second = render(
      <OrganizationMonogram name="Phòng Quang học" seed="OPT-42" size="lg" />
    );
    const secondEl = second.container.querySelector('[data-org-monogram="true"]');
    expect(secondEl?.textContent).toBe("PQ");
    for (const cls of firstToneTokens) {
      expect(secondEl?.className).toContain(cls);
    }
  });

  it("handles single-word and empty organization names cleanly", () => {
    const single = render(<OrganizationMonogram name="HikariLab" seed="HKL" />);
    expect(single.container.textContent).toBe("HI");
    single.unmount();

    const empty = render(<OrganizationMonogram name="   " seed={1} />);
    expect(empty.container.textContent).toBe("LB");
  });
});

describe("OrganizationCard", () => {
  it("renders monogram instead of creator avatar, flat role badge, and supports list interactions", () => {
    const onEnter = vi.fn();
    const onCopyCode = vi.fn();
    const onViewRequests = vi.fn();
    const onTogglePin = vi.fn();

    const { container } = render(
      <OrganizationCard
        organization={SAMPLE_ORG}
        layout="list"
        onEnter={onEnter}
        onCopyCode={onCopyCode}
        onViewRequests={onViewRequests}
        onTogglePin={onTogglePin}
      />
    );

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector('[data-org-monogram="true"]')?.textContent).toBe("PQ");
    expect(container.querySelector(".lg-badge")?.getAttribute("data-dot")).toBe("false");
    expect(container.textContent).toContain("Công khai");
    expect(container.textContent).toContain("14 thành viên");

    fireEvent.click(screen.getByRole("button", { name: "Mở tổ chức Phòng Quang học" }));
    expect(onEnter).toHaveBeenCalledWith(SAMPLE_ORG);

    fireEvent.click(screen.getByRole("button", { name: "Sao chép mã OPT-42" }));
    expect(onCopyCode).toHaveBeenCalledWith("OPT-42");

    fireEvent.click(screen.getByRole("button", { name: "3 chờ duyệt" }));
    expect(onViewRequests).toHaveBeenCalledWith(SAMPLE_ORG);

    fireEvent.click(screen.getByRole("button", { name: "Tùy chọn cho Phòng Quang học" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Ghim lên đầu" }));
    expect(onTogglePin).toHaveBeenCalledWith(SAMPLE_ORG.id);
  });

  it("renders monogram instead of creator avatar and supports grid interactions", () => {
    const onEnter = vi.fn();
    const onCopyCode = vi.fn();
    const onViewRequests = vi.fn();

    const { container } = render(
      <OrganizationCard
        organization={SAMPLE_ORG}
        layout="grid"
        onEnter={onEnter}
        onCopyCode={onCopyCode}
        onViewRequests={onViewRequests}
      />
    );

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector('[data-org-monogram="true"]')?.textContent).toBe("PQ");
    expect(container.querySelector(".lg-badge")?.getAttribute("data-dot")).toBe("false");
    expect(container.textContent).toContain("TS. Nguyễn Minh");

    fireEvent.click(screen.getByRole("button", { name: "Mở tổ chức Phòng Quang học" }));
    expect(onEnter).toHaveBeenCalledWith(SAMPLE_ORG);

    fireEvent.click(screen.getByRole("button", { name: "Sao chép mã OPT-42" }));
    expect(onCopyCode).toHaveBeenCalledWith("OPT-42");

    fireEvent.click(screen.getByRole("button", { name: /3 yêu cầu chờ duyệt/ }));
    expect(onViewRequests).toHaveBeenCalledWith(SAMPLE_ORG);
  });
});
