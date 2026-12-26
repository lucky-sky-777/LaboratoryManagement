import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  CreateEquipmentRequest,
  EquipmentResponse,
  EquipmentStatus,
  Page,
  PageQueryParams,
  UpdateEquipmentRequest,
} from "../types/OrganizationType";

export class EquipmentApi {
  public static async getByOrganization(
    orgId: number,
    filters?: PageQueryParams & {
      lab_id?: number;
      category_id?: number;
      status?: EquipmentStatus;
      keyword?: string;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<EquipmentResponse>>> {
    return HttpService.get<ResponseDTO<Page<EquipmentResponse>>>(
      `/api/organizations/${orgId}/equipments`,
      { params: filters, signal }
    );
  }

  public static async getById(
    orgId: number,
    equipmentId: number,
    signal?: AbortSignal
  ): Promise<ResponseDTO<EquipmentResponse>> {
    return HttpService.get<ResponseDTO<EquipmentResponse>>(
      `/api/organizations/${orgId}/equipments/${equipmentId}`,
      { signal }
    );
  }

  public static async getByQrCode(
    orgId: number,
    qrCode: string,
    signal?: AbortSignal
  ): Promise<ResponseDTO<EquipmentResponse>> {
    return HttpService.get<ResponseDTO<EquipmentResponse>>(
      `/api/organizations/${orgId}/equipments/qr/${encodeURIComponent(qrCode)}`,
      { signal }
    );
  }

  public static async getByQrCodeGlobal(
    qrCode: string,
    signal?: AbortSignal
  ): Promise<ResponseDTO<EquipmentResponse>> {
    return HttpService.get<ResponseDTO<EquipmentResponse>>(
      `/api/equipments/qr/${encodeURIComponent(qrCode)}`,
      { signal }
    );
  }

  public static async create(
    orgId: number,
    labId: number,
    request: CreateEquipmentRequest
  ): Promise<ResponseDTO<EquipmentResponse>> {
    return HttpService.post<ResponseDTO<EquipmentResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}/equipments`,
      request
    );
  }

  public static async update(
    orgId: number,
    labId: number,
    equipmentId: number,
    request: UpdateEquipmentRequest
  ): Promise<ResponseDTO<EquipmentResponse>> {
    return HttpService.put<ResponseDTO<EquipmentResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}/equipments/${equipmentId}`,
      request
    );
  }

  public static async updateStatus(
    orgId: number,
    labId: number,
    equipmentId: number,
    status: EquipmentStatus
  ): Promise<ResponseDTO<EquipmentResponse>> {
    return HttpService.patch<ResponseDTO<EquipmentResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}/equipments/${equipmentId}/status`,
      { status }
    );
  }

  public static async updateStatusBreakdown(
    orgId: number,
    labId: number,
    equipmentId: number,
    payload: {
      status?: EquipmentStatus;
      maintenance_quantity?: number;
      broken_quantity?: number;
    }
  ): Promise<ResponseDTO<EquipmentResponse>> {
    return HttpService.patch<ResponseDTO<EquipmentResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}/equipments/${equipmentId}/status`,
      payload
    );
  }

  public static async regenerateQrCode(
    orgId: number,
    labId: number,
    equipmentId: number
  ): Promise<ResponseDTO<EquipmentResponse>> {
    return HttpService.post<ResponseDTO<EquipmentResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}/equipments/${equipmentId}/qr/regenerate`
    );
  }

  public static async delete(
    orgId: number,
    labId: number,
    equipmentId: number
  ): Promise<ResponseDTO<void>> {
    return HttpService.delete<ResponseDTO<void>>(
      `/api/organizations/${orgId}/laboratories/${labId}/equipments/${equipmentId}`
    );
  }
}
