import { useState, type FormEvent } from "react";
import type {
  OrganizationItemDTO,
  OrganizationPrivacy,
} from "../types/organization";
import {
  Button,
  FilterChip,
  Icon,
  Modal,
  TextField,
} from "../../../components/ui";

interface CreateOrgModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (newOrg: Omit<OrganizationItemDTO, "id" | "code">) => void;
  currentUserId?: number;
}

const THEME_OPTIONS: Array<{
  value: OrganizationItemDTO["theme_color"];
  label: string;
  colorClass: string;
}> = [
  { value: "blue", label: "Xanh dương", colorClass: "bg-blue-600" },
  { value: "emerald", label: "Xanh lục", colorClass: "bg-emerald-600" },
  { value: "indigo", label: "Chàm", colorClass: "bg-indigo-600" },
  { value: "purple", label: "Tím đậm", colorClass: "bg-violet-600" },
  { value: "amber", label: "Hổ phách", colorClass: "bg-amber-600" },
  { value: "teal", label: "Xanh ngọc", colorClass: "bg-teal-600" },
];

export function CreateOrgModal({
  isOpen,
  onClose,
  onCreate,
  currentUserId = 1,
}: CreateOrgModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [privacy, setPrivacy] = useState<OrganizationPrivacy>("PUBLIC");
  const [themeColor, setThemeColor] =
    useState<OrganizationItemDTO["theme_color"]>("blue");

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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tạo tổ chức mới"
      subtitle="Thiết lập thông tin tổ chức phòng thí nghiệm"
      icon="add_business"
      iconTone="primary"
      size="md"
      footer={
        <div className="flex items-center justify-end gap-3">
          <Button variant="text" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="filled" type="submit" form="create-org-form" icon="add">
            Tạo tổ chức
          </Button>
        </div>
      }
    >
      <form
        id="create-org-form"
        onSubmit={handleSubmit}
        className="p-6 space-y-4"
      >
        <TextField
          label="Tên tổ chức"
          required
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="VD: Phòng Thí Nghiệm Hóa Sinh Phân Tử"
          leadingIcon="domain"
        />

        {/* Privacy Selector */}
        <div>
          <label className="block text-xs font-semibold text-foreground mb-2">
            Phạm vi truy cập <span className="text-destructive">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition select-none focus-within:ring-2 focus-within:ring-ring ${
                privacy === "PUBLIC"
                  ? "border-primary bg-primary-soft/60 text-on-primary-soft ring-1 ring-primary"
                  : "border-border-strong hover:bg-muted/50 text-foreground"
              }`}
            >
              <input
                type="radio"
                name="privacy"
                checked={privacy === "PUBLIC"}
                onChange={() => setPrivacy("PUBLIC")}
                className="mt-0.5 h-4 w-4 accent-primary cursor-pointer"
              />
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Icon name="public" size={15} className="text-primary" />
                  <span>Công khai (Public)</span>
                </div>
                <div className="text-[11px] text-subtle-foreground mt-0.5">
                  Bất kỳ ai có mã đều có thể tham gia ngay.
                </div>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition select-none focus-within:ring-2 focus-within:ring-ring ${
                privacy === "PRIVATE"
                  ? "border-primary bg-primary-soft/60 text-on-primary-soft ring-1 ring-primary"
                  : "border-border-strong hover:bg-muted/50 text-foreground"
              }`}
            >
              <input
                type="radio"
                name="privacy"
                checked={privacy === "PRIVATE"}
                onChange={() => setPrivacy("PRIVATE")}
                className="mt-0.5 h-4 w-4 accent-primary cursor-pointer"
              />
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Icon name="lock" size={15} className="text-warning" />
                  <span>Riêng tư (Private)</span>
                </div>
                <div className="text-[11px] text-subtle-foreground mt-0.5">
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
          <label className="block text-xs font-semibold text-foreground mb-2">
            Bảng màu thương hiệu
          </label>
          <div className="flex flex-wrap gap-2">
            {THEME_OPTIONS.map((opt) => (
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
      </form>
    </Modal>
  );
}
