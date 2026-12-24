import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type { NotificationResponse } from "../types/OrganizationType";

export class NotificationApi {
  public static async getMyNotifications(
    unreadOnly?: boolean,
    signal?: AbortSignal
  ): Promise<ResponseDTO<NotificationResponse[]>> {
    return HttpService.get<ResponseDTO<NotificationResponse[]>>(
      "/api/notifications",
      { params: unreadOnly ? { unread_only: true } : undefined, signal }
    );
  }

  public static async getUnreadCount(
    signal?: AbortSignal
  ): Promise<
    ResponseDTO<{ unread_count: number }>
  > {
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
