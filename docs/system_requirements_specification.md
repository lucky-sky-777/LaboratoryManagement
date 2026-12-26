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
- Áp dụng cơ chế bảo mật mặc định từ chối (`anyRequest().authenticated()`), chỉ mở công khai các endpoint xác thực/OAuth2 và danh sách tổ chức công khai (`/api/organizations/public`); tổ chức ở chế độ `PRIVATE` yêu cầu người dùng đã đăng nhập và là thành viên của tổ chức đó mới được xem chi tiết.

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
- Hủy phiếu PENDING còn hạn hoặc APPROVED trước giờ bắt đầu.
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

Lưu thông tin tài khoản người dùng. Hệ thống hỗ trợ đăng nhập qua Google, Mezon hoặc tài khoản nội bộ (INTERNAL); `username` là duy nhất và `email_verified` cho biết email đã được xác minh hay chưa.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| provider | text | \[GOOGLE, MEZON, INTERNAL\], mặc định INTERNAL |
| provider\_id | text - null - unique | Id người dùng tại nhà cung cấp đăng nhập |
| username | text - not null - unique | Tên người dùng |
| password\_hash | text - null | Mật khẩu đã băm (tài khoản INTERNAL) |
| display\_name | text - null | Tên hiển thị |
| avatar\_url | text - null | Url ảnh đại diện |
| email | text - null |  |
| email\_verified | boolean | Email đã xác minh, mặc định false |
| joined\_at | timestamptz | Thời điểm tạo |

```sql
create table if not exists public."users" (
  "id" bigint not null generated always as identity primary key,

  "provider" text not null check("provider" in ('GOOGLE', 'MEZON', 'INTERNAL')) default 'INTERNAL',
  "provider_id" text null unique,

  "username" text not null unique,
  "password_hash" text null,

  "display_name" text null,
  "avatar_url" text null,

  "email" text null,
  "email_verified" boolean not null default false,

  "joined_at" timestamptz not null default now()
);
```

### 3.2. Bảng organizations

Lưu thông tin các tổ chức sử dụng hệ thống. Mỗi tổ chức có mã `code` duy nhất (tối đa 10 ký tự) và chế độ truy cập PUBLIC hoặc PRIVATE (mặc định PRIVATE).

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| name | text | Tên tổ chức |
| description | text | Mô tả |
| code | varchar(10) |  |
| privacy | text | \[PUBLIC, PRIVATE\] |
| creator\_user\_id | bigint |  |
| created\_at | timestamptz |  |

```sql
create table if not exists public."organizations" (
  "id" bigint not null generated always as identity primary key,

  "name" text not null,
  "description" text null,
  "code" varchar(10) not null unique,

  "privacy" text not null check("privacy" in ('PUBLIC', 'PRIVATE')) default 'PRIVATE',

  "creator_user_id" bigint not null references public."users"("id") on delete cascade,
  "created_at" timestamptz not null default now()
);
```

### 3.3. Bảng organization\_users

Liên kết người dùng với tổ chức và lưu vai trò của họ trong tổ chức đó. Mỗi người dùng chỉ có một bản ghi trong mỗi tổ chức; vai trò mặc định là MEMBER.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint |  |
| organization\_id | bigint |  |
| user\_id | bigint |  |
| role | text | \[OWNER, ORGANIZATION\_MANAGER, LABORATORY\_MANAGER, MEMBER\] |
| joined\_at | timestamptz |  |

```sql
create table if not exists public."organization_users" (
  "id" bigint not null generated always as identity primary key,

  "organization_id" bigint not null references public."organizations"("id") on delete cascade,
  "user_id" bigint not null references public."users"("id") on delete cascade,
  unique("organization_id", "user_id"),

  "role" text not null check("role" in ('OWNER', 'ORGANIZATION_MANAGER', 'LABORATORY_MANAGER', 'MEMBER')) default 'MEMBER',

  "joined_at" timestamptz not null default now()
);
```

### 3.4. Bảng organization\_join\_requests

Lưu yêu cầu xin tham gia tổ chức của người dùng và kết quả xét duyệt. Mỗi người dùng chỉ được có một yêu cầu ở trạng thái PENDING tại mỗi tổ chức.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint |  |
| organization\_id | bigint |  |
| message | text |  |
| creator\_user\_id | bigint - null |  |
| created\_at | timestamptz |  |
| status | text | \[PENDING, APPROVED, REJECTED, CANCELLED\] |
| actor\_user\_id | bigint |  |
| acted\_at | timestamptz |  |
| reject\_reason | text - null |  |

```sql
create table if not exists public."organization_join_requests" (
  "id" bigint not null generated always as identity primary key,

  "organization_id" bigint not null references public."organizations"("id") on delete cascade,

  "message" text null,

  "creator_user_id" bigint null references public."users"("id") on delete set null,
  "created_at" timestamptz not null default now(),

  "status" text not null check ("status" in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')) default 'PENDING',
  "actor_user_id" bigint null references public."users"("id") on delete set null,
  "acted_at" timestamptz null,

  "reject_reason" text null
);
create unique index "unique_index_organization_join_requests_organization_id_creator_user_id"
on public."organization_join_requests"("organization_id", "creator_user_id")
where "status" = 'PENDING';
```

### 3.5. Bảng organization\_invites

Lưu lời mời tham gia tổ chức do một người dùng gửi tới người dùng khác, cùng trạng thái và thời điểm phản hồi.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint |  |
| organization\_id | bigint |  |
| sender\_user\_id | bigint |  |
| sent\_at | timestamptz |  |
| status | text | \[PENDING, APPROVED, REJECTED, CANCELLED\] |
| receiver\_user\_id | bigint |  |
| responded\_at | timestamptz |  |

```sql
create table if not exists public."organization_invites" (
  "id" bigint not null generated always as identity primary key,
  "organization_id" bigint not null references public."organizations"("id") on delete cascade,
  "sender_user_id" bigint not null references public."users"("id") on delete cascade,
  "sent_at" timestamptz not null default now(),
  "status" text not null check ("status" in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
  "receiver_user_id" bigint not null references public."users"("id") on delete cascade,
  "responded_at" timestamptz null
);
create unique index "unique_index_organization_invites_organization_id_receiver_user_id"
on public."organization_invites"("organization_id", "receiver_user_id")
where "status" = 'PENDING';
```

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

```sql
create table if not exists public."laboratories" (
  "id" bigint not null generated always as identity primary key,
  "organization_id" bigint not null references public."organizations"("id") on delete cascade,
  "name" text not null,
  "description" text null,
  "location" text null,
  "status" text not null check ("status" in ('ACTIVE', 'INACTIVE')),
  "creator_user_id" bigint null references public."users"("id") on delete set null,
  "created_at" timestamptz not null default now()
);
```

### 3.7. Bảng laboratory\_managers

Ghi nhận việc phân công Laboratory Manager phụ trách từng phòng thí nghiệm. Một phòng có thể có nhiều người phụ trách, và một người có thể phụ trách nhiều phòng.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| laboratory\_id | bigint | Phòng thí nghiệm (laboratories.id) |
| organization\_user\_id | bigint | Thành viên có vai trò LABORATORY\_MANAGER (organization\_users.id) |
| assigned\_by\_user\_id | bigint | Người thực hiện phân công (users.id) |
| assigned\_at | timestamptz | Thời điểm phân công |

```sql
create table if not exists public."laboratory_managers" (
  "id" bigint not null generated always as identity primary key,
  "laboratory_id" bigint not null references public."laboratories"("id") on delete cascade,
  "organization_user_id" bigint not null references public."organization_users"("id") on delete cascade,
  "assigned_by_user_id" bigint null references public."users"("id") on delete set null,
  "assigned_at" timestamptz not null default now(),
  unique("laboratory_id", "organization_user_id")
);
```

### 3.8. Bảng equipment\_categories

Danh mục phân loại thiết bị, được quản lý riêng theo từng phòng thí nghiệm; tên danh mục không trùng trong cùng một phòng.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| laboratory\_id | bigint | Phòng sở hữu danh mục (laboratories.id) |
| name | text | Tên danh mục |
| created\_at | timestamptz |  |

```sql
create table if not exists public."equipment_categories" (
  "id" bigint not null generated always as identity primary key,
  "laboratory_id" bigint not null references public."laboratories"("id") on delete cascade,
  "name" text not null,
  "created_at" timestamptz not null default now(),
  unique("laboratory_id", "name")
);
```

### 3.9. Bảng equipments

Lưu thông tin thiết bị thuộc phòng thí nghiệm. Thiết bị theo dõi INDIVIDUAL là từng cá thể (số lượng luôn bằng 1), còn QUANTITY theo dõi theo số lượng. Mỗi thiết bị có một mã QR duy nhất.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| laboratory\_id | bigint | Phòng hiện đang chứa thiết bị (laboratories.id) |
| category\_id | bigint | Danh mục (equipment\_categories.id) |
| name | text | Tên thiết bị |
| description | text | Mô tả |
| tracking\_type | text | \[INDIVIDUAL, QUANTITY\] |
| quantity | integer | Số lượng (với QUANTITY; INDIVIDUAL = 1) |
| maintenance\_quantity | integer | Số lượng đang bảo trì (>= 0) |
| broken\_quantity | integer | Số lượng hư hỏng (>= 0) |
| status | text | Trạng thái tổng thể của thiết bị |
| qr\_code | text - unique | Mã QR của thiết bị |
| created\_at | timestamptz |  |

```sql
create table if not exists public."equipments" (
  "id" bigint not null generated always as identity primary key,
  "laboratory_id" bigint not null references public."laboratories"("id") on delete cascade,
  "category_id" bigint null references public."equipment_categories"("id") on delete set null,

  "name" text not null,
  "description" text null,

  "tracking_type" text not null check ("tracking_type" in ('INDIVIDUAL', 'QUANTITY')) default 'INDIVIDUAL',
  "quantity" integer not null default 1 check ("quantity" >= 0),
  "maintenance_quantity" integer not null default 0 check ("maintenance_quantity" >= 0),
  "broken_quantity" integer not null default 0 check ("broken_quantity" >= 0),
  "status" text not null check ("status" in ('AVAILABLE', 'BORROWED', 'MAINTENANCE', 'BROKEN')) default 'AVAILABLE',

  "qr_code" text not null unique default gen_random_uuid()::text,
  "created_at" timestamptz not null default now(),

  check ("tracking_type" = 'QUANTITY' or "quantity" = 1),
  check ("maintenance_quantity" + "broken_quantity" <= "quantity")
);
create index "index_equipments_laboratory_id" on public."equipments"("laboratory_id");
```

### 3.10. Bảng laboratory\_bookings

Lưu yêu cầu đăng ký sử dụng phòng thí nghiệm trong một khoảng thời gian, gồm kết quả xét duyệt, thời điểm nhận phòng và trả phòng. Tách riêng khỏi luồng mượn thiết bị.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| laboratory\_id | bigint | Phòng được đăng ký (laboratories.id) |
| creator\_user\_id | bigint | Người tạo yêu cầu (users.id) |
| start\_at | timestamptz | Thời điểm bắt đầu sử dụng |
| end\_at | timestamptz | Thời điểm kết thúc sử dụng |
| status | text | \[PENDING, APPROVED, REJECTED, CANCELLED, IN\_USE, COMPLETED, EXPIRED\] |
| actor\_user\_id | bigint - null | Người xét duyệt |
| acted\_at | timestamptz - null | Thời điểm xét duyệt |
| reject\_reason | text - null | Lý do từ chối |
| cancel\_reason | text - null | Lý do hủy |
| started\_at | timestamptz - null | Thời điểm nhận phòng thực tế |
| finished\_at | timestamptz - null | Thời điểm trả phòng thực tế |
| created\_at | timestamptz | Thời điểm tạo |

```sql
create table if not exists public."laboratory_bookings" (
  "id" bigint not null generated always as identity primary key,

  "laboratory_id" bigint not null references public."laboratories"("id") on delete cascade,

  "creator_user_id" bigint not null references public."users"("id") on delete cascade,
  "start_at" timestamptz not null,
  "end_at" timestamptz not null,

  "status" text not null check ("status" in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'IN_USE', 'COMPLETED', 'EXPIRED')) default 'PENDING',
  "actor_user_id" bigint null references public."users"("id") on delete set null,
  "acted_at" timestamptz null,
  "reject_reason" text null,
  "cancel_reason" text null,

  "started_at" timestamptz null,
  "finished_at" timestamptz null,
  "created_at" timestamptz not null default now(),

  check ("end_at" > "start_at")
);
create index "index_laboratory_bookings_laboratory_id_start_at_end_at"
on public."laboratory_bookings"("laboratory_id", "start_at", "end_at");
create unique index "unique_index_laboratory_bookings_laboratory_id_start_at_end_at"
on public."laboratory_bookings"("laboratory_id", "start_at", "end_at")
where "status" in ('APPROVED', 'IN_USE');
create index "index_laboratory_bookings_creator_user_id" on public."laboratory_bookings"("creator_user_id");
-- Áp dụng Backend/src/main/resources/db/workflow.sql sau khi tạo bảng.
```

### 3.11. Bảng equipment\_borrows

Lưu yêu cầu mượn thiết bị, gồm số lượng mượn, hạn trả, kết quả xét duyệt, thời điểm bàn giao và hoàn trả. Tách riêng khỏi luồng đăng ký phòng.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| equipment\_id | bigint | Thiết bị được mượn (equipments.id) |
| quantity | integer | Số lượng mượn, mặc định 1 |
| creator\_user\_id | bigint | Người tạo yêu cầu (users.id) |
| start\_at | timestamptz | Thời điểm bắt đầu mượn |
| end\_at | timestamptz | Hạn trả |
| status | text | \[PENDING, APPROVED, REJECTED, CANCELLED, HANDED\_OVER, RETURNED, OVERDUE, EXPIRED\] |
| actor\_user\_id | bigint - null | Người xét duyệt |
| acted\_at | timestamptz - null | Thời điểm xét duyệt |
| reject\_reason | text - null | Lý do từ chối |
| cancel\_reason | text - null | Lý do hủy |
| handed\_over\_at | timestamptz - null | Thời điểm bàn giao |
| returned\_at | timestamptz - null | Thời điểm hoàn trả |
| created\_at | timestamptz | Thời điểm tạo |

```sql
create table if not exists public."equipment_borrows" (
  "id" bigint not null generated always as identity primary key,

  "equipment_id" bigint not null references public."equipments"("id") on delete cascade,
  "quantity" integer not null default 1 check ("quantity" > 0),

  "creator_user_id" bigint not null references public."users"("id") on delete cascade,
  "start_at" timestamptz not null,
  "end_at" timestamptz not null,

  "status" text not null check ("status" in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'HANDED_OVER', 'RETURNED', 'OVERDUE', 'EXPIRED')) default 'PENDING',
  "actor_user_id" bigint null references public."users"("id") on delete set null,
  "acted_at" timestamptz null,
  "reject_reason" text null,
  "cancel_reason" text null,

  "handed_over_at" timestamptz null,
  "returned_at" timestamptz null,
  "created_at" timestamptz not null default now(),

  check ("end_at" > "start_at")
);
create index "index_equipment_borrows_equipment_id_start_at_end_at"
on public."equipment_borrows"("equipment_id", "start_at", "end_at");
create index "index_equipment_borrows_creator_user_id" on public."equipment_borrows"("creator_user_id");
-- Áp dụng Backend/src/main/resources/db/workflow.sql sau khi tạo bảng.
```

### 3.12. Bảng equipment\_transfers

Lưu yêu cầu chuyển thiết bị từ phòng nguồn sang phòng đích, gồm người xác nhận ở mỗi phía, trạng thái xử lý và thời hạn của yêu cầu. Hai phòng phải khác nhau.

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

```sql
create table if not exists public."equipment_transfers" (
  "id" bigint not null generated always as identity primary key,

  "equipment_id" bigint not null references public."equipments"("id") on delete cascade,
  "source_laboratory_id" bigint not null references public."laboratories"("id") on delete cascade,
  "target_laboratory_id" bigint not null references public."laboratories"("id") on delete cascade,
  "quantity" integer not null default 1 check ("quantity" > 0),

  "creator_user_id" bigint null references public."users"("id") on delete set null,
  "status" text not null check ("status" in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'EXPIRED', 'HANDED_OVER', 'RECEIVED')) default 'PENDING',

  "source_confirmed_by" bigint null references public."users"("id") on delete set null,
  "target_confirmed_by" bigint null references public."users"("id") on delete set null,
  "reject_reason" text null,

  "expires_at" timestamptz null,
  "created_at" timestamptz not null default now(),

  check ("source_laboratory_id" <> "target_laboratory_id")
);
```

### 3.13. Bảng notifications

Lưu thông báo gửi đến từng người dùng về các sự kiện như yêu cầu, xét duyệt, bàn giao, hoàn trả, điều chuyển và quá hạn, kèm trạng thái đã xem.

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

```sql
create table if not exists public."notifications" (
  "id" bigint not null generated always as identity primary key,
  "user_id" bigint not null references public."users"("id") on delete cascade,

  "type" text not null,
  "content" text not null,

  "ref_type" text null,
  "ref_id" bigint null,

  "is_read" boolean not null default false,
  "created_at" timestamptz not null default now()
);
create index "index_notifications_user_id_is_read" on public."notifications"("user_id", "is_read");
```

### 3.14. Bảng audit\_logs

Ghi lại các nghiệp vụ quan trọng: ai thực hiện, khi nào, trên đối tượng nào và giá trị trước/sau khi thay đổi. Cột `laboratory_id` dùng để giới hạn quyền xem lịch sử theo phạm vi quản lý.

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

```sql
create table if not exists public."audit_logs" (
  "id" bigint not null generated always as identity primary key,
  "organization_id" bigint not null references public."organizations"("id") on delete cascade,
  "laboratory_id" bigint null references public."laboratories"("id") on delete set null,
  "actor_user_id" bigint null references public."users"("id") on delete set null,

  "action" text not null,
  "entity_type" text not null,
  "entity_id" bigint not null,

  "old_value" jsonb null,
  "new_value" jsonb null,
  "created_at" timestamptz not null default now()
);
create index "index_audit_logs_organization_id_created_at" on public."audit_logs"("organization_id", "created_at");
create index "index_audit_logs_entity" on public."audit_logs"("entity_type", "entity_id");
```

### 3.15. Bảng email\_verifications

Lưu mã xác minh gửi tới email của người dùng, kèm thời hạn và trạng thái đã xác minh.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| user\_id | bigint | Người dùng cần xác minh (users.id) |
| email | text | Email đang được xác minh |
| code | varchar(10) | Mã xác minh |
| expires\_at | timestamptz | Thời điểm hết hạn |
| verified | boolean | Đã xác minh, mặc định false |
| created\_at | timestamptz | Thời điểm tạo |

```sql
create table if not exists public."email_verifications" (
  "id" bigint not null generated always as identity primary key,
  "user_id" bigint not null references public."users"("id") on delete cascade,
  "email" text not null,
  "code" varchar(10) not null,
  "expires_at" timestamptz not null,
  "verified" boolean not null default false,
  "created_at" timestamptz not null default now()
);
```

### 3.16. Bảng invalidated\_access\_tokens

Lưu `jti` của các access token đã bị vô hiệu (ví dụ khi đăng xuất). Các bản ghi hết hạn được pg\_cron xóa mỗi giờ.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| jti | text - not null - unique | Mã định danh của token |
| expiry\_date | timestamptz | Thời điểm token hết hạn |

```sql
create table if not exists public."invalidated_access_tokens" (
  "id" bigint not null generated always as identity primary key,
  "jti" text not null unique,
  "expiry_date" timestamptz not null
);
create index "index_invalidated_access_tokens_jti" on public."invalidated_access_tokens"("jti");
create index "index_invalidated_access_tokens_expiry_date" on public."invalidated_access_tokens"("expiry_date");

-- Tự động xóa token hết hạn
select cron.schedule(
  'delete-expired-access-tokens',
  '0 * * * *', -- mỗi giờ
  $$
    delete from public."invalidated_access_tokens"
    where "expiry_date" < now();
  $$
);
```

### 3.17. Bảng refresh\_tokens

Lưu refresh token đã cấp và trạng thái thu hồi. Các bản ghi hết hạn hoặc đã thu hồi được pg\_cron xóa mỗi giờ.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| id | bigint | Khóa chính |
| jti | text - not null - unique | Mã định danh của token |
| expiry\_date | timestamptz | Thời điểm token hết hạn |
| revoked | boolean | Đã thu hồi, mặc định false |

```sql
create table if not exists public."refresh_tokens" (
  "id" bigint not null generated always as identity primary key,
  "jti" text not null unique,
  "expiry_date" timestamptz not null,
  "revoked" boolean not null default false
);
create index "index_refresh_tokens_jti" on public."refresh_tokens"("jti");
create index "index_refresh_tokens_expiry_date" on public."refresh_tokens"("expiry_date");

select cron.schedule(
  'delete-expired-refresh-tokens',
  '0 * * * *', -- mỗi giờ
  $$
    delete from public."refresh_tokens"
    where "expiry_date" < now() or "revoked" = true;
  $$
);
```

### 3.18. Bảng oauth\_authorizations

Lưu tạm thông tin xác thực OAuth (Google, Mezon) theo mã `code` để trao đổi token sau khi đăng nhập. Bản ghi hết hạn hoặc đã dùng được pg\_cron xóa mỗi giờ.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| code | text | Khóa chính |
| origin | text | Nguồn (origin) gửi yêu cầu đăng nhập |
| provider | text | \[GOOGLE, MEZON\] |
| access\_token | text | Access token từ nhà cung cấp |
| refresh\_token | text | Refresh token từ nhà cung cấp |
| expiry\_date | timestamptz | Thời điểm hết hạn |
| used | boolean | Đã sử dụng, mặc định false |

```sql
create table if not exists public."oauth_authorizations" (
  "code" text not null primary key,
  "origin" text not null,
  "provider" text not null check("provider" in ('GOOGLE', 'MEZON')),
  "access_token" text not null,
  "refresh_token" text not null,
  "expiry_date" timestamptz not null,
  "used" boolean not null default false
);
select cron.schedule(
  'delete-expired-oauth-authorizations',
  '0 * * * *', -- mỗi giờ
  $$
    delete from public."oauth_authorizations"
    where "expiry_date" < now() or "used" = true;
  $$
);
```

### 3.19. Bảng user\_settings

Lưu tùy chọn cài đặt hệ thống và danh sách tổ chức đã ghim của từng người dùng để đồng bộ xuyên suốt giữa nhiều thiết bị khi đăng nhập cùng tài khoản.

| Cột | Kiểu dữ liệu | Mô tả |
| --- | --- | --- |
| user\_id | bigint | Khóa chính, đồng thời là khóa ngoại tham chiếu `users.id` (xóa theo cascade) |
| theme\_mode | text | Chủ đề giao diện \[`light`, `dark`, `system`\], mặc định `system` |
| settings | jsonb | Đối tượng JSON chứa các tùy chọn đã chuẩn hóa theo allow-list, mặc định `{}` |
| pinned\_org\_ids | jsonb | Mảng JSON chứa tối đa 100 ID tổ chức đã ghim (không trùng lặp, số nguyên dương), mặc định `[]` |
| version | integer | Bộ đếm phiên bản tăng dần sau mỗi lần cập nhật (`>= 1`), mặc định `1` |
| updated\_at | timestamptz | Thời điểm cập nhật gần nhất |

```sql
create table if not exists public."user_settings" (
  "user_id" bigint not null primary key references public."users"("id") on delete cascade,
  "theme_mode" text not null default 'system' check ("theme_mode" in ('light', 'dark', 'system')),
  "settings" jsonb not null default '{}'::jsonb,
  "pinned_org_ids" jsonb not null default '[]'::jsonb,
  "version" integer not null default 1 check ("version" >= 1),
  "updated_at" timestamptz not null default now()
);
```

## 4. Mô tả chức năng

Mô tả ngắn gọn từng chức năng của hệ thống, gồm các ràng buộc, trạng thái và quy trình xử lý.

### 4.1. Quản lý tổ chức

Thêm, sửa, xóa tổ chức và quản lý thành viên trong tổ chức.

- **Thêm:** nhập tên, mô tả và chế độ truy cập PUBLIC hoặc PRIVATE (mặc định PRIVATE). Mã tổ chức (duy nhất, tối đa 10 ký tự) được hệ thống tự động tạo. Người tạo trở thành Owner.
- **Xem danh sách & tổng quan:**
  - Danh sách tổ chức đã tham gia (`GET /api/organizations/joined`) hỗ trợ phân trang phía server (`page`, `size`, mặc định `0`/`10`, tối đa `100`), tìm kiếm (`keyword`), lọc (`role_group`: `all`/`managed`/`joined`; `privacy`: `PUBLIC`/`PRIVATE`) và sắp xếp (`sort_by`: `name`/`members`/`joined_at`), trả kèm thông tin tóm tắt tổ chức (`organization_description`, `organization_privacy`, `organization_created_at`, thông tin người tạo, `member_count`, `pending_join_request_count`) để giảm số lượng yêu cầu truy vấn từ giao diện.
  - Endpoint tổng quan không gian làm việc cá nhân (`GET /api/organizations/my-summary`) trả các bộ đếm tổng hợp trên toàn hệ thống của người dùng hiện tại (`joined_orgs_count`, `managed_orgs_count`, `member_orgs_count`, `pending_join_requests_count`, `pending_invites_count`, `active_borrows_count`, `overdue_borrows_count`, `total_borrows_count`, `active_bookings_count`, `total_bookings_count`).
  - Endpoint tổng quan tổ chức (`GET /api/organizations/{id}/summary`) cung cấp các bộ đếm tổng hợp (`members_count`, `managers_count`, `regular_members_count`, `labs_count`, `equipments_count`, `pending_bookings_count`, `pending_borrows_count`, `pending_requests_count`, `pending_invites_count`) cùng thông tin vai trò hiện tại (`my_role`, `my_joined_at`) theo đúng phạm vi của thành viên đang truy cập.
  - **Quy chuẩn phân trang chung:** Mọi API trả danh sách có khả năng tăng trưởng dài (tổ chức đã tham gia, thành viên, yêu cầu gia nhập, lời mời, phòng thí nghiệm, người phụ trách phòng, danh mục thiết bị, thiết bị, phiếu mượn thiết bị, phiếu đặt phòng và lịch phòng, thông báo, nhật ký hoạt động) đều phân trang, lọc và tìm kiếm trực tiếp tại tầng CSDL/backend và trả về cấu trúc `PageResponseDto` (`content`, `totalElements`, `totalPages`, `size`, `number`, `first`, `last`, `empty`) bên trong `ResponseDTO.data`. Kích thước trang `size` được giới hạn trong khoảng `1..100` (mặc định `10`, riêng nhật ký hoạt động và lịch phòng mặc định `20`) và luôn có tiêu chí phụ `id DESC` để ổn định thứ tự giữa các trang. Với phiếu mượn thiết bị và đặt phòng, lọc `status` hoặc `statuses` áp dụng trạng thái hiệu lực theo thời gian thực UTC (`PENDING`/`APPROVED` quá `end_at` được coi là `EXPIRED`, `HANDED_OVER` quá `end_at` được coi là `OVERDUE`).
- **Sửa:** Owner và Organization Manager cập nhật thông tin và chế độ truy cập của tổ chức.
- **Xóa:** chỉ Owner được xóa tổ chức.

#### 4.1.1. Yêu cầu tham gia

Người dùng gửi yêu cầu kèm lời nhắn để xin vào tổ chức (PENDING). Mỗi người chỉ có một yêu cầu PENDING tại mỗi tổ chức.

- Owner hoặc Organization Manager duyệt (APPROVED): người dùng trở thành MEMBER.
- Hoặc từ chối kèm lý do (REJECTED).
- Người gửi có thể hủy khi yêu cầu còn PENDING (CANCELLED).
- Danh sách yêu cầu gia nhập hỗ trợ phân trang, lọc theo `status`: theo tổ chức (`GET /api/organizations/{orgId}/join-requests`), các yêu cầu do người dùng gửi (`GET /api/organizations/join-requests/my`), và hộp thư tổng hợp trên tất cả tổ chức người dùng quản lý với vai trò Owner/Organization Manager (`GET /api/organizations/join-requests/managed`).

#### 4.1.2. Lời mời tham gia

Thành viên gửi lời mời tới người dùng khác (PENDING). Mỗi người chỉ có một lời mời PENDING tại mỗi tổ chức.

- Người nhận chấp nhận (APPROVED) hoặc từ chối (REJECTED).
- Người gửi có thể thu hồi khi lời mời còn PENDING (CANCELLED).
- Danh sách lời mời theo tổ chức (`GET /api/organizations/{orgId}/invites`) và lời mời người dùng nhận được (`GET /api/organizations/invites/my`) hỗ trợ phân trang và lọc theo `status`.

#### 4.1.3. Quản lý thành viên

Quản lý danh sách thành viên và vai trò của họ trong tổ chức.

- Mỗi người chỉ có một vai trò trong một tổ chức (OWNER, ORGANIZATION\_MANAGER, LABORATORY\_MANAGER hoặc MEMBER); mặc định là MEMBER khi tham gia.
- Chỉ Owner được bổ nhiệm hoặc miễn nhiệm Organization Manager.
- Owner và Organization Manager quản lý các thành viên còn lại, gồm đổi vai trò, phân công Laboratory Manager và xóa thành viên.
- Khi thành viên bị hạ vai trò từ LABORATORY\_MANAGER xuống MEMBER hoặc bị xóa khỏi tổ chức, các phân công phụ trách phòng thí nghiệm (`laboratory_managers`) của người đó được gỡ bỏ tự động.
- Thành viên có thể tự rời tổ chức.
- Danh sách thành viên (`GET /api/organizations/{orgId}/members`) hỗ trợ phân trang, tìm kiếm (`keyword` theo tên hiển thị/username/email) và lọc theo `role`.

### 4.2. Quản lý phòng thí nghiệm

Thêm, sửa, xóa phòng thí nghiệm thuộc tổ chức và quản lý trạng thái hoạt động của phòng.

- **Thêm:** Owner và Organization Manager tạo phòng với tên, mô tả và vị trí; phòng mới tạo luôn mặc định ở trạng thái `ACTIVE` (không chọn trạng thái khi tạo mới; việc chuyển trạng thái `ACTIVE`/`INACTIVE` thực hiện khi chỉnh sửa hoặc qua thao tác chuyển trạng thái riêng). Mỗi phòng thuộc một tổ chức.
- **Sửa:** Owner, Organization Manager và Laboratory Manager của phòng cập nhật thông tin và đổi trạng thái. Phòng INACTIVE tạm ngừng hoạt động và không nhận đăng ký sử dụng mới.
- **Xóa:** Owner và Organization Manager chỉ xóa phòng khi không còn phiếu mở. Danh mục, thiết bị và các bản ghi liên quan của phòng cũng bị xóa theo.
- **Phạm vi quản lý:** Laboratory Manager chỉ quản lý các phòng được phân công.
- **Tra cứu phân trang:** Danh sách phòng thí nghiệm (`GET /api/organizations/{orgId}/laboratories`) hỗ trợ phân trang, lọc theo `status` và tìm kiếm `keyword` (tên, vị trí, mô tả); danh sách người phụ trách phòng (`GET /api/organizations/{orgId}/laboratories/{labId}/managers`) hỗ trợ phân trang.

#### 4.2.1. Phân công Laboratory Manager

Owner và Organization Manager phân công thành viên có vai trò LABORATORY\_MANAGER phụ trách phòng.

- Một phòng có thể có nhiều người phụ trách; một người có thể phụ trách nhiều phòng. Không phân công trùng cùng một thành viên vào cùng một phòng.
- Hệ thống ghi lại người phân công và thời điểm phân công.
- Gỡ phân công thì người đó không còn quyền quản lý phòng.

### 4.3. Quản lý thiết bị

Thêm, sửa, xóa thiết bị thuộc phòng thí nghiệm và theo dõi số lượng, trạng thái, vị trí của thiết bị.

- **Thêm:** Owner, Organization Manager và Laboratory Manager của phòng thêm thiết bị với tên, mô tả, danh mục, hình thức theo dõi và số lượng. Thiết bị mới tạo luôn mặc định ở trạng thái `AVAILABLE` (không chọn trạng thái khi tạo mới; việc đổi trạng thái `AVAILABLE`/`MAINTENANCE`/`BROKEN` thực hiện trong form chỉnh sửa hoặc theo vòng đời mượn/trả). Hệ thống tự tạo mã QR duy nhất (UUID) cho mỗi thiết bị.
- **Sửa:** cập nhật thông tin, số lượng và trạng thái thiết bị (`AVAILABLE`, `BORROWED`, `MAINTENANCE`, `BROKEN`).
  - Với thiết bị `INDIVIDUAL`: quản lý trạng thái tổng thể (`AVAILABLE`, `MAINTENANCE`, `BROKEN`). Không cho phép chuyển thủ công sang `BORROWED` khi chưa có phiếu đang giữ thiết bị, không cho phép chuyển về `AVAILABLE` hoặc `MAINTENANCE`/`BROKEN` khi đang có phiếu giữ thiết bị (`heldQty > 0`) trước khi xác nhận hoàn trả.
  - Với thiết bị `QUANTITY`: quản lý trạng thái theo **số lượng cụ thể** qua `maintenance_quantity` (đang bảo trì) và `broken_quantity` (hư hỏng), đảm bảo ràng buộc `borrowed_quantity + maintenance_quantity + broken_quantity <= quantity`. Số lượng còn dùng được là `usable_quantity = quantity - maintenance_quantity - broken_quantity`, và số lượng sẵn sàng cho mượn là `available_quantity = max(0, usable_quantity - borrowed_quantity)`. Trạng thái tổng thể `status` tự động suy ra để không khóa các đơn vị còn dùng được: `AVAILABLE` nếu `available_quantity > 0`, ngược lại `BORROWED` nếu `borrowed_quantity > 0`, ngược lại `MAINTENANCE` nếu `maintenance_quantity > 0`, ngược lại `BROKEN` nếu `broken_quantity > 0` (hoặc `AVAILABLE` nếu `quantity == 0`).
  - Mọi thay đổi trạng thái, phân bổ số lượng trạng thái và tổng số lượng đều được ghi vào lịch sử hoạt động.
- **Xóa:** chỉ xóa khi không còn phiếu mở. Xóa thiết bị kéo theo các yêu cầu mượn và điều chuyển liên quan đến thiết bị đó.
- **Tra cứu:** mọi thành viên xem được danh sách và chi tiết thiết bị của tổ chức, phân trang, tìm kiếm (`keyword` theo tên, mô tả, mã QR, tên phòng) và lọc theo phòng (`lab_id`), danh mục (`category_id`), trạng thái (`status`, bao gồm các thiết bị `QUANTITY` có một phần `borrowed_quantity`/`maintenance_quantity`/`broken_quantity`); quét mã QR để mở nhanh thông tin thiết bị. Danh mục thiết bị (`GET /api/organizations/{orgId}/categories` và `GET /api/organizations/{orgId}/laboratories/{labId}/categories`) cũng hỗ trợ phân trang và tìm kiếm `keyword` (`lab_id` tùy chọn trên endpoint cấp tổ chức).
- **Vị trí:** thiết bị thuộc một phòng tại một thời điểm; vị trí thay đổi khi điều chuyển sang phòng khác.

#### 4.3.1. Hình thức theo dõi

Mỗi thiết bị theo dõi theo một trong hai hình thức, chọn khi tạo.

- INDIVIDUAL: theo dõi từng cá thể, số lượng luôn bằng 1 và mỗi cá thể có mã QR riêng.
- QUANTITY: theo dõi theo số lượng cho thiết bị dùng chung nhiều chiếc; số lượng không được âm, hỗ trợ gán số lượng cụ thể đang bảo trì (`maintenance_quantity`) hoặc hư hỏng (`broken_quantity`) để chỉ phần bị hỏng/bảo trì không cho mượn trong khi các đơn vị còn lại vẫn `AVAILABLE`, và khi mượn hoặc điều chuyển không được vượt số lượng khả dụng (`usable_quantity`).

#### 4.3.2. Danh mục thiết bị

Phân loại thiết bị, quản lý riêng theo từng phòng.

- Owner, Organization Manager và Laboratory Manager được phân công phụ trách phòng thêm, sửa, xóa danh mục của phòng đó.
- Tên danh mục không trùng nhau trong cùng một phòng.
- Xóa danh mục không xóa thiết bị; các thiết bị thuộc danh mục đó chuyển sang không có danh mục.

#### 4.3.3. Quản lý và quét mã QR thiết bị

Cung cấp luồng mã QR thực tế cho từng thiết bị để định danh, in tem dán vật lý và thao tác nhanh trên thiết bị.

- **Sinh và hiển thị tem QR:** Mã QR sinh theo chuẩn ISO/IEC 18004, mã hóa liên kết `/qr/{qr_code}` để quét được trực tiếp bằng camera điện thoại hoặc trình quét trong ứng dụng. Hỗ trợ xem, sao chép mã/liên kết, tải ảnh tem QR (PNG) và in tem QR.
- **Quét và tra cứu QR:** Hỗ trợ quét QR thực tế bằng camera trực tiếp, tải ảnh chứa mã QR hoặc nhập mã/liên kết thủ công; hỗ trợ tra cứu theo tổ chức và tra cứu toàn hệ thống (`GET /api/equipments/qr/{qrCode}`) có kiểm tra quyền thành viên của tổ chức chứa thiết bị.
- **Thao tác từ kết quả quét QR:** Thành viên xem chi tiết và tạo yêu cầu mượn thiết bị; quản lý phòng/tổ chức chỉnh sửa thông tin/trạng thái, xem lịch sử hoạt động, và xác nhận bàn giao (`APPROVED -> HANDED_OVER`) hoặc hoàn trả (`HANDED_OVER | OVERDUE -> RETURNED`) trực tiếp.
- **Cấp lại mã QR:** Quản lý phòng/tổ chức có thể cấp lại mã QR mới (`POST /api/organizations/{orgId}/laboratories/{labId}/equipments/{equipmentId}/qr/regenerate`) khi tem cũ bị hỏng hoặc thất lạc; hệ thống tạo UUID mới, vô hiệu hóa mã cũ và ghi nhật ký `EQUIPMENT_QR_REGENERATED`.

### 4.4. Quản lý mượn/trả thiết bị

Quản lý quy trình thành viên đăng ký mượn thiết bị và quản lý xét duyệt, bàn giao, hoàn trả và theo dõi quá hạn.

- **Ràng buộc trạng thái thiết bị khi đăng ký mượn:** chỉ thiết bị thuộc phòng `ACTIVE`, có `quantity > 0`, `available_quantity > 0` và trạng thái `AVAILABLE` mới được tạo yêu cầu mượn mới. Các thiết bị đang ở trạng thái `BORROWED`, `MAINTENANCE` hoặc `BROKEN` đều không thể tạo thêm yêu cầu mượn.
- **Tạo yêu cầu mượn (`-> PENDING`):** mọi thành viên trong tổ chức gửi yêu cầu mượn với số lượng (`quantity > 0`), thời gian bắt đầu (`start_at >= now - 5 phút`) và hạn trả (`end_at > max(start_at, now)`).
- **Kiểm tra khả năng đáp ứng:**
  - Khi **tạo yêu cầu (`createBorrow`)**, hệ thống tính số lượng chiếm dụng đồng thời lớn nhất trong khung giờ. Các phiếu được xét gồm `PENDING` và `APPROVED` (chưa hết hạn và có khoảng `[start_at, end_at)` chồng lấn) cùng các phiếu đang giữ vật lý (`HANDED_OVER`, `OVERDUE`). Phiếu `HANDED_OVER` đã quá `end_at` hoặc `OVERDUE` luôn bị tính là đang chiếm dụng bất kể khung giờ đăng ký mới.
  - Với thiết bị `INDIVIDUAL`: số lượng mượn phải bằng 1; không thể tạo thêm yêu cầu khi thiết bị đang `BORROWED` hoặc đã có phiếu `PENDING`/`APPROVED` trùng khung giờ hay phiếu `HANDED_OVER`/`OVERDUE` chưa hoàn trả.
  - Với thiết bị `QUANTITY`: số lượng chiếm dụng đồng thời lớn nhất trong khung giờ cộng với số lượng yêu cầu không được vượt quá số lượng dùng được `usable_quantity` (`quantity - maintenance_quantity - broken_quantity`).
- **Xét duyệt (`PENDING -> APPROVED` / `REJECTED`):** Owner, Organization Manager hoặc Laboratory Manager được phân công của phòng chứa thiết bị duyệt hoặc từ chối kèm lý do bắt buộc (`reject_reason`). Chỉ duyệt được khi phòng đang `ACTIVE`, thiết bị còn số lượng dùng được (`usable_quantity > 0` và không bị khóa toàn bộ ở `MAINTENANCE`/`BROKEN`), hạn trả `end_at > now`, không mượn ngay khi thiết bị đang `BORROWED` (`start_at <= now` và `equipment.status == BORROWED`), và kiểm tra lại khả năng đáp ứng với các phiếu đã cam kết (`APPROVED`, `HANDED_OVER`, `OVERDUE`).
- **Hủy yêu cầu (`PENDING | APPROVED -> CANCELLED`):** người tạo yêu cầu có thể hủy khi trạng thái là `PENDING` và chưa hết hạn, hoặc khi đã `APPROVED` nhưng chưa đến thời điểm `start_at`. Quản lý có thẩm quyền có thể hủy khi còn hạn và trước khi bàn giao.
- **Bàn giao (`APPROVED -> HANDED_OVER`):** quản lý có thẩm quyền chỉ xác nhận bàn giao trong [start_at, end_at) cho yêu cầu `APPROVED` khi phòng đang `ACTIVE`, hạn trả `end_at > now`, thiết bị không ở `MAINTENANCE`/`BROKEN` và còn đủ số lượng vật lý khả dụng (`usable_quantity - currentlyHeld >= borrow.quantity`). Với thiết bị `INDIVIDUAL` chuyển trạng thái thiết bị sang `BORROWED`; với thiết bị `QUANTITY` cập nhật lại trạng thái tổng thể theo số lượng (`BORROWED` nếu toàn bộ số lượng dùng được đang được giữ và còn lại không có đơn vị nào `AVAILABLE`).
- **Quá hạn** Khi đến end_at, phiếu HANDED_OVER chuyển sang OVERDUE và vẫn giữ thiết bị cho đến khi trả.
- **Hoàn trả (`HANDED_OVER | OVERDUE -> RETURNED`):** quản lý có thẩm quyền xác nhận hoàn trả, ghi nhận `returned_at` và cập nhật lại trạng thái thiết bị (không được chọn `BORROWED`): với `INDIVIDUAL` chuyển về `AVAILABLE`, `MAINTENANCE` hoặc `BROKEN`; với `QUANTITY` cho phép chỉ định số lượng cụ thể cần bảo trì (`maintenance_quantity`) và số lượng hư hỏng (`broken_quantity`) trong số thiết bị được trả (`maintenance_quantity + broken_quantity <= borrow.quantity`), cộng dồn vào `equipments.maintenance_quantity` / `equipments.broken_quantity` và đồng bộ lại trạng thái tổng thể để các đơn vị còn tốt vẫn `AVAILABLE`.
- **Trạng thái kết thúc (`REJECTED`, `CANCELLED`, `RETURNED`, `EXPIRED`):** không cho phép chuyển sang bất kỳ trạng thái nào khác.
- **Tra cứu phân trang:** `GET /api/borrows/my`, `GET /api/organizations/{orgId}/borrows` và `GET /api/organizations/{orgId}/borrows/my` đều hỗ trợ phân trang, tìm kiếm `keyword`, lọc `status` hoặc danh sách `statuses` (theo trạng thái hiệu lực UTC).

### 4.5. Quản lý đăng ký sử dụng phòng thí nghiệm

Quản lý quy trình thành viên đăng ký sử dụng phòng thí nghiệm theo khung giờ và quản lý xét duyệt, nhận phòng, trả phòng và tự động hết hạn.

- **Ràng buộc phòng thí nghiệm:** chỉ phòng thuộc tổ chức đang ở trạng thái `ACTIVE` mới được phép tạo yêu cầu đăng ký sử dụng mới. Phòng `INACTIVE` không nhận đăng ký mới và không cho phép duyệt hoặc nhận phòng.
- **Tạo yêu cầu đăng ký phòng (`-> PENDING`):** mọi thành viên trong tổ chức gửi yêu cầu kèm thời điểm bắt đầu (`start_at >= now - 5 phút`) và thời điểm kết thúc (`end_at > max(start_at, now)`).
- **Kiểm tra trùng lịch:** mỗi phòng thí nghiệm chỉ phục vụ một lượt sử dụng tại cùng một thời điểm. Khi tạo yêu cầu (`PENDING`), hệ thống từ chối nếu khung giờ `[start_at, end_at)` chồng lấn với đơn `PENDING`/`APPROVED` (chưa hết `end_at`) hoặc đơn `IN_USE` chưa trả phòng (đặc biệt nếu đơn `IN_USE` đã quá `end_at` hoặc đơn mới bắt đầu ngay).
- **Xét duyệt (`PENDING -> APPROVED` / `REJECTED`):** Owner, Organization Manager hoặc Laboratory Manager được phân công phụ trách phòng duyệt (kiểm tra lại phòng `ACTIVE`, `end_at > now`, và không trùng lịch với các đơn `APPROVED`/`IN_USE`) hoặc từ chối kèm lý do bắt buộc (`reject_reason`).
- **Hủy yêu cầu (`PENDING | APPROVED -> CANCELLED`):** người tạo có thể hủy khi trạng thái là `PENDING` và chưa hết hạn, hoặc khi đã `APPROVED` nhưng chưa đến thời điểm `start_at`. Quản lý có thẩm quyền có thể hủy khi còn hạn và trước khi nhận phòng.
- **Nhận phòng (`APPROVED -> IN_USE`):** quản lý có thẩm quyền chỉ xác nhận nhận phòng trong [start_at, end_at) khi phòng đang `ACTIVE`, `end_at > now` và không có đơn `IN_USE` nào khác đang chiếm phòng; ghi nhận `started_at`.
- **Trả phòng (`IN_USE -> COMPLETED`):** quản lý có thẩm quyền xác nhận hoàn tất sử dụng phòng và ghi nhận `finished_at`.
- **Hết hạn** Phiếu PENDING và APPROVED chưa nhận chuyển sang EXPIRED khi đến end_at.
- **Trạng thái kết thúc (`REJECTED`, `CANCELLED`, `COMPLETED`, `EXPIRED`):** không cho phép chuyển sang bất kỳ trạng thái nào khác.
- **Tra cứu phân trang:** `GET /api/bookings/my`, `GET /api/organizations/{orgId}/bookings`, `GET /api/organizations/{orgId}/bookings/my` hỗ trợ phân trang, tìm kiếm `keyword`, lọc `status` hoặc `statuses` (theo trạng thái hiệu lực UTC); lịch phòng (`GET /api/organizations/{orgId}/laboratories/{labId}/bookings/schedule`) hỗ trợ phân trang (mặc định `size=20`, sắp xếp `startAt ASC`).

#### Quy tắc chung cho cả hai quy trình

- Backend xác định thời gian theo UTC và dùng khoảng [start_at, end_at). Tại end_at, PENDING và APPROVED chưa nhận hết hiệu lực ngay cả trước khi database cập nhật EXPIRED. IN_USE quá giờ vẫn chiếm phòng đến khi trả. Tác vụ advance_lab_workflows chạy mỗi phút bằng pg_cron hoặc Spring dự phòng, ghi lịch sử và thông báo một lần.
- GET /api/organizations/{orgId}/equipments/{equipmentId}/availability nhận start_at và end_at. Chỉ mở đăng ký khi còn ít nhất một đơn vị hiện có. Số lượng đăng ký tối đa dựa trên cả khung giờ. Phiếu quá hạn chưa trả luôn chiếm số lượng. Máy chủ kiểm tra lại trong giao dịch khi tạo và duyệt.
- Khi số dùng được giảm, bảo toàn thiết bị đang giữ rồi xét lần lượt APPROVED trước PENDING. Trong mỗi nhóm xét created_at và id tăng dần. Chỉ giữ phiếu đáp ứng đủ suốt thời gian còn lại, hủy toàn bộ phiếu thiếu và tiếp tục xét phiếu sau. Phòng chuyển INACTIVE hủy mọi phiếu chưa nhận còn hạn của phòng và thiết bị thuộc phòng.
- Chặn xóa tổ chức, phòng hoặc thiết bị có phiếu mở. Chặn rời hoặc gỡ thành viên đang sử dụng phòng hoặc giữ thiết bị. Nếu được rời thì tự hủy phiếu chưa nhận còn hạn của thành viên trong tổ chức đó.
- Mọi thao tác hủy lưu cancel_reason. Hủy tự động có thông báo và nhật ký. Mỗi phiếu trả về allowed_actions theo quyền và thời gian. Tranh chấp lịch, tồn kho hoặc trạng thái trả HTTP 409.

### 4.6. Thông báo

Thông báo cho người dùng về các sự kiện mượn/trả thiết bị, đăng ký phòng thí nghiệm và trạng thái quá hạn/hết hạn.

- Phát sinh thông báo khi có yêu cầu mượn thiết bị hoặc đăng ký phòng mới (gửi tới các quản lý phụ trách phòng/tổ chức), khi yêu cầu được duyệt/từ chối/hủy bởi quản lý/bàn giao/hoàn trả/nhận phòng/trả phòng, và khi yêu cầu chuyển sang `OVERDUE` hoặc `EXPIRED` (gửi tới người tạo yêu cầu).
- Người dùng xem danh sách thông báo có phân trang (`GET /api/notifications`, hỗ trợ `unread_only`, `page`, `size`), đếm số thông báo chưa đọc và đánh dấu đã đọc từng thông báo hoặc tất cả.

### 4.7. Lịch sử hoạt động

Ghi nhận nhật ký thay đổi trạng thái/số lượng thiết bị và các bước nghiệp vụ mượn/trả thiết bị, đăng ký sử dụng phòng (`BORROW_CREATED`, `BORROW_APPROVED`, `BORROW_REJECTED`, `BORROW_CANCELLED`, `BORROW_HANDED_OVER`, `BORROW_RETURNED`, `BORROW_OVERDUE`, `BORROW_EXPIRED`, `BOOKING_CREATED`, `BOOKING_APPROVED`, `BOOKING_REJECTED`, `BOOKING_CANCELLED`, `BOOKING_STARTED`, `BOOKING_COMPLETED`, `BOOKING_EXPIRED`, `EQUIPMENT_CREATED`, `EQUIPMENT_UPDATED`, `EQUIPMENT_STATUS_CHANGED`, `EQUIPMENT_QUANTITY_CHANGED`, `EQUIPMENT_QR_REGENERATED`, `EQUIPMENT_DELETED`).

- Owner và Organization Manager xem toàn bộ lịch sử trong tổ chức.
- Laboratory Manager xem lịch sử thuộc các phòng được phân công phụ trách.
- Danh sách lịch sử (`GET /api/organizations/{orgId}/audit-logs`) hỗ trợ phân trang đầy đủ (`page`, `size` mặc định `20`, tối đa `100`) cùng các bộ lọc `lab_id`, `entity_type`, `entity_id` thay vì cắt cứng 50/100 bản ghi gần nhất.

### 4.8. Cài đặt hệ thống

Cung cấp màn hình `/settings` cho phép mỗi người dùng tùy chỉnh trải nghiệm sử dụng ứng dụng và **đồng bộ giữa nhiều thiết bị thông qua tài khoản** (`GET /api/users/me/settings`, `PUT /api/users/me/settings`, `DELETE /api/users/me/settings`). Dữ liệu được lưu song song tại `localStorage` (khóa `hikarilab_ui_settings`, `lg-theme`, `hikarilab_pinned_orgs`, `hikarilab_settings_owner_id`) để áp dụng tức thì trước khi render và tại bảng `user_settings` ở backend. Khi mất mạng, ứng dụng vẫn hoạt động với bản lưu cục bộ và tự động thử đồng bộ lại khi có kết nối. Mọi endpoint đều yêu cầu xác thực JWT, cô lập tuyệt đối theo `user_id` hiện tại và không ảnh hưởng tới quyền hạn RBAC nghiệp vụ.

- **Giao diện & Trợ năng:** chủ đề màu (`light`, `dark`, `system`), màu nhấn đạt độ tương phản WCAG AA+ (`cobalt`, `teal`, `indigo`, `slate`, hoặc `custom` với bộ chọn màu thủ công `customAccentHex` chuẩn `#RRGGBB` — backend kiểm tra regex hợp lệ và frontend tự cân chỉnh độ sáng chữ/liên kết đạt tương phản `>= 4.5:1` theo chủ đề sáng/tối), cỡ chữ giao diện (`sm`, `md`, `lg`), mật độ bảng dữ liệu (`compact`, `default`, `comfy`), chế độ tăng độ tương phản cao, giảm hiệu ứng chuyển động, bố cục danh sách tổ chức mặc định (danh sách/lưới thẻ) và trạng thái mở sẵn thanh điều hướng trên máy tính.
- **Điều hướng & Danh sách:** trang mở mặc định sau khi đăng nhập trực tiếp (`/`, `/borrows`, `/bookings`, `/requests`, `/invites`), số mục mặc định mỗi trang (`10`, `20`, `50`), thứ tự sắp xếp và bộ lọc vai trò tổ chức mặc định, phạm vi mặc định của phiếu mượn/đặt phòng trong tổ chức (`AUTO` theo vai trò hoặc `MINE` chỉ của tôi), bật/tắt huy hiệu yêu cầu chờ duyệt (áp dụng đồng nhất trên thanh điều hướng, dải cảnh báo và thẻ tổ chức), bật/tắt bộ đếm mục trên thanh điều hướng và phím tắt tìm kiếm nhanh `Ctrl/Cmd + K`.
- **Định dạng ngày giờ:** chọn định dạng ngày (`dd/MM/yyyy`, `MM/dd/yyyy`, `yyyy-MM-dd`) và định dạng giờ (`24h`, `12h`) kèm xem trước trực tiếp; áp dụng thống nhất trên các bảng, thẻ, lời mời, hộp thông báo và lịch sử hoạt động.
- **Mượn/Trả, Đặt phòng & Mã QR:** độ trễ thời điểm bắt đầu mặc định (`+15/+30/+60` phút), thời lượng đặt phòng mặc định (`1/2/4/8` giờ), thời lượng mượn thiết bị mặc định (`2/4/24/72/168` giờ), tùy chọn hỏi xác nhận trước khi hủy phiếu/yêu cầu của bản thân (mặc định bật), chế độ mở mặc định của trình quét QR (`camera`, `image`, `manual`), mức sửa lỗi khi tạo/in tem QR (`M`, `Q`, `H`), hiển thị mã UUID trên tem QR và phản hồi âm thanh/rung khi quét thành công.
- **Thông báo & Đồng bộ dữ liệu:** thời lượng tự đóng thông báo nhanh toast (`3s`, `5s`, `8s` hoặc giữ lại), lọc mặc định thông báo chưa đọc, chu kỳ kiểm tra thông báo mới (`0/15/30/60/120` giây), chu kỳ tự làm mới dữ liệu danh sách (`0/30/60/120/300` giây), tạm dừng đồng bộ khi tab trình duyệt ẩn và thông báo màn hình trình duyệt (tùy chọn bật được đồng bộ theo tài khoản, còn quyền `Notification.permission` được cấp riêng trên từng thiết bị).
- **Dữ liệu cục bộ, Bảo mật phiên & Môi trường:** xem thống kê và xóa bộ nhớ đệm truy vấn tạm thời (có hộp thoại xác nhận), quản lý danh sách tổ chức đã ghim (đồng bộ qua `pinned_org_ids`, bỏ ghim tất cả có hộp thoại xác nhận), xuất/nhập cấu hình JSON (có kiểm tra và chuẩn hóa giá trị hợp lệ trước khi áp dụng và đẩy lên tài khoản), khôi phục mặc định (có hộp thoại xác nhận, mặc định giữ nguyên tổ chức đã ghim), trạng thái đồng bộ tài khoản (phiên bản, lần đồng bộ gần nhất, nút đồng bộ ngay), xem trạng thái phiên đăng nhập hiện tại (phương thức xác thực, xác thực email, hạn Access Token) kèm nút làm mới phiên, lối tắt hồ sơ/đổi mật khẩu, đăng xuất (có hộp thoại xác nhận) và kiểm tra khả năng trình duyệt (Camera QR, Web Notifications, Web Audio, Clipboard, LocalStorage, nguồn kết nối API).
- **Quy tắc đồng bộ & an toàn dữ liệu:**
  - Backend kiểm tra chặt `theme_mode` (trả HTTP 400 nếu sai), lọc `settings` theo allow-list (bỏ qua khóa lạ hoặc sai kiểu/giá trị), loại trùng và giới hạn `pinned_org_ids` tối đa 100 phần tử dương.
  - `PUT /api/users/me/settings` thực hiện upsert theo kiểu gộp khóa hợp lệ vào cấu hình hiện có và tăng `version` đơn điệu.
  - Lần đăng nhập đầu tiên khi server chưa có bản ghi (`version = 0`): chỉ đẩy cài đặt cục bộ lên nếu trình duyệt đang thuộc cùng tài khoản (hoặc chưa gắn tài khoản trước đó) để tránh rò rỉ tùy chọn giữa hai người dùng khác nhau trên máy dùng chung.
  - Hỗ trợ tìm kiếm nhanh cài đặt theo từ khóa và lọc theo nhóm danh mục; mọi thiết lập đều được áp dụng ngay lập tức.
