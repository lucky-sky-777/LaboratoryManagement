import { useCallback, useEffect, useMemo, useState } from "react";
import { isAbortError } from "@/lib/queryCache";
import { formatDateVN } from "../../../utils/dateFormat";
import { LaboratoryManagerApi } from "../api/LaboratoryManagerApi";
import { OrganizationUserApi } from "../api/OrganizationUserApi";
import {
  createEmptyPage,
  type LaboratoryManagerResponse,
  type LaboratoryResponse,
  type OrganizationUserResponse,
  type Page,
} from "../types/OrganizationType";
import {
  Avatar,
  Button,
  ConfirmDialog,
  EmptyState,
  Icon,
  IconButton,
  Modal,
  Pagination,
  Select,
  Spinner,
} from "../../../components/ui";

interface LabManagersModalProps {
  isOpen: boolean;
  organizationId: number;
  laboratory: LaboratoryResponse | null;
  members: OrganizationUserResponse[];
  canAssign?: boolean;
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
  onShowToast: (message: string, type?: "success" | "error" | "info") => void;
}

export function LabManagersModal({
  isOpen,
  organizationId,
  laboratory,
  members,
  canAssign = false,
  onClose,
  onUpdated,
  onShowToast,
}: LabManagersModalProps) {
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [assignLoading, setAssignLoading] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<number | null>(null);
  const [managerToRemove, setManagerToRemove] =
    useState<LaboratoryManagerResponse | null>(null);
  const labId = laboratory?.id;
  const pageKey = `${isOpen}|${labId ?? ""}`;
  const [pageState, setPageState] = useState({ key: pageKey, page: 0 });
  const page = pageState.key === pageKey ? pageState.page : 0;
  const setPage = useCallback(
    (nextPage: number) => setPageState({ key: pageKey, page: nextPage }),
    [pageKey]
  );
  const [managersPage, setManagersPage] = useState<Page<LaboratoryManagerResponse>>(
    () => createEmptyPage(10)
  );
  const [loadingManagers, setLoadingManagers] = useState(false);
  const [candidateMembers, setCandidateMembers] = useState<OrganizationUserResponse[]>(members);

  const fetchAssignedManagers = useCallback(
    async (pageIndex: number, signal?: AbortSignal) => {
      if (!labId) return;
      setLoadingManagers(true);
      try {
        const res = await LaboratoryManagerApi.getByLab(
          organizationId,
          labId,
          { page: pageIndex, size: 10 },
          signal
        );
        if (!signal?.aborted && res.success && res.data) {
          setManagersPage(res.data);
          if (res.data.content.length === 0 && pageIndex > 0 && res.data.totalPages > 0) {
            setPage(res.data.totalPages - 1);
          }
        }
      } catch (err: unknown) {
        if (!isAbortError(err) && !signal?.aborted) {
          setManagersPage(createEmptyPage(10));
        }
      } finally {
        if (!signal?.aborted) setLoadingManagers(false);
      }
    },
    [organizationId, labId, setPage]
  );

  useEffect(() => {
    if (!isOpen || !labId) return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      void fetchAssignedManagers(page, controller.signal);
    });
    if (canAssign) {
      OrganizationUserApi.getMembers(
        organizationId,
        { role: "LABORATORY_MANAGER", page: 0, size: 100 },
        controller.signal
      )
        .then((res) => {
          if (!controller.signal.aborted && res.success && res.data) {
            setCandidateMembers(res.data.content);
          }
        })
        .catch(() => undefined);
    }
    return () => controller.abort();
  }, [isOpen, organizationId, labId, page, canAssign, fetchAssignedManagers]);

  const assignedManagers: LaboratoryManagerResponse[] = managersPage.content;

  const eligibleLabManagers = useMemo(() => {
    const assignedIds = new Set(
      (laboratory?.managers ?? assignedManagers).map((m) => m.user_id)
    );
    return candidateMembers.filter(
      (m) => m.role === "LABORATORY_MANAGER" && !assignedIds.has(m.user_id)
    );
  }, [candidateMembers, laboratory, assignedManagers]);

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
        setPage(0);
        await Promise.all([
          fetchAssignedManagers(0),
          Promise.resolve(onUpdated()),
        ]);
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
        setManagerToRemove(null);
        await Promise.all([
          fetchAssignedManagers(page),
          Promise.resolve(onUpdated()),
        ]);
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
    <>
    <Modal
      isOpen={isOpen}
      onClose={managerToRemove ? () => {} : onClose}
      title={
        canAssign ? "Phân công Quản lý phòng lab" : "Danh sách người quản lý phòng"
      }
      subtitle={`Phòng thí nghiệm: ${laboratory.name}`}
      icon={canAssign ? "shield_person" : "group"}
      iconTone="info"
      maxWidthClass="max-w-lg"
      footer={
        <Button variant="outlined" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      <div className="space-y-4">
        {canAssign && (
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
        )}

        <div
          className={
            canAssign ? "space-y-2 border-t border-hairline pt-3" : "space-y-2"
          }
        >
          <div className="text-ui-subhead text-ink-2">
            Danh sách đang phụ trách ({managersPage.totalElements})
          </div>
          <Pagination
            compact
            page={managersPage.number}
            totalPages={managersPage.totalPages}
            totalElements={managersPage.totalElements}
            pageSize={managersPage.size}
            disabled={loadingManagers}
            onPageChange={setPage}
          />
          {loadingManagers ? (
            <div className="flex items-center justify-center gap-2 py-6 text-ui-callout text-ink-2">
              <Spinner size="sm" className="text-accent-strong" />
              <span>Đang tải danh sách phụ trách…</span>
            </div>
          ) : assignedManagers.length > 0 ? (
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
                        <div className="truncate text-ui-headline text-ink">
                          {displayName}
                        </div>
                        <div className="truncate text-ui-caption tabular-nums text-ink-2">
                          @{m.username}
                          {m.assigned_at
                            ? ` · Phân công ${formatDateVN(m.assigned_at)}`
                            : ""}
                        </div>
                      </div>
                    </div>

                    {canAssign && (
                      <IconButton
                        icon="delete"
                        size="sm"
                        disabled={removingUserId !== null}
                        onClick={() => setManagerToRemove(m)}
                        ariaLabel="Gỡ phân công"
                        title="Gỡ phân công"
                        className="shrink-0 text-danger-text hover:bg-danger/[0.12]"
                      />
                    )}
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

    <ConfirmDialog
      isOpen={Boolean(managerToRemove)}
      onClose={() => setManagerToRemove(null)}
      onConfirm={() => {
        if (managerToRemove) void handleRemove(managerToRemove);
      }}
      title="Xác nhận gỡ phân công"
      description={`Bạn có chắc chắn muốn gỡ quyền phụ trách phòng "${
        laboratory.name
      }" của ${
        managerToRemove?.display_name || managerToRemove?.username || ""
      }?\nNgười này sẽ không còn quyền quản lý phòng thí nghiệm này.`}
      confirmLabel="Gỡ phân công"
      tone="danger"
      loading={
        managerToRemove !== null && removingUserId === managerToRemove.user_id
      }
    />
    </>
  );
}
