import { useState } from "react";
import {
  Avatar,
  Button,
  EmptyState,
  Spinner,
  TextField,
} from "../../../components/ui";
import type { OrganizationJoinRequestEntity } from "../../home/types/organization";

interface OrgRequestsTabProps {
  organizationName: string;
  requests: OrganizationJoinRequestEntity[];
  loading: boolean;
  onBackToOverview: () => void;
  onApprove: (requestId: number) => void;
  onReject: (requestId: number, reason?: string) => void;
}

export function OrgRequestsTab({
  organizationName,
  requests,
  loading,
  onBackToOverview,
  onApprove,
  onReject,
}: OrgRequestsTabProps) {
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const pendingRequests = requests.filter((r) => r.status === "PENDING");

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--color-border)]">
        <div>
          <h2 className="text-base font-bold text-[var(--color-ink)]">
            Yêu cầu gia nhập: {organizationName}
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
            Danh sách người dùng xin tham gia tổ chức cần được phê duyệt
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

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-[var(--color-ink-muted)] space-y-2">
          <Spinner size="md" className="text-[var(--color-brand)]" />
          <span className="text-xs">Đang tải danh sách yêu cầu…</span>
        </div>
      ) : pendingRequests.length > 0 ? (
        <div className="space-y-3">
          {pendingRequests.map((req) => {
            const requesterName =
              req.creator_user_name || `Người dùng #${req.creator_user_id}`;

            return (
              <div
                key={req.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <Avatar
                      name={requesterName}
                      size="md"
                      bgClassName="bg-[#18211C] text-white"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--color-ink)] break-words">
                          {requesterName}
                        </span>
                        <span className="text-xs text-[var(--color-ink-muted)] overflow-wrap-anywhere">
                          {req.creator_user_email}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--color-ink-muted)] mt-0.5 tabular-nums">
                        Gửi yêu cầu lúc:{" "}
                        {new Date(req.created_at).toLocaleString("vi-VN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </div>
                      <p className="mt-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-ink-secondary)]">
                        &ldquo;{req.message || "Không có lời nhắn đi kèm."}
                        &rdquo;
                      </p>
                    </div>
                  </div>

                  {rejectingId !== req.id && (
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <Button
                        variant="outlined"
                        size="sm"
                        onClick={() => setRejectingId(req.id)}
                      >
                        Từ chối
                      </Button>
                      <Button
                        variant="filled"
                        size="sm"
                        icon="check"
                        onClick={() => onApprove(req.id)}
                      >
                        Phê duyệt
                      </Button>
                    </div>
                  )}
                </div>

                {rejectingId === req.id && (
                  <div className="mt-3 pt-3 border-t border-[var(--color-border)] space-y-3">
                    <TextField
                      label="Lý do từ chối"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Nhập lý do từ chối…"
                      icon="notes"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="text"
                        size="sm"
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
                        onClick={() => {
                          onReject(
                            req.id,
                            rejectReason.trim() || "Từ chối yêu cầu gia nhập"
                          );
                          setRejectingId(null);
                          setRejectReason("");
                        }}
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
          description="Các yêu cầu xin tham gia tổ chức này sẽ hiển thị tại đây."
          className="border-0 py-10"
        />
      )}
    </div>
  );
}
