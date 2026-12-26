import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  LaboratoryManagerResponse,
  Page,
  PageQueryParams,
} from "../types/OrganizationType";

export class LaboratoryManagerApi {
  public static async getByLab(
    orgId: number,
    labId: number,
    params?: PageQueryParams,
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<LaboratoryManagerResponse>>> {
    return HttpService.get<ResponseDTO<Page<LaboratoryManagerResponse>>>(
      `/api/organizations/${orgId}/laboratories/${labId}/managers`,
      { params, signal }
    );
  }

  public static async assign(
    orgId: number,
    labId: number,
    payload: { user_id?: number; organization_user_id?: number }
  ): Promise<ResponseDTO<LaboratoryManagerResponse>> {
    return HttpService.post<ResponseDTO<LaboratoryManagerResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}/managers`,
      payload
    );
  }

  public static async remove(
    orgId: number,
    labId: number,
    userId: number
  ): Promise<ResponseDTO<void>> {
    return HttpService.delete<ResponseDTO<void>>(
      `/api/organizations/${orgId}/laboratories/${labId}/managers/${userId}`
    );
  }
}
