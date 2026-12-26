import type React from "react";
import { UICard, UICardHeader } from "@/components/lg";
import { formatDateTimeSetting } from "../../../utils/dateFormat";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Pagination,
  Spinner,
  TextField,
  type BadgeTone,
} from "../../../components/ui";
import type {
  InviteStatus,
  OrganizationInviteResponse,
  Page,
} from "../types/OrganizationType";

interface OrgInvitesTabProps {
  invitesPage: Page<OrganizationInviteResponse>;
  pendingCount?: number;
  loadingInvites: boolean;
  invitesError: string | null;
  inviteStatusFilter: InviteStatus | "ALL";
  onStatusFilterChange: (status: InviteStatus | "ALL") => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  inviteIdentifier: string;
  onInviteIdentifierChange: (val: string) => void;
  inviteLoading: boolean;
  inviteError: string | null;
  cancellingInviteId: number | null;
  onSendInvite: (e: React.FormEvent) => void;
  onCancelInvite: (inviteId: number, receiverName: string) => void;
  onRetry: () => void;
  onBackToOverview: () => void;
}

function getInviteBadgeMeta(status: InviteStatus): {
  label: string;
  icon: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "PENDING":
      return { label: "Chờ phản hồi", icon: "info", tone: "warning" };
    case "APPROVED":
      return {
        label: "Đã chấp nhận",
        icon: "check_circle",
        tone: "success",
      };
    case "REJECTED":
      return { label: "Đã từ chối", icon: "close", tone: "danger" };
    case "CANCELLED":
      return { label: "Đã hủy", icon: "error", tone: "neutral" };
  }
}

export function OrgInvitesTab({
  invitesPage,
  pendingCount = 0,
  loadingInvites,
  invitesError,
  inviteStatusFilter,
  onStatusFilterChange,
  onPageChange,
  onPageSizeChange,
  inviteIdentifier,
  onInviteIdentifierChange,
  inviteLoading,
  inviteError,
  cancellingInviteId,
  onSendInvite,
  onCancelInvite,
  onRetry,
  onBackToOverview,
}: OrgInvitesTabProps) {
  const filteredOrgInvites = invitesPage.content;
  return (
    <div className="space-y-app-gap">
      {/* Send Invite Form */}
      <UICard>
        <UICardHeader
          title="Mời thành viên vào tổ chức"
          caption="Nhập tên đăng nhập (username) hoặc địa chỉ email của người dùng trên hệ thống"
        />

        <form
          onSubmit={onSendInvite}
          className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[1fr_auto]"
        >
          <TextField
            id="org-invite-identifier"
            label="Tên đăng nhập hoặc Email"
            required
            spellCheck={false}
            value={inviteIdentifier}
            onChange={(e) => onInviteIdentifierChange(e.target.value)}
            error={inviteError || undefined}
            placeholder="VD: nguyen_van_a hoặc email@example.com…"
            icon="mail"
          />
          <div className="flex justify-end sm:pt-6">
            <Button
              type="submit"
              variant="filled"
              icon="send"
              loading={inviteLoading}
              disabled={inviteLoading || !inviteIdentifier.trim()}
            >
              {inviteLoading ? "Đang gửi…" : "Gửi lời mời"}
            </Button>
          </div>
        </form>
      </UICard>

      {/* Sent Invites List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-ui-title-2 text-ink">
              Danh sách lời mời đã gửi
            </h2>
            <p className="mt-0.5 text-ui-callout text-ink-2">
              Theo dõi trạng thái phản hồi hoặc hủy các lời mời đang chờ
            </p>
          </div>
          <Button
            variant="outlined"
            size="sm"
            icon="arrow_back"
            onClick={onBackToOverview}
          >
            Tổng quan
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { value: "ALL", label: "Tất cả" },
              { value: "PENDING", label: "Chờ phản hồi" },
              { value: "APPROVED", label: "Đã chấp nhận" },
              { value: "REJECTED", label: "Đã từ chối" },
              { value: "CANCELLED", label: "Đã hủy" },
            ] as Array<{ value: InviteStatus | "ALL"; label: string }>
          ).map((filter) => (
            <FilterChip
              key={filter.value}
              label={
                filter.value === "PENDING" && pendingCount > 0
                  ? `${filter.label} (${pendingCount})`
                  : filter.label
              }
              selected={inviteStatusFilter === filter.value}
              onClick={() => onStatusFilterChange(filter.value)}
            />
          ))}
        </div>

        <div className="space-y-3">
          <Pagination
            page={invitesPage.number}
            totalPages={invitesPage.totalPages}
            totalElements={invitesPage.totalElements}
            pageSize={invitesPage.size}
            disabled={loadingInvites}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            itemLabel="lời mời"
          />
          <UICard padded={false}>
          {loadingInvites ? (
            <div className="flex flex-col items-center justify-center space-y-2 py-12 text-ink-2">
              <Spinner size="md" className="text-accent-strong" />
              <span className="text-ui-callout">
                Đang tải danh sách lời mời…
              </span>
            </div>
          ) : invitesError ? (
            <div className="space-y-3 p-6 text-center">
              <div className="mx-auto max-w-md rounded-ui-control bg-danger/[0.12] p-4 text-ui-callout text-danger-text">
                {invitesError}
              </div>
              <Button variant="outlined" size="sm" onClick={onRetry}>
                Thử tải lại
              </Button>
            </div>
          ) : filteredOrgInvites.length > 0 ? (
            <div className="divide-y divide-hairline">
              {filteredOrgInvites.map((invite) => {
                const badge = getInviteBadgeMeta(invite.status);
                const receiverName =
                  invite.receiver_display_name ||
                  invite.receiver_username ||
                  `Người dùng #${invite.receiver_user_id}`;
                const senderName =
                  invite.sender_display_name ||
                  invite.sender_username ||
                  `Người dùng #${invite.sender_user_id}`;

                return (
                  <div
                    key={invite.id}
                    className="flex flex-col justify-between gap-4 p-card-ui sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <Avatar
                        src={invite.receiver_avatar_url}
                        name={receiverName}
                        size="md"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-ui-headline text-ink">
                            {receiverName}
                          </span>
                          <Badge tone={badge.tone} icon={badge.icon}>
                            {badge.label}
                          </Badge>
                        </div>
                        <div className="truncate text-ui-subhead text-ink-2 overflow-wrap-anywhere">
                          @{invite.receiver_username}
                          {invite.receiver_email
                            ? ` · ${invite.receiver_email}`
                            : ""}
                        </div>
                        <div className="text-ui-subhead tabular-nums text-ink-2">
                          Người gửi:{" "}
                          <span className="font-medium text-ink">
                            {senderName}
                          </span>{" "}
                          · Gửi lúc:{" "}
                          {formatDateTimeSetting(invite.sent_at)}
                          {invite.responded_at && (
                            <span>
                              {" "}
                              · Cập nhật:{" "}
                              {formatDateTimeSetting(invite.responded_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                      <Button
                        variant="danger-text"
                        size="sm"
                        icon="close"
                        loading={cancellingInviteId === invite.id}
                        disabled={
                          invite.status !== "PENDING" ||
                          cancellingInviteId === invite.id
                        }
                        title={
                          invite.status !== "PENDING"
                            ? "Chỉ có thể hủy lời mời đang chờ phản hồi"
                            : undefined
                        }
                        onClick={() => {
                          if (invite.status !== "PENDING") return;
                          onCancelInvite(invite.id, receiverName);
                        }}
                      >
                        Hủy lời mời
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon="inbox"
              title="Chưa có lời mời nào trong trạng thái này"
              description="Sử dụng biểu mẫu phía trên để gửi lời mời tham gia tổ chức tới thành viên mới."
            />
          )}
          </UICard>
        </div>
      </div>
    </div>
  );
}
