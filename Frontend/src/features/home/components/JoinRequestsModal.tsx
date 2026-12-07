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
                className="rounded-ui-card border border-hairline bg-canvas-subtle p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Avatar name={creatorName} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="text-ui-headline text-ink break-words">
                        {creatorName}
                      </div>
                      <div className="text-ui-subhead text-ink-2 overflow-wrap-anywhere">
                        {req.creator_user_email}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 text-ui-caption tabular-nums text-ink-2">
                    {formattedDate}
                  </span>
                </div>

                <div className="mt-3 rounded-ui-control bg-surface p-3 text-ui-callout leading-relaxed text-ink-2">
                  &ldquo;{req.message || "Không có lời nhắn đi kèm."}&rdquo;
                </div>

                {rejectingId === req.id ? (
                  <div className="mt-3 space-y-3 border-t border-hairline pt-3">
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
