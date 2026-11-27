import { useState, type FormEvent } from "react";
import type { UserProfile } from "../../auth/types/AuthType";
import { Button, IconButton, Icon, TextField, Divider } from "../../../components/ui";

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

  if (!isOpen) return null;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-[#c1c9be]/50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c1c9be]/30 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#c0e9f8] text-[#001f27]">
              <Icon name="group_add" size={22} className="text-[#001f27]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#191c19]">Tham gia tổ chức</h2>
              <p className="text-xs text-[#717971]">Nhập mã mời phòng thí nghiệm</p>
            </div>
          </div>
          <IconButton icon="close" onClick={onClose} ariaLabel="Đóng" />
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* User profile snippet */}
          <div className="rounded-2xl border border-[#c1c9be]/40 bg-[#f2f5ef] p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0f6d3d] text-xs font-bold text-white shadow-xs">
                {displayName.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-[#717971]">Tài khoản gửi yêu cầu:</div>
                <div className="truncate text-sm font-semibold text-[#191c19]">{displayName}</div>
                <div className="truncate text-xs text-[#717971]">{user?.email || "lab-user@edu.vn"}</div>
              </div>
            </div>
          </div>

          <TextField
            label="Mã tham gia tổ chức (code)"
            required
            supportingText="Tối đa 10 ký tự [varchar(10)]"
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

          <Divider />
          <div className="flex items-center justify-end gap-3 pt-1">
            <Button variant="text" onClick={onClose}>
              Hủy
            </Button>
            <Button variant="filled" type="submit" icon="group_add">
              Gia nhập
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
