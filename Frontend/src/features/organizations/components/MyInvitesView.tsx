import { useState, useMemo } from "react";
import type {
  InviteStatus,
  OrganizationInviteResponse,
} from "../types/OrganizationType";
import { Button, FilterChip, Icon, Spinner } from "../../../components/ui";

interface MyInvitesViewProps {
  invites: OrganizationInviteResponse[];
  isLoading: boolean;
  onBack: () => void;
  onApprove: (inviteId: number) => Promise<void>;
  onReject: (inviteId: number) => Promise<void>;
}

const STATUS_FILTERS: Array<{ value: InviteStatus | "ALL"; label: string }> = [
  { value: "PENDING", label: "Chờ phản hồi" },
  { value: "ALL", label: "Tất cả" },
  { value: "APPROVED", label: "Đã chấp nhận" },
  { value: "REJECTED", label: "Đã từ chối" },
  { value: "CANCELLED", label: "Đã hủy" },
];

function getStatusBadge(status: InviteStatus) {
  switch (status) {
    case "PENDING":
      return {
        label: "Chờ phản hồi",
        icon: "info",
        className: "bg-[#FEF3C7] text-[#92400E]",
      };
    case "APPROVED":
      return {
        label: "Đã chấp nhận",
        icon: "check_circle",
        className: "bg-[#DCFCE7] text-[#166534]",
      };
    case "REJECTED":
      return {
        label: "Đã từ chối",
        icon: "close",
        className: "bg-[#FEE2E2] text-[#991B1B]",
      };
    case "CANCELLED":
      return {
        label: "Đã hủy",
        icon: "error",
        className: "bg-[#ecefe9] text-[#414942]",
      };
  }
}

export function MyInvitesView({
  invites,
  isLoading,
  onBack,
  onApprove,
  onReject,
}: MyInvitesViewProps) {
  const [statusFilter, setStatusFilter] = useState<InviteStatus | "ALL">("PENDING");
  const [actingInviteId, setActingInviteId] = useState<number | null>(null);

  const pendingCount = useMemo(
    () => invites.filter((inv) => inv.status === "PENDING").length,
    [invites]
  );

  const filteredInvites = useMemo(() => {
    if (statusFilter === "ALL") return invites;
    return invites.filter((inv) => inv.status === statusFilter);
  }, [invites, statusFilter]);

  const handleAction = async (
    inviteId: number,
    action: (id: number) => Promise<void>
  ) => {
    setActingInviteId(inviteId);
    try {
      await action(inviteId);
    } finally {
      setActingInviteId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[#c1c9be]/40 bg-white p-6 md:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#c1c9be]/30">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#d2f6dc] text-[#0f6d3d]">
              <Icon name="mail" size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#191c19]">
                Lời mời tham gia tổ chức
              </h1>
              <p className="text-sm text-[#717971]">
                Xem và phản hồi các lời mời tham gia phòng thí nghiệm được gửi tới bạn
              </p>
            </div>
          </div>
          <Button variant="outlined" icon="arrow_back" onClick={onBack}>
            Về danh sách tổ chức
          </Button>
        </div>

        {/* Status Filter Chips */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((filter) => {
            const count =
              filter.value === "ALL"
                ? invites.length
                : invites.filter((inv) => inv.status === filter.value).length;
            return (
              <FilterChip
                key={filter.value}
                label={`${filter.label} (${count})`}
                selected={statusFilter === filter.value}
                onClick={() => setStatusFilter(filter.value)}
              />
            );
          })}
        </div>

        {/* Invites List */}
        <div className="mt-6 space-y-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-[#717971] space-y-2">
              <Spinner size="md" className="text-[#0f6d3d]" />
              <span className="text-xs font-medium">
                Đang tải danh sách lời mời...
              </span>
            </div>
          ) : filteredInvites.length > 0 ? (
            filteredInvites.map((invite) => {
              const badge = getStatusBadge(invite.status);
              const isActing = actingInviteId === invite.id;
              const senderName =
                invite.sender_display_name ||
                invite.sender_username ||
                `Người dùng #${invite.sender_user_id}`;
              const sentDate = new Date(invite.sent_at).toLocaleString("vi-VN", {
                dateStyle: "short",
                timeStyle: "short",
              });

              return (
                <div
                  key={invite.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#c1c9be]/40 p-4 bg-[#f8faf8] hover:bg-[#f2f5ef] transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0f6d3d] text-white font-bold text-sm shadow-2xs">
                      {(invite.organization_name || "LB")
                        .split(" ")
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join("")
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#191c19] truncate">
                          {invite.organization_name}
                        </span>
                        <span className="font-mono text-[11px] font-semibold bg-[#ecefe9] text-[#414942] px-2 py-0.5 rounded-full">
                          [{invite.organization_code}]
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                        >
                          <Icon name={badge.icon} size={13} />
                          <span>{badge.label}</span>
                        </span>
                      </div>

                      <div className="text-xs text-[#414942]">
                        Người mời:{" "}
                        <strong className="text-[#191c19]">{senderName}</strong>
                        {invite.sender_email ? (
                          <span className="text-[#717971]">
                            {" "}
                            ({invite.sender_email})
                          </span>
                        ) : null}
                      </div>

                      <div className="text-[11px] text-[#717971]">
                        Gửi lúc: {sentDate}
                        {invite.responded_at && (
                          <span>
                            {" "}
                            • Phản hồi lúc:{" "}
                            {new Date(invite.responded_at).toLocaleString(
                              "vi-VN",
                              {
                                dateStyle: "short",
                                timeStyle: "short",
                              }
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {invite.status === "PENDING" && (
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <Button
                        variant="outlined"
                        size="sm"
                        disabled={isActing}
                        onClick={() => handleAction(invite.id, onReject)}
                      >
                        Từ chối
                      </Button>
                      <Button
                        variant="filled"
                        size="sm"
                        icon="check"
                        loading={isActing}
                        disabled={isActing}
                        onClick={() => handleAction(invite.id, onApprove)}
                      >
                        Chấp nhận
                      </Button>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center text-[#717971]">
              <Icon name="inbox" size={40} className="text-[#c1c9be]" />
              <p className="mt-2 text-sm font-medium text-[#414942]">
                {statusFilter === "PENDING"
                  ? "Không có lời mời nào đang chờ phản hồi."
                  : "Không có lời mời nào trong mục này."}
              </p>
              <p className="mt-1 text-xs text-[#717971]">
                {pendingCount > 0 && statusFilter !== "PENDING"
                  ? `Bạn đang có ${pendingCount} lời mời chờ phản hồi.`
                  : "Khi quản lý tổ chức gửi lời mời cho bạn, lời mời sẽ hiển thị tại đây."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
