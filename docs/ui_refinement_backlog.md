# Backlog Tinh Chỉnh Giao Diện HikariLab

> Tài liệu theo dõi các điểm cần chỉnh sửa để loại bỏ cảm giác giao diện "AI / template SaaS".  
> Quy ước làm việc: các mục/phần đã giải quyết xong sẽ được xóa trực tiếp khỏi file này.

---

## 1. Các nguyên nhân khiến giao diện hiện tại còn cảm giác "AI"

### 1.1. Bảng màu & bề mặt đúng kiểu Tailwind/shadcn mặc định
- Trong `Frontend/src/styles/lg-tokens.css` (dòng 18–35), toàn bộ hệ màu là cặp **Zinc trung tính lạnh (`#FAFAFA`, `#F4F4F5`, `#18181B`) + Cobalt Blue (`#2563EB`)**, còn dark mode là `#09090B` / `#18181B` — bảng màu mặc định dễ nhận ra nhất của UI do AI sinh ra.
- Bóng đổ và độ sâu gần như phẳng hoàn toàn (`--lg-shadow-1` cực nhẹ, mọi thứ chỉ phân tách bằng viền `1px`), khiến các vùng không có phân cấp rõ về độ cao (elevation).

### 1.5. Thiếu bản sắc ngành "Phòng thí nghiệm & Thiết bị"
- Nếu đổi chữ trên giao diện hiện tại sang "Quản lý dự án" hay "Quản lý nhân sự", bố cục vẫn y hệt.
- Cột phải ở `Frontend/src/features/home/pages/HomePage.tsx` (dòng 2446–2560) (`Đặt phòng gần đây`, `Mượn thiết bị`) đang là list 3 dòng chữ + badge đơn điệu, chưa khai thác thế mạnh dữ liệu thời gian/vận hành của phòng lab (khung giờ `09:00–11:30`, đếm ngược thời hạn trả thiết bị, trạng thái quá hạn nổi bật).

---

## 2. Các hướng chỉnh sửa ưu tiên

### 2.1. Màu sắc & vật liệu riêng cho HikariLab (Impact cao nhất)
- Đổi nền xám lạnh mặc định sang nền **ấm/ngà nhẹ (warm stone/alabaster)** ở light mode (kiểu Linear/Notion/Benchling) hoặc **xanh-xám khoa học rất dịu (cool laboratory slate)** kết hợp màu nhấn đặc trưng (ví dụ **Deep Teal / Optical Indigo / Forest Emerald** thay vì Tailwind `blue-600`).
- Giảm phụ thuộc vào viền `1px` khắp nơi: phân tách bằng độ tương phản nền (`canvas` vs `surface`) + shadow tinh tế + khoảng trắng có chủ đích.

### 2.3. Tái thiết kế `OrganizationCard` & đồng bộ nhận diện tổ chức
- Thống nhất dùng **monogram hình học có sắc độ tinh tế (theo mã/ID tổ chức)** cho biểu tượng tổ chức ở cả Sidebar và Card (ảnh người tạo chỉ là metadata nhỏ hoặc bỏ bớt khi không cần).
- Chỉ bật chấm màu (`dot`) trên `Badge` trạng thái vận hành; vai trò/thẻ phân loại dùng kiểu tag phẳng, dịu mắt hơn.
- Ẩn bớt các nút hành động phụ (như `Mở →` hay icon copy) và hiện nhẹ khi hover, hoặc cho phép click cả dòng để vào tổ chức.

### 2.4. Làm cột phải mang "chất phòng lab" thật sự
- Biến **Đặt phòng gần đây** thành dạng **Agenda/Timeline gọn** (nhóm theo *Hôm nay / Ngày mai*, nhấn khung giờ bằng font `mono tabular-nums`, có vạch màu trạng thái bên trái).
- Biến **Mượn thiết bị** thành dạng theo dõi hạn trả trực quan (hiển thị thời gian tương đối như *"Còn 4 giờ"*, *"Quá hạn 1 ngày"* thay vì chỉ chuỗi timestamp khô cứng).

### 2.5. Nâng cấp Typography
- Kết hợp **font có cá tính hơn cho tiêu đề/brand** hoặc tinh chỉnh tracking/weight + dùng `font-mono` có chủ đích cho mã phòng, mã QR, số lượng, giờ đặt (tạo chất "dụng cụ đo lường / khoa học chính xác").

---

## 3. Lựa chọn hướng thẩm mỹ

Chưa chốt hướng:

1. **Precision Lab (Khoa học tinh gọn — kiểu Linear / Vercel / Benchling)**: nền trung tính sạch hơi mát, typography sắc nét, dữ liệu `tabular-nums` + `mono` nổi bật, cực ít viền thừa, cảm giác công cụ chuyên nghiệp.
2. **Warm Editorial Workspace (Ấm áp, thân thiện — kiểu Notion / Apple Notes / Craft)**: nền giấy sáng hơi ấm (`warm off-white`), tương phản mềm, bo góc đồng tâm dịu mắt, giảm cảm giác "công nghiệp/lạnh lẽo".
3. **Giữ nền hiện tại nhưng phẫu thuật bố cục & chi tiết trước**: làm lại `OrganizationCard`, cột phải Agenda/Deadline.
