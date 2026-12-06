import type React from "react";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Icon,
  Spinner,
  TextField,
  type BadgeTone,
} from "../../../components/ui";
import type {
  InviteStatus,
  OrganizationInviteResponse,
} from "../types/OrganizationType";

interface OrgInvitesTabProps {
  orgInvites: OrganizationInviteResponse[];
  filteredOrgInvites: OrganizationInviteResponse[];
  loadingInvites: boolean;
  invitesError: string | null;
  inviteStatusFilter: InviteStatus | "ALL";
  onStatusFilterChange: (status: InviteStatus | "ALL") => void;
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
  orgInvites,
  filteredOrgInvites,
  loadingInvites,
  invitesError,
  inviteStatusFilter,
  onStatusFilterChange,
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
  return (
    <div className="space-y-6">
      {/* Send Invite Form Card */}
      <form
        onSubmit={onSendInvite}
        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-4"
      >
        <div className="flex items-center gap-3 pb-3 border-b border-[var(--color-border)]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
            <Icon name="mail" size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[var(--color-ink)]">
              Mời thành viên vào tổ chức
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Nhập tên đăng nhập (username) hoặc địa chỉ email của người dùng trên hệ thống
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-start">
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
          <div className="sm:pt-6 flex justify-end">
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
        </div>
      </form>

      {/* Sent Invites List Card */}
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--color-border)]">
          <div>
            <h2 className="text-base font-bold text-[var(--color-ink)]">
              Danh sách lời mời đã gửi
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
              Theo dõi trạng thái phản hồi hoặc hủy các lời mời đang chờ
            </p>
          </div>
          <Button
            variant="outlined"
            size="sm"
            icon="arrow_back"
            onClick={onBackToOverview}
          >
            Về tổng quan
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
          ).map((filter) => {
            const count =
              filter.value === "ALL"
                ? orgInvites.length
                : orgInvites.filter((inv) => inv.status === filter.value)
                    .length;
            return (
              <FilterChip
                key={filter.value}
                label={`${filter.label} (${count})`}
                selected={inviteStatusFilter === filter.value}
                onClick={() => onStatusFilterChange(filter.value)}
              />
            );
          })}
        </div>

        {loadingInvites ? (
          <div className="flex flex-col items-center justify-center py-12 text-[var(--color-ink-muted)] space-y-2">
            <Spinner size="md" className="text-[var(--color-brand)]" />
            <span className="text-xs">Đang tải danh sách lời mời…</span>
          </div>
        ) : invitesError ? (
          <div className="p-6 text-center space-y-3">
            <div className="rounded-xl border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-4 text-xs text-[var(--color-danger-ink)] max-w-md mx-auto">
              {invitesError}
            </div>
            <Button variant="outlined" size="sm" onClick={onRetry}>
              Thử tải lại
            </Button>
          </div>
        ) : filteredOrgInvites.length > 0 ? (
          <div className="space-y-3">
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
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-4"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <Avatar
                      src={invite.receiver_avatar_url}
                      name={receiverName}
                      size="md"
                      bgClassName="bg-[#18211C] text-white"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--color-ink)] truncate">
                          {receiverName}
                        </span>
                        <Badge tone={badge.tone} icon={badge.icon}>
                          {badge.label}
                        </Badge>
                      </div>
                      <div className="text-xs text-[var(--color-ink-muted)] truncate overflow-wrap-anywhere">
                        @{invite.receiver_username}
                        {invite.receiver_email
                          ? ` · ${invite.receiver_email}`
                          : ""}
                      </div>
                      <div className="text-[11px] text-[var(--color-ink-muted)] tabular-nums">
                        Người gửi:{" "}
                        <strong className="text-[var(--color-ink-secondary)]">
                          {senderName}
                        </strong>{" "}
                        · Gửi lúc:{" "}
                        {new Date(invite.sent_at).toLocaleString("vi-VN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                        {invite.responded_at && (
                          <span>
                            {" "}
                            · Cập nhật:{" "}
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
                        variant="danger-text"
                        size="sm"
                        icon="close"
                        loading={cancellingInviteId === invite.id}
                        disabled={cancellingInviteId === invite.id}
                        onClick={() => onCancelInvite(invite.id, receiverName)}
                      >
                        Hủy lời mời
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
            title="Chưa có lời mời nào trong trạng thái này"
            description="Sử dụng biểu mẫu phía trên để gửi lời mời tham gia tổ chức tới thành viên mới."
            className="border-0 py-10"
          />
        )}
      </div>
    </div>
  );
}
