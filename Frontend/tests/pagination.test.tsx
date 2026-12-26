// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Pagination } from "../src/components/ui/Pagination";

afterEach(() => {
  cleanup();
});

describe("Pagination", () => {
  it("hides when empty or single page with small list", () => {
    const { container: c1 } = render(
      <Pagination
        page={0}
        totalPages={0}
        totalElements={0}
        pageSize={10}
        onPageChange={vi.fn()}
      />
    );
    expect(c1.firstChild).toBeNull();

    const { container: c2 } = render(
      <Pagination
        page={0}
        totalPages={1}
        totalElements={5}
        pageSize={10}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
      />
    );
    expect(c2.firstChild).toBeNull();
  });

  it("renders range, page window with ellipsis, and triggers page/size callbacks", () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();

    render(
      <Pagination
        page={4}
        totalPages={12}
        totalElements={115}
        pageSize={10}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        itemLabel="thiết bị"
      />
    );

    expect(screen.getByText(/41–50/)).toBeTruthy();
    expect(screen.getByText(/115/)).toBeTruthy();

    fireEvent.click(screen.getByLabelText("Trang trước"));
    expect(onPageChange).toHaveBeenCalledWith(3);

    fireEvent.click(screen.getByLabelText("Trang sau"));
    expect(onPageChange).toHaveBeenCalledWith(5);

    fireEvent.click(screen.getByLabelText("Trang 1"));
    expect(onPageChange).toHaveBeenCalledWith(0);

    fireEvent.change(screen.getByLabelText("Số mục mỗi trang"), {
      target: { value: "20" },
    });
    expect(onPageSizeChange).toHaveBeenCalledWith(20);
  });

  it("renders compact pagination, disables boundary buttons, and supports jumping", () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        compact
        page={0}
        totalPages={3}
        totalElements={25}
        pageSize={10}
        onPageChange={onPageChange}
      />
    );

    expect(screen.getByText("1–10 / 25")).toBeTruthy();
    const jumpInput = screen.getByLabelText("Đến trang") as HTMLInputElement;
    expect(jumpInput.value).toBe("1");
    expect(screen.getByText("/3")).toBeTruthy();
    expect((screen.getByLabelText("Trang trước") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText("Trang sau") as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByLabelText("Trang sau"));
    expect(onPageChange).toHaveBeenCalledWith(1);

    fireEvent.change(jumpInput, { target: { value: "3" } });
    fireEvent.submit(jumpInput.closest("form")!);
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("jumps to a specific page, clamps out-of-range values, and ignores invalid input", () => {
    const onPageChange = vi.fn();
    const { rerender } = render(
      <Pagination
        page={4}
        totalPages={12}
        totalElements={115}
        pageSize={10}
        onPageChange={onPageChange}
      />
    );

    const input = screen.getByLabelText("Đến trang") as HTMLInputElement;
    const goButton = screen.getByRole("button", { name: "Đi đến trang" }) as HTMLButtonElement;
    expect(input.value).toBe("5");

    // Non-numeric characters are stripped
    fireEvent.change(input, { target: { value: "a8b" } });
    expect(input.value).toBe("8");
    fireEvent.click(goButton);
    expect(onPageChange).toHaveBeenLastCalledWith(7);
    expect(input.value).toBe("5");

    // Out-of-range high value clamps to last page
    fireEvent.change(input, { target: { value: "999" } });
    fireEvent.submit(input.closest("form")!);
    expect(onPageChange).toHaveBeenLastCalledWith(11);

    // Zero clamps to first page
    fireEvent.change(input, { target: { value: "0" } });
    fireEvent.submit(input.closest("form")!);
    expect(onPageChange).toHaveBeenLastCalledWith(0);

    // Same page or empty/non-digit input does not trigger onPageChange
    onPageChange.mockClear();
    fireEvent.change(input, { target: { value: "5" } });
    fireEvent.click(goButton);
    expect(onPageChange).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "abc" } });
    expect(input.value).toBe("");
    fireEvent.submit(input.closest("form")!);
    expect(onPageChange).not.toHaveBeenCalled();
    expect(input.value).toBe("5");

    // Blur outside resets draft without navigating
    fireEvent.change(input, { target: { value: "9" } });
    fireEvent.blur(input, { relatedTarget: null });
    expect(onPageChange).not.toHaveBeenCalled();
    expect(input.value).toBe("5");

    // Escape cancels editing and stops propagation while editing
    fireEvent.change(input, { target: { value: "10" } });
    const escapeEvent = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    const stopPropagationSpy = vi.spyOn(escapeEvent, "stopPropagation");
    input.dispatchEvent(escapeEvent);
    expect(stopPropagationSpy).toHaveBeenCalled();
    expect(onPageChange).not.toHaveBeenCalled();

    // Syncs display when page prop changes and respects disabled
    rerender(
      <Pagination
        page={9}
        totalPages={12}
        totalElements={115}
        pageSize={10}
        disabled
        onPageChange={onPageChange}
      />
    );
    expect(input.value).toBe("10");
    expect(input.disabled).toBe(true);
    expect(goButton.disabled).toBe(true);
  });

  it("hides jump input when there is only one page", () => {
    render(
      <Pagination
        page={0}
        totalPages={1}
        totalElements={15}
        pageSize={20}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
      />
    );

    expect(screen.queryByLabelText("Đến trang")).toBeNull();
  });
});
