# HƯỚNG DẪN CÀI ĐẶT TalkBuddyNTU

Mã nguồn: https://github.com/khng410/TalkBuddyNTU

Không cần cài đặt nếu chỉ muốn dùng thử: truy cập https://talkbuddyntu.com và đăng nhập bằng tài khoản `@ntu.edu.vn`.

Tài liệu gồm hai phần: [chạy trên máy cá nhân](#phần-a-chạy-trên-máy-cá-nhân) và [đưa lên mạng](#phần-b-đưa-lên-mạng).

---

## Phần A. Chạy trên máy cá nhân

### A.1. Phần mềm cần có

| Phần mềm | Phiên bản | Dùng để |
|---|---|---|
| Node.js | 22 | Chạy website |
| Docker Desktop | Mới nhất, đang mở | Chạy CSDL và máy chủ video |
| Git | Bất kỳ | Tải mã nguồn |
| Trình duyệt | Chrome, Edge, Safari hoặc Firefox | Sử dụng |

Lần chạy đầu cần mạng và tải khá nhiều dữ liệu (thư viện và ảnh Docker).

Các lệnh dưới đây viết cho macOS và Linux. Trên Windows dùng PowerShell và thay `$PWD` bằng `${PWD}`.

### A.2. Tải mã nguồn

```sh
git clone https://github.com/khng410/TalkBuddyNTU.git
cd TalkBuddyNTU
npm install
cp .env.example .env.local
```

### A.3. Tạo khoá đăng nhập Google

Website chỉ đăng nhập bằng Google, nên bước này bắt buộc để đăng nhập.

1. Mở https://console.cloud.google.com, tạo một dự án.
2. Cấu hình màn hình đồng ý (consent screen): loại "External", quyền `openid`, `email`, `profile`, rồi bấm xuất bản (publish).
3. Tạo "OAuth client ID", loại "Web application".
4. Thêm địa chỉ chuyển hướng: `http://127.0.0.1:54321/auth/v1/callback`
5. Ghi hai giá trị vào `.env.local`:

```
SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=<Client ID>
SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=<Client secret>
```

### A.4. Khởi động CSDL

```sh
npx supabase start
```

Lệnh này tạo CSDL, áp dụng toàn bộ các bảng và quy tắc trong `supabase/migrations`. Để xem các khoá cần điền ở bước sau:

```sh
npx supabase status -o env
```

### A.5. Điền cấu hình vào `.env.local`

| Biến | Giá trị |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | giá trị `API_URL` ở bước A.4 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | giá trị `PUBLISHABLE_KEY` |
| `SUPABASE_SECRET_KEY` | giá trị `SECRET_KEY` |
| `DATABASE_URL` | giá trị `DB_URL` |
| `LIVEKIT_URL` | `ws://127.0.0.1:7880` |
| `LIVEKIT_API_KEY` | `devkey` |
| `LIVEKIT_API_SECRET` | `devsecret-devsecret-devsecret-devsecret` |
| `CRON_SECRET` | một chuỗi ngẫu nhiên dài bất kỳ |
| `MAIL_DEV_URL` | `http://127.0.0.1:54324` |
| `SITE_URL` | `http://localhost:3000` |

`RESEND_API_KEY` và `MAIL_FROM` để trống khi chạy trên máy cá nhân.

Các khoá `devkey` chỉ dùng trên máy cá nhân, không dùng khi đưa lên mạng.

### A.6. Khởi động máy chủ video

Mở một cửa sổ dòng lệnh khác, tại thư mục dự án:

```sh
docker run --rm -p 7880:7880 -p 7881:7881 -p 7882:7882/udp \
  -v "$PWD/livekit.dev.yaml:/livekit.yaml" \
  livekit/livekit-server --config /livekit.yaml --node-ip 127.0.0.1
```

(Trên Windows, viết lệnh trên một dòng, bỏ các dấu `\`. Trên Linux, thêm `--add-host=host.docker.internal:host-gateway` sau `docker run`, để máy chủ video gọi được về website.)

### A.7. Chạy website

```sh
npm run dev
```

Mở http://localhost:3000 và đăng nhập bằng tài khoản Google `@ntu.edu.vn`.

### A.8. Tạo quản trị viên đầu tiên

Đăng nhập một lần, sau đó mở http://127.0.0.1:54323, vào "SQL Editor" và chạy (thay bằng email của bạn):

```sql
update public.profiles set admin_level = 'owner' where email = 'ten.ban@ntu.edu.vn';
```

Tải lại website, menu quản trị sẽ xuất hiện.

### A.9. Đóng lớp và gửi email tự động (không bắt buộc)

Để CSDL gọi website mỗi phút (huỷ lớp trợ giảng vắng, đóng lớp hết giờ, trả điểm, gửi email nhắc lớp và các email khác), chạy trong "SQL Editor", dùng đúng giá trị `CRON_SECRET` đã đặt:

```sql
select vault.create_secret('http://host.docker.internal:3000', 'app_url');
select vault.create_secret('GIA-TRI-CRON_SECRET', 'cron_secret');
```

Email được gửi thử vào hộp thư giả tại http://127.0.0.1:54324, không gửi đi thật.

### A.10. Thử đầy đủ một lớp học

1. Đăng nhập, vào "Become a tutor", điền ngành, năm học, ngôn ngữ và trình độ, lý do, đồng ý quy định (chứng chỉ và ảnh chứng chỉ không bắt buộc), rồi gửi đơn.
2. Dùng tài khoản NTU khác có quyền quản trị, vào "Admin" → "Tutor applications" để duyệt hoặc từ chối kèm lý do (không ai tự duyệt đơn của mình).
3. Tạo lớp với giờ bắt đầu gần, rồi dùng tài khoản khác đặt chỗ.
4. Phòng mở trước giờ học 10 phút.

Một lớp chỉ được tính điểm khi đủ 30 phút và ít nhất 3 sinh viên.

Nếu chỉ có một tài khoản NTU, có thể duyệt trợ giảng trực tiếp trong "SQL Editor":

```sql
update public.profiles set tutor_status = 'approved' where email = 'ten.ban@ntu.edu.vn';
```

### A.11. Kiểm thử tự động

```sh
npm test
```

**Cảnh báo:** lệnh này **xoá toàn bộ dữ liệu** của CSDL trên máy. Không bao giờ trỏ `.env.local` vào CSDL thật.

### A.12. Dừng

Nhấn `Ctrl + C` ở hai cửa sổ đang chạy website và máy chủ video, sau đó:

```sh
npx supabase stop
```

---

## Phần B. Đưa lên mạng

Các gói miễn phí đủ để dùng thử. Gói miễn phí của Vercel chỉ dành cho mục đích phi thương mại.

### B.1. CSDL (Supabase)

Tạo một dự án tại https://supabase.com (khu vực Singapore), rồi:

```sh
npx supabase link
npx supabase db push --remote
```

Phải có `--remote`, nếu không lệnh sẽ thay đổi CSDL trên máy.

### B.2. Đăng nhập

- Google Cloud Console: thêm địa chỉ chuyển hướng `https://<du-an>.supabase.co/auth/v1/callback` và xuất bản màn hình đồng ý.
- Supabase, Authentication, Providers: **bật** Google (điền Client ID, Secret), **tắt** Email.
- Supabase, Authentication, URL configuration: Site URL là `https://<trang-web>`, Redirect URL là `https://<trang-web>/auth/callback`.
- Supabase, Authentication, Rate limits: tăng "Token endpoint requests" lên cao hơn mức mặc định 150 lượt mỗi 5 phút, vì cả lớp đăng nhập qua cùng một địa chỉ máy chủ.

### B.3. Phòng video (LiveKit)

Tạo dự án tại https://cloud.livekit.io. Thêm webhook tới `https://<trang-web>/api/livekit/webhook` và ký bằng đúng API key dùng làm `LIVEKIT_API_KEY`. **Thiếu webhook thì không có điểm danh và không có báo lỗi.** Không bật ghi hình.

### B.4. Email (Resend)

Xác minh tên miền tại https://resend.com, tạo API key. Đặt `RESEND_API_KEY` và `MAIL_FROM` (một địa chỉ thuộc tên miền đã xác minh).

### B.5. Website (Vercel)

Nhập kho mã nguồn vào https://vercel.com, chọn khu vực Singapore (`sin1`), khai báo mọi biến trong `.env.example` trừ `DATABASE_URL`, hai biến `SUPABASE_AUTH_EXTERNAL_GOOGLE_*` và `MAIL_DEV_URL`. `SITE_URL` là địa chỉ trang web.

### B.6. Bật tác vụ định kỳ

Trong SQL Editor của Supabase:

```sql
select vault.create_secret('https://<trang-web>', 'app_url');
select vault.create_secret('GIA-TRI-CRON_SECRET', 'cron_secret');
```

Sau đó đăng nhập một lần và tạo quản trị viên đầu tiên như bước A.8.

### B.7. Sao lưu, khôi phục

Cách sao lưu hằng tuần và khôi phục CSDL được mô tả trong tệp `README.md` của mã nguồn.

---

## Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| `npx supabase start` báo lỗi | Kiểm tra Docker Desktop đang chạy; cổng 54321-54327 chưa bị chiếm |
| Đăng nhập Google báo sai địa chỉ chuyển hướng | Kiểm tra đúng địa chỉ ở bước A.3 |
| Mới sửa khoá Google nhưng không có tác dụng | `npx supabase stop`, rồi `npx supabase start` |
| Không vào được phòng video | Kiểm tra cửa sổ máy chủ video (A.6) còn chạy |
| Vào phòng nhưng không được điểm danh | Website phải chạy ở cổng 3000; trên Linux xem ghi chú ở A.6 |
| Bị từ chối đăng nhập | Phải dùng tài khoản `@ntu.edu.vn`, hoặc tài khoản Google cá nhân đã liên kết trong trang hồ sơ |
