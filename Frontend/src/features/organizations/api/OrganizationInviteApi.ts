import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  CreateInviteRequest,
  InviteStatus,
  OrganizationInviteResponse,
} from "../types/OrganizationType";

export class OrganizationInviteApi {
  /**
   * Mời thành viên vào tổ chức (dành cho Owner / Organization Manager)
   */
  public static async sendInvite(
    orgId: number,
    request: CreateInviteRequest
  ): Promise<ResponseDTO<OrganizationInviteResponse>> {
    return HttpService.post<ResponseDTO<OrganizationInviteResponse>>(
      `/api/organizations/${orgId}/invites`,
      request
    );
  }

  /**
   * Lấy danh sách lời mời đã gửi của một tổ chức
   */
  public static async getByOrganization(
    orgId: number,
    status?: InviteStatus,
    signal?: AbortSignal
  ): Promise<ResponseDTO<OrganizationInviteResponse[]>> {
    return HttpService.get<ResponseDTO<OrganizationInviteResponse[]>>(
      `/api/organizations/${orgId}/invites`,
      { params: status ? { status } : undefined, signal }
    );
  }

  /**
   * Lấy danh sách lời mời tham gia tổ chức mà người dùng hiện tại nhận được
   */
  public static async getMyInvites(
    status?: InviteStatus,
    signal?: AbortSignal
  ): Promise<ResponseDTO<OrganizationInviteResponse[]>> {
    return HttpService.get<ResponseDTO<OrganizationInviteResponse[]>>(
      "/api/organizations/invites/my",
      { params: status ? { status } : undefined, signal }
    );
  }

  /**
   * Chấp nhận lời mời tham gia tổ chức
   */
  public static async approve(
    inviteId: number
  ): Promise<ResponseDTO<OrganizationInviteResponse>> {
    return HttpService.post<ResponseDTO<OrganizationInviteResponse>>(
      `/api/organizations/invites/${inviteId}/approve`
    );
  }

  /**
   * Từ chối lời mời tham gia tổ chức
   */
  public static async reject(
    inviteId: number
  ): Promise<ResponseDTO<OrganizationInviteResponse>> {
    return HttpService.post<ResponseDTO<OrganizationInviteResponse>>(
      `/api/organizations/invites/${inviteId}/reject`
    );
  }

  /**
   * Hủy lời mời đã gửi đang ở trạng thái chờ phản hồi
   */
  public static async cancel(
    inviteId: number
  ): Promise<ResponseDTO<OrganizationInviteResponse>> {
    return HttpService.post<ResponseDTO<OrganizationInviteResponse>>(
      `/api/organizations/invites/${inviteId}/cancel`
    );
  }
}
