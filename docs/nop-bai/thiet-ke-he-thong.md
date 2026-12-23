# TalkBuddyNTU: Thiết kế hệ thống

Website giúp sinh viên Trường Đại học Nha Trang luyện nói ngoại ngữ trong phòng học trực tuyến. Địa chỉ: https://talkbuddyntu.com

Tài liệu gồm bốn phần: [quy trình người dùng](#1-quy-trình-người-dùng), [kiến trúc](#2-kiến-trúc-hệ-thống), [cơ sở dữ liệu](#3-thiết-kế-cơ-sở-dữ-liệu) và [luồng dữ liệu](#4-luồng-dữ-liệu).

---

## 1. Quy trình người dùng

### 1.1. Vai trò

| Vai trò | Ai | Được làm gì |
|---|---|---|
| Sinh viên | Sinh viên và cựu sinh viên NTU (tài khoản `@ntu.edu.vn`, hoặc tài khoản Google cá nhân đã liên kết) | Đặt chỗ, vào lớp, đánh giá, đọc biên bản, mua đồ ở cửa hàng sinh viên, báo cáo vi phạm |
| Trợ giảng | Sinh viên hoặc giảng viên được quản trị viên duyệt | Tạo và điều hành lớp, xác nhận người tham gia, ghi chú sau lớp, dùng cửa hàng trợ giảng |
| Điều hành viên (moderator) | Do chủ hệ thống chỉ định | Duyệt trợ giảng, xử lý báo cáo và cờ vi phạm, huỷ lớp, khoá và mở tài khoản |
| Chủ hệ thống (owner) | Do chủ hệ thống khác chỉ định (người đầu tiên đặt trực tiếp trong CSDL) | Mọi quyền của điều hành viên, thêm: chỉ định quản trị viên, đặt mức điểm, quản lý vật phẩm, xuất nhật ký |

Một người có thể vừa là sinh viên vừa là trợ giảng, với **hai số dư điểm riêng**.

### 1.2. Đăng nhập

```mermaid
flowchart LR
  A[Trang chủ công khai] --> B[Đăng nhập bằng Google]
  B --> C{"Email @ntu.edu.vn hoặc đã liên kết?"}
  C -- Không --> D[Từ chối]
  C -- Có --> E{Tài khoản còn hoạt động?}
  E -- Bị khoá --> F[Trang khiếu nại]
  E -- Đã vô hiệu hoá --> D
  E -- Có --> G[Danh sách lớp học]
```

Hệ thống không lưu mật khẩu. Họ tên hiển thị lấy từ tài khoản Google của trường và người dùng không tự sửa được.

### 1.3. Sinh viên

```mermaid
flowchart TD
  A[Xem danh sách lớp] --> B[Giữ chỗ 10 phút]
  B --> C{Xác nhận trong 10 phút?}
  C -- Không --> A
  C -- Có --> D[Đã đặt chỗ]
  D --> E[Vào phòng từ 10 phút trước giờ học]
  E --> F[Chọn bật/tắt micro, camera rồi tham gia]
  F --> G[Luyện nói, nhắn tin, giơ tay]
  G --> H[Lớp kết thúc]
  H --> I[Đánh giá trợ giảng 1-5 sao]
  H --> J[Đọc biên bản, viết ghi chú riêng]
  H --> K[Nhận điểm nếu đủ điều kiện]
  K --> L[Đổi vật phẩm ở cửa hàng]
```

- Mỗi sinh viên chỉ được giữ **một** chỗ chưa xác nhận tại một thời điểm.
- Sinh viên có vật phẩm "ưu tiên đặt chỗ" được đặt trước trong 24 giờ đầu (không quá một nửa thời gian từ lúc tạo lớp đến giờ học), khi vật phẩm này đang được bán.

### 1.4. Trợ giảng

```mermaid
flowchart TD
  A[Điền đơn: ngành, ngôn ngữ, chứng chỉ, lý do] --> B{Quản trị viên duyệt?}
  B -- Không, kèm lý do qua email --> A
  B -- Có --> C[Tạo lớp: chủ đề, ngôn ngữ, trình độ, giờ, thời lượng, số chỗ]
  C --> D[Vào phòng và điều hành lớp]
  D --> E[Kết thúc lớp]
  E --> F{Lớp được tính?}
  F -- Có --> G[Xác nhận người tham gia trong 24 giờ]
  G --> H[Trợ giảng và sinh viên nhận điểm]
  E --> I[Ghi từ vựng, lỗi thường gặp, việc nên luyện]
  C -.-> J[Huỷ lớp khi có việc khẩn cấp]
```

Công cụ điều hành trong phòng: tắt micro/camera từng người hoặc cả lớp, cho phép lại, mời ra khỏi lớp và cho vào lại, chặn, khoá phòng, cho phép chia sẻ màn hình, kết thúc lớp. Trợ giảng **không thể bật** micro hay camera của sinh viên từ xa.

Mỗi lớp dài 30-60 phút, có 3-7 chỗ cho sinh viên.

### 1.5. Quản trị viên

```mermaid
flowchart TD
  A[Trang quản trị] --> B[Duyệt đơn trợ giảng]
  A --> C[Xem và gỡ cờ vi phạm]
  A --> D[Xử lý báo cáo: xem bằng chứng]
  D --> E{Có gian lận?}
  E -- Không --> F[Đóng báo cáo]
  E -- Có --> G[Cảnh cáo, thu hồi điểm, gửi email]
  G --> H[Người bị cảnh cáo khiếu nại trong 7 ngày]
  H --> I[Một quản trị viên khác quyết định]
  A --> J[Xem nhật ký, hoạt động đáng ngờ]
  A --> K[Chủ hệ thống: mức điểm, vật phẩm, phân quyền]
```

Quản trị viên không được xử lý vụ việc liên quan đến chính mình hoặc lớp mình đã dạy hay đặt chỗ. Điều hành viên không tác động được lên chủ hệ thống.

### 1.6. Vòng đời một lớp học

```mermaid
stateDiagram-v2
  [*] --> scheduled: Trợ giảng tạo lớp
  scheduled --> live: Trợ giảng vào phòng
  scheduled --> cancelled: Huỷ / trợ giảng vắng 15 phút
  live --> cancelled: Ít người đến / quản trị viên huỷ
  live --> ended: Trợ giảng kết thúc / hết giờ
  ended --> [*]: Trả điểm (nếu được tính)
  cancelled --> [*]: Gửi email cho người đặt chỗ
```

### 1.7. Quy tắc tính điểm và kỷ luật

**Lớp được tính** khi trợ giảng có mặt ít nhất 30 phút và ít nhất 3 sinh viên có mặt từ 75% thời gian của trợ giảng. Thời gian tính từ giờ hẹn, tối đa 60 phút.

| Quy tắc | Giá trị |
|---|---|
| Điểm mỗi lớp (mặc định, chủ hệ thống đổi được) | Sinh viên 10, trợ giảng 20 |
| Giới hạn | 2 lớp được tính điểm mỗi người, mỗi ngày, mỗi vai trò |
| Ở hai lớp cùng lúc (trùng hơn 5 phút) | Không được cộng lần thứ hai |
| Trợ giảng không xác nhận sau 24 giờ | Trả điểm cho mọi sinh viên có mặt đủ lâu |

| Cờ vi phạm | Khi nào |
|---|---|
| Trợ giảng đến muộn | Không vào phòng trong 15 phút đầu (lớp tự huỷ) |
| Huỷ muộn | Trợ giảng huỷ khi còn dưới 12 giờ |
| Sinh viên vắng | Đến phút 15 chưa đủ 70% sinh viên; trợ giảng huỷ lớp (trong phút 15-30) và gắn cờ người vắng |

- **3 cờ trong một tháng:** đóng cửa hàng của vai trò đó 30 ngày.
- **2 cảnh cáo gian lận trong 12 tháng:** đóng cả hai cửa hàng 6 tháng.
- **3 cảnh cáo:** khoá tài khoản 1 năm.

---

## 2. Kiến trúc hệ thống

### 2.1. Tổng thể

```mermaid
flowchart TB
  subgraph Client[Trình duyệt]
    UI[Giao diện React]
    LK[LiveKit client]
  end
  subgraph Vercel[Vercel - Singapore]
    NEXT[Next.js: trang, server action, API]
    LIB[Lớp nghiệp vụ src/lib]
  end
  subgraph Supabase[Supabase - Singapore]
    AUTH[Auth]
    DB[(PostgreSQL)]
    ST[(Storage: bằng chứng)]
    CRON[pg_cron]
  end
  GOOGLE[Google OAuth]
  LIVEKIT[LiveKit Cloud]
  RESEND[Resend: email]

  UI <--> NEXT
  NEXT --> LIB
  LIB --> DB
  LIB --> ST
  NEXT <--> AUTH
  AUTH <--> GOOGLE
  LIB --> LIVEKIT
  LIVEKIT -- webhook --> NEXT
  LK <-- âm thanh, hình ảnh --> LIVEKIT
  CRON -- mỗi phút --> NEXT
  LIB --> RESEND
  UI -- tải tệp bằng URL đã ký --> ST
```

### 2.2. Công nghệ

| Thành phần | Công nghệ | Lý do chọn |
|---|---|---|
| Web | Next.js 16 (App Router), React 19, TypeScript | Giao diện và máy chủ trong một dự án |
| Giao diện | Tailwind CSS 4, shadcn/ui, Motion | Đồng nhất, có chế độ sáng/tối, dùng được trên điện thoại |
| CSDL, xác thực, lưu tệp | Supabase (PostgreSQL 17) | Ràng buộc và giao dịch đặt ngay trong CSDL |
| Phòng video | LiveKit | Máy chủ biết ai vào, ra lúc nào và điều khiển được micro, camera |
| Email | Resend | Thông báo huỷ lớp, cảnh cáo, kết quả khiếu nại |
| Triển khai | Vercel | Đẩy mã lên nhánh `main` là phát hành |
| Kiểm thử | Vitest | Kiểm thử quy tắc nghiệp vụ trên CSDL thật chạy cục bộ |

Chúng tôi chọn phòng video tích hợp thay vì Google Meet hoặc Zoom, vì điểm danh phải tự động và khó gian lận.

### 2.3. Phân lớp mã nguồn

| Thư mục | Trách nhiệm |
|---|---|
| `src/app` | Trang, biểu mẫu, server action, hai API (`/api/livekit/webhook`, `/api/cron/close-meetings`) |
| `src/components` | Thành phần giao diện dùng chung |
| `src/lib` | Nghiệp vụ: lớp học, điểm danh, điểm, cửa hàng, huỷ lớp, báo cáo, nhật ký. Chỉ chạy trên máy chủ |
| `supabase/migrations` | Bảng, ràng buộc, hàm CSDL, tác vụ định kỳ |
| `tests` | Kiểm thử tự động |

### 2.4. Bảo mật

- Tài khoản mới chỉ nhận email `@ntu.edu.vn`, kiểm tra ngay trong CSDL bằng trigger. Cựu sinh viên đăng nhập bằng tài khoản Google cá nhân đã liên kết trước đó (tối đa một).
- Mọi bảng bật Row Level Security và không có chính sách nào cho khoá công khai: trình duyệt **không đọc, ghi trực tiếp** được bảng nào. Chỉ máy chủ, với khoá bí mật, làm được.
- Quyền được kiểm tra ở máy chủ cho từng thao tác, không dựa vào việc ẩn nút trên giao diện.
- Webhook LiveKit phải có chữ ký hợp lệ; API định kỳ phải có mã bí mật.
- Vé vào phòng (token) hết hạn sau 10 phút và chỉ cấp quyền micro, camera đúng theo dữ liệu đang lưu.
- Tệp bằng chứng nằm trong kho riêng tư; chỉ nhận ảnh hoặc PDF dưới 5 MB, kiểm tra theo nội dung tệp; đường dẫn xem hết hạn sau 5 phút.
- Sổ điểm và nhật ký chỉ được thêm, không sửa hay xoá (trigger chặn). Riêng nhật ký quá một năm được tự động xoá.
- Bộ kiểm tra trước mỗi commit chặn việc đưa mật khẩu, khoá lên GitHub.
- Không ghi hình, ghi âm lớp học.

---

## 3. Thiết kế cơ sở dữ liệu

PostgreSQL, 22 bảng. `profiles` gắn một-một với tài khoản đăng nhập trong `auth.users`.

### 3.1. Lớp học và điểm danh

```mermaid
erDiagram
  profiles ||--o{ meetings : "dạy"
  profiles ||--o{ signups : "đặt chỗ"
  meetings ||--o{ signups : "có"
  meetings ||--o{ attendance : "ghi nhận"
  profiles ||--o{ attendance : "vào ra"
  profiles ||--o{ blocks : "chặn, bị chặn"
  meetings ||--o{ chat : "có"
  meetings ||--o| tutor_notes : "có"
  meetings ||--o{ student_notes : "có"
  meetings ||--o{ ratings : "được đánh giá"
  profiles ||--o| tutor_applications : "nộp đơn"

  profiles {
    uuid id PK
    text email
    text full_name
    text tutor_status
    text admin_level
    bool is_active
    timestamptz blocked_until
  }
  meetings {
    uuid id PK
    uuid tutor_id FK
    text topic
    timestamptz starts_at
    int length_min
    int seats
    text status
    bool counted
    timestamptz paid_at
  }
  signups {
    uuid meeting_id PK
    uuid user_id PK
    text status
    timestamptz hold_expires_at
    bool mic_allowed
    bool cam_blocked
    timestamptz hand_raised_at
  }
  attendance {
    text participant_sid PK
    uuid meeting_id FK
    uuid user_id FK
    timestamptz joined_at
    timestamptz left_at
  }
  tutor_applications {
    uuid user_id PK
    text major
    text year
    jsonb languages
    text photo
    text decline_reason
    timestamptz submitted_at
  }
```

| Bảng | Nội dung |
|---|---|
| `profiles` | Người dùng, trạng thái trợ giảng (`none`, `pending`, `approved`), cấp quản trị (`none`, `moderator`, `owner`) |
| `meetings` | Lớp học, trạng thái (`scheduled`, `live`, `ended`, `cancelled`), cài đặt phòng |
| `signups` | Chỗ ngồi: `held` (đang giữ), `joined` (đã xác nhận), `removed` (bị mời ra); quyền micro, camera |
| `attendance` | Mỗi kết nối vào phòng là một dòng, do webhook ghi |
| `tutor_applications` | Đơn làm trợ giảng; ảnh chứng chỉ chỉ người nộp và quản trị viên xem được, xoá ngay khi có quyết định |
| `blocks` | Trợ giảng chặn sinh viên |
| `profile_photos` | Ảnh đại diện do người dùng tự tải lên (đã thu nhỏ); chỉ dùng thay ảnh đại diện của cửa hàng khi `in_use` |
| `chat` | Tin nhắn trong lớp (tối đa 500 ký tự) |
| `tutor_notes`, `student_notes` | Ghi chú của trợ giảng (chung) và của sinh viên (riêng tư) |
| `ratings` | Đánh giá 1-5 sao, mỗi sinh viên một lần cho mỗi lớp |

### 3.2. Điểm và cửa hàng

```mermaid
erDiagram
  profiles ||--o{ ledger : "có giao dịch"
  meetings |o--o{ ledger : "phát sinh"
  items |o--o{ ledger : "được mua"
  profiles ||--o{ inventory : "sở hữu"
  items ||--o{ inventory : "thuộc"
  profiles ||--o| profile_photos : "ảnh tự tải"

  ledger {
    bigint id PK
    uuid user_id FK
    text role
    int amount
    text kind
    uuid meeting_id FK
    uuid item_id FK
  }
  items {
    uuid id PK
    text shop
    text type
    text name
    int price
    bool active
  }
  inventory {
    uuid user_id PK
    uuid item_id PK
    bool equipped
  }
  profile_photos {
    uuid user_id PK
    text image
    bool in_use
    timestamptz updated_at
  }
  settings {
    bool id PK
    int student_points
    int tutor_points
    int daily_cap
  }
```

| Bảng | Nội dung |
|---|---|
| `ledger` | Sổ điểm: `earn` (nhận), `spend` (tiêu), `correction` (điều chỉnh). **Số dư = tổng các dòng** |
| `settings` | Một dòng duy nhất: điểm sinh viên, điểm trợ giảng, giới hạn mỗi ngày |
| `items` | Vật phẩm: ảnh đại diện, khung, huy hiệu, mũ, ưu tiên đặt chỗ; năm bậc hiếm (`normal`, `rare`, `epic`, `legendary`, `mythic`) |
| `inventory` | Vật phẩm đã mua và đang dùng |

### 3.3. Kỷ luật và vận hành

```mermaid
erDiagram
  meetings ||--o{ flags : "liên quan"
  meetings ||--o{ reports : "liên quan"
  reports ||--|{ evidence : "kèm"
  chat |o--o{ evidence : "trích dẫn"
  reports ||--o{ warnings : "dẫn đến"
  warnings ||--o| appeals : "khiếu nại"
  profiles ||--o{ flags : "bị gắn"
  profiles ||--o{ warnings : "bị cảnh cáo"
  profiles ||--o{ emails : "nhận"
  profiles ||--o{ audit : "thực hiện"
  meetings |o--o{ audit : "liên quan"

  audit {
    bigint id PK
    timestamptz at
    uuid actor_id FK
    text action
    uuid subject_id FK
    uuid meeting_id FK
    jsonb old
    jsonb new
  }
```

| Bảng | Nội dung |
|---|---|
| `flags` | Cờ vi phạm (đến muộn, huỷ muộn, vắng mặt) |
| `reports`, `evidence` | Báo cáo vi phạm, bắt buộc có bằng chứng: tệp hoặc tin nhắn lớp |
| `warnings`, `appeals` | Cảnh cáo gian lận và khiếu nại (mỗi cảnh cáo một lần) |
| `emails` | Hàng đợi email chờ gửi |
| `audit` | Nhật ký: ai, làm gì, với ai, lúc nào, giá trị cũ và mới |

### 3.4. Toàn vẹn dữ liệu

Các quy tắc quan trọng được đặt trong CSDL, nên vẫn đúng khi nhiều người thao tác cùng lúc.

| Quy tắc | Cách bảo đảm |
|---|---|
| Không đặt quá số chỗ | Hàm `book()` khoá dòng lớp học khi đặt |
| Mỗi người giữ một chỗ | Chỉ mục duy nhất trên `signups` với trạng thái `held` |
| Không trả điểm hai lần | Cột `paid_at` và chỉ mục duy nhất trên `ledger` |
| Không tiêu quá số điểm | Hàm `buy_item()` dùng khoá theo người dùng |
| Luôn còn ít nhất một chủ hệ thống | `set_admin_level()` chạy tuần tự; không ai tự vô hiệu hoá tài khoản mình |
| Một cảnh cáo cho mỗi người mỗi lớp | Chỉ mục duy nhất trên `warnings` |
| Thao tác nhiều bước không dở dang | Huỷ lớp, xác nhận gian lận, xử khiếu nại đều là một giao dịch |

---

## 4. Luồng dữ liệu

### 4.1. Đăng nhập

```mermaid
sequenceDiagram
  actor U as Người dùng
  participant W as Máy chủ web
  participant A as Supabase Auth
  participant G as Google
  participant D as CSDL
  U->>W: Bấm đăng nhập
  W->>A: Yêu cầu đăng nhập Google
  A->>G: Chuyển đến Google
  G-->>A: Danh tính đã xác thực
  A->>D: Tạo tài khoản (trigger kiểm tra @ntu.edu.vn)
  A-->>W: Mã đăng nhập tại /auth/callback
  W->>A: Đổi mã lấy phiên
  W->>D: Lưu họ tên, ghi nhật ký
  W-->>U: Cookie phiên, vào trang lớp học
```

### 4.2. Đặt chỗ

```mermaid
sequenceDiagram
  actor S as Sinh viên
  participant W as Máy chủ web
  participant D as CSDL
  S->>W: Giữ chỗ
  W->>D: book()
  D->>D: Khoá lớp, kiểm tra chặn, ưu tiên, số chỗ
  D-->>S: Hạn xác nhận (10 phút)
  S->>W: Xác nhận
  W->>D: confirm_booking()
  D-->>S: Đã đặt chỗ
```

### 4.3. Vào phòng và điểm danh

```mermaid
sequenceDiagram
  actor S as Người học
  participant W as Máy chủ web
  participant D as CSDL
  participant L as LiveKit
  S->>W: Mở phòng
  W->>D: Kiểm tra giờ, chỗ đã đặt, khoá phòng
  W->>L: Tạo phòng
  W-->>S: Token 10 phút kèm quyền micro, camera
  S->>L: Kết nối, truyền âm thanh và hình ảnh
  L->>W: Webhook participant_joined (có chữ ký)
  W->>D: Ghi attendance, trợ giảng vào thì lớp thành live
  W->>L: Áp lại quyền theo CSDL
  L->>W: Webhook participant_left
  W->>D: Ghi giờ rời phòng
```

Giờ vào, ra lấy từ máy chủ LiveKit, không lấy từ trình duyệt. Webhook gửi trùng hoặc sai thứ tự vẫn cho kết quả đúng, vì mỗi kết nối chỉ có một dòng.

### 4.4. Trong lớp học

- **Điều khiển của trợ giảng:** trình duyệt gửi lệnh đến máy chủ; máy chủ kiểm tra quyền, lưu vào CSDL, ghi nhật ký rồi ra lệnh cho LiveKit.
- **Trạng thái phòng và tin nhắn:** trình duyệt hỏi máy chủ mỗi 3 giây. Tin nhắn đi qua máy chủ để lưu vào biên bản.
- **Âm thanh, hình ảnh:** đi trực tiếp giữa trình duyệt và LiveKit, không qua máy chủ web và không được lưu.

### 4.5. Từ điểm danh đến điểm thưởng

```mermaid
flowchart TD
  A[attendance] --> B[Gộp các kết nối, cắt theo giờ học]
  B --> C{Lớp được tính?}
  C -- Không --> D[Không trả điểm]
  C -- Có --> E{Trợ giảng xác nhận trong 24 giờ?}
  E -- Có --> F[Người được chọn và đủ 75%]
  E -- Không --> G[Mọi người đủ 75%]
  F --> H[pay_meeting: kiểm tra giới hạn, trùng giờ]
  G --> H
  H --> I[(ledger)]
  I --> J[Số dư và cửa hàng]
```

### 4.6. Tác vụ định kỳ

`pg_cron` trong CSDL gọi `/api/cron/close-meetings` mỗi phút. Một tác vụ lỗi không làm dừng các tác vụ khác.

1. Huỷ lớp mà trợ giảng chưa vào sau 15 phút (hỏi lại LiveKit trước khi gắn cờ).
2. Đóng lớp đã đến phút 60.
3. Đóng phòng video của lớp đã huỷ.
4. Trả điểm cho lớp quá 24 giờ chưa được xác nhận.
5. Xếp email nhắc lớp (hàm `queue_reminders()`) cho lớp sắp bắt đầu, 10, 30 hoặc 60 phút trước giờ học tuỳ mỗi người chọn: đánh dấu từng người và xếp email trong cùng một câu lệnh nên không gửi trùng; người dùng đổi giờ nhắc hoặc tắt nhắc ở trang Cài đặt (Settings).
6. Gửi email trong hàng đợi qua Resend; gửi lỗi thì thử lại sau một giờ.
7. Mỗi ngày: xoá nhật ký và bằng chứng quá một năm, tệp tải lên không dùng quá một ngày.

### 4.7. Báo cáo và khiếu nại

```mermaid
sequenceDiagram
  actor R as Người báo cáo
  actor M as Quản trị viên
  participant W as Máy chủ web
  participant ST as Storage
  participant D as CSDL
  R->>W: Xin chỗ tải tệp
  W-->>R: URL tải lên đã ký
  R->>ST: Tải tệp trực tiếp
  R->>W: Gửi báo cáo
  W->>ST: Kiểm tra loại và dung lượng tệp
  W->>D: file_report()
  M->>W: Xem bằng chứng (được ghi nhật ký)
  M->>W: Xác nhận gian lận
  W->>D: confirm_cheating(): cảnh cáo, thu hồi điểm, xếp email
  Note over M,D: Người bị cảnh cáo nhận email và có 7 ngày khiếu nại
```

### 4.8. Lưu giữ dữ liệu

| Dữ liệu | Thời gian |
|---|---|
| Sổ điểm | Vĩnh viễn |
| Nhật ký, email đã gửi | 1 năm |
| Bằng chứng | 1 năm kể từ khi báo cáo |
| Ảnh chứng chỉ trong đơn làm trợ giảng | Đến khi đơn được quyết định |
| Âm thanh, hình ảnh lớp học | Không lưu |
| Bản sao lưu CSDL | Hằng tuần, lưu ngoài máy chủ, có bản mã hoá |
