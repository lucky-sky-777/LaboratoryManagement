import { useState, type FormEvent } from "react";
import type { UserProfile } from "../../auth/types/AuthType";
import { Avatar, Button, Modal, TextField } from "../../../components/ui";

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

  const displayName = user?.display_name || user?.username || "Nghiên cứu viên";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tham gia tổ chức"
      subtitle="Nhập mã mời phòng thí nghiệm từ quản trị viên"
      icon="group_add"
      iconTone="info"
      maxWidthClass="max-w-md"
      footer={
        <>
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
        </>
      }
    >
      <form id="join-org-form" onSubmit={handleSubmit} className="space-y-4">
        {/* User profile snippet */}
        <div className="flex items-center gap-3 rounded-ui-control bg-canvas-subtle p-3">
          <Avatar src={user?.avatar_url} name={displayName} size="md" />
          <div className="min-w-0 flex-1">
            <div className="text-ui-caption text-ink-2">
              Tài khoản gửi yêu cầu
            </div>
            <div className="truncate text-ui-headline text-ink">
              {displayName}
            </div>
            <div className="truncate text-ui-subhead text-ink-2 overflow-wrap-anywhere">
              {user?.email || `@${user?.username || "user"}`}
            </div>
          </div>
        </div>

        <TextField
          label="Mã tham gia tổ chức"
          required
          spellCheck={false}
          supportingText="Tối đa 10 ký tự (chữ và số viết hoa)"
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            if (error) setError("");
          }}
          error={error}
          placeholder="VD: BIO401 hoặc NANO102…"
          maxLength={10}
          leadingIcon="pin"
        />

        <TextField
          multiline
          rows={3}
          label="Lời nhắn gia nhập (tùy chọn)"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Giới thiệu ngắn hoặc lý do xin tham gia tổ chức…"
          leadingIcon="chat"
        />
      </form>
    </Modal>
  );
}
