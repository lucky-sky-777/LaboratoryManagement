import { useEffect, useEffectEvent, useState } from "react";
import type { EquipmentBorrowResponse, LaboratoryBookingResponse, WorkflowAction } from "../types/OrganizationType";
import { invalidateQueryKeys, queryKeys } from "@/lib/queryCache";

type Ticket = EquipmentBorrowResponse | LaboratoryBookingResponse;

export function allows(ticket: Ticket, action: WorkflowAction, now: number) {
  if (!ticket.allowed_actions?.includes(action)) return false;
  const started = Date.parse(ticket.start_at) <= now;
  if (action === "RETURN") return ticket.status === "HANDED_OVER" || ticket.status === "OVERDUE";
  if (action === "CHECK_OUT") return ticket.status === "IN_USE";
  if (Date.parse(ticket.end_at) <= now) return false;
  if (action === "CANCEL") return ticket.status === "PENDING" ||
    (ticket.status === "APPROVED" && (!started || !!ticket.can_manage));
  if (action !== "REJECT" && "laboratory_status" in ticket && ticket.laboratory_status !== "ACTIVE") return false;
  return action === "HAND_OVER" || action === "CHECK_IN"
    ? started && ticket.status === "APPROVED"
    : ticket.status === "PENDING";
}

export function getCancelBlockReason(
  ticket: Ticket,
  now: number,
  isOwn = true
): string | null {
  if (allows(ticket, "CANCEL", now)) return null;
  switch (ticket.status) {
    case "CANCELLED":
      return "Phiếu đã được hủy";
    case "REJECTED":
      return "Phiếu đã bị từ chối";
    case "COMPLETED":
      return "Phiếu đã hoàn tất trả phòng";
    case "RETURNED":
      return "Thiết bị đã được hoàn trả";
    case "IN_USE":
      return "Không thể hủy khi đang sử dụng phòng";
    case "HANDED_OVER":
    case "OVERDUE":
      return "Không thể hủy khi thiết bị đã được bàn giao";
    case "EXPIRED":
      return "Phiếu đã hết hạn";
    default:
      break;
  }
  if (Date.parse(ticket.end_at) <= now) return "Phiếu đã hết hạn";
  if (!isOwn && !ticket.can_manage) {
    return "Bạn không có quyền hủy phiếu này";
  }
  if (
    ticket.status === "APPROVED" &&
    Date.parse(ticket.start_at) <= now &&
    !ticket.can_manage
  ) {
    return "Không thể hủy phiếu đã duyệt sau giờ bắt đầu";
  }
  return "Không thể hủy phiếu ở trạng thái hiện tại";
}

export function useWorkflowTime(rows: Ticket[], refresh: () => void | Promise<void>) {
  const [now, setNow] = useState(Date.now);
  const renew = useEffectEvent(() => {
    setNow(Date.now());
    void Promise.resolve(refresh()).catch(() => undefined);
  });
  useEffect(() => {
    const next = rows.reduce((time, row) => {
      if (!["APPROVED", "PENDING", "IN_USE", "HANDED_OVER"].includes(row.status)) return time;
      const start = Date.parse(row.start_at);
      const end = Date.parse(row.end_at);
      return Math.min(time, start > now ? start : Infinity, end > now ? end : Infinity);
    }, Infinity);
    const timer = Number.isFinite(next)
      ? window.setTimeout(() => renew(), Math.min(2147483647, Math.max(1, next - Date.now() + 20)))
      : undefined;
    const focus = () => renew();
    window.addEventListener("focus", focus);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", focus);
    };
  }, [now, rows]);
  return now;
}

export function invalidateWorkflow(org: number) {
  invalidateQueryKeys([queryKeys.orgBookings(org), queryKeys.orgBorrows(org), queryKeys.orgEquipments(org),
    queryKeys.orgSummary(org), queryKeys.myBookings(), queryKeys.myBorrows()]);
}

export function validCount(raw: string) {
  return /^\d+$/.test(raw) && Number(raw) <= 2147483647;
}

export function conflicts(rows: LaboratoryBookingResponse[], start: number, end: number, now: number) {
  return rows.some(row => {
    const finish = Date.parse(row.end_at);
    if (row.status === "IN_USE" && (finish <= now || start <= now)) return true;
    return finish > now && Date.parse(row.start_at) < end && finish > start;
  });
}
