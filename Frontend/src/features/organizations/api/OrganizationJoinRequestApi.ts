import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  CreateJoinRequest,
  JoinRequestResponse,
  JoinRequestStatus,
  JoinResultResponse,
  Page,
  PageQueryParams,
  RejectJoinRequest,
} from "../types/OrganizationType";

export class OrganizationJoinRequestApi {
  /**
   * Gửi yêu cầu gia nhập hoặc gia nhập ngay (nếu Public) bằng mã code
   */
  public static async submitJoin(
    request: CreateJoinRequest
  ): Promise<ResponseDTO<JoinResultResponse>> {
    return HttpService.post<ResponseDTO<JoinResultResponse>>(
      "/api/organizations/join",
      request
    );
  }

  /**
   * Lấy danh sách yêu cầu gia nhập của tổ chức (dành cho quản lý, phân trang)
   */
  public static async getOrgJoinRequests(
    orgId: number,
    params?: PageQueryParams & { status?: JoinRequestStatus },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<JoinRequestResponse>>> {
    return HttpService.get<ResponseDTO<Page<JoinRequestResponse>>>(
      `/api/organizations/${orgId}/join-requests`,
      { params, signal }
    );
  }

  /**
   * Alias cho getOrgJoinRequests: Lấy danh sách yêu cầu gia nhập theo tổ chức
   */
  public static async getByOrganization(
    orgId: number,
    params?: PageQueryParams & { status?: JoinRequestStatus },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<JoinRequestResponse>>> {
    return this.getOrgJoinRequests(orgId, params, signal);
  }

  /**
   * Lấy danh sách yêu cầu gia nhập chờ duyệt trên tất cả tổ chức mình quản lý (phân trang)
   */
  public static async getManagedJoinRequests(
    params?: PageQueryParams & { status?: JoinRequestStatus },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<JoinRequestResponse>>> {
    return HttpService.get<ResponseDTO<Page<JoinRequestResponse>>>(
      "/api/organizations/join-requests/managed",
      { params, signal }
    );
  }

  /**
   * Lấy danh sách các yêu cầu gia nhập do chính mình gửi (phân trang)
   */
  public static async getMyJoinRequests(
    params?: PageQueryParams & { status?: JoinRequestStatus },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<JoinRequestResponse>>> {
    return HttpService.get<ResponseDTO<Page<JoinRequestResponse>>>(
      "/api/organizations/join-requests/my",
      { params, signal }
    );
  }

  /**
   * Phê duyệt yêu cầu gia nhập
   */
  public static async approve(
    requestId: number
  ): Promise<ResponseDTO<JoinRequestResponse>> {
    return HttpService.post<ResponseDTO<JoinRequestResponse>>(
      `/api/organizations/join-requests/${requestId}/approve`
    );
  }

  /**
   * Từ chối yêu cầu gia nhập kèm lý do
   */
  public static async reject(
    requestId: number,
    rejectReason?: string
  ): Promise<ResponseDTO<JoinRequestResponse>> {
    const body: RejectJoinRequest = { reject_reason: rejectReason };
    return HttpService.post<ResponseDTO<JoinRequestResponse>>(
      `/api/organizations/join-requests/${requestId}/reject`,
      body
    );
  }

  /**
   * Người dùng tự hủy yêu cầu gia nhập đang chờ duyệt
   */
  public static async cancel(
    requestId: number
  ): Promise<ResponseDTO<JoinRequestResponse>> {
    return HttpService.post<ResponseDTO<JoinRequestResponse>>(
      `/api/organizations/join-requests/${requestId}/cancel`
    );
  }
}
