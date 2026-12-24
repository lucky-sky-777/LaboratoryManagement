import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  CreateLaboratoryBookingRequest,
  LaboratoryBookingResponse,
  LaboratoryBookingStatus,
} from "../types/OrganizationType";

export class LaboratoryBookingApi {
  public static async getMyBookingsAcrossOrgs(
    status?: LaboratoryBookingStatus,
    signal?: AbortSignal
  ): Promise<ResponseDTO<LaboratoryBookingResponse[]>> {
    return HttpService.get<ResponseDTO<LaboratoryBookingResponse[]>>(
      "/api/bookings/my",
      { params: status ? { status } : undefined, signal }
    );
  }

  public static async getByOrganization(
    orgId: number,
    filters?: {
      lab_id?: number;
      status?: LaboratoryBookingStatus;
      mine_only?: boolean;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<LaboratoryBookingResponse[]>> {
    return HttpService.get<ResponseDTO<LaboratoryBookingResponse[]>>(
      `/api/organizations/${orgId}/bookings`,
      { params: filters, signal }
    );
  }

  public static async getLaboratorySchedule(
    orgId: number,
    labId: number,
    signal?: AbortSignal
  ): Promise<ResponseDTO<LaboratoryBookingResponse[]>> {
    return HttpService.get<ResponseDTO<LaboratoryBookingResponse[]>>(
      `/api/organizations/${orgId}/laboratories/${labId}/bookings/schedule`,
      { signal }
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
