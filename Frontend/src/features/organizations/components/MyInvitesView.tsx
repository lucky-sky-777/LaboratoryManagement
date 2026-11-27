import { useState, useMemo } from "react";
import type {
  InviteStatus,
  OrganizationInviteResponse,
} from "../types/OrganizationType";
import {
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Icon,
  Spinner,
  type BadgeVariant,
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

const STATUS_BADGE_MAP: Record<
  InviteStatus,
  { label: string; icon: string; variant: BadgeVariant }
> = {
  PENDING: { label: "Chờ phản hồi", icon: "info", variant: "warning" },
  APPROVED: { label: "Đã chấp nhận", icon: "check_circle", variant: "success" },
  REJECTED: { label: "Đã từ chối", icon: "close", variant: "danger" },
  CANCELLED: { label: "Đã hủy", icon: "error", variant: "neutral" },
};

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
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-6 md:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Icon name="mail" size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">
                Lời mời tham gia tổ chức
              </h1>
              <p className="text-sm text-muted-foreground">
                Xem và phản hồi các lời mời tham gia phòng thí nghiệm được gửi
                tới bạn
              </p>
            </div>
          </div>
          <Button
            variant="outlined"
            size="sm"
            icon="arrow_back"
            onClick={onBack}
          >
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
        <div className="mt-6 space-y-3">
          {isLoading ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-center justify-center py-12 text-subtle-foreground space-y-2"
            >
              <Spinner size="md" className="text-primary" />
              <span className="text-xs font-medium">
                Đang tải danh sách lời mời...
              </span>
            </div>
          ) : filteredInvites.length > 0 ? (
            filteredInvites.map((invite) => {
              const badge = STATUS_BADGE_MAP[invite.status];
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
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border p-4 bg-muted/40 hover:bg-muted/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary font-bold text-sm shadow-2xs">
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
                        <span className="text-sm font-bold text-foreground truncate">
                          {invite.organization_name}
                        </span>
                        <span className="font-mono text-[11px] font-semibold bg-muted text-muted-foreground px-2 py-0.5 rounded-lg border border-border">
                          [{invite.organization_code}]
                        </span>
                        <Badge variant={badge.variant} icon={badge.icon}>
                          {badge.label}
                        </Badge>
                      </div>

                      <div className="text-xs text-muted-foreground">
                        Người mời:{" "}
                        <strong className="text-foreground">
                          {senderName}
                        </strong>
                        {invite.sender_email ? (
                          <span className="text-subtle-foreground">
                            {" "}
                            ({invite.sender_email})
                          </span>
                        ) : null}
                      </div>

                      <div className="text-[11px] text-subtle-foreground">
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
            <EmptyState
              icon="inbox"
              iconTone="neutral"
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
            />
          )}
        </div>
      </div>
    </div>
  );
}
