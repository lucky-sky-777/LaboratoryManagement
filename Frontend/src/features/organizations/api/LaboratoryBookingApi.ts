import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  CreateLaboratoryBookingRequest,
  LaboratoryBookingResponse,
  LaboratoryBookingStatus,
  Page,
  PageQueryParams,
} from "../types/OrganizationType";

export class LaboratoryBookingApi {
  public static async getMyBookingsAcrossOrgs(
    filters?: PageQueryParams & {
      status?: LaboratoryBookingStatus;
      statuses?: LaboratoryBookingStatus[];
      keyword?: string;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<LaboratoryBookingResponse>>> {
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
    return HttpService.get<ResponseDTO<Page<LaboratoryBookingResponse>>>(
      "/api/bookings/my",
      { params, signal }
    );
  }

  public static async getByOrganization(
    orgId: number,
    filters?: PageQueryParams & {
      lab_id?: number;
      status?: LaboratoryBookingStatus;
      statuses?: LaboratoryBookingStatus[];
      mine_only?: boolean;
      keyword?: string;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<LaboratoryBookingResponse>>> {
    const params = filters
      ? {
          lab_id: filters.lab_id,
          status: filters.status,
          statuses: filters.statuses?.length ? filters.statuses.join(",") : undefined,
          mine_only: filters.mine_only,
          keyword: filters.keyword,
          page: filters.page,
          size: filters.size,
          sort: filters.sort,
        }
      : undefined;
    return HttpService.get<ResponseDTO<Page<LaboratoryBookingResponse>>>(
      `/api/organizations/${orgId}/bookings`,
      { params, signal }
    );
  }

  public static async getLaboratorySchedule(
    orgId: number,
    labId: number,
    params?: PageQueryParams,
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<LaboratoryBookingResponse>>> {
    return HttpService.get<ResponseDTO<Page<LaboratoryBookingResponse>>>(
      `/api/organizations/${orgId}/laboratories/${labId}/bookings/schedule`,
      { params, signal }
    );
  }

  public static async create(
    orgId: number,
    labId: number,
    request: CreateLaboratoryBookingRequest
  ): Promise<ResponseDTO<LaboratoryBookingResponse>> {
    return HttpService.post<ResponseDTO<LaboratoryBookingResponse>>(
      `/api/organizations/${orgId}/laboratories/${labId}/bookings`,
      request
    );
  }

  public static async approve(
    orgId: number,
    bookingId: number
  ): Promise<ResponseDTO<LaboratoryBookingResponse>> {
    return HttpService.post<ResponseDTO<LaboratoryBookingResponse>>(
      `/api/organizations/${orgId}/bookings/${bookingId}/approve`
    );
  }

  public static async reject(
    orgId: number,
    bookingId: number,
    rejectReason?: string
  ): Promise<ResponseDTO<LaboratoryBookingResponse>> {
    return HttpService.post<ResponseDTO<LaboratoryBookingResponse>>(
      `/api/organizations/${orgId}/bookings/${bookingId}/reject`,
      rejectReason ? { reject_reason: rejectReason } : {}
    );
  }

  public static async cancel(
    orgId: number,
    bookingId: number
  ): Promise<ResponseDTO<LaboratoryBookingResponse>> {
    return HttpService.post<ResponseDTO<LaboratoryBookingResponse>>(
      `/api/organizations/${orgId}/bookings/${bookingId}/cancel`
    );
  }

  public static async checkIn(
    orgId: number,
    bookingId: number
  ): Promise<ResponseDTO<LaboratoryBookingResponse>> {
    return HttpService.post<ResponseDTO<LaboratoryBookingResponse>>(
      `/api/organizations/${orgId}/bookings/${bookingId}/check-in`
    );
  }

  public static async checkOut(
    orgId: number,
    bookingId: number
  ): Promise<ResponseDTO<LaboratoryBookingResponse>> {
    return HttpService.post<ResponseDTO<LaboratoryBookingResponse>>(
      `/api/organizations/${orgId}/bookings/${bookingId}/check-out`
    );
  }
}
