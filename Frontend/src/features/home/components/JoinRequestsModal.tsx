import { useState } from "react";
import type {
  OrganizationItemDTO,
  OrganizationJoinRequestEntity,
} from "../types/organization";
import { Button, IconButton, Icon, TextField } from "../../../components/ui";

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

  if (!isOpen || !organization) return null;

  // Filter requests for this organization
  const orgRequests = requests.filter(
    (r) => r.organization_id === organization.id && r.status === "PENDING"
  );

  const handleConfirmReject = (requestId: number) => {
    onReject(requestId, rejectReason.trim() || "Không đáp ứng tiêu chuẩn tham gia phòng lab");
    setRejectingId(null);
    setRejectReason("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-[#c1c9be]/50 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c1c9be]/30 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ffdf99] text-[#261900] font-bold">
              <Icon name="how_to_reg" className="text-[22px]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#191c19]">Yêu cầu gia nhập tổ chức</h2>
              <p className="text-xs text-[#717971]">
                {organization.name} • <span className="font-mono">[{organization.code}]</span>
              </p>
            </div>
          </div>
          <IconButton icon="close" onClick={onClose} aria-label="Đóng" />
        </div>

        {/* Request List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {orgRequests.length > 0 ? (
            orgRequests.map((req) => {
              const formattedDate = new Date(req.created_at).toLocaleString("vi-VN", {
                dateStyle: "short",
                timeStyle: "short",
              });

              return (
                <div
                  key={req.id}
                  className="rounded-2xl border border-[#c1c9be]/40 bg-[#f8faf8] p-4 transition hover:bg-[#f2f5ef]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#191c19] text-xs font-bold text-white">
                        {(req.creator_user_name || "U").slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-[#191c19]">
                          {req.creator_user_name || `Người dùng #${req.creator_user_id}`}
                        </div>
                        <div className="text-xs text-[#717971]">{req.creator_user_email}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#717971]">{formattedDate}</span>
                  </div>

                  <div className="mt-3 rounded-xl bg-white border border-[#c1c9be]/30 p-3 text-xs text-[#414942] leading-relaxed italic">
                    &ldquo;{req.message || "Không có lời nhắn đi kèm."}&rdquo;
                  </div>

                  {/* Reject reason input prompt */}
                  {rejectingId === req.id ? (
                    <div className="mt-3 pt-3 border-t border-[#c1c9be]/30 space-y-3">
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
                    /* Action buttons with clean single-element buttons */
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
            <div className="flex flex-col items-center justify-center py-12 text-center text-[#717971]">
              <Icon name="inbox" className="text-[40px] text-[#c1c9be]" />
              <p className="mt-2 text-sm">Không có yêu cầu gia nhập nào đang chờ duyệt.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#c1c9be]/30 px-6 py-4 bg-[#f8faf8] flex items-center justify-end">
          <Button variant="text" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
}
