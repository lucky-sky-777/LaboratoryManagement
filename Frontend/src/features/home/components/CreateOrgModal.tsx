import { useState, type FormEvent } from "react";
import { cn } from "@/lib/cn";
import type {
  OrganizationItemDTO,
  OrganizationPrivacy,
} from "../types/organization";
import {
  Button,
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

export function CreateOrgModal({
  isOpen,
  onClose,
  onCreate,
  currentUserId = 1,
}: CreateOrgModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [privacy, setPrivacy] = useState<OrganizationPrivacy>("PRIVATE");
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
      theme_color: "indigo",
      is_pinned: true,
    });

    setName("");
    setDescription("");
    setPrivacy("PRIVATE");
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
      footer={
        <>
          <Button variant="text" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="filled"
            type="submit"
            form="create-org-form"
            icon="add"
          >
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
          <span className="mb-2 block text-ui-subhead text-ink">
            Phạm vi truy cập{" "}
            <span className="text-danger-text" aria-hidden="true">
              *
            </span>
          </span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label
              className={cn(
                "flex cursor-pointer select-none items-start gap-3 rounded-ui-control p-3 transition-colors duration-fast",
                privacy === "PUBLIC"
                  ? "bg-accent/[0.08] ring-1 ring-inset ring-accent-strong"
                  : "bg-canvas-subtle hover:bg-ink/[0.05]"
              )}
            >
              <input
                type="radio"
                name="privacy"
                checked={privacy === "PUBLIC"}
                onChange={() => setPrivacy("PUBLIC")}
                className="mt-0.5 size-4 cursor-pointer accent-accent-fill"
              />
              <div>
                <div className="flex items-center gap-1.5 text-ui-headline text-ink">
                  <Icon name="public" size={15} className="text-ink-2" />
                  <span>Công khai</span>
                </div>
                <div className="mt-0.5 text-ui-subhead leading-snug text-ink-2">
                  Bất kỳ ai có mã đều có thể tham gia ngay.
                </div>
              </div>
            </label>

            <label
              className={cn(
                "flex cursor-pointer select-none items-start gap-3 rounded-ui-control p-3 transition-colors duration-fast",
                privacy === "PRIVATE"
                  ? "bg-accent/[0.08] ring-1 ring-inset ring-accent-strong"
                  : "bg-canvas-subtle hover:bg-ink/[0.05]"
              )}
            >
              <input
                type="radio"
                name="privacy"
                checked={privacy === "PRIVATE"}
                onChange={() => setPrivacy("PRIVATE")}
                className="mt-0.5 size-4 cursor-pointer accent-accent-fill"
              />
              <div>
                <div className="flex items-center gap-1.5 text-ui-headline text-ink">
                  <Icon name="lock" size={15} className="text-ink-2" />
                  <span>Riêng tư</span>
                </div>
                <div className="mt-0.5 text-ui-subhead leading-snug text-ink-2">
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
      </form>
    </Modal>
  );
}
