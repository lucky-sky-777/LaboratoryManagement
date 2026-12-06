import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type { LaboratoryManagerResponse } from "../types/OrganizationType";

export class LaboratoryManagerApi {
  public static async getByLab(
    orgId: number,
    labId: number
  ): Promise<ResponseDTO<LaboratoryManagerResponse[]>> {
    return HttpService.get<ResponseDTO<LaboratoryManagerResponse[]>>(
      `/api/organizations/${orgId}/laboratories/${labId}/managers`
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
