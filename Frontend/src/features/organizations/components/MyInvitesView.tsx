import { useState } from "react";
import { UICard } from "@/components/lg";
import { formatDateTimeSetting } from "../../../utils/dateFormat";
import type {
  InviteStatus,
  OrganizationInviteResponse,
  Page,
} from "../types/OrganizationType";
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterChip,
  PageHeader,
  Pagination,
  Spinner,
  type BadgeTone,
} from "../../../components/ui";

interface MyInvitesViewProps {
  invitesPage: Page<OrganizationInviteResponse>;
  isLoading: boolean;
  statusFilter: InviteStatus | "ALL";
  onStatusFilterChange: (status: InviteStatus | "ALL") => void;
  pendingCount?: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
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
  invitesPage,
  isLoading,
  statusFilter,
  onStatusFilterChange,
  pendingCount = 0,
  onPageChange,
  onPageSizeChange,
  onBack,
  onApprove,
  onReject,
}: MyInvitesViewProps) {
  const [actingInviteId, setActingInviteId] = useState<number | null>(null);
  const [rejectTarget, setRejectTarget] =
    useState<OrganizationInviteResponse | null>(null);
  const filteredInvites = invitesPage.content;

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
        title="Lời mời tham gia"
        description="Xem và phản hồi các lời mời tham gia phòng thí nghiệm được gửi tới bạn"
        actions={
          <Button
            variant="outlined"
            size="sm"
            icon="arrow_back"
            onClick={onBack}
          >
            Tổng quan
          </Button>
        }
      />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((filter) => (
            <FilterChip
              key={filter.value}
              label={
                filter.value === "PENDING" && pendingCount > 0
                  ? `${filter.label} (${pendingCount})`
                  : filter.label
              }
              selected={statusFilter === filter.value}
              onClick={() => onStatusFilterChange(filter.value)}
            />
          ))}
        </div>

        <Pagination
          page={invitesPage.number}
          totalPages={invitesPage.totalPages}
          totalElements={invitesPage.totalElements}
          pageSize={invitesPage.size}
          disabled={isLoading}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          itemLabel="lời mời"
        />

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
                const sentDate = formatDateTimeSetting(invite.sent_at);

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
                              {formatDateTimeSetting(invite.responded_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                      <Button
                        variant="outlined"
                        size="sm"
                        disabled={
                          invite.status !== "PENDING" || actingInviteId !== null
                        }
                        title={
                          invite.status !== "PENDING"
                            ? "Lời mời này đã được xử lý"
                            : undefined
                        }
                        onClick={() => {
                          if (invite.status !== "PENDING") return;
                          setRejectTarget(invite);
                        }}
                      >
                        Từ chối
                      </Button>
                      <Button
                        variant="filled"
                        size="sm"
                        icon="check"
                        loading={isActing}
                        disabled={
                          invite.status !== "PENDING" || actingInviteId !== null
                        }
                        title={
                          invite.status !== "PENDING"
                            ? "Lời mời này đã được xử lý"
                            : undefined
                        }
                        onClick={() => {
                          if (invite.status !== "PENDING") return;
                          handleAction(invite.id, onApprove);
                        }}
                      >
                        Chấp nhận
                      </Button>
                    </div>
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

      <ConfirmDialog
        isOpen={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        onConfirm={async () => {
          if (!rejectTarget) return;
          await handleAction(rejectTarget.id, onReject);
          setRejectTarget(null);
        }}
        title="Từ chối lời mời tham gia?"
        description={
          rejectTarget
            ? `Bạn có chắc chắn muốn từ chối lời mời tham gia tổ chức "${rejectTarget.organization_name}"?`
            : ""
        }
        confirmLabel="Từ chối"
        tone="danger"
        loading={rejectTarget !== null && actingInviteId === rejectTarget.id}
      />
    </div>
  );
}
