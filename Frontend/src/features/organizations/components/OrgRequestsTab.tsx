import { useState } from "react";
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
  type BadgeTone,
} from "../../../components/ui";
import { RejectReasonModal } from "./RejectReasonModal";
import type {
  JoinRequestStatus,
  OrganizationJoinRequestEntity,
} from "../../home/types/organization";
import type { Page } from "../types/OrganizationType";

interface OrgRequestsTabProps {
  organizationName: string;
  requestsPage: Page<OrganizationJoinRequestEntity>;
  pendingCount?: number;
  statusFilter: JoinRequestStatus | "ALL";
  onStatusFilterChange: (status: JoinRequestStatus | "ALL") => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  loading: boolean;
  onBackToOverview: () => void;
  onApprove: (requestId: number) => void;
  onReject: (requestId: number, reason: string) => void | Promise<boolean | void>;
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
  requestsPage,
  pendingCount = 0,
  statusFilter,
  onStatusFilterChange,
  onPageChange,
  onPageSizeChange,
  loading,
  onBackToOverview,
  onApprove,
  onReject,
}: OrgRequestsTabProps) {
  const [rejectTarget, setRejectTarget] =
    useState<OrganizationJoinRequestEntity | null>(null);
  const [isRejecting, setIsRejecting] = useState(false);
  const filteredRequests = requestsPage.content;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-ui-title-2 text-ink">
            Yêu cầu gia nhập · {organizationName}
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
          Tổng quan
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {STATUS_FILTERS.map((filter) => (
          <FilterChip
            key={filter.value}
            label={
              filter.value === "PENDING" && pendingCount > 0
                ? `${filter.label} (${pendingCount})`
                : filter.label
            }
            selected={statusFilter === filter.value}
            onClick={() => onStatusFilterChange(filter.value)}
          />
        ))}
      </div>

      <div className="space-y-3">
        <div className="px-0.5">
          <UICardHeader
            title={`Danh sách yêu cầu (${requestsPage.totalElements})`}
            className="mb-0"
          />
        </div>
        <Pagination
          page={requestsPage.number}
          totalPages={requestsPage.totalPages}
          totalElements={requestsPage.totalElements}
          pageSize={requestsPage.size}
          disabled={loading}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          itemLabel="yêu cầu"
        />
        <UICard padded={false}>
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
                          {formatDateTimeSetting(req.created_at)}
                          {req.acted_at && (
                            <span>
                              {" "}
                              · Xử lý lúc:{" "}
                              {formatDateTimeSetting(req.acted_at)}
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

                    <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                      <Button
                        variant="outlined"
                        size="sm"
                        disabled={req.status !== "PENDING" || isRejecting}
                        title={
                          req.status !== "PENDING"
                            ? "Yêu cầu này đã được xử lý"
                            : undefined
                        }
                        onClick={() => {
                          if (req.status !== "PENDING") return;
                          setRejectTarget(req);
                        }}
                      >
                        Từ chối
                      </Button>
                      <Button
                        variant="filled"
                        size="sm"
                        icon="check"
                        disabled={req.status !== "PENDING" || isRejecting}
                        title={
                          req.status !== "PENDING"
                            ? "Yêu cầu này đã được xử lý"
                            : undefined
                        }
                        onClick={() => {
                          if (req.status !== "PENDING") return;
                          onApprove(req.id);
                        }}
                      >
                        Phê duyệt
                      </Button>
                    </div>
                  </div>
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

      <RejectReasonModal
        isOpen={Boolean(rejectTarget)}
        title="Từ chối yêu cầu gia nhập"
        subtitle={
          rejectTarget
            ? `${
                rejectTarget.creator_user_name ||
                `Người dùng #${rejectTarget.creator_user_id}`
              } · ${organizationName}`
            : undefined
        }
        placeholder="Nhập lý do từ chối yêu cầu gia nhập…"
        loading={isRejecting}
        onClose={() => setRejectTarget(null)}
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          setIsRejecting(true);
          try {
            const result = await onReject(rejectTarget.id, reason);
            if (result !== false) {
              setRejectTarget(null);
            }
          } finally {
            setIsRejecting(false);
          }
        }}
      />
    </div>
  );
}
