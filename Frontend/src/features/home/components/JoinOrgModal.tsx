import { useState, type FormEvent } from "react";
import type { UserProfile } from "../../auth/types/AuthType";
import { Button, Modal, TextField } from "../../../components/ui";

interface JoinOrgModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoin: (code: string, message?: string) => void;
  user: UserProfile | null;
}

export function JoinOrgModal({
  isOpen,
  onClose,
  onJoin,
  user,
}: JoinOrgModalProps) {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError("Vui lòng nhập mã tham gia tổ chức.");
      return;
    }
    setError("");
    onJoin(code.trim().toUpperCase(), message.trim());
    setCode("");
    setMessage("");
    onClose();
  };

  const displayName =
    user?.display_name || user?.username || "Nghiên cứu viên";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tham gia tổ chức"
      subtitle="Nhập mã mời phòng thí nghiệm"
      icon="group_add"
      iconTone="info"
      size="sm"
      footer={
        <div className="flex items-center justify-end gap-3">
          <Button variant="text" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="filled"
            type="submit"
            form="join-org-form"
            icon="group_add"
          >
            Gia nhập
          </Button>
        </div>
      }
    >
      <form id="join-org-form" onSubmit={handleSubmit} className="p-6 space-y-4">
        {/* User profile snippet */}
        <div className="rounded-xl border border-border bg-muted/50 p-3.5 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary shadow-2xs">
            {displayName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-subtle-foreground">
              Tài khoản gửi yêu cầu:
            </div>
            <div className="truncate text-sm font-semibold text-foreground">
              {displayName}
            </div>
            <div className="truncate text-xs text-subtle-foreground">
              {user?.email || "lab-user@edu.vn"}
            </div>
          </div>
        </div>

        <TextField
          label="Mã tham gia tổ chức (code)"
          required
          supportingText="Tối đa 10 ký tự"
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            if (error) setError("");
          }}
          error={error}
          placeholder="VD: BIO401 hoặc NANO102"
          maxLength={10}
          leadingIcon="pin"
          autoFocus
        />

        <TextField
          multiline
          rows={3}
          label="Lời nhắn gia nhập (tùy chọn)"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Gửi lời giới thiệu hoặc lý do xin tham gia đến ban quản lý..."
          leadingIcon="chat"
        />
      </form>
    </Modal>
  );
}
