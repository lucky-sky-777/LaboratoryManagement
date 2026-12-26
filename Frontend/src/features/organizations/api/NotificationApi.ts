import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type {
  NotificationResponse,
  Page,
  PageQueryParams,
} from "../types/OrganizationType";

export class NotificationApi {
  public static async getMyNotifications(
    params?: PageQueryParams & { unread_only?: boolean },
    signal?: AbortSignal
  ): Promise<ResponseDTO<Page<NotificationResponse>>> {
    return HttpService.get<ResponseDTO<Page<NotificationResponse>>>(
      "/api/notifications",
      { params, signal }
    );
  }

  public static async getUnreadCount(
    signal?: AbortSignal
  ): Promise<ResponseDTO<{ unread_count: number }>> {
    return HttpService.get<ResponseDTO<{ unread_count: number }>>(
      "/api/notifications/unread-count",
      { signal }
    );
  }

  public static async markAsRead(
    id: number
  ): Promise<ResponseDTO<NotificationResponse>> {
    return HttpService.patch<ResponseDTO<NotificationResponse>>(
      `/api/notifications/${id}/read`
    );
  }

  public static async markAllAsRead(): Promise<
    ResponseDTO<{ updated_count: number }>
  > {
    return HttpService.patch<ResponseDTO<{ updated_count: number }>>(
      "/api/notifications/read-all"
    );
  }
}
