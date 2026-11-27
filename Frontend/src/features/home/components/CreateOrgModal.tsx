import { useState, type FormEvent } from "react";
import type { OrganizationItemDTO, OrganizationPrivacy } from "../types/organization";
import { Button, IconButton, Icon, TextField, FilterChip, Divider } from "../../../components/ui";

interface CreateOrgModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (newOrg: Omit<OrganizationItemDTO, "id" | "code">) => void;
  currentUserId?: number;
}

export function CreateOrgModal({
  isOpen,
  onClose,
  onCreate,
  currentUserId = 1,
}: CreateOrgModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [privacy, setPrivacy] = useState<OrganizationPrivacy>("PUBLIC");
  const [themeColor, setThemeColor] = useState<OrganizationItemDTO["theme_color"]>("emerald");

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const nowIso = new Date().toISOString();

    onCreate({
      name: name.trim(),
      description: description.trim(),
      privacy,
      creator_user_id: currentUserId,
      created_at: nowIso,
      user_role: "OWNER",
      user_joined_at: nowIso,
      creator_display_name: "Bạn (Chủ sở hữu)",
      members_count: 1,
      pending_requests_count: 0,
      theme_color: themeColor,
      is_pinned: true,
    });

    setName("");
    setDescription("");
    setPrivacy("PUBLIC");
    onClose();
  };

  const themeOptions: { value: OrganizationItemDTO["theme_color"]; label: string; colorClass: string }[] = [
    { value: "emerald", label: "Xanh lục", colorClass: "bg-[#0f6d3d]" },
    { value: "blue", label: "Xanh lam", colorClass: "bg-[#006399]" },
    { value: "indigo", label: "Chàm", colorClass: "bg-[#3e5aa9]" },
    { value: "purple", label: "Tím đậm", colorClass: "bg-[#7c4d7e]" },
    { value: "amber", label: "Hổ phách", colorClass: "bg-[#875200]" },
    { value: "teal", label: "Xanh ngọc", colorClass: "bg-[#006a6a]" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-[#c1c9be]/50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c1c9be]/30 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#d2f6dc] text-[#0f6d3d]">
              <Icon name="add_business" size={22} className="text-[#0f6d3d]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#191c19]">Tạo tổ chức mới</h2>
              <p className="text-xs text-[#717971]">Thiết lập thông tin tổ chức phòng thí nghiệm</p>
            </div>
          </div>
          <IconButton icon="close" onClick={onClose} ariaLabel="Đóng" />
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <TextField
            label="Tên tổ chức"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="VD: Phòng Thí Nghiệm Hóa Sinh Phân Tử"
            leadingIcon="domain"
          />

          {/* Privacy Selector */}
          <div>
            <label className="block text-xs font-semibold text-[#191c19] mb-2">
              Phạm vi truy cập <span className="text-[#ba1a1a]">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                onClick={() => setPrivacy("PUBLIC")}
                className={`flex items-start gap-3 rounded-2xl border p-3.5 cursor-pointer transition select-none ${
                  privacy === "PUBLIC"
                    ? "border-[#0f6d3d] bg-[#d2f6dc]/30 text-[#00210d] ring-1 ring-[#0f6d3d]"
                    : "border-[#c1c9be]/60 hover:bg-[#ecefe9]/50 text-[#191c19]"
                }`}
              >
                <input
                  type="radio"
                  name="privacy"
                  checked={privacy === "PUBLIC"}
                  onChange={() => setPrivacy("PUBLIC")}
                  className="mt-0.5 h-4 w-4 accent-[#0f6d3d] cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Icon name="public" size={16} className="text-[#0f6d3d]" />
                    <span>Công khai (Public)</span>
                  </div>
                  <div className="text-[11px] text-[#717971] mt-0.5">
                    Bất kỳ ai có mã đều có thể tham gia ngay.
                  </div>
                </div>
              </label>

              <label
                onClick={() => setPrivacy("PRIVATE")}
                className={`flex items-start gap-3 rounded-2xl border p-3.5 cursor-pointer transition select-none ${
                  privacy === "PRIVATE"
                    ? "border-[#0f6d3d] bg-[#d2f6dc]/30 text-[#00210d] ring-1 ring-[#0f6d3d]"
                    : "border-[#c1c9be]/60 hover:bg-[#ecefe9]/50 text-[#191c19]"
                }`}
              >
                <input
                  type="radio"
                  name="privacy"
                  checked={privacy === "PRIVATE"}
                  onChange={() => setPrivacy("PRIVATE")}
                  className="mt-0.5 h-4 w-4 accent-[#0f6d3d] cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Icon name="lock" size={16} className="text-[#875200]" />
                    <span>Riêng tư (Private)</span>
                  </div>
                  <div className="text-[11px] text-[#717971] mt-0.5">
                    Cần gửi yêu cầu và quản lý phê duyệt.
                  </div>
                </div>
              </label>
            </div>
          </div>

          <TextField
            multiline
            rows={3}
            label="Mô tả tổ chức"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả mục tiêu, nhiệm vụ và phòng thí nghiệm..."
            leadingIcon="description"
          />

          {/* Theme Color Selector */}
          <div>
            <label className="block text-xs font-semibold text-[#191c19] mb-2">
              Bảng màu thương hiệu
            </label>
            <div className="flex flex-wrap gap-2">
              {themeOptions.map((opt) => (
                <FilterChip
                  key={opt.value}
                  label={opt.label}
                  leadingColorDot={opt.colorClass}
                  selected={themeColor === opt.value}
                  onClick={() => setThemeColor(opt.value)}
                />
              ))}
            </div>
          </div>

          {/* Footer buttons */}
          <Divider />
          <div className="flex items-center justify-end gap-3 pt-1">
            <Button variant="text" onClick={onClose}>
              Hủy
            </Button>
            <Button variant="filled" type="submit" icon="add">
              Tạo tổ chức
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
