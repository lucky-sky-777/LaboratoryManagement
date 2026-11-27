import { useState } from "react";
import type {
  OrganizationItemDTO,
  OrganizationJoinRequestEntity,
} from "../types/organization";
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
      rejectReason.trim() || "Không đáp ứng tiêu chuẩn tham gia phòng lab"
    );
    setRejectingId(null);
    setRejectReason("");
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Yêu cầu gia nhập tổ chức"
      subtitle={`${organization.name} · [${organization.code}]`}
      icon="how_to_reg"
      iconTone="warning"
      maxWidthClass="max-w-2xl"
      footer={
        <Button variant="outlined" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      <div className="space-y-3">
        {orgRequests.length > 0 ? (
          orgRequests.map((req) => {
            const formattedDate = new Date(req.created_at).toLocaleString(
              "vi-VN",
              {
                dateStyle: "short",
                timeStyle: "short",
              }
            );
            const creatorName =
              req.creator_user_name || `Người dùng #${req.creator_user_id}`;

            return (
              <div
                key={req.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <Avatar
                      name={creatorName}
                      size="md"
                      bgClassName="bg-[#18211C] text-white"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[var(--color-ink)] break-words">
                        {creatorName}
                      </div>
                      <div className="text-xs text-[var(--color-ink-muted)] overflow-wrap-anywhere">
                        {req.creator_user_email}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-[var(--color-ink-muted)] tabular-nums shrink-0">
                    {formattedDate}
                  </span>
                </div>

                <div className="mt-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-xs text-[var(--color-ink-secondary)] leading-relaxed">
                  &ldquo;{req.message || "Không có lời nhắn đi kèm."}&rdquo;
                </div>

                {rejectingId === req.id ? (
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
                  <div className="mt-3.5 flex items-center justify-end gap-2">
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
          })
        ) : (
          <EmptyState
            icon="inbox"
            title="Không có yêu cầu gia nhập nào đang chờ duyệt"
            description="Khi có thành viên gửi yêu cầu tham gia tổ chức này, danh sách sẽ hiển thị tại đây."
          />
        )}
      </div>
    </Modal>
  );
}
