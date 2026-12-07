import { useMemo, useState } from "react";
import { LaboratoryManagerApi } from "../api/LaboratoryManagerApi";
import type {
  LaboratoryManagerResponse,
  LaboratoryResponse,
  OrganizationUserResponse,
} from "../types/OrganizationType";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Icon,
  IconButton,
  Modal,
  Select,
} from "../../../components/ui";

interface LabManagersModalProps {
  isOpen: boolean;
  organizationId: number;
  laboratory: LaboratoryResponse | null;
  members: OrganizationUserResponse[];
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

export function LabManagersModal({
  isOpen,
  organizationId,
  laboratory,
  members,
  onClose,
  onUpdated,
  onShowToast,
}: LabManagersModalProps) {
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [assignLoading, setAssignLoading] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<number | null>(null);

  const assignedManagers: LaboratoryManagerResponse[] = useMemo(
    () => laboratory?.managers ?? [],
    [laboratory]
  );

  const eligibleLabManagers = useMemo(() => {
    const assignedIds = new Set(assignedManagers.map((m) => m.user_id));
    return members.filter(
      (m) => m.role === "LABORATORY_MANAGER" && !assignedIds.has(m.user_id)
    );
  }, [members, assignedManagers]);

  if (!laboratory) return null;

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;

    setAssignLoading(true);
    try {
      const res = await LaboratoryManagerApi.assign(
        organizationId,
        laboratory.id,
        { user_id: Number(selectedUserId) }
      );
      if (res.success) {
        onShowToast(
          `Đã phân công người phụ trách cho "${laboratory.name}" thành công!`
        );
        setSelectedUserId("");
        await onUpdated();
      } else {
        onShowToast(res.message || "Phân công thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Phân công thất bại.";
      onShowToast(msg, "error");
    } finally {
      setAssignLoading(false);
    }
  };

  const handleRemove = async (manager: LaboratoryManagerResponse) => {
    setRemovingUserId(manager.user_id);
    try {
      const res = await LaboratoryManagerApi.remove(
        organizationId,
        laboratory.id,
        manager.user_id
      );
      if (res.success) {
        onShowToast(
          `Đã gỡ quyền phụ trách phòng "${laboratory.name}" của ${
            manager.display_name || manager.username
          }.`,
          "info"
        );
        await onUpdated();
      } else {
        onShowToast(res.message || "Gỡ phân công thất bại.", "error");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gỡ phân công thất bại.";
      onShowToast(msg, "error");
    } finally {
      setRemovingUserId(null);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Phân công Quản lý phòng lab"
      subtitle={`Phòng thí nghiệm: ${laboratory.name}`}
      icon="shield_person"
      iconTone="info"
      maxWidthClass="max-w-lg"
      footer={
        <Button variant="outlined" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      <div className="space-y-4">
        <form onSubmit={handleAssign} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
            <div className="flex-1">
              <Select
                label="Chọn thành viên (vai trò Quản lý phòng lab)"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                options={[
                  {
                    value: "",
                    label:
                      eligibleLabManagers.length > 0
                        ? "-- Chọn quản lý phòng lab --"
                        : "Không còn thành viên vai trò Quản lý phòng lab",
                  },
                  ...eligibleLabManagers.map((m) => ({
                    value: String(m.user_id),
                    label: `${m.display_name || m.username} (@${m.username})`,
                  })),
                ]}
              />
            </div>
            <Button
              type="submit"
              variant="filled"
              icon="add"
              loading={assignLoading}
              disabled={assignLoading || !selectedUserId}
            >
              Phân công
            </Button>
          </div>
          {eligibleLabManagers.length === 0 && (
            <p className="flex items-center gap-1.5 text-ui-caption text-ink-2">
              <Icon name="info" size={13} className="shrink-0" />
              <span>
                Chỉ những thành viên được cấp vai trò &ldquo;Quản lý phòng lab&rdquo; trong tab Thành viên mới có thể phân công vào phòng.
              </span>
            </p>
          )}
        </form>

        <div className="space-y-2 border-t border-hairline pt-3">
          <div className="text-ui-subhead text-ink-2">
            Danh sách đang phụ trách ({assignedManagers.length})
          </div>
          {assignedManagers.length > 0 ? (
            <div className="space-y-2">
              {assignedManagers.map((m) => {
                const displayName = m.display_name || m.username;
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-ui-control bg-canvas-subtle p-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar
                        src={m.avatar_url}
                        name={displayName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-ui-headline text-ink">
                            {displayName}
                          </span>
                          <Badge tone="info">Lab Manager</Badge>
                        </div>
                        <div className="truncate text-ui-caption tabular-nums text-ink-2">
                          @{m.username}
                          {m.assigned_at
                            ? ` · Phân công ${new Date(
                                m.assigned_at
                              ).toLocaleDateString("vi-VN")}`
                            : ""}
                        </div>
                      </div>
                    </div>

                    <IconButton
                      icon="delete"
                      size="sm"
                      disabled={removingUserId === m.user_id}
                      onClick={() => handleRemove(m)}
                      ariaLabel="Gỡ phân công"
                      title="Gỡ phân công"
                      className="shrink-0 text-danger-text hover:bg-danger/[0.12]"
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon="group_off"
              title="Chưa phân công người phụ trách riêng"
              description="Chủ sở hữu và Quản lý tổ chức vẫn có toàn quyền quản lý phòng này."
              className="py-6"
            />
          )}
        </div>
      </div>
    </Modal>
  );
}
