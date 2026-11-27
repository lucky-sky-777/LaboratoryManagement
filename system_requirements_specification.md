# Hệ thống quản lý phòng thí nghiệm và thiết bị

Nov 27, 2026 · @Nguyễn Trần Thiên Bảo

## 1. Kiến trúc hệ thống

Hệ thống được tổ chức thành các module chức năng theo mô hình phân cấp. Trong đó, Organization là thành phần quản lý cấp cao nhất, chứa các Laboratory và những thành viên tham gia. Các module nghiệp vụ phối hợp với nhau để quản lý phòng thí nghiệm, thiết bị và các hoạt động sử dụng tài nguyên.

### 1.1. Organization – Quản lý tổ chức

Quản lý thông tin và hoạt động của một tổ chức có nhu cầu sử dụng hệ thống.

Các chức năng chính:

- Tạo và quản lý thông tin tổ chức.
- Thiết lập chế độ truy cập Public hoặc Private.
- Quản lý thành viên và vai trò trong tổ chức.
- Quản lý danh sách các phòng thí nghiệm trực thuộc.
- Quản lý quyền hạn của Owner và Organization Manager.
- Theo dõi hoạt động và tài nguyên thuộc phạm vi tổ chức.

### 1.2. Laboratory – Quản lý phòng thí nghiệm

Quản lý thông tin, trạng thái và hoạt động của từng phòng thí nghiệm thuộc một Organization.

Các chức năng chính:

- Tạo, chỉnh sửa và quản lý thông tin phòng thí nghiệm.
- Quản lý trạng thái hoạt động của phòng.
- Phân công Laboratory Manager phụ trách phòng.
- Quản lý các hoạt động đăng ký sử dụng phòng.
- Quản lý thiết bị thuộc phòng thí nghiệm.
- Theo dõi lịch sử hoạt động liên quan đến phòng.

### 1.3. Member – Quản lý thành viên

Quản lý người dùng tham gia tổ chức và các vai trò của họ trong hệ thống.

Các chức năng chính:

- Quản lý danh sách thành viên của tổ chức.
- Quản lý vai trò Owner, Organization Manager, Laboratory Manager và Member.
- Phân công Laboratory Manager phụ trách các phòng thí nghiệm.
- Quản lý việc tham gia và rời khỏi tổ chức.
- Kiểm soát quyền truy cập theo vai trò và phạm vi quản lý.

### 1.4. Equipment – Quản lý thiết bị

Quản lý thông tin, số lượng, trạng thái và vị trí của các thiết bị thuộc phòng thí nghiệm.

Các chức năng chính:

- Thêm, chỉnh sửa và xóa thiết bị.
- Quản lý hai hình thức theo dõi: Individual Tracking và Quantity Tracking.
- Quản lý danh mục thiết bị theo từng phòng.
- Theo dõi số lượng và trạng thái thiết bị.
- Tìm kiếm, lọc và tra cứu thông tin thiết bị.
- Quản lý mã QR của thiết bị.
- Theo dõi lịch sử thay đổi và hoạt động liên quan đến thiết bị.

### 1.5. Booking & Borrowing – Quản lý đăng ký sử dụng và mượn

Quản lý các yêu cầu đăng ký sử dụng phòng thí nghiệm và mượn thiết bị của thành viên.

Các chức năng chính:

- Tạo yêu cầu đăng ký sử dụng phòng hoặc mượn thiết bị.
- Kiểm tra khả năng đáp ứng theo thời gian đăng ký.
- Tiếp nhận và xét duyệt yêu cầu.
- Quản lý trạng thái yêu cầu.
- Xác nhận bàn giao tài nguyên.
- Xác nhận hoàn trả thiết bị.
- Theo dõi các yêu cầu chưa hoàn tất và tình trạng quá hạn.

### 1.6. Equipment Transfer – Quản lý điều chuyển thiết bị

Quản lý quá trình chuyển thiết bị từ phòng thí nghiệm này sang phòng thí nghiệm khác trong cùng tổ chức.

Các chức năng chính:

- Tạo yêu cầu điều chuyển thiết bị.
- Kiểm tra điều kiện và số lượng thiết bị có thể điều chuyển.
- Xác nhận yêu cầu từ phía phòng nguồn và phòng đích.
- Xác nhận bàn giao và tiếp nhận thiết bị thực tế.
- Quản lý các yêu cầu bị từ chối, hủy hoặc hết hạn.
- Ghi nhận lịch sử điều chuyển.

### 1.7. Notification – Quản lý thông báo

Cung cấp thông tin về các sự kiện và yêu cầu cần người dùng quan tâm hoặc xử lý.

Các chức năng chính:

- Thông báo khi có yêu cầu đăng ký sử dụng hoặc mượn thiết bị.
- Thông báo kết quả xét duyệt.
- Thông báo về quá trình bàn giao và hoàn trả.
- Thông báo về các yêu cầu điều chuyển.
- Thông báo khi phát sinh tình huống quá hạn.

### 1.8. History & Audit – Quản lý lịch sử hoạt động

Lưu trữ thông tin về các nghiệp vụ quan trọng được thực hiện trong hệ thống nhằm phục vụ việc tra cứu và kiểm tra.

Các chức năng chính:

- Ghi nhận người thực hiện và thời điểm thực hiện.
- Lưu lại các thay đổi trạng thái và số lượng thiết bị.
- Lưu lịch sử đăng ký, xét duyệt, bàn giao và hoàn trả.
- Lưu lịch sử điều chuyển thiết bị.
- Kiểm soát quyền xem lịch sử theo vai trò và phạm vi quản lý.

### 1.9. Authentication & Authorization – Xác thực và phân quyền

Đảm bảo người dùng được xác thực và chỉ có thể thực hiện các chức năng phù hợp với quyền hạn được cấp.

Các chức năng chính:

- Xác thực tài khoản người dùng.
- Quản lý phiên đăng nhập.
- Kiểm tra quyền truy cập API và chức năng.
- Kiểm tra phạm vi quản lý của từng vai trò.
- Đảm bảo các thao tác nghiệp vụ được kiểm tra quyền ở phía máy chủ.

## 2. Đối tượng sử dụng

Hệ thống hướng đến các cá nhân tham gia quản lý và sử dụng tài nguyên tại các tổ chức có phòng thí nghiệm. Người dùng được phân chia thành các nhóm dựa trên vai trò và phạm vi trách nhiệm.

### 2.1. Owner – Chủ sở hữu tổ chức

Là người tạo và sở hữu Organization, có quyền quản lý cao nhất trong phạm vi tổ chức.

Quyền hạn:

- Quản lý toàn bộ thông tin và cấu hình tổ chức.
- Quản lý các phòng thí nghiệm và thiết bị thuộc tổ chức.
- Quản lý thành viên và phân quyền.
- Bổ nhiệm hoặc miễn nhiệm Organization Manager.
- Xét duyệt các yêu cầu đăng ký sử dụng, mượn và điều chuyển thiết bị.
- Theo dõi toàn bộ lịch sử hoạt động trong tổ chức.
- Thực hiện các thao tác quản lý khác thuộc phạm vi tổ chức.

### 2.2. Organization Manager – Quản lý tổ chức

Là người được Owner bổ nhiệm để hỗ trợ quản lý và vận hành tổ chức.

Quyền hạn:

- Quản lý thông tin và hoạt động của tổ chức.
- Quản lý các phòng thí nghiệm và thiết bị thuộc tổ chức.
- Quản lý thành viên, ngoại trừ việc bổ nhiệm hoặc miễn nhiệm Organization Manager.
- Xét duyệt các yêu cầu đăng ký sử dụng, mượn và điều chuyển thiết bị.
- Theo dõi toàn bộ lịch sử hoạt động trong tổ chức.

Organization Manager không có quyền bổ nhiệm hoặc miễn nhiệm Organization Manager khác và không có quyền xóa Organization.

### 2.3. Laboratory Manager – Quản lý phòng thí nghiệm

Là người được phân công phụ trách một hoặc nhiều phòng thí nghiệm cụ thể.

Quyền hạn:

- Quản lý thông tin và hoạt động của các phòng được phân công.
- Quản lý danh mục và thiết bị thuộc các phòng được phụ trách.
- Cập nhật trạng thái và số lượng thiết bị.
- Xét duyệt yêu cầu đăng ký sử dụng và mượn thiết bị thuộc phạm vi quản lý.
- Tham gia xác nhận các yêu cầu điều chuyển thiết bị.
- Theo dõi lịch sử hoạt động phát sinh trong thời gian thiết bị thuộc phòng được phụ trách.

Laboratory Manager không có quyền quản lý các phòng thí nghiệm nằm ngoài phạm vi được phân công, trừ những quyền khác được cấp theo vai trò cấp tổ chức.

### 2.4. Member – Thành viên

Là người tham gia Organization với tư cách thành viên thông thường, có nhu cầu tra cứu và sử dụng tài nguyên của tổ chức.

Quyền hạn:

- Xem danh sách và thông tin chi tiết thiết bị thuộc tổ chức.
- Tra cứu trạng thái và số lượng thiết bị có thể sử dụng.
- Đăng ký sử dụng phòng thí nghiệm hoặc mượn thiết bị.
- Theo dõi trạng thái các yêu cầu của bản thân.
- Hủy yêu cầu đang ở trạng thái Pending hoặc Approved trước thời điểm bắt đầu mượn.
- Nhận và xem thông báo liên quan đến hoạt động của bản thân.

Member không có quyền thực hiện các thao tác quản lý thiết bị, xét duyệt yêu cầu hoặc xem lịch sử quản lý nội bộ của thiết bị.

### 2.5. Khách truy cập (Guest)

Là người chưa tham gia Organization hoặc chưa đăng nhập hệ thống.

Phạm vi truy cập:

- Có thể truy cập các thông tin được hệ thống công khai.
- Không được thực hiện các nghiệp vụ quản lý hoặc đăng ký sử dụng tài nguyên.
- Cần đăng nhập và đáp ứng điều kiện tham gia Organization để sử dụng các chức năng dành cho thành viên.

## 3. Thiết kế cơ sở dữ liệu

### 3.1. Bảng users

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| provider | text | \[GOOGLE\] |
| provider\_id | text - not null - unique |  |
| username | text | Tên người dùng |
| password\_hash | text |  |
| display\_name | text | Tên hiển thị |
| avatar\_url | text | Url ảnh đại diện |
| email | text |  |
| joined\_at | timestamptz | Thời điểm tạo |

### 3.2. Bảng organizations

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| name | text | Tên tổ chức |
| description | text | Mô tả |
| code | varchar(10) |  |
| privacy | text | \[PUBLIC, PRIVATE\] |
| creator\_user\_id | bigint |  |
| created\_at | timestamptz |  |

### 3.3. Bảng organization\_users

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint |  |
| organization\_id | bigint |  |
| user\_id | bigint |  |
| role | text | \[OWNER, ORGANIZATION\_MANAGER, LABORATORY\_MANAGER, MEMBER\] |
| joined\_at | timestamptz |  |

### 3.4. Bảng organization\_join\_requests

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint |  |
| organization\_id | bigint |  |
| message | text |  |
| creator\_user\_id | bigint |  |
| created\_at | timestamptz |  |
| status | text | \[PENDING, APPROVED, REJECTED, CANCELLED\] |
| actor\_user\_id | bigint |  |
| acted\_at | timestamptz |  |
| reject\_reason | text - null |  |

### 3.5. Bảng organization\_invites

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint |  |
| organization\_id | bigint |  |
| sender\_user\_id | bigint |  |
| sent\_at | timestamptz |  |
| status | text | \[PENDING, APPROVED, REJECTED, CANCELLED\] |
| receiver\_user\_id | bigint |  |
| responded\_at | timestamptz |  |

### 3.6. Bảng laboratories

Quản lý các phòng thí nghiệm thuộc từng tổ chức.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| organization\_id | bigint | Tổ chức sở hữu phòng (organizations.id) |
| name | text | Tên phòng thí nghiệm |
| description | text | Mô tả |
| location | text | Vị trí phòng |
| status | text | Trạng thái hoạt động của phòng \[ACTIVE, INACTIVE\] |
| creator\_user\_id | bigint | Người tạo (users.id) |
| created\_at | timestamptz | Thời điểm tạo |

### 3.7. Bảng laboratory\_managers

Ghi nhận việc phân công Laboratory Manager phụ trách từng phòng thí nghiệm. Một phòng có thể có nhiều người phụ trách, và một người có thể phụ trách nhiều phòng.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| laboratory\_id | bigint | Phòng thí nghiệm (laboratories.id) |
| organization\_user\_id | bigint | Thành viên có vai trò LABORATORY\_MANAGER (organization\_users.id) |
| assigned\_by\_user\_id | bigint | Người thực hiện phân công (users.id) |
| assigned\_at | timestamptz | Thời điểm phân công |

### 3.8. Bảng equipment\_categories

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| laboratory\_id | bigint | Phòng sở hữu danh mục (laboratories.id) |
| name | text | Tên danh mục |
| created\_at | timestamptz |  |

### 3.9. Bảng equipments

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| laboratory\_id | bigint | Phòng hiện đang chứa thiết bị (laboratories.id) |
| category\_id | bigint | Danh mục (equipment\_categories.id) |
| name | text | Tên thiết bị |
| description | text | Mô tả |
| tracking\_type | text | \[INDIVIDUAL, QUANTITY\] |
| quantity | integer | Số lượng (với QUANTITY; INDIVIDUAL = 1) |
| status | text | Trạng thái thiết bị |
| qr\_code | text - unique | Mã QR của thiết bị |
| created\_at | timestamptz |  |

### 3.10. Bảng borrow\_requests

Yêu cầu đăng ký sử dụng phòng hoặc mượn thiết bị. Với đăng ký phòng, `equipment_id` để trống.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| type | text | \[LABORATORY, EQUIPMENT\] |
| laboratory\_id | bigint | Phòng được đăng ký hoặc chứa thiết bị |
| equipment\_id | bigint - null | Thiết bị được mượn |
| quantity | integer - null | Số lượng mượn |
| creator\_user\_id | bigint | Người tạo yêu cầu |
| start\_at | timestamptz | Thời điểm bắt đầu |
| end\_at | timestamptz | Thời điểm kết thúc |
| status | text | \[PENDING, APPROVED, REJECTED, CANCELLED, HANDED\_OVER, RETURNED, OVERDUE\] |
| actor\_user\_id | bigint - null | Người xét duyệt |
| acted\_at | timestamptz - null |  |
| reject\_reason | text - null |  |
| handed\_over\_at | timestamptz - null | Thời điểm bàn giao |
| returned\_at | timestamptz - null | Thời điểm hoàn trả |
| created\_at | timestamptz |  |

### 3.11. Bảng equipment\_transfers

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| equipment\_id | bigint | Thiết bị điều chuyển |
| source\_laboratory\_id | bigint | Phòng nguồn |
| target\_laboratory\_id | bigint | Phòng đích |
| quantity | integer | Số lượng điều chuyển |
| creator\_user\_id | bigint | Người tạo yêu cầu |
| status | text | \[PENDING, APPROVED, REJECTED, CANCELLED, EXPIRED, HANDED\_OVER, RECEIVED\] |
| source\_confirmed\_by | bigint - null | Người xác nhận phía phòng nguồn |
| target\_confirmed\_by | bigint - null | Người xác nhận phía phòng đích |
| reject\_reason | text - null |  |
| expires\_at | timestamptz - null | Hạn xử lý yêu cầu |
| created\_at | timestamptz |  |

### 3.12. Bảng notifications

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| user\_id | bigint | Người nhận (users.id) |
| type | text | Loại sự kiện (yêu cầu, xét duyệt, bàn giao, hoàn trả, điều chuyển, quá hạn) |
| content | text | Nội dung |
| ref\_type | text - null | Loại đối tượng liên quan |
| ref\_id | bigint - null | Id đối tượng liên quan |
| is\_read | boolean | Đã xem hay chưa |
| created\_at | timestamptz |  |

### 3.13. Bảng audit\_logs

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| organization\_id | bigint | Tổ chức liên quan |
| laboratory\_id | bigint - null | Phòng liên quan (dùng để kiểm soát quyền xem theo phạm vi) |
| actor\_user\_id | bigint | Người thực hiện |
| action | text | Hành động (đăng ký, xét duyệt, bàn giao, hoàn trả, điều chuyển, thay đổi trạng thái/số lượng) |
| entity\_type | text | Loại đối tượng |
| entity\_id | bigint | Id đối tượng |
| old\_value | jsonb - null | Giá trị trước khi thay đổi |
| new\_value | jsonb - null | Giá trị sau khi thay đổi |
| created\_at | timestamptz | Thời điểm thực hiện |
