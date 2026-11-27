import { useId, useState } from "react";
import { Button, Icon } from "../../../components/ui";

interface SettingsViewProps {
  onBack: () => void;
  onShowToast?: (message: string) => void;
}

export function SettingsView({ onBack, onShowToast }: SettingsViewProps) {
  const autoApproveId = useId();
  const notifyRequestsId = useId();

  const [autoApprovePublic, setAutoApprovePublic] = useState(true);
  const [notifyNewRequests, setNotifyNewRequests] = useState(true);

  const handleToggle = (
    setter: React.Dispatch<React.SetStateAction<boolean>>,
    nextVal: boolean,
    label: string
  ) => {
    setter(nextVal);
    onShowToast?.(`Đã ${nextVal ? "bật" : "tắt"} "${label}".`);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Icon name="sliders" size={22} />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-ink">
              Cài đặt hệ thống LabClass
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
              Tùy chỉnh hành vi phê duyệt, phạm vi truy cập và hiển thị thông báo.
            </p>
          </div>
        </div>

        <Button variant="outlined" size="sm" icon="arrow_back" onClick={onBack}>
          Về danh sách tổ chức
        </Button>
      </div>

      {/* Settings Group */}
      <section className="rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)] divide-y divide-border">
        <label
          htmlFor={autoApproveId}
          className="flex items-start sm:items-center justify-between gap-4 p-5 sm:p-6 cursor-pointer hover:bg-surface-subtle/50 transition-colors"
        >
          <div className="min-w-0 space-y-1">
            <div className="text-sm font-semibold text-ink">
              Tự động duyệt yêu cầu phòng PUBLIC
            </div>
            <p className="text-xs text-ink-muted leading-relaxed max-w-xl">
              Cho phép người dùng có mã tổ chức công khai tham gia trực tiếp mà không cần tạo yêu cầu chờ duyệt.
            </p>
          </div>
          <input
            id={autoApproveId}
            type="checkbox"
            checked={autoApprovePublic}
            onChange={(e) =>
              handleToggle(
                setAutoApprovePublic,
                e.target.checked,
                "Tự động duyệt yêu cầu phòng PUBLIC"
              )
            }
            className="h-5 w-5 shrink-0 rounded-md accent-primary cursor-pointer mt-0.5 sm:mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          />
        </label>

        <label
          htmlFor={notifyRequestsId}
          className="flex items-start sm:items-center justify-between gap-4 p-5 sm:p-6 cursor-pointer hover:bg-surface-subtle/50 transition-colors"
        >
          <div className="min-w-0 space-y-1">
            <div className="text-sm font-semibold text-ink">
              Hiển thị thông báo khi có yêu cầu mới
            </div>
            <p className="text-xs text-ink-muted leading-relaxed max-w-xl">
              Hiển thị huy hiệu số lượng yêu cầu đang chờ duyệt trên thẻ tổ chức và thanh điều hướng.
            </p>
          </div>
          <input
            id={notifyRequestsId}
            type="checkbox"
            checked={notifyNewRequests}
            onChange={(e) =>
              handleToggle(
                setNotifyNewRequests,
                e.target.checked,
                "Hiển thị thông báo khi có yêu cầu mới"
              )
            }
            className="h-5 w-5 shrink-0 rounded-md accent-primary cursor-pointer mt-0.5 sm:mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          />
        </label>
      </section>
    </div>
  );
}
