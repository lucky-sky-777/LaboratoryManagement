import { useMemo, useState } from "react";
import { UICard, UICardHeader } from "@/components/lg";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  FilterChip,
  Spinner,
  TextField,
  type BadgeTone,
} from "../../../components/ui";
import type {
  JoinRequestStatus,
  OrganizationJoinRequestEntity,
} from "../../home/types/organization";

interface OrgRequestsTabProps {
  organizationName: string;
  requests: OrganizationJoinRequestEntity[];
  loading: boolean;
  onBackToOverview: () => void;
  onApprove: (requestId: number) => void;
  onReject: (requestId: number, reason?: string) => void;
}

const STATUS_FILTERS: Array<{ value: JoinRequestStatus | "ALL"; label: string }> = [
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "ALL", label: "Tất cả" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "REJECTED", label: "Đã từ chối" },
  { value: "CANCELLED", label: "Đã hủy" },
];

function getStatusBadgeMeta(status: JoinRequestStatus): {
  label: string;
  icon: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "PENDING":
      return { label: "Chờ duyệt", icon: "schedule", tone: "warning" };
    case "APPROVED":
      return { label: "Đã duyệt", icon: "check_circle", tone: "success" };
    case "REJECTED":
      return { label: "Đã từ chối", icon: "close", tone: "danger" };
    case "CANCELLED":
      return { label: "Đã hủy", icon: "error", tone: "neutral" };
  }
}

export function OrgRequestsTab({
  organizationName,
  requests,
  loading,
  onBackToOverview,
  onApprove,
  onReject,
}: OrgRequestsTabProps) {
  const [statusFilter, setStatusFilter] = useState<JoinRequestStatus | "ALL">(
    "PENDING"
  );
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const filteredRequests = useMemo(() => {
    if (statusFilter === "ALL") return requests;
    return requests.filter((r) => r.status === statusFilter);
  }, [requests, statusFilter]);

  return (
    <div className="space-y-app-gap">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-ui-title-2 text-ink">
            Yêu cầu gia nhập: {organizationName}
          </h2>
          <p className="mt-0.5 text-ui-callout text-ink-2">
            Phê duyệt hoặc theo dõi lịch sử yêu cầu xin tham gia tổ chức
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
        {STATUS_FILTERS.map((filter) => {
          const count =
            filter.value === "ALL"
              ? requests.length
              : requests.filter((r) => r.status === filter.value).length;
          return (
            <FilterChip
              key={filter.value}
              label={`${filter.label} (${count})`}
              selected={statusFilter === filter.value}
              onClick={() => setStatusFilter(filter.value)}
            />
          );
        })}
      </div>

      <UICard padded={false}>
        <div className="border-b border-hairline px-card-ui py-3.5">
          <UICardHeader
            title={`Danh sách yêu cầu (${filteredRequests.length})`}
            className="mb-0"
          />
        </div>
        {loading ? (
          <div className="flex flex-col items-center justify-center space-y-2 py-12 text-ink-2">
            <Spinner size="md" className="text-accent-strong" />
            <span className="text-ui-callout">Đang tải danh sách yêu cầu…</span>
          </div>
        ) : filteredRequests.length > 0 ? (
          <div className="divide-y divide-hairline">
            {filteredRequests.map((req) => {
              const requesterName =
                req.creator_user_name || `Người dùng #${req.creator_user_id}`;
              const badge = getStatusBadgeMeta(req.status);

              return (
                <div key={req.id} className="p-card-ui">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <Avatar name={requesterName} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-ui-headline text-ink break-words">
                            {requesterName}
                          </span>
                          <span className="text-ui-subhead text-ink-2 overflow-wrap-anywhere">
                            {req.creator_user_email}
                          </span>
                          <Badge tone={badge.tone} icon={badge.icon}>
                            {badge.label}
                          </Badge>
                        </div>
                        <div className="mt-0.5 text-ui-subhead tabular-nums text-ink-2">
                          Gửi yêu cầu lúc:{" "}
                          {new Date(req.created_at).toLocaleString("vi-VN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                          {req.acted_at && (
                            <span>
                              {" "}
                              · Xử lý lúc:{" "}
                              {new Date(req.acted_at).toLocaleString("vi-VN", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 rounded-ui-control bg-canvas-subtle p-2.5 text-ui-callout text-ink-2">
                          &ldquo;{req.message || "Không có lời nhắn đi kèm."}
                          &rdquo;
                        </p>
                        {req.status === "REJECTED" && req.reject_reason && (
                          <p className="mt-1.5 text-ui-callout text-danger-text">
                            Lý do từ chối: {req.reject_reason}
                          </p>
                        )}
                      </div>
                    </div>

                    {req.status === "PENDING" && rejectingId !== req.id && (
                      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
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

                  {req.status === "PENDING" && rejectingId === req.id && (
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
            title={
              statusFilter === "PENDING"
                ? "Không có yêu cầu gia nhập nào đang chờ duyệt"
                : "Không có yêu cầu nào trong mục này"
            }
            description="Các yêu cầu xin tham gia tổ chức này sẽ hiển thị tại đây."
          />
        )}
      </UICard>
    </div>
  );
}
