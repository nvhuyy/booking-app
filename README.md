# Booking App

Ứng dụng đặt lịch dịch vụ gồm frontend React và REST API NestJS. PostgreSQL lưu
tài khoản, dịch vụ và lịch đặt; quyền truy cập được phân theo vai trò
`CUSTOMER`, `STAFF` và `ADMIN`.

## Chạy bằng Docker Compose

Yêu cầu Docker Engine và Docker Compose v2.

1. Tạo file môi trường và đổi các giá trị mẫu, đặc biệt là mật khẩu database
   và `JWT_SECRET`:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Build và khởi động các dịch vụ:

   ```powershell
   docker compose up --build -d
   ```

   Compose khởi động PostgreSQL, chạy migration, đợi backend khỏe mạnh rồi mới
   khởi động frontend.

3. Truy cập:

   - Frontend: <http://localhost:3001>
   - Backend API: <http://localhost:5001/api>
   - Swagger UI: <http://localhost:5001/docs>

Seed dữ liệu mẫu trong môi trường phát triển:

```powershell
docker compose exec backend node dist/database/seed.js
```

Tài khoản seed dùng chung mật khẩu `123`:

| Vai trò | Email |
| --- | --- |
| ADMIN | `admin@example.com` |
| STAFF | `staff@example.com` |
| CUSTOMER | `customer1@example.com`, `customer2@example.com` |

**Chỉ dùng tài khoản và mật khẩu seed để phát triển/thử nghiệm. Không dùng
chúng trong môi trường thật.** Script seed không chạy khi `NODE_ENV=production`.

Một số lệnh hữu ích:

```powershell
docker compose ps
docker compose logs -f backend
docker compose up --build -d
docker compose down
```

`docker compose down` giữ lại dữ liệu PostgreSQL trong volume. Chỉ dùng
`docker compose down -v` khi chủ động muốn xóa cả dữ liệu database.

### Cấu hình môi trường

Các giá trị mẫu được khai báo trong [.env.example](./.env.example):

| Biến | Ý nghĩa |
| --- | --- |
| `DB_USERNAME`, `DB_PASSW`, `DB_NAME` | Tài khoản và database PostgreSQL |
| `DB_HOST`, `DB_PORT` | Địa chỉ database; Compose dùng `postgres:5432` bên trong network |
| `POSTGRES_PORT` | Port PostgreSQL mở trên máy host, mặc định `5431` |
| `BE_PORT` | Port backend trong Docker và trên máy host, mặc định `5001` |
| `FRONTEND_PORT` | Port frontend trên máy host, mặc định `3001` |
| `FRONTEND_URL` | Origin frontend được backend cho phép qua CORS |
| `VITE_API_BASE_URL` | URL API frontend sử dụng; mặc định `/api` để đi qua Nginx |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | Máy chủ SMTP; dùng `SMTP_SECURE=true` khi nhà cung cấp yêu cầu TLS trực tiếp |
| `SMTP_USER`, `SMTP_PASS` | Thông tin xác thực SMTP; cần cấu hình đồng thời nếu máy chủ yêu cầu đăng nhập |
| `SMTP_FROM` | Địa chỉ người gửi email đặt lại mật khẩu |
| `JWT_SECRET` | Khóa ký access token; hãy thay bằng giá trị ngẫu nhiên đủ mạnh |
| `NODE_ENV` | Chế độ chạy; dùng `production` khi triển khai thật |

Frontend được build thành static files và phục vụ bằng Nginx. Nginx chuyển tiếp
các request `/api/` đến backend; vì vậy frontend và API dùng cùng origin. Khi
triển khai công khai, đặt frontend sau HTTPS reverse proxy và chạy với
`NODE_ENV=production` để cookie refresh được đặt cờ `Secure`.

## Chạy từng ứng dụng khi phát triển

Có thể chạy PostgreSQL bằng Compose, còn backend và frontend chạy trực tiếp trên
máy:

```powershell
docker compose up -d postgres
```

Trong `.env`, đặt `DB_HOST=localhost` và `DB_PORT=5431` cho backend chạy ngoài
Docker. Giữ `BE_PORT=5001`, `FRONTEND_URL=http://localhost:3001` và các thông tin
database còn lại phù hợp với cấu hình PostgreSQL.

Terminal backend:

```powershell
Set-Location backend
npm ci
npm run migration:run
npm run start:dev
```

Terminal frontend:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Vite phục vụ frontend tại <http://localhost:3001> và proxy `/api` đến backend
tại port `5001`.

Để nạp dữ liệu mẫu khi chạy backend trực tiếp:

```powershell
Set-Location backend
npm run seed
```

Lệnh seed chỉ dành cho phát triển; mật khẩu mẫu trong source là `123`.

## Chức năng

### Khách hàng

- Duyệt danh sách dịch vụ, tìm kiếm và lọc theo giá/thời lượng; sắp xếp và phân
  trang kết quả.
- Tạo tài khoản khách hàng, đăng nhập và đặt dịch vụ theo thời gian, số lượt
  cùng ghi chú. Tổng tiền được tính theo giá dịch vụ và số lượt; số lượt không
  được vượt quá sức chứa của dịch vụ.
- Booking mới ở trạng thái `PENDING_PAYMENT` và giữ chỗ tối đa 15 phút. Khách
  hàng có thể xem lịch sử, lọc theo trạng thái/khoảng ngày và xem thông tin từng
  booking.

### Nhân viên và quản trị viên

- Xem booking theo dịch vụ và lọc theo trạng thái/khoảng ngày.
- Xác nhận thanh toán thủ công bằng mã giao dịch và số tiền khớp với booking;
  backend cũng cung cấp endpoint nhận webhook thanh toán.
- Hủy booking đang `PENDING_PAYMENT` hoặc `CONFIRMED`.
- Xem thống kê lượt đặt, doanh thu và trạng thái theo ngày, tháng, dịch vụ.

### Quản trị viên

- Thêm dịch vụ từ trang chủ; chỉnh sửa hoặc bật/tắt dịch vụ trong trang chi tiết.
  Chỉ `ADMIN` được quản lý dịch vụ. Dịch vụ tắt được ẩn khỏi khách hàng và không
  nhận booking mới, nhưng vẫn giữ lịch sử booking.
- Tạo tài khoản `STAFF` hoặc `ADMIN`, tìm kiếm/lọc danh sách người dùng.
- Bật/tắt tài khoản người dùng. Tài khoản bị tắt không thể đăng nhập và các
  phiên refresh hiện có bị thu hồi; không thể tự vô hiệu hóa tài khoản đang dùng.

## Xác thực và phân quyền

- Đăng ký công khai chỉ tạo tài khoản `CUSTOMER`. Tài khoản `STAFF` và `ADMIN`
  được tạo bởi quản trị viên.
- Mật khẩu được hash; API trả access token JWT và đặt refresh token trong cookie
  `HttpOnly`. Access token có thời hạn 15 phút; cookie refresh có `maxAge` 7
  ngày và token được xoay vòng mỗi lần sử dụng.
- Người dùng có thể yêu cầu email đặt lại mật khẩu. Liên kết dùng một lần, hết
  hạn sau 30 phút; sau khi đặt lại, các phiên refresh hiện có bị thu hồi. Cần
  cấu hình SMTP để gửi email.
- Frontend giữ access token trong bộ nhớ và gửi token bằng header `Authorization:
  Bearer`. Khi API trả `401`, client tự thử refresh bằng cookie rồi gửi lại
  request; nếu refresh thất bại, trạng thái đăng nhập được xóa.
- Đăng xuất thu hồi phiên hiện tại. Chức năng “đăng xuất mọi thiết bị” thu hồi
  tất cả phiên của tài khoản; quản trị viên cũng có thể thu hồi phiên của người
  dùng khác.
- Backend kiểm tra quyền ở API: `CUSTOMER` tạo/xem booking của chính mình;
  `STAFF` quản lý booking và thống kê; `ADMIN` có quyền quản lý booking và tài
  khoản người dùng. Ẩn/hiện điều hướng trên frontend không thay thế kiểm tra
  quyền phía backend.
- Bộ lưu refresh token mặc định là in-memory: khởi động lại backend sẽ làm mất
  các phiên refresh và không phù hợp để chia sẻ giữa nhiều backend instance.
