import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  Availability,
  CreateEquipmentBorrowRequest,
  EquipmentBorrowResponse,
  EquipmentBorrowStatus,
  EquipmentStatus,
} from "../types/OrganizationType";

export class EquipmentBorrowApi {
  public static availability(org: number, id: number, start_at: string, end_at: string, signal: AbortSignal) {
    return HttpService.get<ResponseDTO<Availability>>(
      "/api/organizations/" + org + "/equipments/" + id + "/availability", { params: { start_at, end_at }, signal }
    );
  }

  public static async getMyBorrowsAcrossOrgs(
    status?: EquipmentBorrowStatus,
    signal?: AbortSignal
  ): Promise<ResponseDTO<EquipmentBorrowResponse[]>> {
    return HttpService.get<ResponseDTO<EquipmentBorrowResponse[]>>(
      "/api/borrows/my",
      { params: status ? { status } : undefined, signal }
    );
  }

  public static async create(
    orgId: number,
    equipmentId: number,
    request: CreateEquipmentBorrowRequest
  ): Promise<ResponseDTO<EquipmentBorrowResponse>> {
    return HttpService.post<ResponseDTO<EquipmentBorrowResponse>>(
      `/api/organizations/${orgId}/equipments/${equipmentId}/borrows`,
      request
    );
  }

  public static async getByOrganization(
    orgId: number,
    filters?: {
      lab_id?: number;
      equipment_id?: number;
      status?: EquipmentBorrowStatus;
      mine_only?: boolean;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<EquipmentBorrowResponse[]>> {
    return HttpService.get<ResponseDTO<EquipmentBorrowResponse[]>>(
      `/api/organizations/${orgId}/borrows`,
      { params: filters, signal }
    );
  }

  public static async approve(
    orgId: number,
    borrowId: number
  ): Promise<ResponseDTO<EquipmentBorrowResponse>> {
    return HttpService.post<ResponseDTO<EquipmentBorrowResponse>>(
      `/api/organizations/${orgId}/borrows/${borrowId}/approve`
    );
  }

  public static async reject(
    orgId: number,
    borrowId: number,
    rejectReason?: string
  ): Promise<ResponseDTO<EquipmentBorrowResponse>> {
    return HttpService.post<ResponseDTO<EquipmentBorrowResponse>>(
      `/api/organizations/${orgId}/borrows/${borrowId}/reject`,
      rejectReason ? { reject_reason: rejectReason } : undefined
    );
  }

  public static async cancel(
    orgId: number,
    borrowId: number
  ): Promise<ResponseDTO<EquipmentBorrowResponse>> {
    return HttpService.post<ResponseDTO<EquipmentBorrowResponse>>(
      `/api/organizations/${orgId}/borrows/${borrowId}/cancel`
    );
  }

  public static async handOver(
    orgId: number,
    borrowId: number
  ): Promise<ResponseDTO<EquipmentBorrowResponse>> {
    return HttpService.post<ResponseDTO<EquipmentBorrowResponse>>(
      `/api/organizations/${orgId}/borrows/${borrowId}/hand-over`
    );
  }

  public static async returnEquipment(
    orgId: number,
    borrowId: number,
    options?:
      | EquipmentStatus
      | {
          equipment_status?: EquipmentStatus;
          maintenance_quantity?: number;
          broken_quantity?: number;
        }
  ): Promise<ResponseDTO<EquipmentBorrowResponse>> {
    const body =
      typeof options === "string"
        ? { equipment_status: options }
        : options
        ? options
        : undefined;
    return HttpService.post<ResponseDTO<EquipmentBorrowResponse>>(
      `/api/organizations/${orgId}/borrows/${borrowId}/return`,
      body
    );
  }
}
