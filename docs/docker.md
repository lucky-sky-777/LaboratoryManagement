# Chạy bằng Docker Compose

**Trước khi nâng cấp backend**, dừng phiên bản cũ, sao lưu database và chạy
[workflow.sql](../Backend/src/main/resources/db/workflow.sql) trên PostgreSQL đã có schema dự án.
Tài khoản thực thi cần quyền tạo extension btree_gist. Nếu migration báo xung đột,
đối chiếu các ID được liệt kê và xử lý dữ liệu trước khi chạy lại. Script không tự xóa phiếu.
Khi triển khai mới, chạy schema.sql sau các bảng nền rồi chạy workflow.sql.
Backend yêu cầu các cột cancel_reason và hàm advance_lab_workflows().

Mở Docker Desktop và chạy lệnh sau từ thư mục chứa `compose.yaml`.

```sh
docker compose up -d --build
docker compose logs -f backend
```

Khi Spring Boot báo đã khởi động, mở [frontend](http://localhost:5173).
Nginx chuyển các yêu cầu `/api/` tới `backend:8080`. Có thể gọi backend
trực tiếp qua `http://localhost:8080`. Cả hai cổng chỉ mở trên máy hiện tại.

## Cấu hình

Backend đọc `Backend/src/main/resources/application.properties` qua
mount chỉ đọc. Mặc định ứng dụng kết nối Supabase hiện có. Khi khởi động,
`DatabaseSchemaConfig` có thể cập nhật bảng thiết bị và tác vụ định kỳ.
Để dùng PostgreSQL riêng, chuẩn bị sẵn schema và đặt `SPRING_DATASOURCE_URL`,
`SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` trong môi trường
hoặc file `.env` cạnh `compose.yaml`. Nếu PostgreSQL chạy trên máy chủ Docker
Desktop, dùng `host.docker.internal` trong URL JDBC.

Compose nhận các biến `MAIL_USERNAME`, `MAIL_PASSWORD`, `GOOGLE_*` và
`MEZON_*` được liệt kê trong `compose.yaml` từ cùng nguồn. Cần điền thông tin
tương ứng để gửi email hoặc đăng nhập qua OAuth. Giữ file `.env` ngoài Git.

Sau khi sửa mã nguồn, chạy lại `docker compose up -d --build`.
Dừng và gỡ hai container bằng `docker compose down`.
