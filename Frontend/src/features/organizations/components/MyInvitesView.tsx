import { useState, useMemo } from "react";
import type {
  InviteStatus,
  OrganizationInviteResponse,
} from "../types/OrganizationType";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Spinner,
  type BadgeTone,
} from "../../../components/ui";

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

function getStatusBadgeMeta(status: InviteStatus): {
  label: string;
  icon: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "PENDING":
      return { label: "Chờ phản hồi", icon: "info", tone: "warning" };
    case "APPROVED":
      return { label: "Đã chấp nhận", icon: "check_circle", tone: "success" };
    case "REJECTED":
      return { label: "Đã từ chối", icon: "close", tone: "danger" };
    case "CANCELLED":
      return { label: "Đã hủy", icon: "error", tone: "neutral" };
  }
}

export function MyInvitesView({
  invites,
  isLoading,
  onBack,
  onApprove,
  onReject,
}: MyInvitesViewProps) {
  const [statusFilter, setStatusFilter] = useState<InviteStatus | "ALL">(
    "PENDING"
  );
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-ink)]">
            Lời mời tham gia tổ chức
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Xem và phản hồi các lời mời tham gia phòng thí nghiệm được gửi tới bạn
          </p>
        </div>
        <Button variant="outlined" size="sm" icon="arrow_back" onClick={onBack}>
          Về danh sách tổ chức
        </Button>
      </div>

      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-5">
        {/* Status Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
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
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-[var(--color-ink-muted)] space-y-2">
            <Spinner size="md" className="text-[var(--color-brand)]" />
            <span className="text-xs font-medium">
              Đang tải danh sách lời mời…
            </span>
          </div>
        ) : filteredInvites.length > 0 ? (
          <div className="space-y-3">
            {filteredInvites.map((invite) => {
              const badge = getStatusBadgeMeta(invite.status);
              const isActing = actingInviteId === invite.id;
              const senderName =
                invite.sender_display_name ||
                invite.sender_username ||
                `Người dùng #${invite.sender_user_id}`;
              const sentDate = new Date(invite.sent_at).toLocaleString(
                "vi-VN",
                {
                  dateStyle: "short",
                  timeStyle: "short",
                }
              );

              return (
                <div
                  key={invite.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <Avatar
                      name={invite.organization_name || "LB"}
                      size="lg"
                      rounded="lg"
                      bgClassName="bg-[var(--color-brand)] text-white"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[var(--color-ink)] break-words">
                          {invite.organization_name}
                        </span>
                        <Badge tone="neutral" mono>
                          {invite.organization_code}
                        </Badge>
                        <Badge tone={badge.tone} icon={badge.icon}>
                          {badge.label}
                        </Badge>
                      </div>

                      <div className="text-xs text-[var(--color-ink-secondary)]">
                        Người mời:{" "}
                        <strong className="text-[var(--color-ink)]">
                          {senderName}
                        </strong>
                        {invite.sender_email ? (
                          <span className="text-[var(--color-ink-muted)] overflow-wrap-anywhere">
                            {" "}
                            ({invite.sender_email})
                          </span>
                        ) : null}
                      </div>

                      <div className="text-[11px] text-[var(--color-ink-muted)] tabular-nums">
                        Gửi lúc: {sentDate}
                        {invite.responded_at && (
                          <span>
                            {" "}
                            · Phản hồi lúc:{" "}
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
            })}
          </div>
        ) : (
          <EmptyState
            icon="inbox"
            title={
              statusFilter === "PENDING"
                ? "Không có lời mời nào đang chờ phản hồi"
                : "Không có lời mời nào trong mục này"
            }
            description={
              pendingCount > 0 && statusFilter !== "PENDING"
                ? `Bạn đang có ${pendingCount} lời mời chờ phản hồi.`
                : "Khi quản lý tổ chức gửi lời mời cho bạn, lời mời sẽ hiển thị tại đây."
            }
            className="border-0 py-10"
          />
        )}
      </div>
    </div>
  );
}
