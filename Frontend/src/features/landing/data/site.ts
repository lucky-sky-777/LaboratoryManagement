import type { FaqItem, NavItem } from "@/components/lg";

export const site = {
  brand: "HikariLab",
  tagline: "Hệ thống quản lý phòng thí nghiệm và thiết bị",
  links: {
    home: "/",
    landing: "/landing",
    signin: "/signin",
    signup: "/signup",
    features: "#tinh-nang",
    workflow: "#quy-trinh",
    roles: "#phan-quyen",
    faq: "#cau-hoi",
  },
  nav: [
    { label: "Tính năng", href: "#tinh-nang" },
    { label: "Quy trình", href: "#quy-trinh" },
    { label: "Phân quyền", href: "#phan-quyen" },
    { label: "Câu hỏi", href: "#cau-hoi" },
  ] satisfies NavItem[],
  cta: { label: "Bắt đầu miễn phí", href: "/signup" } satisfies NavItem,
  ctaShort: { label: "Đăng ký", href: "/signup" } satisfies NavItem,
  secondary: { label: "Đăng nhập", href: "/signin" } satisfies NavItem,
} as const;

export const marqueeItems: string[] = [
  "Quản lý tổ chức",
  "Phòng thí nghiệm",
  "Phân quyền 4 vai trò",
  "Theo dõi đơn lẻ",
  "Theo dõi số lượng",
  "Mã QR thiết bị",
  "Đăng ký & Mượn trả",
  "Điều chuyển liên phòng",
  "Lịch sử kiểm toán",
];

export interface RoleCardData {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  responsibilities: string[];
}

export const roleCards: RoleCardData[] = [
  {
    id: "owner-org",
    eyebrow: "Cấp tổ chức",
    title: "Owner và Organization Manager.",
    description:
      "Thiết lập mô hình tổ chức Public hoặc Private, phê duyệt yêu cầu gia nhập, tạo phòng thí nghiệm và phân công người phụ trách cho từng phòng.",
    responsibilities: [
      "Tạo và cấu hình thông tin, chế độ truy cập tổ chức",
      "Quản lý danh sách thành viên, lời mời và phân quyền vai trò",
      "Giám sát toàn bộ phòng thí nghiệm và tài nguyên trực thuộc",
    ],
  },
  {
    id: "lab-manager",
    eyebrow: "Cấp phòng thí nghiệm",
    title: "Laboratory Manager.",
    description:
      "Điều hành hoạt động hằng ngày trong phạm vi phòng được phân công: quản lý thiết bị, kiểm tra xung đột lịch, xét duyệt yêu cầu và xác nhận bàn giao.",
    responsibilities: [
      "Quản lý danh mục thiết bị theo dõi đơn lẻ và theo số lượng",
      "Xét duyệt đăng ký phòng, mượn thiết bị và ghi nhận hoàn trả",
      "Xác nhận điều chuyển thiết bị giữa phòng nguồn và phòng đích",
    ],
  },
  {
    id: "member",
    eyebrow: "Thành viên nghiên cứu",
    title: "Member.",
    description:
      "Tra cứu nhanh thiết bị khả dụng bằng bộ lọc hoặc mã QR, gửi yêu cầu đặt lịch phòng thí nghiệm và theo dõi trạng thái mượn trả theo thời gian thực.",
    responsibilities: [
      "Tìm kiếm thiết bị và kiểm tra tình trạng trống theo khung giờ",
      "Tạo yêu cầu đăng ký sử dụng phòng hoặc mượn thiết bị",
      "Nhận thông báo xét duyệt, lịch bàn giao và nhắc hạn hoàn trả",
    ],
  },
];

export interface StatItem {
  value: number;
  suffix?: string;
  label: string;
}

export const stats: StatItem[] = [
  { value: 9, label: "Phân hệ nghiệp vụ vận hành đồng bộ trong một nền tảng" },
  { value: 4, label: "Cấp phân quyền RBAC tách bạch theo tổ chức và phòng lab" },
  { value: 2, label: "Chế độ theo dõi thiết bị đơn lẻ và theo lô số lượng" },
  { value: 100, suffix: "%", label: "Thao tác thay đổi trạng thái và bàn giao được lưu vết" },
];

export const faqs: FaqItem[] = [
  {
    q: "Tổ chức Public và Private khác nhau như thế nào?",
    a: "Tổ chức Public cho phép người dùng tìm thấy và gửi yêu cầu tham gia để chờ phê duyệt. Tổ chức Private ẩn khỏi danh sách công khai và chỉ kết nạp thành viên thông qua lời mời trực tiếp hoặc mã mời do quản trị viên cấp.",
  },
  {
    q: "Hệ thống hỗ trợ những chế độ theo dõi thiết bị nào?",
    a: "HikariLab hỗ trợ đồng thời hai hình thức: theo dõi đơn lẻ (Individual Tracking) cho từng máy móc gắn mã định danh và mã QR riêng, và theo dõi số lượng (Quantity Tracking) cho vật tư hoặc thiết bị dùng chung theo tồn kho khả dụng.",
  },
  {
    q: "Mã QR thiết bị dùng để làm gì trong vận hành hằng ngày?",
    a: "Mỗi thiết bị đơn lẻ được sinh mã QR gắn nhãn vật lý. Khi quét mã, thành viên hoặc quản lý phòng lab xem ngay thông số, vị trí phòng hiện tại, trạng thái sẵn sàng hay đang được mượn và lịch sử hoạt động liên quan.",
  },
  {
    q: "Quy trình điều chuyển thiết bị giữa hai phòng thí nghiệm diễn ra ra sao?",
    a: "Yêu cầu điều chuyển kiểm tra trước số lượng khả dụng tại phòng nguồn, sau đó yêu cầu xác nhận từ phía phòng nguồn và phòng đích, tiếp đến là xác nhận bàn giao và tiếp nhận thực tế. Mọi trạng thái chấp nhận, từ chối, hủy hoặc hết hạn đều được lưu vết.",
  },
  {
    q: "Hệ thống có cảnh báo khi yêu cầu mượn thiết bị bị quá hạn không?",
    a: "Có. Phân hệ thông báo và theo dõi mượn trả liên tục ghi nhận các yêu cầu chưa hoàn tất, tự động đánh dấu tình trạng quá hạn và gửi thông báo tới thành viên cùng Laboratory Manager phụ trách để xử lý kịp thời.",
  },
];
