import { useState, useMemo } from "react";
import { SegmentedControl, UICard } from "@/components/lg";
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
  PageHeader,
  Spinner,
  type BadgeTone,
} from "../../../components/ui";

interface MyInvitesViewProps {
  invites: OrganizationInviteResponse[];
  isLoading: boolean;
  onBack: () => void;
  onSwitchTab?: (tab: "requests" | "invites") => void;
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
  onSwitchTab,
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
      <PageHeader
        title="Hộp thư tổ chức"
        description="Xem và phản hồi các lời mời tham gia phòng thí nghiệm được gửi tới bạn"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onSwitchTab && (
              <SegmentedControl<"requests" | "invites">
                aria-label="Chuyển mục hộp thư"
                size="sm"
                value="invites"
                onChange={(val) => onSwitchTab(val)}
                options={[
                  { value: "requests", label: "Yêu cầu gia nhập" },
                  { value: "invites", label: "Lời mời tham gia" },
                ]}
              />
            )}
            <Button
              variant="outlined"
              size="sm"
              icon="arrow_back"
              onClick={onBack}
            >
              Tổng quan
            </Button>
          </div>
        }
      />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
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

        <UICard padded={false}>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center space-y-2 py-12 text-ink-2">
              <Spinner size="md" className="text-accent-strong" />
              <span className="text-ui-callout">
                Đang tải danh sách lời mời…
              </span>
            </div>
          ) : filteredInvites.length > 0 ? (
            <div className="divide-y divide-hairline">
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
                    className="flex flex-col justify-between gap-4 p-card-ui sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <Avatar
                        name={invite.organization_name || "LB"}
                        size="lg"
                        rounded="lg"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-ui-headline text-ink break-words">
                            {invite.organization_name}
                          </span>
                          <Badge tone="neutral" mono>
                            {invite.organization_code}
                          </Badge>
                          <Badge tone={badge.tone} icon={badge.icon}>
                            {badge.label}
                          </Badge>
                        </div>

                        <div className="text-ui-callout text-ink-2">
                          Người mời:{" "}
                          <span className="font-medium text-ink">
                            {senderName}
                          </span>
                          {invite.sender_email ? (
                            <span className="text-ink-2 overflow-wrap-anywhere">
                              {" "}
                              ({invite.sender_email})
                            </span>
                          ) : null}
                        </div>

                        <div className="text-ui-caption tabular-nums text-ink-2">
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
                      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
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
            />
          )}
        </UICard>
      </div>
    </div>
  );
}
