import { useState, type FormEvent } from "react";
import type { UserProfile } from "../../auth/types/AuthType";
import { Avatar, Button, Modal, TextField } from "../../../components/ui";

interface JoinOrgModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoin: (code: string, message?: string) => void;
  user: UserProfile | null;
}

export function JoinOrgModal({ isOpen, onClose, onJoin, user }: JoinOrgModalProps) {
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

  const displayName = user?.display_name || user?.username || "Nghiên cứu viên";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tham gia tổ chức"
      description="Nhập mã mời phòng thí nghiệm để gửi yêu cầu hoặc gia nhập trực tiếp"
      headerIcon="group_add"
      headerIconClassName="bg-info-soft text-info"
      size="sm"
      footer={
        <>
          <Button variant="text" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="filled" type="submit" form="join-org-form" icon="group_add">
            Gia nhập
          </Button>
        </>
      }
    >
      <form id="join-org-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-border bg-surface-subtle/60 p-3.5 flex items-center gap-3">
          <Avatar src={user?.avatar_url} name={displayName} size="md" />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] text-ink-muted">Tài khoản gửi yêu cầu</div>
            <div className="truncate text-sm font-semibold text-ink">{displayName}</div>
            <div className="truncate text-xs text-ink-muted">
              {user?.email || "Chưa thiết lập email"}
            </div>
          </div>
        </div>

        <TextField
          label="Mã tham gia tổ chức"
          required
          supportingText="Tối đa 10 ký tự (chữ in hoa và số)."
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            if (error) setError("");
          }}
          error={error}
          placeholder="VD: BIO401…"
          maxLength={10}
          leadingIcon="pin"
          inputClassName="font-mono uppercase tracking-wider font-semibold"
          spellCheck={false}
          autoFocus
        />

        <TextField
          multiline
          rows={3}
          label="Lời nhắn gia nhập (tùy chọn)"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Gửi lời giới thiệu hoặc lý do xin tham gia đến ban quản lý…"
          leadingIcon="chat"
        />
      </form>
    </Modal>
  );
}
