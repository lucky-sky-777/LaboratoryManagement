import { useState } from "react";
import type {
  OrganizationItemDTO,
  OrganizationJoinRequestEntity,
} from "../types/organization";
import {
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
      subtitle={
        <span>
          {organization.name} •{" "}
          <span className="font-mono font-semibold">[{organization.code}]</span>
        </span>
      }
      icon="how_to_reg"
      iconTone="warning"
      size="lg"
      footer={
        <div className="flex items-center justify-end">
          <Button variant="text" onClick={onClose}>
            Đóng
          </Button>
        </div>
      }
    >
      <div className="p-6 space-y-3">
        {orgRequests.length > 0 ? (
          orgRequests.map((req) => {
            const formattedDate = new Date(req.created_at).toLocaleString(
              "vi-VN",
              {
                dateStyle: "short",
                timeStyle: "short",
              }
            );

            return (
              <div
                key={req.id}
                className="rounded-xl border border-border bg-muted/40 p-4 transition hover:bg-muted/70"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white">
                      {(req.creator_user_name || "U").slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-foreground">
                        {req.creator_user_name ||
                          `Người dùng #${req.creator_user_id}`}
                      </div>
                      <div className="text-xs text-subtle-foreground">
                        {req.creator_user_email}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-subtle-foreground">
                    {formattedDate}
                  </span>
                </div>

                <div className="mt-3 rounded-lg bg-card border border-border p-3 text-xs text-muted-foreground leading-relaxed italic">
                  &ldquo;{req.message || "Không có lời nhắn đi kèm."}&rdquo;
                </div>

                {rejectingId === req.id ? (
                  <div className="mt-3 pt-3 border-t border-border space-y-3">
                    <TextField
                      label="Lý do từ chối"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Nhập lý do từ chối..."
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
            iconTone="neutral"
            title="Không có yêu cầu gia nhập"
            description="Không có yêu cầu gia nhập nào đang chờ duyệt."
          />
        )}
      </div>
    </Modal>
  );
}
