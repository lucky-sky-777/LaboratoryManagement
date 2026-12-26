import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  EquipmentCategoryRequest,
  EquipmentCategoryResponse,
  Page,
  PageQueryParams,
} from "../types/OrganizationType";

export class EquipmentCategoryApi {
  public static async getByOrganization(
    orgId: number,
    filters?: PageQueryParams & {
      lab_id?: number;
      keyword?: string;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<EquipmentCategoryResponse>>> {
    return HttpService.get<ResponseDTO<Page<EquipmentCategoryResponse>>>(
      `/api/organizations/${orgId}/categories`,
      { params: filters, signal }
    );
  }

  public static async getByLaboratory(
    orgId: number,
    labId: number,
    filters?: PageQueryParams & {
      keyword?: string;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<EquipmentCategoryResponse>>> {
    return HttpService.get<ResponseDTO<Page<EquipmentCategoryResponse>>>(
      `/api/organizations/${orgId}/laboratories/${labId}/categories`,
      { params: filters, signal }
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
