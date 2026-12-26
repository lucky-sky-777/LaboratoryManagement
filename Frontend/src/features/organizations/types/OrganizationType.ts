import type { UserProfile } from "../../auth/types/AuthType";

export type OrganizationPrivacy = "PUBLIC" | "PRIVATE";

export type OrganizationRole =
  | "OWNER"
  | "ORGANIZATION_MANAGER"
  | "LABORATORY_MANAGER"
  | "MEMBER";

export type JoinRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export type InviteStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export type LaboratoryStatus = "ACTIVE" | "INACTIVE";

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export type PageQueryParams = {
  page?: number;
  size?: number;
  sort?: string;
};

export function createEmptyPage<T>(size = 10): Page<T> {
  return {
    content: [],
    totalElements: 0,
    totalPages: 0,
    size,
    number: 0,
    first: true,
    last: true,
    empty: true,
  };
}

export interface PersonalWorkspaceSummaryResponse {
  joined_orgs_count: number;
  managed_orgs_count: number;
  member_orgs_count: number;
  pending_join_requests_count: number;
  pending_invites_count: number;
  active_borrows_count: number;
  overdue_borrows_count: number;
  total_borrows_count: number;
  active_bookings_count: number;
  total_bookings_count: number;
}

// ================= Org Domain =================

export interface OrganizationResponse {
  id: number;
  name: string;
  description: string | null;
  code: string;
  privacy: OrganizationPrivacy;
  creator_id: number;
  creator?: UserProfile;
  created_at: string;
}

export interface OrganizationSummaryResponse {
  organization_id: number;
  members_count: number;
  managers_count: number;
  regular_members_count: number;
  labs_count: number;
  equipments_count: number;
  pending_bookings_count: number;
  pending_borrows_count: number;
  pending_requests_count: number;
  pending_invites_count: number;
  my_role?: OrganizationRole | null;
  my_joined_at?: string | null;
}

export interface CreateOrganizationRequest {
  name: string;
  description?: string;
  privacy?: OrganizationPrivacy;
}

export interface UpdateOrganizationRequest {
  name?: string;
  description?: string;
  privacy?: OrganizationPrivacy;
}

// ================= Org User Domain =================

export interface OrganizationUserResponse {
  id: number;
  organization_id: number;
  organization_name: string;
  organization_code: string;
  organization_description?: string | null;
  organization_privacy?: OrganizationPrivacy;
  organization_created_at?: string;
  organization_creator_id?: number;
  organization_creator_display_name?: string | null;
  organization_creator_avatar_url?: string | null;
  member_count?: number;
  pending_join_request_count?: number;
  user_id: number;
  username: string;
  display_name: string;
  avatar_url: string;
  email: string;
  role: OrganizationRole;
  joined_at: string;
}

export interface AddMemberRequest {
  user_id?: number;
  username?: string;
  email?: string;
  identifier?: string;
  role?: OrganizationRole;
}

export interface UpdateMemberRoleRequest {
  role: OrganizationRole;
}

export interface TransferOwnershipRequest {
  new_owner_user_id: number;
}

// ================= Org Join Request Domain =================

export interface CreateJoinRequest {
  code: string;
  message?: string;
}

export interface RejectJoinRequest {
  reject_reason?: string;
}

export interface JoinRequestResponse {
  id: number;
  organization_id: number;
  organization_name: string;
  organization_code: string;
  message: string;
  creator_user_id: number;
  creator_username: string;
  creator_display_name: string;
  creator_avatar_url: string;
  creator_email: string;
  status: JoinRequestStatus;
  actor_user_id?: number | null;
  actor_username?: string | null;
  actor_display_name?: string | null;
  acted_at?: string | null;
  reject_reason?: string | null;
  created_at: string;
}

export interface JoinResultResponse {
  status: "JOINED" | "PENDING";
  message: string;
  organization_user?: OrganizationUserResponse;
  join_request?: JoinRequestResponse;
}

// ================= Org Invite Domain =================

export interface CreateInviteRequest {
  user_id?: number;
  username?: string;
  email?: string;
  identifier?: string;
}

export interface OrganizationInviteResponse {
  id: number;
  organization_id: number;
  organization_name: string;
  organization_code: string;
  sender_user_id: number;
  sender_username: string;
  sender_display_name: string;
  sender_avatar_url: string;
  sender_email: string;
  receiver_user_id: number;
  receiver_username: string;
  receiver_display_name: string;
  receiver_avatar_url: string;
  receiver_email: string;
  status: InviteStatus;
  sent_at: string;
  responded_at?: string | null;
}

// ================= Laboratory Domain =================

export interface LaboratoryManagerResponse {
  id: number;
  laboratory_id: number;
  organization_user_id: number;
  user_id: number;
  username: string;
  display_name?: string | null;
  avatar_url?: string | null;
  email?: string | null;
  assigned_by_user_id?: number | null;
  assigned_by_username?: string | null;
  assigned_by_display_name?: string | null;
  assigned_at: string;
}

export interface LaboratoryResponse {
  id: number;
  organization_id: number;
  organization_name: string;
  organization_code: string;
  name: string;
  description?: string | null;
  location?: string | null;
  status: LaboratoryStatus;
  creator_user_id: number;
  creator_username: string;
  creator_display_name: string;
  creator_avatar_url?: string | null;
  creator_email?: string | null;
  managers?: LaboratoryManagerResponse[];
  can_manage?: boolean;
  created_at: string;
}

export interface CreateLaboratoryRequest {
  name: string;
  description?: string;
  location?: string;
}

export interface UpdateLaboratoryRequest {
  name?: string;
  description?: string;
  location?: string;
  status?: LaboratoryStatus;
}

export interface UpdateLaboratoryStatusRequest {
  status: LaboratoryStatus;
}

/**
 * Combined View Model for Organization Item displayed on HomePage & Grid Cards
 */
export interface OrganizationItemDTO {
  id: number;
  name: string;
  description: string;
  code: string;
  privacy: OrganizationPrivacy;
  creator_user_id: number;
  created_at: string;

  // Current user's membership in this organization (from organization_users)
  user_role: OrganizationRole;
  user_joined_at: string;

  // Creator information (from users table)
  creator_display_name?: string;
  creator_email?: string;
  creator_avatar_url?: string;

  // Aggregated data
  members_count: number;
  pending_requests_count?: number;

  // UI Theme styling
  theme_color?: "emerald" | "blue" | "indigo" | "purple" | "amber" | "teal";
  is_pinned?: boolean;
}

export function isManagerRole(role: OrganizationRole): boolean {
  return (
    role === "OWNER" ||
    role === "ORGANIZATION_MANAGER" ||
    role === "LABORATORY_MANAGER"
  );
}

export function getRoleLabel(role: OrganizationRole): string {
  switch (role) {
    case "OWNER":
      return "Chủ sở hữu";
    case "ORGANIZATION_MANAGER":
      return "Quản lý tổ chức";
    case "LABORATORY_MANAGER":
      return "Quản lý phòng lab";
    case "MEMBER":
      return "Thành viên";
    default:
      return role;
  }
}

// ================= Equipment & Category Domain =================

export type EquipmentTrackingType = "INDIVIDUAL" | "QUANTITY";
export type EquipmentStatus = "AVAILABLE" | "BORROWED" | "MAINTENANCE" | "BROKEN";
export type WorkflowAction = "CANCEL" | "APPROVE" | "REJECT" | "HAND_OVER" | "CHECK_IN" | "RETURN" | "CHECK_OUT";

export interface Availability {
  total_quantity: number;
  usable_quantity: number;
  available_now: number;
  available_in_window: number;
  can_request: boolean;
}

export type EquipmentBorrowStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "HANDED_OVER"
  | "RETURNED"
  | "OVERDUE"
  | "EXPIRED";

export interface EquipmentCategoryResponse {
  id: number;
  laboratory_id: number;
  laboratory_name: string;
  name: string;
  created_at: string;
}

export interface EquipmentCategoryRequest {
  name: string;
}

export interface EquipmentResponse {
  id: number;
  organization_id: number;
  laboratory_id: number;
  laboratory_name: string;
  laboratory_status: LaboratoryStatus;
  category_id?: number | null;
  category_name?: string | null;
  name: string;
  description?: string | null;
  tracking_type: EquipmentTrackingType;
  quantity: number;
  available_quantity: number;
  borrowed_quantity: number;
  maintenance_quantity: number;
  broken_quantity: number;
  status: EquipmentStatus;
  qr_code: string;
  can_manage?: boolean;
  created_at: string;
}

export interface CreateEquipmentRequest {
  category_id?: number | null;
  name: string;
  description?: string;
  tracking_type: EquipmentTrackingType;
  quantity?: number;
}

export interface UpdateEquipmentRequest {
  category_id?: number | null;
  clear_category?: boolean;
  name?: string;
  description?: string;
  quantity?: number;
  maintenance_quantity?: number;
  broken_quantity?: number;
  status?: EquipmentStatus;
}

export interface CreateEquipmentBorrowRequest {
  quantity: number;
  start_at: string;
  end_at: string;
}

export interface EquipmentBorrowResponse {
  id: number;
  organization_id: number;
  organization_name: string;
  laboratory_id: number;
  laboratory_name: string;
  equipment_id: number;
  equipment_name: string;
  equipment_qr_code: string;
  equipment_tracking_type: EquipmentTrackingType;
  quantity: number;
  creator_user_id: number;
  creator_username: string;
  creator_display_name?: string | null;
  creator_email?: string | null;
  start_at: string;
  end_at: string;
  status: EquipmentBorrowStatus;
  cancel_reason?: string | null;
  allowed_actions: WorkflowAction[];
  actor_user_id?: number | null;
  actor_username?: string | null;
  actor_display_name?: string | null;
  acted_at?: string | null;
  reject_reason?: string | null;
  handed_over_at?: string | null;
  returned_at?: string | null;
  can_manage?: boolean;
  created_at: string;
}

export function getBorrowStatusMeta(status: EquipmentBorrowStatus): {
  label: string;
  tone: "warning" | "info" | "brand" | "danger" | "success" | "neutral";
  icon: string;
} {
  switch (status) {
    case "PENDING":
      return { label: "Chờ duyệt", tone: "warning", icon: "schedule" };
    case "APPROVED":
      return { label: "Đã duyệt", tone: "info", icon: "check_circle" };
    case "HANDED_OVER":
      return { label: "Đang mượn", tone: "brand", icon: "swap_horiz" };
    case "EXPIRED":
      return { label: "Hết hạn", tone: "neutral", icon: "schedule" };
    case "OVERDUE":
      return { label: "Quá hạn", tone: "danger", icon: "warning" };
    case "RETURNED":
      return { label: "Đã trả", tone: "success", icon: "check" };
    case "REJECTED":
      return { label: "Đã từ chối", tone: "danger", icon: "close" };
    case "CANCELLED":
      return { label: "Đã hủy", tone: "neutral", icon: "error" };
  }
}

export interface NotificationResponse {
  id: number;
  user_id: number;
  type: string;
  content: string;
  ref_type?: string | null;
  ref_id?: number | null;
  is_read: boolean;
  created_at: string;
}

export interface AuditLogResponse {
  id: number;
  organization_id: number;
  laboratory_id?: number | null;
  laboratory_name?: string | null;
  actor_user_id?: number | null;
  actor_username?: string | null;
  actor_display_name?: string | null;
  action: string;
  entity_type: string;
  entity_id: number;
  old_value?: Record<string, unknown> | null;
  new_value?: Record<string, unknown> | null;
  created_at: string;
}

// ================= Laboratory Booking Domain =================

export type LaboratoryBookingStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "IN_USE"
  | "COMPLETED"
  | "EXPIRED";

export interface CreateLaboratoryBookingRequest {
  start_at: string;
  end_at: string;
}

export interface LaboratoryBookingResponse {
  id: number;
  organization_id: number;
  organization_name: string;
  laboratory_id: number;
  laboratory_name: string;
  laboratory_location?: string | null;
  laboratory_status: LaboratoryStatus;
  creator_user_id: number;
  creator_username: string;
  creator_display_name?: string | null;
  creator_email?: string | null;
  start_at: string;
  end_at: string;
  status: LaboratoryBookingStatus;
  cancel_reason?: string | null;
  allowed_actions: WorkflowAction[];
  actor_user_id?: number | null;
  actor_username?: string | null;
  actor_display_name?: string | null;
  acted_at?: string | null;
  reject_reason?: string | null;
  started_at?: string | null;
  finished_at?: string | null;
  can_manage?: boolean;
  created_at: string;
}

export function getBookingStatusMeta(status: LaboratoryBookingStatus): {
  label: string;
  tone: "warning" | "info" | "brand" | "danger" | "success" | "neutral";
  icon: string;
} {
  switch (status) {
    case "PENDING":
      return { label: "Chờ duyệt", tone: "warning", icon: "schedule" };
    case "APPROVED":
      return { label: "Đã duyệt", tone: "info", icon: "check_circle" };
    case "IN_USE":
      return { label: "Đang sử dụng", tone: "brand", icon: "science" };
    case "COMPLETED":
      return { label: "Đã trả phòng", tone: "success", icon: "check" };
    case "REJECTED":
      return { label: "Đã từ chối", tone: "danger", icon: "close" };
    case "CANCELLED":
      return { label: "Đã hủy", tone: "neutral", icon: "error" };
    case "EXPIRED":
      return { label: "Hết hạn", tone: "danger", icon: "warning" };
  }
}
