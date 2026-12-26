import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  AuditLogResponse,
  Page,
  PageQueryParams,
} from "../types/OrganizationType";

export class AuditLogApi {
  public static async getByOrganization(
    orgId: number,
    filters?: PageQueryParams & {
      lab_id?: number;
      entity_type?: string;
      entity_id?: number;
    },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<AuditLogResponse>>> {
    return HttpService.get<ResponseDTO<Page<AuditLogResponse>>>(
      `/api/organizations/${orgId}/audit-logs`,
      { params: filters, signal }
    );
  }
}
