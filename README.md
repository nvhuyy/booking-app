# Booking App (HealthSpa)

Ứng dụng đặt lịch dịch vụ spa & chăm sóc sức khỏe gồm frontend React và REST API
NestJS. PostgreSQL lưu trữ người dùng, dịch vụ, lịch đặt, token xác thực và phiên
làm việc; quyền truy cập được phân theo vai trò `CUSTOMER`, `STAFF` và `ADMIN`.

## Công nghệ sử dụng

- **Backend:** NestJS 12, TypeORM, PostgreSQL 16, `@nestjs/authentication`,
  `@nestjs/authorization`, `@nestjs/schedule`, `@nestjs/swagger`, Nodemailer,
  Vitest, oxlint.
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, shadcn/ui (Radix
  UI), TanStack React Query, React Router 8, Zustand, Recharts, Axios, Orval
  (tự sinh client & hooks từ Swagger `/docs-json`).

## Chạy bằng Docker Compose

Yêu cầu Docker Engine và Docker Compose v2.

1. Tạo file môi trường và đổi các giá trị mẫu, đặc biệt là mật khẩu database,
   `JWT_SECRET` và cấu hình SMTP:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Build và khởi động các dịch vụ:

   ```powershell
   docker compose up --build -d
   ```

   Compose khởi động PostgreSQL, chạy TypeORM migration (`migrate`), đợi backend
   khỏe mạnh rồi mới khởi động frontend.

3. Truy cập:

   - Frontend: <http://localhost:3001>
   - Backend API: <http://localhost:5001/api>
   - Swagger UI: <http://localhost:5001/docs>

### Dữ liệu mẫu (Seed)

Nạp dữ liệu mẫu trong môi trường phát triển (gồm 4 tài khoản và 15 dịch vụ mẫu
từ `backend/src/database/seed-data/`):

```powershell
docker compose exec backend node dist/database/seed.js
```

Tài khoản seed dùng chung mật khẩu `123` (các tài khoản `CUSTOMER` seed được
đánh dấu đã xác minh email sẵn để đăng nhập ngay):

| Vai trò | Email |
| --- | --- |
| ADMIN | `admin@example.com` |
| STAFF | `staff@example.com` |
| CUSTOMER | `nguyenvhuy2005@gmail.com`, `customer2@example.com` |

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
| `FRONTEND_URL` | Origin frontend được backend cho phép qua CORS và dùng tạo link xác minh/đặt lại mật khẩu |
| `VITE_API_BASE_URL` | URL API frontend sử dụng; mặc định `/api` để đi qua Nginx |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | Máy chủ SMTP; dùng `SMTP_SECURE=true` khi nhà cung cấp yêu cầu TLS trực tiếp |
| `SMTP_USER`, `SMTP_PASS` | Thông tin xác thực SMTP; cần cấu hình đồng thời nếu máy chủ yêu cầu đăng nhập |
| `SMTP_FROM` | Địa chỉ người gửi email xác minh tài khoản và đặt lại mật khẩu |
| `JWT_SECRET` | Khóa ký access token; hãy thay bằng giá trị ngẫu nhiên đủ mạnh |
| `NODE_ENV` | Chế độ chạy; dùng `production` khi triển khai thật |

> **Lưu ý về SMTP:** Luồng tự đăng ký khách hàng (`POST /api/auth/register`),
> gửi lại email xác minh và quên mật khẩu yêu cầu cấu hình đầy đủ `SMTP_HOST`,
> `SMTP_PORT` và `SMTP_FROM`.

Frontend được build thành static files và phục vụ bằng Nginx. Nginx chuyển tiếp
các request `/api/` đến backend; vì vậy frontend và API dùng cùng origin. Khi
triển khai công khai, đặt frontend sau HTTPS reverse proxy và chạy với
`NODE_ENV=production` để cookie refresh được đặt cờ `Secure` và `SameSite=Strict`.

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

Một số script phát triển hữu ích khác:

```powershell
# Backend (trong thư mục backend/)
npm test              # Chạy unit tests (Vitest)
npm run test:e2e      # Chạy e2e tests
npm run lint          # Kiểm tra lint bằng oxlint

# Frontend (trong thư mục frontend/)
npm run lint          # Kiểm tra lint bằng ESLint
npm run build         # Type-check và build production
npm run api:generate  # Sinh lại API client & hooks bằng Orval khi backend đang chạy
```

## Chức năng chi tiết

### Duyệt và tìm kiếm dịch vụ (Công khai)

- Xem danh sách dịch vụ đang hoạt động (`isActive = true`) tại trang chủ (`/`),
  hiển thị ảnh đại diện, tên dịch vụ, thời lượng mỗi lượt (phút), sức chứa tối
  đa đồng thời và giá mỗi người (VNĐ).
- Tìm kiếm theo tên dịch vụ (không phân biệt hoa thường), lọc theo khoảng giá
  (`minPrice`, `maxPrice`) và khoảng thời lượng (`minSessionMinutes`,
  `maxSessionMinutes`).
- Sắp xếp theo tên hoặc giá (`ASC`/`DESC`; API hỗ trợ thêm `createdAt`) và phân
  trang (mặc định 9 dịch vụ/trang trên giao diện).

### Khách hàng (`CUSTOMER`)

- **Đăng ký & xác minh email:** Khách hàng tự đăng ký qua giao diện đăng nhập/đăng
  ký. Hệ thống gửi email chứa liên kết xác minh (`/verify-email?token=...`, hiệu
  lực 24 giờ); tài khoản `CUSTOMER` chưa xác minh email sẽ bị từ chối đăng nhập
  (`403`). Có thể yêu cầu gửi lại email xác minh (giới hạn chờ 60 giây giữa hai
  lần gửi).
- **Đặt lịch dịch vụ (`/booking/:serviceId`):**
  - Chọn thời điểm bắt đầu ở tương lai, số lượt/số người (`1` đến
    `min(100, capacity)`) và ghi chú tùy chọn (tối đa 1000 ký tự).
  - Backend khóa bản ghi dịch vụ (`FOR UPDATE`) trong transaction, cập nhật các
    trạng thái quá hạn/hoàn thành trước khi kiểm tra, tính `endTime = startTime
    + sessionMinutes` và dùng thuật toán sweep-line trên các booking `CONFIRMED`
    cùng `PENDING_PAYMENT` còn hạn để đảm bảo tổng số slot đồng thời không vượt
    quá `capacity`.
  - Hệ thống lưu snapshot giá (`priceAtBooking = basePrice * numBookingSlot`) và
    thời lượng (`sessionMinutesAtBooking`) tại thời điểm đặt để việc chỉnh sửa
    dịch vụ sau này không làm sai lệch đơn cũ.
  - Booking mới có trạng thái `PENDING_PAYMENT` và giữ chỗ trong **15 phút**
    (`expiresAt`).
- **Lịch sử đặt lịch (`/my-bookings`):** Xem danh sách booking của chính mình,
  lọc theo trạng thái và khoảng ngày (`from`, `to`), phân trang.

### Nhân viên và quản trị viên (`STAFF`, `ADMIN`)

- **Quản lý lịch đặt theo dịch vụ (`/services/:serviceId`):**
  - Xem danh sách booking thuộc dịch vụ, lọc theo trạng thái và khoảng ngày
    (`from`, `to`), phân trang và mở hộp thoại chi tiết từng booking (email
    khách hàng, thời gian tạo/bắt đầu/kết thúc, hạn thanh toán, số người, thời
    lượng, tổng tiền, mã giao dịch, ghi chú, trạng thái).
- **Xác nhận thanh toán & Webhook:**
  - Xác nhận thủ công (`PATCH /api/bookings/:id/confirm`) bằng cách nhập mã giao
    dịch (`transactionId`) và số tiền khớp với `priceAtBooking`.
  - Endpoint webhook công khai (`POST /api/webhooks/payment`) dùng chung luồng
    xác nhận để cổng thanh toán tự động xác nhận đơn (`WEBHOOK`).
  - Xử lý idempotent khi nhận lại cùng cặp `bookingId` + `transactionId` đã xác
    nhận; từ chối nếu mã giao dịch đã dùng cho booking khác (`409 Conflict`), số
    tiền không khớp (`400 Bad Request`) hoặc đơn đã quá hạn thanh toán (`EXPIRED`).
- **Hủy booking (`PATCH /api/bookings/:id/cancel`):** Hủy booking đang ở trạng
  thái `PENDING_PAYMENT` hoặc `CONFIRMED`, giải phóng ngay sức chứa khung giờ.
- **Vòng đời trạng thái booking:** Gồm `PENDING_PAYMENT` (Chờ thanh toán),
  `CONFIRMED` (Đã xác nhận), `COMPLETED` (Hoàn thành), `EXPIRED` (Hết hạn),
  `CANCELLED` (Đã hủy) và `NO_SHOW` (Không đến). Hệ thống tự động cập nhật lười
  (lazy update) `PENDING_PAYMENT` → `EXPIRED` khi quá `expiresAt` và
  `CONFIRMED` → `COMPLETED` khi qua `endTime`.
- **Thống kê đặt lịch (`/statistics`):**
  - Chỉ số tổng quan: tổng lượt đặt, tổng số slot, doanh thu ghi nhận
    (`CONFIRMED` + `COMPLETED`), giá trị trung bình mỗi đơn đã xác nhận, tỷ lệ
    xác nhận/hoàn thành, doanh thu chờ thanh toán (`PENDING_PAYMENT`) và số đơn
    hủy/hết hạn.
  - Bộ lọc: khoảng ngày (`from`, `to`), tháng (`YYYY-MM`), trạng thái và dịch vụ
    cụ thể (tổng hợp theo múi giờ `Asia/Ho_Chi_Minh`).
  - Trực quan hóa bằng Recharts: biểu đồ theo ngày và theo tháng (chuyển đổi
    giữa Lượt đặt, Doanh thu, Số slot), biểu đồ tròn phân bố theo trạng thái và
    bảng so sánh hiệu suất giữa các dịch vụ.

### Quản trị viên (`ADMIN`)

- **Quản lý dịch vụ:**
  - Trang chủ hiển thị cả dịch vụ đang hoạt động lẫn dịch vụ đã khóa thông qua
    endpoint riêng cho quản trị (`GET /api/services/manage`).
  - Tạo dịch vụ mới từ trang chủ (`POST /api/services`); chỉnh sửa thông tin
    (`PATCH /api/services/:id`), tạm khóa/kích hoạt lại (`PATCH
    /api/services/:id/active`) và xóa vĩnh viễn (`DELETE /api/services/:id`) tại
    trang chi tiết dịch vụ.
  - Dịch vụ bị tạm khóa được ẩn khỏi khách hàng và không nhận booking mới nhưng
    vẫn giữ nguyên lịch sử đặt lịch. Thao tác xóa vĩnh viễn sẽ bị từ chối (`409
    Conflict`) nếu dịch vụ đã có booking liên quan.
- **Quản lý người dùng (`/users`):**
  - Tìm kiếm theo email, lọc theo vai trò (`ADMIN`, `STAFF`, `CUSTOMER`) và
    phân trang.
  - Tạo mới tài khoản nhân viên (`STAFF`) qua `POST /api/users` (màn hình quản trị
    tạo tài khoản mới với vai trò `STAFF`; tài khoản `STAFF` có thể đăng nhập
    ngay mà không cần bước xác minh email).
  - Bật/tắt trạng thái hoạt động của tài khoản (`PATCH /api/users/:id/active`).
    Khi vô hiệu hóa tài khoản, toàn bộ phiên refresh của người dùng bị thu hồi
    ngay và tài khoản không thể đăng nhập lại.
  - Thu hồi toàn bộ phiên đăng nhập của một người dùng (`POST
    /api/users/:id/logout-all`).
  - Xóa vĩnh viễn tài khoản (`DELETE /api/users/:id`). Không thể tự vô hiệu hóa
    hoặc tự xóa tài khoản đang đăng nhập; không thể xóa người dùng vẫn còn lịch
    đặt liên quan (`409 Conflict`).

## Xác thực, phiên đăng nhập và phân quyền

- **Đăng ký & xác minh:** Đăng ký công khai (`POST /api/auth/register`) chỉ tạo
  tài khoản `CUSTOMER` và gửi liên kết xác minh email một lần (hash SHA-256,
  hết hạn sau 24 giờ, cooldown gửi lại 60 giây).
- **Chính sách mật khẩu mạnh:** Áp dụng khi đăng ký, đặt lại mật khẩu, đổi mật
  khẩu và tạo nhân viên — độ dài 12–128 ký tự, gồm ít nhất 1 chữ thường, 1 chữ
  hoa, 1 chữ số và 1 ký tự đặc biệt.
- **Đổi mật khẩu & đặt lại mật khẩu:**
  - Người dùng đang đăng nhập có thể đổi mật khẩu qua menu tài khoản
    (`POST /api/auth/change-password`).
  - Người dùng quên mật khẩu có thể yêu cầu email đặt lại mật khẩu (`POST
    /api/auth/forgot-password`); liên kết dùng một lần, hết hạn sau **30 phút**.
    Sau khi đặt lại mật khẩu (`POST /api/auth/reset-password`), tất cả phiên
    refresh hiện có của tài khoản bị thu hồi.
- **Access token & Refresh token:**
  - Mật khẩu được hash bằng scrypt (tự động rehash khi đăng nhập nếu độ khó thay
    đổi).
  - API cấp JWT access token có thời hạn **10 phút** và đặt refresh token trong
    cookie `HttpOnly` (`path: /api/auth`, `maxAge: 7 ngày`, `sameSite: strict` ở
    production / `lax` ở development, `secure: true` khi `NODE_ENV=production`).
  - Mỗi access token đều được xác thực lại trạng thái `isActive` của người dùng
    trong database nên tài khoản bị khóa bị từ chối ngay.
  - Refresh token được xoay vòng mỗi lần sử dụng và lưu trữ bền vững trong
    PostgreSQL (`refresh_token_families` và `refresh_tokens`), kèm cron job dọn
    các family hết hạn lúc 03:00 mỗi ngày. Nếu phát hiện refresh token đã dùng bị
    sử dụng lại, toàn bộ token family đó bị thu hồi.
  - Frontend lưu access token trong bộ nhớ và gửi qua header `Authorization:
    Bearer`. Khi gặp lỗi `401`, client tự gọi `/api/auth/refresh` (xếp hàng các
    request đồng thời) rồi thử lại request ban đầu; nếu refresh thất bại, trạng
    thái đăng nhập được xóa.
- **Đăng xuất:** `POST /api/auth/logout` thu hồi token family của phiên hiện tại;
  `POST /api/auth/logout-all` thu hồi toàn bộ phiên của tài khoản đang đăng nhập.
- **Phân quyền ở API:** Sử dụng `BookingsPolicy` và `UsersPolicy` phía backend:
  `CUSTOMER` chỉ tạo và xem booking của chính mình; `STAFF` quản lý booking và
  xem thống kê; `ADMIN` có toàn quyền quản lý booking, thống kê, dịch vụ và tài
  khoản người dùng. Ẩn/hiện trên frontend không thay thế kiểm tra quyền tại API.
