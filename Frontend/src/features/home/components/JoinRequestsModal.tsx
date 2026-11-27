import { useState } from "react";
import type {
  OrganizationItemDTO,
  OrganizationJoinRequestEntity,
} from "../types/organization";
import { formatDateTime } from "../../../utils/formatters";
import {
  Avatar,
  Button,
  EmptyState,
  Modal,
  TextField,
} from "../../../components/ui";

interface JoinRequestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  organization: OrganizationItemDTO | null;
  requests: OrganizationJoinRequestEntity[];
  onApprove: (requestId: number) => void;
  onReject: (requestId: number, reason: string) => void;
}

export function JoinRequestsModal({
  isOpen,
  onClose,
  organization,
  requests,
  onApprove,
  onReject,
}: JoinRequestsModalProps) {
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  if (!organization) return null;

  const orgRequests = requests.filter(
    (r) => r.organization_id === organization.id && r.status === "PENDING"
  );

  const handleConfirmReject = (requestId: number) => {
    onReject(
      requestId,
      rejectReason.trim() || "Không đáp ứng tiêu chuẩn tham gia phòng thí nghiệm"
    );
    setRejectingId(null);
    setRejectReason("");
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Yêu cầu gia nhập tổ chức"
      description={`${organization.name} · Mã [${organization.code}]`}
      headerIcon="how_to_reg"
      headerIconClassName="bg-warning-soft text-warning"
      size="lg"
      footer={
        <Button variant="outlined" size="sm" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      {orgRequests.length > 0 ? (
        <div className="space-y-3">
          {orgRequests.map((req) => {
            const requesterName =
              req.creator_user_name || `Người dùng #${req.creator_user_id}`;
            return (
              <div
                key={req.id}
                className="rounded-xl border border-border bg-surface-subtle/50 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Avatar
                      name={requesterName}
                      size="sm"
                      bgClassName="bg-ink text-white"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-ink truncate">
                        {requesterName}
                      </div>
                      <div className="text-xs text-ink-muted [overflow-wrap:anywhere]">
                        {req.creator_user_email}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-ink-muted shrink-0 tabular-nums">
                    {formatDateTime(req.created_at)}
                  </span>
                </div>

                <p className="rounded-xl bg-surface border border-border px-3 py-2 text-xs text-ink-secondary leading-relaxed">
                  {req.message || "Không có lời nhắn đi kèm."}
                </p>

                {rejectingId === req.id ? (
                  <div className="pt-2 border-t border-border space-y-3">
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
                        onClick={() => setRejectingId(null)}
                      >
                        Hủy
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleConfirmReject(req.id)}
                      >
                        Xác nhận từ chối
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-end gap-2">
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
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon="inbox"
          title="Không có yêu cầu gia nhập nào đang chờ duyệt"
          description="Khi có người gửi yêu cầu xin tham gia tổ chức này, yêu cầu sẽ hiển thị tại đây."
          className="border-0 py-8"
        />
      )}
    </Modal>
  );
}
