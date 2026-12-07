import { Badge, Icons, Meter, UICard } from "@/components/lg";

/**
 * Hero phone mockup rendered inside PhoneFrame (lg-phone--float, statusBar, glare).
 * Screen size is 264 x 572 px; top padding clears the 9:41 status bar.
 */
export function HeroPhoneScreen() {
  return (
    <div data-density="product" className="flex h-full flex-col gap-3 bg-canvas-subtle px-3 pb-4 pt-11 text-ink">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-ui-caption text-ink-2">Khoa Công nghệ</p>
          <p className="truncate text-ui-title-3 text-ink">Phòng Lab Vật Liệu</p>
        </div>
        <Badge tone="success">Hoạt động</Badge>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <UICard className="flex flex-col gap-1 p-3">
          <span className="text-ui-caption text-ink-2">Sẵn sàng</span>
          <span className="text-ui-metric tabular-nums text-ink">38</span>
        </UICard>
        <UICard className="flex flex-col gap-1 p-3">
          <span className="text-ui-caption text-ink-2">Chờ duyệt</span>
          <span className="text-ui-metric tabular-nums text-accent-strong">4</span>
        </UICard>
      </div>

      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Mượn thiết bị</span>
          <Badge tone="info" dot={false}>Đã duyệt</Badge>
        </div>
        <p className="text-ui-callout text-ink-2">Kính hiển vi quang học · LAB-02</p>
        <div className="flex items-center justify-between border-t border-hairline pt-2 text-ui-caption tabular-nums text-ink-2">
          <span>08:30 – 11:30</span>
          <span>Hôm nay</span>
        </div>
      </UICard>

      <UICard className="flex items-center gap-2.5 p-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-ui-control bg-surface-2 text-ink">
          <Icons.QrCode size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-ui-headline tabular-nums text-ink">EQ-OPT-014</p>
          <p className="text-ui-caption text-ink-2">Sẵn sàng bàn giao</p>
        </div>
        <Icons.ChevronRight size={16} className="shrink-0 text-ink-3" />
      </UICard>

      <UICard className="mt-auto flex items-center justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="text-ui-subhead text-ink">Điều chuyển liên phòng</p>
          <p className="text-ui-caption text-ink-2">LAB-01 sang LAB-03</p>
        </div>
        <Badge tone="warning" dot={false}>Chờ nhận</Badge>
      </UICard>
    </div>
  );
}

/* --------------------------------------------------------------------------
   CardRail visuals: laid out at 296 px width inside RailVisual
   -------------------------------------------------------------------------- */

export function OrgRailVisual() {
  return (
    <div data-density="product" className="flex flex-col gap-2 p-4 pt-0 text-ink">
      <UICard className="flex flex-col gap-2.5 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Viện Nghiên cứu Vật liệu</span>
          <Badge tone="info" dot={false}>Public</Badge>
        </div>
        <p className="text-ui-caption text-ink-2">12 phòng thí nghiệm · 84 thành viên</p>
      </UICard>
      <UICard className="flex flex-col gap-2.5 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Phòng Kiểm định Nội bộ</span>
          <Badge tone="neutral" dot={false}>Private</Badge>
        </div>
        <p className="text-ui-caption text-ink-2">Chỉ gia nhập qua mã mời</p>
      </UICard>
    </div>
  );
}

export function LabRailVisual() {
  return (
    <div data-density="product" className="flex flex-col gap-2 p-4 pt-0 text-ink">
      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Phòng Hóa phân tích</span>
          <Badge tone="success">Mở cửa</Badge>
        </div>
        <p className="text-ui-caption text-ink-2">24 thiết bị · 2 quản lý lab</p>
      </UICard>
      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Phòng Quang phổ</span>
          <Badge tone="warning">Bảo trì</Badge>
        </div>
        <p className="text-ui-caption text-ink-2">Tạm khóa đặt lịch mới</p>
      </UICard>
    </div>
  );
}

export function EquipmentRailVisual() {
  return (
    <div data-density="product" className="flex flex-col gap-2 p-4 pt-0 text-ink">
      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Máy ly tâm lạnh</span>
          <Badge tone="info" dot={false}>Đơn lẻ</Badge>
        </div>
        <p className="text-ui-caption tabular-nums text-ink-2">Mã định danh: EQ-BIO-009</p>
      </UICard>
      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Micropipette 1000 µL</span>
          <span className="text-ui-subhead tabular-nums text-ink">18 / 24</span>
        </div>
        <Meter value={75} label="Tỷ lệ thiết bị khả dụng 18 trên 24" />
      </UICard>
    </div>
  );
}

export function QrRailVisual() {
  return (
    <div data-density="product" className="flex flex-col gap-2 p-4 pt-0 text-ink">
      <UICard className="flex items-center gap-3 p-3">
        <div className="grid size-12 shrink-0 place-items-center rounded-ui-control bg-surface-2 text-ink">
          <Icons.QrCode size={24} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-ui-headline tabular-nums text-ink">EQ-CHM-102</p>
          <p className="text-ui-caption text-ink-2">Máy đo pH để bàn · LAB-01</p>
        </div>
      </UICard>
      <UICard className="flex items-center justify-between gap-2 p-3">
        <span className="text-ui-callout text-ink-2">Tình trạng hiện tại</span>
        <Badge tone="success">Sẵn sàng</Badge>
      </UICard>
    </div>
  );
}

export function BookingRailVisual() {
  return (
    <div data-density="product" className="flex flex-col gap-2 p-4 pt-0 text-ink">
      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Đặt phòng Sinh học 02</span>
          <Badge tone="success" dot={false}>Không trùng</Badge>
        </div>
        <p className="text-ui-caption tabular-nums text-ink-2">14:00 – 16:30 · 12 Th12</p>
      </UICard>
      <UICard className="flex items-center justify-between gap-2 p-3">
        <span className="text-ui-callout text-ink-2">Trạng thái phiếu</span>
        <Badge tone="warning">Chờ duyệt</Badge>
      </UICard>
    </div>
  );
}

export function TransferRailVisual() {
  return (
    <div data-density="product" className="flex flex-col gap-2 p-4 pt-0 text-ink">
      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Tủ an toàn sinh học</span>
          <Badge tone="info" dot={false}>Đã xác nhận</Badge>
        </div>
        <div className="flex items-center gap-2 text-ui-caption text-ink-2">
          <span>LAB-01</span>
          <Icons.ArrowRight size={14} />
          <span>LAB-04</span>
        </div>
      </UICard>
      <UICard className="flex items-center justify-between gap-2 p-3">
        <span className="text-ui-callout text-ink-2">Bàn giao thực tế</span>
        <Badge tone="success" dot={false}>Hoàn tất</Badge>
      </UICard>
    </div>
  );
}

export function AuditRailVisual() {
  return (
    <div data-density="product" className="flex flex-col gap-2 p-4 pt-0 text-ink">
      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Xác nhận hoàn trả</span>
          <span className="text-ui-caption tabular-nums text-ink-3">10:42</span>
        </div>
        <p className="text-ui-caption text-ink-2">Minh Anh · EQ-OPT-014 · Nguyên vẹn</p>
      </UICard>
      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Cập nhật tồn kho</span>
          <span className="text-ui-caption tabular-nums text-ink-3">09:15</span>
        </div>
        <p className="text-ui-caption text-ink-2">Quản lý lab · +6 bộ đo điện thế</p>
      </UICard>
    </div>
  );
}

/* --------------------------------------------------------------------------
   ScrollStory phone screens (264 x 572 px inside PhoneFrame statusBar)
   -------------------------------------------------------------------------- */

export function StorySetupScreen() {
  return (
    <div data-density="product" className="flex h-full flex-col gap-3 bg-canvas-subtle px-3 pb-4 pt-11 text-ink">
      <div>
        <p className="text-ui-caption text-ink-2">Bước 01</p>
        <p className="text-ui-title-3 text-ink">Cấu trúc tổ chức</p>
      </div>
      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Chế độ truy cập</span>
          <Badge tone="neutral" dot={false}>Private</Badge>
        </div>
        <p className="text-ui-caption text-ink-2">Thành viên tham gia qua mã mời hoặc email được phê duyệt.</p>
      </UICard>
      <UICard className="flex flex-col gap-2 p-3">
        <span className="text-ui-headline text-ink">Phòng thí nghiệm trực thuộc</span>
        <div className="flex items-center justify-between border-t border-hairline pt-2 text-ui-callout">
          <span className="text-ink">Lab Hóa hữu cơ</span>
          <Badge tone="success">Hoạt động</Badge>
        </div>
        <div className="flex items-center justify-between border-t border-hairline pt-2 text-ui-callout">
          <span className="text-ink">Lab Vật liệu nano</span>
          <Badge tone="success">Hoạt động</Badge>
        </div>
      </UICard>
      <UICard className="mt-auto flex items-center justify-between gap-2 p-3">
        <span className="text-ui-callout text-ink-2">Phân quyền đã gán</span>
        <span className="text-ui-headline tabular-nums text-ink">4 vai trò</span>
      </UICard>
    </div>
  );
}

export function StoryQrScreen() {
  return (
    <div data-density="product" className="flex h-full flex-col gap-3 bg-canvas-subtle px-3 pb-4 pt-11 text-ink">
      <div>
        <p className="text-ui-caption text-ink-2">Bước 02</p>
        <p className="text-ui-title-3 text-ink">Định danh thiết bị</p>
      </div>
      <UICard className="flex flex-col items-center gap-2 p-4 text-center">
        <div className="grid size-16 place-items-center rounded-ui-card bg-surface-2 text-ink">
          <Icons.QrCode size={32} />
        </div>
        <p className="text-ui-headline tabular-nums text-ink">EQ-SPEC-042</p>
        <p className="text-ui-caption text-ink-2">Máy quang phổ UV-Vis</p>
        <Badge tone="info" dot={false}>Individual Tracking</Badge>
      </UICard>
      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Ống đong thủy tinh</span>
          <span className="text-ui-subhead tabular-nums text-ink">42 / 50</span>
        </div>
        <Meter value={84} label="Tồn kho khả dụng 42 trên 50" />
        <p className="text-ui-caption text-ink-2">Quantity Tracking · Kho LAB-01</p>
      </UICard>
    </div>
  );
}

export function StoryApproveScreen() {
  return (
    <div data-density="product" className="flex h-full flex-col gap-3 bg-canvas-subtle px-3 pb-4 pt-11 text-ink">
      <div>
        <p className="text-ui-caption text-ink-2">Bước 03</p>
        <p className="text-ui-title-3 text-ink">Xét duyệt & Bàn giao</p>
      </div>
      <UICard className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ui-headline text-ink">Phiếu #BR-204</span>
          <Badge tone="success">Đang mượn</Badge>
        </div>
        <p className="text-ui-callout text-ink-2">Lê Hoàng · 13:30 – 17:00</p>
        <div className="grid grid-cols-2 gap-2 border-t border-hairline pt-2 text-ui-caption">
          <div>
            <p className="text-ink-3">Bàn giao</p>
            <p className="tabular-nums text-ink">13:32</p>
          </div>
          <div>
            <p className="text-ink-3">Hạn trả</p>
            <p className="tabular-nums text-ink">17:00</p>
          </div>
        </div>
      </UICard>
      <UICard className="flex items-center justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="text-ui-headline text-ink">Phiếu #BR-198</p>
          <p className="text-ui-caption text-ink-2">Quá hạn 2 giờ</p>
        </div>
        <Badge tone="danger">Quá hạn</Badge>
      </UICard>
      <UICard className="mt-auto flex items-center gap-2 p-3">
        <Icons.Bell size={16} className="shrink-0 text-accent-strong" />
        <span className="text-ui-caption text-ink-2">Thông báo tự động đã gửi tới người mượn</span>
      </UICard>
    </div>
  );
}

/* --------------------------------------------------------------------------
   AccordionShowcase window screens (inside WindowFrame url="app.hikarilab.vn")
   -------------------------------------------------------------------------- */

export function RolesWindowScreen() {
  const rows = [
    { name: "Nguyễn Bảo", role: "Owner", scope: "Toàn tổ chức", tone: "info" as const },
    { name: "Trần Lan", role: "Organization Manager", scope: "12 phòng lab", tone: "info" as const },
    { name: "Phạm Minh", role: "Laboratory Manager", scope: "Lab Hóa phân tích", tone: "success" as const },
    { name: "Lê Hoàng", role: "Member", scope: "Đặt phòng & Mượn", tone: "neutral" as const },
  ];
  return (
    <div data-density="product" className="w-160 bg-canvas-subtle p-5 text-ink">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-ui-title-2 text-ink">Phân quyền thành viên</p>
          <p className="text-ui-callout text-ink-2">Kiểm soát phạm vi thao tác theo tổ chức và từng phòng thí nghiệm</p>
        </div>
        <Badge tone="success">4 vai trò</Badge>
      </div>
      <UICard padded={false} className="overflow-hidden">
        <div className="grid grid-cols-3 border-b border-hairline bg-surface-2 px-4 py-2.5 text-ui-subhead text-ink-2">
          <span>Thành viên</span>
          <span>Vai trò</span>
          <span>Phạm vi quản lý</span>
        </div>
        {rows.map((row) => (
          <div key={row.name} className="grid grid-cols-3 items-center border-b border-hairline px-4 py-3 text-ui-body last:border-b-0">
            <span className="font-medium text-ink">{row.name}</span>
            <span>
              <Badge tone={row.tone} dot={false}>{row.role}</Badge>
            </span>
            <span className="text-ui-callout text-ink-2">{row.scope}</span>
          </div>
        ))}
      </UICard>
    </div>
  );
}

export function TrackingWindowScreen() {
  return (
    <div data-density="product" className="w-160 bg-canvas-subtle p-5 text-ink">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-ui-title-2 text-ink">Danh mục thiết bị hai chế độ</p>
          <p className="text-ui-callout text-ink-2">Theo dõi đơn lẻ bằng QR và theo dõi số lượng theo lô tồn kho</p>
        </div>
        <Badge tone="info" dot={false}>LAB-01</Badge>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <UICard className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-ui-headline text-ink">Individual Tracking</span>
            <Icons.QrCode size={18} className="text-ink-2" />
          </div>
          <div className="flex flex-col gap-2 border-t border-hairline pt-2.5">
            <div className="flex items-center justify-between text-ui-callout">
              <span className="tabular-nums text-ink">EQ-OPT-014</span>
              <Badge tone="success">Sẵn sàng</Badge>
            </div>
            <div className="flex items-center justify-between text-ui-callout">
              <span className="tabular-nums text-ink">EQ-BIO-009</span>
              <Badge tone="warning">Đang mượn</Badge>
            </div>
          </div>
        </UICard>
        <UICard className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-ui-headline text-ink">Quantity Tracking</span>
            <Icons.Stack size={18} className="text-ink-2" />
          </div>
          <div className="flex flex-col gap-2 border-t border-hairline pt-2.5">
            <div className="flex items-center justify-between text-ui-callout">
              <span className="text-ink">Micropipette 1000 µL</span>
              <span className="tabular-nums text-ink-2">18 / 24</span>
            </div>
            <Meter value={75} label="Khả dụng 18 trên 24" />
            <div className="flex items-center justify-between pt-1 text-ui-callout">
              <span className="text-ink">Cốc đong 250 mL</span>
              <span className="tabular-nums text-ink-2">45 / 50</span>
            </div>
            <Meter value={90} label="Khả dụng 45 trên 50" />
          </div>
        </UICard>
      </div>
    </div>
  );
}

export function AuditWindowScreen() {
  const logs = [
    { time: "14:20", actor: "Phạm Minh", action: "Xác nhận bàn giao thiết bị EQ-OPT-014", status: "Hoàn tất", tone: "success" as const },
    { time: "13:05", actor: "Trần Lan", action: "Phê duyệt điều chuyển LAB-01 sang LAB-03", status: "Đã duyệt", tone: "info" as const },
    { time: "11:40", actor: "Hệ thống", action: "Đánh dấu quá hạn phiếu mượn #BR-198", status: "Quá hạn", tone: "danger" as const },
  ];
  return (
    <div data-density="product" className="w-160 bg-canvas-subtle p-5 text-ink">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-ui-title-2 text-ink">Nhật ký kiểm toán & Điều chuyển</p>
          <p className="text-ui-callout text-ink-2">Lưu vết đầy đủ người thực hiện, thời điểm và thay đổi trạng thái</p>
        </div>
        <Badge tone="neutral" dot={false}>Audit Log</Badge>
      </div>
      <UICard padded={false} className="overflow-hidden">
        {logs.map((item) => (
          <div key={item.time + item.actor} className="flex items-center justify-between gap-4 border-b border-hairline px-4 py-3 last:border-b-0">
            <div className="min-w-0">
              <p className="truncate text-ui-body text-ink">{item.action}</p>
              <p className="text-ui-caption tabular-nums text-ink-2">{item.actor} · {item.time}</p>
            </div>
            <Badge tone={item.tone} dot={false}>{item.status}</Badge>
          </div>
        ))}
      </UICard>
    </div>
  );
}
