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

const THEME_OPTIONS: {
  value: OrganizationItemDTO["theme_color"];
  label: string;
  colorClass: string;
}[] = [
  { value: "emerald", label: "Xanh lục", colorClass: "bg-[#0F6D3D]" },
  { value: "blue", label: "Xanh lam", colorClass: "bg-[#0B5384]" },
  { value: "indigo", label: "Chàm", colorClass: "bg-[#2C4B8B]" },
  { value: "purple", label: "Đỏ mận", colorClass: "bg-[#8C3B4A]" },
  { value: "amber", label: "Hổ phách", colorClass: "bg-[#8A5300]" },
  { value: "teal", label: "Xanh ngọc", colorClass: "bg-[#0B6666]" },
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
    useState<OrganizationItemDTO["theme_color"]>("emerald");
  const [nameError, setNameError] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError("Vui lòng nhập tên tổ chức.");
      return;
    }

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
    setNameError("");
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tạo tổ chức mới"
      subtitle="Thiết lập thông tin tổ chức phòng thí nghiệm"
      icon="add_business"
      iconTone="brand"
      footer={
        <>
          <Button variant="text" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="filled" type="submit" form="create-org-form" icon="add">
            Tạo tổ chức
          </Button>
        </>
      }
    >
      <form id="create-org-form" onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Tên tổ chức"
          required
          value={name}
          error={nameError}
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) setNameError("");
          }}
          placeholder="VD: Phòng Thí Nghiệm Hóa Sinh Phân Tử…"
          leadingIcon="domain"
        />

        {/* Privacy Selector */}
        <div>
          <span className="block text-xs font-semibold text-[var(--color-ink)] mb-2">
            Phạm vi truy cập{" "}
            <span className="text-[var(--color-danger-ink)]">*</span>
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label
              className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors duration-150 select-none ${
                privacy === "PUBLIC"
                  ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)]/55 text-[var(--color-brand-ink)]"
                  : "border-[var(--color-border)] hover:bg-[var(--color-surface-subtle)] text-[var(--color-ink)]"
              }`}
            >
              <input
                type="radio"
                name="privacy"
                checked={privacy === "PUBLIC"}
                onChange={() => setPrivacy("PUBLIC")}
                className="mt-0.5 h-4 w-4 accent-[var(--color-brand)] cursor-pointer"
              />
              <div>
                <div className="text-xs font-semibold flex items-center gap-1.5">
                  <Icon
                    name="public"
                    size={15}
                    className="text-[var(--color-brand)]"
                  />
                  <span>Công khai (Public)</span>
                </div>
                <div className="text-[11px] text-[var(--color-ink-muted)] mt-0.5 leading-snug">
                  Bất kỳ ai có mã đều có thể tham gia ngay.
                </div>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors duration-150 select-none ${
                privacy === "PRIVATE"
                  ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)]/55 text-[var(--color-brand-ink)]"
                  : "border-[var(--color-border)] hover:bg-[var(--color-surface-subtle)] text-[var(--color-ink)]"
              }`}
            >
              <input
                type="radio"
                name="privacy"
                checked={privacy === "PRIVATE"}
                onChange={() => setPrivacy("PRIVATE")}
                className="mt-0.5 h-4 w-4 accent-[var(--color-brand)] cursor-pointer"
              />
              <div>
                <div className="text-xs font-semibold flex items-center gap-1.5">
                  <Icon
                    name="lock"
                    size={15}
                    className="text-[var(--color-warning-ink)]"
                  />
                  <span>Riêng tư (Private)</span>
                </div>
                <div className="text-[11px] text-[var(--color-ink-muted)] mt-0.5 leading-snug">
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
          placeholder="Mô tả mục tiêu, nhiệm vụ và phòng thí nghiệm…"
          leadingIcon="description"
        />

        {/* Theme Color Selector */}
        <div>
          <span className="block text-xs font-semibold text-[var(--color-ink)] mb-2">
            Màu nhận diện thẻ
          </span>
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
