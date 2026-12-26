// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SYSTEM_SETTINGS,
  resetSystemSettings,
  updateSystemSettings,
} from "../src/features/settings/systemSettings";
import { MyBookingsView } from "../src/features/organizations/components/MyBookingsView";
import { MyBorrowsView } from "../src/features/organizations/components/MyBorrowsView";
import { MyInvitesView } from "../src/features/organizations/components/MyInvitesView";
import { OrgBookingsTab } from "../src/features/organizations/components/OrgBookingsTab";
import { OrgBorrowsTab } from "../src/features/organizations/components/OrgBorrowsTab";
import { OrgInvitesTab } from "../src/features/organizations/components/OrgInvitesTab";
import { OrgRequestsTab } from "../src/features/organizations/components/OrgRequestsTab";
import { SystemSettingsView } from "../src/features/settings/components/SystemSettingsView";
import { EditEquipmentModal } from "../src/features/organizations/components/EditEquipmentModal";
import { LaboratoryBookingApi } from "../src/features/organizations/api/LaboratoryBookingApi";
import { EquipmentBorrowApi } from "../src/features/organizations/api/EquipmentBorrowApi";
import { EquipmentApi } from "../src/features/organizations/api/EquipmentApi";
import type {
  EquipmentBorrowResponse,
  EquipmentResponse,
  LaboratoryBookingResponse,
  OrganizationInviteResponse,
  Page,
} from "../src/features/organizations/types/OrganizationType";
import type { UserProfile } from "../src/features/auth/types/AuthType";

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

function makePage<T>(content: T[]): Page<T> {
  return {
    content,
    totalElements: content.length,
    totalPages: content.length > 0 ? 1 : 0,
    size: 10,
    number: 0,
    first: true,
    last: true,
    empty: content.length === 0,
  };
}

const currentUser: UserProfile = {
  id: 1,
  username: "alice",
  display_name: "Alice Nguyen",
  avatar_url: "",
  email: "alice@hikarilab.vn",
  email_verified: true,
  provider: "INTERNAL",
};

const futureStart = "2030-05-01T08:00:00Z";
const futureEnd = "2030-05-01T10:00:00Z";

function makeBooking(
  overrides?: Partial<LaboratoryBookingResponse>
): LaboratoryBookingResponse {
  return {
    id: 11,
    organization_id: 100,
    organization_name: "Chem Org",
    laboratory_id: 20,
    laboratory_name: "Lab A1",
    laboratory_location: "Tòa B - P301",
    laboratory_status: "ACTIVE",
    creator_user_id: currentUser.id,
    creator_username: currentUser.username,
    creator_display_name: currentUser.display_name,
    start_at: futureStart,
    end_at: futureEnd,
    status: "PENDING",
    allowed_actions: ["CANCEL"],
    can_manage: false,
    created_at: "2030-04-30T08:00:00Z",
    ...overrides,
  };
}

function makeBorrow(
  overrides?: Partial<EquipmentBorrowResponse>
): EquipmentBorrowResponse {
  return {
    id: 22,
    organization_id: 100,
    organization_name: "Chem Org",
    laboratory_id: 20,
    laboratory_name: "Lab A1",
    equipment_id: 30,
    equipment_name: "Kính hiển vi CX23",
    equipment_qr_code: "qr-cx23",
    equipment_tracking_type: "QUANTITY",
    quantity: 2,
    creator_user_id: currentUser.id,
    creator_username: currentUser.username,
    creator_display_name: currentUser.display_name,
    start_at: futureStart,
    end_at: futureEnd,
    status: "PENDING",
    allowed_actions: ["CANCEL"],
    can_manage: false,
    created_at: "2030-04-30T08:00:00Z",
    ...overrides,
  };
}

describe("confirmation dialogs", () => {
  beforeEach(() => {
    installMatchMedia();
    localStorage.clear();
    resetSystemSettings();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("enables confirmBeforeCancel by default", () => {
    expect(DEFAULT_SYSTEM_SETTINGS.confirmBeforeCancel).toBe(true);
  });

  it("confirms before rejecting a received invite in MyInvitesView", async () => {
    const invite: OrganizationInviteResponse = {
      id: 7,
      organization_id: 100,
      organization_name: "Photonics Lab",
      organization_code: "PHOT01",
      sender_user_id: 2,
      sender_username: "bob",
      sender_display_name: "Bob Tran",
      sender_avatar_url: "",
      sender_email: "bob@hikarilab.vn",
      receiver_user_id: 1,
      receiver_username: "alice",
      receiver_display_name: "Alice Nguyen",
      receiver_avatar_url: "",
      receiver_email: "alice@hikarilab.vn",
      status: "PENDING",
      sent_at: "2030-04-30T08:00:00Z",
    };
    const onReject = vi.fn().mockResolvedValue(undefined);

    render(
      <MyInvitesView
        invitesPage={makePage([invite])}
        isLoading={false}
        statusFilter="PENDING"
        onStatusFilterChange={vi.fn()}
        pendingCount={1}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        onBack={vi.fn()}
        onApprove={vi.fn().mockResolvedValue(undefined)}
        onReject={onReject}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Từ chối" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("Photonics Lab");
    expect(onReject).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Từ chối" }));
    await waitFor(() => expect(onReject).toHaveBeenCalledWith(7));
  });

  it("confirms before cancelling own and other users' bookings in OrgBookingsTab", async () => {
    const cancelSpy = vi
      .spyOn(LaboratoryBookingApi, "cancel")
      .mockResolvedValue({
        success: true,
        code: 200,
        time: "",
        message: "ok",
        data: makeBooking({ status: "CANCELLED" }),
      });

    // Own booking with default settings (confirmBeforeCancel = true)
    render(
      <OrgBookingsTab
        organizationId={100}
        labs={[]}
        bookingsPage={makePage([makeBooking()])}
        scopeFilter="ALL"
        onScopeFilterChange={vi.fn()}
        statusFilter="ALL"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        loading={false}
        error={null}
        currentUser={currentUser}
        canManageAny={true}
        onRefresh={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Hủy" })[0]);
    let dialog = screen.getByRole("dialog");
    expect(cancelSpy).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Hủy phiếu" }));
    await waitFor(() => expect(cancelSpy).toHaveBeenCalledWith(100, 11));

    cleanup();
    cancelSpy.mockClear();

    // Other user's booking MUST still confirm even if confirmBeforeCancel is false
    updateSystemSettings({ confirmBeforeCancel: false });
    render(
      <OrgBookingsTab
        organizationId={100}
        labs={[]}
        bookingsPage={makePage([
          makeBooking({
            id: 12,
            creator_user_id: 99,
            creator_display_name: "Minh Le",
            creator_username: "minhle",
            can_manage: true,
          }),
        ])}
        scopeFilter="ALL"
        onScopeFilterChange={vi.fn()}
        statusFilter="ALL"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        loading={false}
        error={null}
        currentUser={currentUser}
        canManageAny={true}
        onRefresh={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Hủy" })[0]);
    dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("Minh Le");
    expect(cancelSpy).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Hủy phiếu" }));
    await waitFor(() => expect(cancelSpy).toHaveBeenCalledWith(100, 12));
  });

  it("confirms before cancelling own and other users' borrows in OrgBorrowsTab", async () => {
    const cancelSpy = vi
      .spyOn(EquipmentBorrowApi, "cancel")
      .mockResolvedValue({
        success: true,
        code: 200,
        time: "",
        message: "ok",
        data: makeBorrow({ status: "CANCELLED" }),
      });

    // Own borrow with default settings
    render(
      <OrgBorrowsTab
        organizationId={100}
        borrowsPage={makePage([makeBorrow()])}
        scopeFilter="ALL"
        onScopeFilterChange={vi.fn()}
        statusFilter="ALL"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        loading={false}
        error={null}
        currentUser={currentUser}
        canManageAny={true}
        onRefresh={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Hủy" })[0]);
    let dialog = screen.getByRole("dialog");
    expect(cancelSpy).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Hủy phiếu" }));
    await waitFor(() => expect(cancelSpy).toHaveBeenCalledWith(100, 22));

    cleanup();
    cancelSpy.mockClear();

    // Other user's borrow MUST still confirm even when confirmBeforeCancel is false
    updateSystemSettings({ confirmBeforeCancel: false });
    render(
      <OrgBorrowsTab
        organizationId={100}
        borrowsPage={makePage([
          makeBorrow({
            id: 23,
            creator_user_id: 77,
            creator_display_name: "Lan Pham",
            creator_username: "lanpham",
            can_manage: true,
          }),
        ])}
        scopeFilter="ALL"
        onScopeFilterChange={vi.fn()}
        statusFilter="ALL"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        loading={false}
        error={null}
        currentUser={currentUser}
        canManageAny={true}
        onRefresh={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Hủy" })[0]);
    dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("Lan Pham");
    expect(cancelSpy).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Hủy phiếu" }));
    await waitFor(() => expect(cancelSpy).toHaveBeenCalledWith(100, 23));
  });

  it("confirms before clearing query cache in SystemSettingsView", async () => {
    const onDataCacheCleared = vi.fn().mockResolvedValue(undefined);

    render(
      <SystemSettingsView
        user={currentUser}
        onBack={vi.fn()}
        onNavigateProfile={vi.fn()}
        onLogout={vi.fn()}
        onDataCacheCleared={onDataCacheCleared}
        onShowToast={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Xóa đệm & tải lại" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("Xóa bộ nhớ đệm và tải lại?");
    expect(onDataCacheCleared).not.toHaveBeenCalled();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Xóa đệm & tải lại" })
    );
    await waitFor(() => expect(onDataCacheCleared).toHaveBeenCalledTimes(1));
  });

  it("confirms before reducing usable quantity or marking individual equipment broken in EditEquipmentModal", async () => {
    const qtyEquipment: EquipmentResponse = {
      id: 30,
      organization_id: 100,
      laboratory_id: 20,
      laboratory_name: "Lab A1",
      laboratory_status: "ACTIVE",
      name: "Pipette P200",
      tracking_type: "QUANTITY",
      quantity: 5,
      available_quantity: 5,
      borrowed_quantity: 0,
      maintenance_quantity: 0,
      broken_quantity: 0,
      status: "AVAILABLE",
      qr_code: "qr-p200",
      can_manage: true,
      created_at: "2030-04-01T00:00:00Z",
    };

    const updateSpy = vi.spyOn(EquipmentApi, "update").mockResolvedValue({
      success: true,
      code: 200,
      time: "",
      message: "ok",
      data: { ...qtyEquipment, quantity: 3, available_quantity: 3 },
    });

    const onClose = vi.fn();
    render(
      <EditEquipmentModal
        isOpen={true}
        organizationId={100}
        categories={[]}
        equipment={qtyEquipment}
        onClose={onClose}
        onSaved={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText("Tổng số lượng"), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    expect(screen.getByText("Xác nhận giảm thiết bị khả dụng")).toBeTruthy();
    expect(updateSpy).not.toHaveBeenCalled();

    // Pressing Escape on nested modal must not close parent modal
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByText("Xác nhận giảm thiết bị khả dụng")).toBeNull();

    // Re-open confirm and proceed
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    const confirmTitle = screen.getByText("Xác nhận giảm thiết bị khả dụng");
    const confirmDialog = confirmTitle.closest('[role="dialog"]') as HTMLElement;
    fireEvent.click(
      within(confirmDialog).getByRole("button", { name: "Tiếp tục lưu" })
    );
    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));

    cleanup();
    updateSpy.mockClear();

    const indEquipment: EquipmentResponse = {
      ...qtyEquipment,
      id: 31,
      name: "Máy ly tâm",
      tracking_type: "INDIVIDUAL",
      quantity: 1,
      available_quantity: 1,
      status: "AVAILABLE",
    };
    updateSpy.mockResolvedValue({
      success: true,
      code: 200,
      time: "",
      message: "ok",
      data: { ...indEquipment, status: "BROKEN", available_quantity: 0 },
    });

    render(
      <EditEquipmentModal
        isOpen={true}
        organizationId={100}
        categories={[]}
        equipment={indEquipment}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText("Trạng thái"), {
      target: { value: "BROKEN" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    const indConfirmTitle = screen.getByText("Xác nhận giảm thiết bị khả dụng");
    const indConfirmDialog = indConfirmTitle.closest(
      '[role="dialog"]'
    ) as HTMLElement;
    expect(updateSpy).not.toHaveBeenCalled();
    fireEvent.click(
      within(indConfirmDialog).getByRole("button", { name: "Tiếp tục lưu" })
    );
    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
  });

  it("renders disabled Hủy buttons with tooltips for non-cancellable bookings and borrows", () => {
    const completedBooking = makeBooking({
      status: "COMPLETED",
      allowed_actions: [],
    });
    const returnedBorrow = makeBorrow({
      status: "RETURNED",
      allowed_actions: [],
    });

    render(
      <MyBookingsView
        bookingsPage={makePage([completedBooking])}
        isLoading={false}
        statusFilter="ALL"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        onBack={vi.fn()}
        onRefresh={vi.fn()}
        onOpenOrgBookings={vi.fn()}
        onShowToast={vi.fn()}
      />
    );
    const myBookingCancelBtns = screen.getAllByRole("button", { name: "Hủy" });
    expect(myBookingCancelBtns.length).toBeGreaterThan(0);
    for (const btn of myBookingCancelBtns) {
      expect((btn as HTMLButtonElement).disabled).toBe(true);
      expect(btn.getAttribute("title")).toBe("Phiếu đã hoàn tất trả phòng");
    }

    cleanup();
    render(
      <MyBorrowsView
        borrowsPage={makePage([returnedBorrow])}
        isLoading={false}
        statusFilter="ALL"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        onBack={vi.fn()}
        onRefresh={vi.fn()}
        onOpenOrgBorrows={vi.fn()}
        onShowToast={vi.fn()}
      />
    );
    const myBorrowCancelBtns = screen.getAllByRole("button", { name: "Hủy" });
    expect(myBorrowCancelBtns.length).toBeGreaterThan(0);
    for (const btn of myBorrowCancelBtns) {
      expect((btn as HTMLButtonElement).disabled).toBe(true);
      expect(btn.getAttribute("title")).toBe("Thiết bị đã được hoàn trả");
    }

    cleanup();
    render(
      <OrgBookingsTab
        organizationId={100}
        labs={[]}
        bookingsPage={makePage([completedBooking])}
        scopeFilter="ALL"
        onScopeFilterChange={vi.fn()}
        statusFilter="ALL"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        loading={false}
        error={null}
        currentUser={currentUser}
        canManageAny={true}
        onRefresh={vi.fn()}
        onShowToast={vi.fn()}
      />
    );
    const orgBookingCancelBtns = screen.getAllByRole("button", { name: "Hủy" });
    expect(orgBookingCancelBtns.length).toBeGreaterThan(0);
    for (const btn of orgBookingCancelBtns) {
      expect((btn as HTMLButtonElement).disabled).toBe(true);
      expect(btn.getAttribute("title")).toBe("Phiếu đã hoàn tất trả phòng");
    }

    cleanup();
    render(
      <OrgBorrowsTab
        organizationId={100}
        borrowsPage={makePage([returnedBorrow])}
        scopeFilter="ALL"
        onScopeFilterChange={vi.fn()}
        statusFilter="ALL"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchChange={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        loading={false}
        error={null}
        currentUser={currentUser}
        canManageAny={true}
        onRefresh={vi.fn()}
        onShowToast={vi.fn()}
      />
    );
    const orgBorrowCancelBtns = screen.getAllByRole("button", { name: "Hủy" });
    expect(orgBorrowCancelBtns.length).toBeGreaterThan(0);
    for (const btn of orgBorrowCancelBtns) {
      expect((btn as HTMLButtonElement).disabled).toBe(true);
      expect(btn.getAttribute("title")).toBe("Thiết bị đã được hoàn trả");
    }
  });

  it("renders disabled action buttons for non-PENDING invites and join requests", () => {
    const approvedInvite: OrganizationInviteResponse = {
      id: 9,
      organization_id: 100,
      organization_name: "Photonics Lab",
      organization_code: "PHOT01",
      sender_user_id: 2,
      sender_username: "bob",
      sender_display_name: "Bob Tran",
      sender_avatar_url: "",
      sender_email: "bob@hikarilab.vn",
      receiver_user_id: 1,
      receiver_username: "alice",
      receiver_display_name: "Alice Nguyen",
      receiver_avatar_url: "",
      receiver_email: "alice@hikarilab.vn",
      status: "APPROVED",
      sent_at: "2030-04-30T08:00:00Z",
    };

    render(
      <MyInvitesView
        invitesPage={makePage([approvedInvite])}
        isLoading={false}
        statusFilter="ALL"
        onStatusFilterChange={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        onBack={vi.fn()}
        onApprove={vi.fn().mockResolvedValue(undefined)}
        onReject={vi.fn().mockResolvedValue(undefined)}
      />
    );
    expect(
      (screen.getByRole("button", { name: "Từ chối" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Chấp nhận" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);

    cleanup();
    render(
      <OrgInvitesTab
        invitesPage={makePage([approvedInvite])}
        loadingInvites={false}
        invitesError={null}
        inviteStatusFilter="ALL"
        onStatusFilterChange={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        inviteIdentifier=""
        onInviteIdentifierChange={vi.fn()}
        inviteLoading={false}
        inviteError={null}
        cancellingInviteId={null}
        onSendInvite={vi.fn()}
        onCancelInvite={vi.fn()}
        onRetry={vi.fn()}
        onBackToOverview={vi.fn()}
      />
    );
    expect(
      (
        screen.getByRole("button", {
          name: "Hủy lời mời",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);

    cleanup();
    render(
      <OrgRequestsTab
        organizationName="Photonics Lab"
        requestsPage={makePage([
          {
            id: 5,
            organization_id: 100,
            creator_user_id: 4,
            creator_user_name: "Minh Tran",
            creator_user_email: "minh@hikarilab.vn",
            status: "REJECTED",
            message: "Xin tham gia",
            created_at: "2030-04-30T08:00:00Z",
          },
        ])}
        statusFilter="ALL"
        onStatusFilterChange={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        loading={false}
        onBackToOverview={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
      />
    );
    expect(
      (screen.getByRole("button", { name: "Từ chối" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Phê duyệt" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });
});
