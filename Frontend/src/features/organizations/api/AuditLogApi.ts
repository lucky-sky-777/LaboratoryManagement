import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type { AuditLogResponse } from "../types/OrganizationType";

export class AuditLogApi {
  public static async getByOrganization(
    orgId: number,
    filters?: {
      lab_id?: number;
      entity_type?: string;
      entity_id?: number;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<AuditLogResponse[]>> {
    return HttpService.get<ResponseDTO<AuditLogResponse[]>>(
      `/api/organizations/${orgId}/audit-logs`,
      { params: filters, signal }
    );
  }
}
