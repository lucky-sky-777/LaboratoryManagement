import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  Availability,
  CreateEquipmentBorrowRequest,
  EquipmentBorrowResponse,
  EquipmentBorrowStatus,
  EquipmentStatus,
  Page,
  PageQueryParams,
} from "../types/OrganizationType";

export class EquipmentBorrowApi {
  public static availability(org: number, id: number, start_at: string, end_at: string, signal: AbortSignal) {
    return HttpService.get<ResponseDTO<Availability>>(
      "/api/organizations/" + org + "/equipments/" + id + "/availability", { params: { start_at, end_at }, signal }
    );
  }

  public static async getMyBorrowsAcrossOrgs(
    filters?: PageQueryParams & {
      status?: EquipmentBorrowStatus;
      statuses?: EquipmentBorrowStatus[];
      keyword?: string;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<EquipmentBorrowResponse>>> {
    const params = filters
      ? {
          status: filters.status,
          statuses: filters.statuses?.length ? filters.statuses.join(",") : undefined,
          keyword: filters.keyword,
          page: filters.page,
          size: filters.size,
          sort: filters.sort,
        }
      : undefined;
    return HttpService.get<ResponseDTO<Page<EquipmentBorrowResponse>>>(
      "/api/borrows/my",
      { params, signal }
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
    filters?: PageQueryParams & {
      lab_id?: number;
      equipment_id?: number;
      status?: EquipmentBorrowStatus;
      statuses?: EquipmentBorrowStatus[];
      mine_only?: boolean;
      keyword?: string;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<EquipmentBorrowResponse>>> {
    const params = filters
      ? {
          lab_id: filters.lab_id,
          equipment_id: filters.equipment_id,
          status: filters.status,
          statuses: filters.statuses?.length ? filters.statuses.join(",") : undefined,
          mine_only: filters.mine_only,
          keyword: filters.keyword,
          page: filters.page,
          size: filters.size,
          sort: filters.sort,
        }
      : undefined;
    return HttpService.get<ResponseDTO<Page<EquipmentBorrowResponse>>>(
      `/api/organizations/${orgId}/borrows`,
      { params, signal }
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
