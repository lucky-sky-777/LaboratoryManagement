import { useState } from "react";
import type {
  OrganizationItemDTO,
  OrganizationJoinRequestEntity,
} from "../types/organization";
import { formatDateTime } from "../../../utils/formatters";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Icon,
  TextField,
} from "../../../components/ui";

interface JoinRequestsViewProps {
  requests: OrganizationJoinRequestEntity[];
  organizations: OrganizationItemDTO[];
  onBack: () => void;
  onApprove: (requestId: number) => Promise<void> | void;
  onReject: (requestId: number, reason: string) => Promise<void> | void;
}

export function JoinRequestsView({
  requests,
  organizations,
  onBack,
  onApprove,
  onReject,
}: JoinRequestsViewProps) {
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actingId, setActingId] = useState<number | null>(null);

  const pendingRequests = requests.filter((r) => r.status === "PENDING");

  const handleApproveClick = async (requestId: number) => {
    setActingId(requestId);
    try {
      await onApprove(requestId);
    } finally {
      setActingId(null);
    }
  };

  const handleConfirmReject = async (requestId: number) => {
    setActingId(requestId);
    try {
      await onReject(
        requestId,
        rejectReason.trim() || "Không đáp ứng tiêu chuẩn tham gia phòng thí nghiệm"
      );
      setRejectingId(null);
      setRejectReason("");
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
            <Icon name="how_to_reg" size={22} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-ink">
                Quản lý yêu cầu gia nhập
              </h1>
              <Badge variant={pendingRequests.length > 0 ? "warning" : "neutral"}>
                <span className="tabular-nums">{pendingRequests.length} chờ duyệt</span>
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
              Danh sách người dùng xin tham gia các tổ chức mà bạn đang quản lý.
            </p>
          </div>
        </div>

        <Button variant="outlined" size="sm" icon="arrow_back" onClick={onBack}>
          Về danh sách tổ chức
        </Button>
      </div>

      {/* Request List */}
      {pendingRequests.length > 0 ? (
        <div className="space-y-3">
          {pendingRequests.map((req) => {
            const org = organizations.find((o) => o.id === req.organization_id);
            const requesterName =
              req.creator_user_name || `Người dùng #${req.creator_user_id}`;
            const isRejecting = rejectingId === req.id;
            const isBusy = actingId === req.id;

            return (
              <div
                key={req.id}
                className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <Avatar
                      name={requesterName}
                      size="md"
                      bgClassName="bg-ink text-white"
                    />
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-ink break-words">
                          {requesterName}
                        </span>
                        {req.creator_user_email && (
                          <span className="text-xs text-ink-muted [overflow-wrap:anywhere]">
                            {req.creator_user_email}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="primary" size="sm">
                          {org?.name || `Tổ chức #${req.organization_id}`}
                          {org?.code ? ` · ${org.code}` : ""}
                        </Badge>
                        <span className="text-ink-muted tabular-nums">
                          Gửi lúc {formatDateTime(req.created_at)}
                        </span>
                      </div>

                      <p className="text-xs text-ink-secondary bg-surface-subtle rounded-xl border border-border px-3 py-2 leading-relaxed">
                        {req.message || "Không có lời nhắn đi kèm."}
                      </p>
                    </div>
                  </div>

                  {!isRejecting && (
                    <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                      <Button
                        variant="outlined"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectingId(req.id);
                          setRejectReason("");
                        }}
                      >
                        Từ chối
                      </Button>
                      <Button
                        variant="filled"
                        size="sm"
                        icon="check"
                        loading={isBusy}
                        disabled={isBusy}
                        onClick={() => handleApproveClick(req.id)}
                      >
                        Phê duyệt
                      </Button>
                    </div>
                  )}
                </div>

                {isRejecting && (
                  <div className="border-t border-border pt-3 space-y-3">
                    <TextField
                      label="Lý do từ chối (tùy chọn)"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Nhập lý do gửi lại cho người yêu cầu…"
                      icon="notes"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="text"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectingId(null);
                          setRejectReason("");
                        }}
                      >
                        Hủy
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        loading={isBusy}
                        disabled={isBusy}
                        onClick={() => handleConfirmReject(req.id)}
                      >
                        Xác nhận từ chối
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon="how_to_reg"
          title="Không có yêu cầu gia nhập nào đang chờ duyệt"
          description="Tất cả yêu cầu xin tham gia vào các tổ chức bạn quản lý đã được xử lý."
          action={
            <Button variant="outlined" size="sm" onClick={onBack}>
              Quay lại danh sách tổ chức
            </Button>
          }
        />
      )}
    </div>
  );
}
