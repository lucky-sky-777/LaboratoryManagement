import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  CreateLaboratoryRequest,
  LaboratoryResponse,
  LaboratoryStatus,
  Page,
  PageQueryParams,
  UpdateLaboratoryRequest,
} from "../types/OrganizationType";

export class LaboratoryApi {
  /**
   * Lấy danh sách phòng thí nghiệm thuộc tổ chức (phân trang)
   */
  public static async getByOrganization(
    orgId: number,
    filters?: PageQueryParams & {
      status?: LaboratoryStatus;
      keyword?: string;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<LaboratoryResponse>>> {
    return HttpService.get<ResponseDTO<Page<LaboratoryResponse>>>(
      `/api/organizations/${orgId}/laboratories`,
      { params: filters, signal }
    );
  }

  /**
   * Lấy thông tin chi tiết một phòng thí nghiệm trong tổ chức
   */
  public static async getById(
    orgId: number,
    labId: number
  ): Promise<ResponseDTO<LaboratoryResponse>> {
    return HttpService.get<ResponseDTO<LaboratoryResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}`
    );
  }

  /**
   * Tạo mới phòng thí nghiệm trong tổ chức (Owner / Organization Manager)
   */
  public static async create(
    orgId: number,
    request: CreateLaboratoryRequest
  ): Promise<ResponseDTO<LaboratoryResponse>> {
    return HttpService.post<ResponseDTO<LaboratoryResponse>>(
      `/api/organizations/${orgId}/laboratories`,
      request
    );
  }

  /**
   * Cập nhật thông tin phòng thí nghiệm (Owner / Organization Manager)
   */
  public static async update(
    orgId: number,
    labId: number,
    request: UpdateLaboratoryRequest
  ): Promise<ResponseDTO<LaboratoryResponse>> {
    return HttpService.put<ResponseDTO<LaboratoryResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}`,
      request
    );
  }

  /**
   * Cập nhật trạng thái hoạt động của phòng thí nghiệm (Owner / Organization Manager)
   */
  public static async updateStatus(
    orgId: number,
    labId: number,
    status: LaboratoryStatus
  ): Promise<ResponseDTO<LaboratoryResponse>> {
    return HttpService.patch<ResponseDTO<LaboratoryResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}/status`,
      { status }
    );
  }

  /**
   * Xóa phòng thí nghiệm khỏi tổ chức (Owner / Organization Manager)
   */
  public static async delete(
    orgId: number,
    labId: number
  ): Promise<ResponseDTO<void>> {
    return HttpService.delete<ResponseDTO<void>>(
      `/api/organizations/${orgId}/laboratories/${labId}`
    );
  }
}
