import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  EquipmentCategoryRequest,
  EquipmentCategoryResponse,
} from "../types/OrganizationType";

export class EquipmentCategoryApi {
  public static async getByOrganization(
    orgId: number,
    signal?: AbortSignal
  ): Promise<ResponseDTO<EquipmentCategoryResponse[]>> {
    return HttpService.get<ResponseDTO<EquipmentCategoryResponse[]>>(
      `/api/organizations/${orgId}/categories`,
      { signal }
    );
  }

  public static async getByLaboratory(
    orgId: number,
    labId: number,
    signal?: AbortSignal
  ): Promise<ResponseDTO<EquipmentCategoryResponse[]>> {
    return HttpService.get<ResponseDTO<EquipmentCategoryResponse[]>>(
      `/api/organizations/${orgId}/laboratories/${labId}/categories`,
      { signal }
    );
  }

  public static async create(
    orgId: number,
    labId: number,
    request: EquipmentCategoryRequest
  ): Promise<ResponseDTO<EquipmentCategoryResponse>> {
    return HttpService.post<ResponseDTO<EquipmentCategoryResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}/categories`,
      request
    );
  }

  public static async update(
    orgId: number,
    labId: number,
    categoryId: number,
    request: EquipmentCategoryRequest
  ): Promise<ResponseDTO<EquipmentCategoryResponse>> {
    return HttpService.put<ResponseDTO<EquipmentCategoryResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}/categories/${categoryId}`,
      request
    );
  }

  public static async delete(
    orgId: number,
    labId: number,
    categoryId: number
  ): Promise<ResponseDTO<void>> {
    return HttpService.delete<ResponseDTO<void>>(
      `/api/organizations/${orgId}/laboratories/${labId}/categories/${categoryId}`
    );
  }
}
