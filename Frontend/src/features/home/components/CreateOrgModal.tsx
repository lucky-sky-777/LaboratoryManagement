import { useState, type FormEvent } from "react";
import type { OrganizationItemDTO, OrganizationPrivacy } from "../types/organization";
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
  value: NonNullable<OrganizationItemDTO["theme_color"]>;
  label: string;
  colorClass: string;
}[] = [
  { value: "emerald", label: "Xanh lục", colorClass: "bg-[#0f6d3d]" },
  { value: "blue", label: "Xanh đại dương", colorClass: "bg-[#0369a1]" },
  { value: "teal", label: "Xanh ngọc", colorClass: "bg-[#0f766e]" },
  { value: "indigo", label: "Xám đá", colorClass: "bg-[#334155]" },
  { value: "amber", label: "Hổ phách", colorClass: "bg-[#9a5b00]" },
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
    useState<NonNullable<OrganizationItemDTO["theme_color"]>>("emerald");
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
      description="Thiết lập thông tin tổ chức và không gian phòng thí nghiệm"
      headerIcon="add_business"
      headerIconClassName="bg-primary-soft text-primary"
      size="md"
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
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) setNameError("");
          }}
          error={nameError}
          placeholder="VD: Phòng Thí Nghiệm Hóa Sinh Phân Tử…"
          leadingIcon="domain"
          autoFocus
        />

        {/* Privacy Selector */}
        <div>
          <span className="block text-xs font-semibold text-ink mb-2">
            Phạm vi truy cập <span className="text-danger">*</span>
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors select-none ${
                privacy === "PUBLIC"
                  ? "border-primary bg-primary-soft/50 text-primary-ink ring-1 ring-primary"
                  : "border-border-strong bg-surface hover:bg-surface-subtle text-ink"
              }`}
            >
              <input
                type="radio"
                name="create-privacy"
                checked={privacy === "PUBLIC"}
                onChange={() => setPrivacy("PUBLIC")}
                className="mt-0.5 h-4 w-4 accent-primary cursor-pointer"
              />
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Icon name="public" size={15} className="text-primary" />
                  <span>Công khai (Public)</span>
                </div>
                <div className="text-[11px] text-ink-muted mt-0.5">
                  Ai có mã đều có thể tham gia ngay.
                </div>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors select-none ${
                privacy === "PRIVATE"
                  ? "border-primary bg-primary-soft/50 text-primary-ink ring-1 ring-primary"
                  : "border-border-strong bg-surface hover:bg-surface-subtle text-ink"
              }`}
            >
              <input
                type="radio"
                name="create-privacy"
                checked={privacy === "PRIVATE"}
                onChange={() => setPrivacy("PRIVATE")}
                className="mt-0.5 h-4 w-4 accent-primary cursor-pointer"
              />
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Icon name="lock" size={15} className="text-warning" />
                  <span>Riêng tư (Private)</span>
                </div>
                <div className="text-[11px] text-ink-muted mt-0.5">
                  Cần gửi yêu cầu và quản lý duyệt.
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
          placeholder="Mô tả mục tiêu, lĩnh vực nghiên cứu và phòng thí nghiệm…"
          leadingIcon="description"
        />

        {/* Theme Color Selector */}
        <div>
          <span className="block text-xs font-semibold text-ink mb-2">
            Màu nhận diện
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
