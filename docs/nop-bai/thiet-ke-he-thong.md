# TalkBuddyNTU: Thiết kế hệ thống

Website giúp sinh viên Trường Đại học Nha Trang luyện nói ngoại ngữ trong phòng học trực tuyến. Địa chỉ: https://talkbuddyntu.com

Tài liệu gồm bốn phần: [quy trình người dùng](#1-quy-trình-người-dùng), [kiến trúc](#2-kiến-trúc-hệ-thống), [cơ sở dữ liệu](#3-thiết-kế-cơ-sở-dữ-liệu) và [luồng dữ liệu](#4-luồng-dữ-liệu).

---

## 1. Quy trình người dùng

### 1.1. Vai trò

| Vai trò | Ai | Được làm gì |
|---|---|---|
| Sinh viên | Sinh viên và cựu sinh viên NTU (tài khoản `@ntu.edu.vn`, hoặc tài khoản Google cá nhân đã liên kết) | Đặt chỗ, yêu cầu mở lớp, vào lớp, đánh giá, đọc biên bản, ôn từ vựng, dùng cửa hàng và vòng quay của sinh viên, báo cáo vi phạm |
| Trợ giảng | Sinh viên hoặc giảng viên được quản trị viên duyệt | Tạo lớp hoặc nhận yêu cầu mở lớp, điều hành lớp, xác nhận người tham gia, ghi chú sau lớp, dùng cửa hàng và vòng quay của trợ giảng |
| Điều hành viên (moderator) | Do chủ hệ thống chỉ định | Duyệt trợ giảng, xử lý báo cáo và cờ vi phạm, huỷ lớp, khoá và mở tài khoản |
| Chủ hệ thống (owner) | Do chủ hệ thống khác chỉ định (người đầu tiên đặt trực tiếp trong CSDL) | Mọi quyền của điều hành viên, thêm: chỉ định quản trị viên, đặt mức điểm và vòng quay, quản lý vật phẩm, sự kiện, xuất nhật ký |

Một người có thể vừa là sinh viên vừa là trợ giảng, với **hai số dư điểm riêng**.

### 1.2. Đăng nhập

```mermaid
flowchart LR
  A[Public home page] --> B[Sign in with Google]
  B --> C{"@ntu.edu.vn email or linked account?"}
  C -- No --> D[Refused]
  C -- Yes --> E{Account active?}
  E -- Blocked --> F[Appeal page]
  E -- Deactivated --> D
  E -- Yes --> G[Class list]
```

Hệ thống không lưu mật khẩu. Họ tên hiển thị lấy từ tài khoản Google của trường và người dùng không tự sửa được.

### 1.3. Sinh viên

```mermaid
flowchart TD
  A[Browse classes] --> B[Hold a seat for 10 minutes]
  B --> C{Confirmed within 10 minutes?}
  C -- No --> A
  C -- Yes --> D[Booked]
  A --> R[Ask for a class or join a request]
  R --> T{Does a tutor take it?}
  T -- Yes --> D
  T -- No --> A
  D --> P[Prepare questions and private notes]
  P --> E[Enter the room from 10 minutes before the start]
  E --> F[Choose mic and camera on or off, then join]
  F --> G[Speak in turns, ask for help or pass, chat]
  G --> H[Class ends]
  H --> I[Rate the tutor, 1-5 stars]
  H --> J[Read the logbook, write private notes]
  H --> O[Practise words and mistakes with cards]
  H --> K[Get points if eligible]
  K --> L[Buy items or spin the wheel]
```

**Yêu cầu mở lớp:**

- Giờ học phải cách hiện tại từ 24 giờ đến 30 ngày. Mỗi người có tối đa 2 yêu cầu đang mở; mỗi yêu cầu có tối đa 7 người.
- Trợ giảng nhận chậm nhất 12 giờ trước giờ học. Những người đang chờ được đặt chỗ ngay và nhận email, trừ người đã có lớp khác giờ đó, bị trợ giảng chặn hoặc bị khoá tài khoản.
- Trả chỗ miễn phí đến 6 giờ trước giờ học; sau đó, hoặc nếu vắng, bị gắn cờ.

**Đặt chỗ thông thường:**

- Mỗi sinh viên chỉ được giữ **một** chỗ chưa xác nhận tại một thời điểm.
- Sinh viên có vật phẩm "ưu tiên đặt chỗ" được đặt trước trong 24 giờ đầu (không quá một nửa thời gian từ lúc tạo lớp đến giờ học), khi vật phẩm này đang được bán.

### 1.4. Trợ giảng

```mermaid
flowchart TD
  A[Apply: major, languages, certificate, reasons] --> B{Approved by an admin?}
  B -- No, reason sent by email --> A
  B -- Yes --> C[Create a class or take a class request]
  C --> D[Enter the room, choose speakers and questions]
  D --> E[End the class]
  E --> F{Does the class count?}
  F -- Yes --> G[Confirm who took part within 24 hours]
  G --> H[Tutor and students get points]
  D --> I[Note words, common mistakes and what to practise]
  C -.-> J[Cancel the class in an emergency]
```

Công cụ điều hành trong phòng: thẻ luyện nói và nút chọn người nói tiếp theo, tắt micro/camera từng người hoặc cả lớp, cho phép lại, mời ra khỏi lớp và cho vào lại, chặn, khoá phòng, cho phép chia sẻ màn hình, kết thúc lớp. Trợ giảng **không thể bật** micro hay camera của sinh viên từ xa.

Mỗi lớp dài 30-60 phút, có 3-7 chỗ cho sinh viên. Một trợ giảng không tạo được hai lớp trùng giờ, hoặc trùng với lớp mình đã đặt chỗ. Khi đổi giờ, người có chỗ nhận email ghi giờ cũ và giờ mới.

### 1.5. Quản trị viên

```mermaid
flowchart TD
  A[Admin pages] --> B[Decide tutor applications]
  A --> C[View and remove flags]
  A --> D[Handle reports: view the evidence]
  D --> E{Cheating?}
  E -- No --> F[Close the report]
  E -- Yes --> G[Warn, take back points, send an email]
  G --> H[The warned person can appeal within 7 days]
  H --> I[A different admin decides]
  A --> J[View the log and suspicious activity]
  A --> K[Owner: points, wheel, items, events, admin roles]
```

Quản trị viên không được xử lý vụ việc liên quan đến chính mình hoặc lớp mình đã dạy hay đặt chỗ. Điều hành viên không tác động được lên chủ hệ thống.

### 1.6. Vòng đời một lớp học

```mermaid
stateDiagram-v2
  [*] --> scheduled: Tutor creates the class
  scheduled --> live: Tutor enters the room
  scheduled --> cancelled: Cancelled / tutor 15 minutes late
  live --> cancelled: Low turnout / cancelled by an admin
  live --> ended: Tutor ends it / time is up
  ended --> [*]: Points paid (if it counts)
  cancelled --> [*]: Email to everyone booked
```

Trước giờ học, trợ giảng chỉ có thể huỷ lớp, không thể "kết thúc" lớp, để người đặt chỗ luôn được báo.

### 1.7. Quy tắc tính điểm và kỷ luật

**Lớp được tính** khi trợ giảng có mặt ít nhất 30 phút và ít nhất 3 sinh viên có mặt từ 75% thời gian của trợ giảng. Thời gian tính từ giờ hẹn, tối đa 60 phút.

| Quy tắc | Giá trị |
|---|---|
| Điểm mỗi lớp (mặc định, chủ hệ thống đổi được) | Sinh viên 10, trợ giảng 20 |
| Giới hạn | 2 lớp được tính điểm mỗi người, mỗi ngày, mỗi vai trò |
| Ở hai lớp cùng lúc (trùng hơn 5 phút) | Không được cộng lần thứ hai |
| Mục tiêu tuần: 2 lớp được tính trong một tuần (thứ Hai đến Chủ nhật) | Thưởng thêm điểm của một lớp, một lần mỗi tuần cho mỗi vai trò |
| Trợ giảng không xác nhận sau 24 giờ | Trả điểm cho mọi sinh viên có mặt đủ lâu |

| Cờ vi phạm | Khi nào |
|---|---|
| Trợ giảng đến muộn | Không vào phòng trong 15 phút đầu (lớp tự huỷ) |
| Huỷ muộn | Trợ giảng huỷ khi còn dưới 12 giờ |
| Sinh viên vắng | Đến phút 15 chưa đủ 70% sinh viên; trợ giảng huỷ lớp (trong phút 15-30) và gắn cờ người vắng |
| Vắng ở lớp mở theo yêu cầu | Có chỗ từ yêu cầu mà không đến; hệ thống tự gắn khi lớp đã diễn ra ít nhất 15 phút |
| Trả chỗ muộn | Trả chỗ có từ yêu cầu khi còn dưới 6 giờ. Nếu lớp sau đó bị huỷ, cờ này được gỡ |

- **3 cờ trong một tháng:** đóng cửa hàng của vai trò đó 30 ngày.
- **2 cảnh cáo gian lận trong 12 tháng:** đóng cả hai cửa hàng 6 tháng.
- **3 cảnh cáo:** khoá tài khoản 1 năm.

**Phần thưởng khác:**

| Phần thưởng | Quy tắc |
|---|---|
| Vòng quay may mắn | Trả điểm để quay; tỉ lệ từng bậc hiếm do chủ hệ thống đặt và hiện công khai. Mỗi lượt cho điểm may mắn, trúng vật phẩm đã có thì được nhiều hơn |
| Thử thách mỗi ngày | Mỗi ngày tối đa một lần; đủ 7 lần (không cần liên tiếp) được một vật phẩm huyền thoại |
| Quà 30 ngày | Mở trang 30 ngày liên tiếp được một vật phẩm không bán |

---

## 2. Kiến trúc hệ thống

### 2.1. Tổng thể

```mermaid
flowchart TB
  subgraph Client[Browser]
    UI[React interface]
    LK[LiveKit client]
  end
  subgraph Vercel[Vercel - Singapore]
    NEXT[Next.js: pages, server actions, API]
    LIB[Business logic src/lib]
  end
  subgraph Supabase[Supabase - Singapore]
    AUTH[Auth]
    DB[(PostgreSQL)]
    ST[(Storage: evidence)]
    CRON[pg_cron]
  end
  GOOGLE[Google OAuth]
  LIVEKIT[LiveKit Cloud]
  RESEND[Resend: email]
  AI[Vercel AI Gateway: DeepSeek]
  BLOB[(Vercel Blob: music)]

  UI <--> NEXT
  NEXT --> LIB
  LIB --> DB
  LIB --> ST
  NEXT <--> AUTH
  AUTH <--> GOOGLE
  LIB --> LIVEKIT
  LIVEKIT -- webhook --> NEXT
  LK <-- audio, video --> LIVEKIT
  CRON -- every minute --> NEXT
  LIB --> RESEND
  LIB -- if the student agrees --> AI
  BLOB -- background music --> UI
  UI -- uploads by signed URL --> ST
```

### 2.2. Công nghệ

| Thành phần | Công nghệ | Lý do chọn |
|---|---|---|
| Web | Next.js 16 (App Router), React 19, TypeScript | Giao diện và máy chủ trong một dự án |
| Giao diện | Tailwind CSS 4, shadcn/ui, Motion | Đồng nhất, có chế độ sáng/tối, dùng được trên điện thoại |
| CSDL, xác thực, lưu tệp | Supabase (PostgreSQL 17) | Ràng buộc và giao dịch đặt ngay trong CSDL |
| Phòng video | LiveKit | Máy chủ biết ai vào, ra lúc nào và điều khiển được micro, camera |
| Email | Resend | Nhắc lịch, đổi giờ, huỷ lớp, cờ, cảnh cáo, kết quả khiếu nại |
| AI (tuỳ chọn) | DeepSeek V4.1 Flash qua Vercel AI Gateway | Viết một phần thư hằng tuần; nằm trong mức miễn phí, giới hạn được công ty xử lý dữ liệu |
| Tệp nhạc | Vercel Blob | Lưu lượng nhạc tách khỏi CSDL |
| Triển khai | Vercel | Đẩy mã lên nhánh `main` là phát hành |
| Kiểm thử | Vitest | Kiểm thử quy tắc nghiệp vụ trên CSDL thật chạy cục bộ |

Chúng tôi chọn phòng video tích hợp thay vì Google Meet hoặc Zoom, vì điểm danh phải tự động và khó gian lận.

### 2.3. Phân lớp mã nguồn

| Thư mục | Trách nhiệm |
|---|---|
| `src/app` | Trang, biểu mẫu, server action và API: `/api/livekit/webhook`, `/api/cron/close-meetings`, cùng các API trả ảnh đại diện, ảnh chứng chỉ và ảnh vật phẩm |
| `src/components` | Thành phần giao diện dùng chung |
| `src/lib` | Nghiệp vụ: lớp học, yêu cầu mở lớp, điểm danh, điểm, cửa hàng, vòng quay, ôn tập, thư, báo cáo, nhật ký. Phần truy cập CSDL và dịch vụ ngoài chỉ chạy trên máy chủ |
| `supabase/migrations` | Bảng, ràng buộc, hàm CSDL, tác vụ định kỳ |
| `tests` | Kiểm thử tự động |

### 2.4. Bảo mật

- Tài khoản mới chỉ nhận email `@ntu.edu.vn`, kiểm tra ngay trong CSDL bằng trigger. Cựu sinh viên đăng nhập bằng tài khoản Google cá nhân đã liên kết trước đó (tối đa một).
- Mọi bảng bật Row Level Security và không có chính sách nào cho khoá công khai: trình duyệt **không đọc, ghi trực tiếp** được bảng nào. Chỉ máy chủ, với khoá bí mật, làm được.
- Quyền được kiểm tra ở máy chủ cho từng thao tác, không dựa vào việc ẩn nút trên giao diện.
- Webhook LiveKit phải có chữ ký hợp lệ; API định kỳ phải có mã bí mật.
- Vé vào phòng (token) hết hạn sau 10 phút và chỉ cấp quyền micro, camera đúng theo dữ liệu đang lưu.
- Phòng đã khoá kiểm tra lại khi một người vừa vào, nên vé lấy trước lúc khoá không dùng để lọt vào được.
- AI chỉ nhận dữ liệu khi sinh viên đồng ý; không gửi tên, email, ghi chú riêng, tin nhắn, đánh giá hay cờ.
- Tệp bằng chứng nằm trong kho riêng tư; chỉ nhận ảnh hoặc PDF dưới 5 MB, kiểm tra theo nội dung tệp; đường dẫn xem hết hạn sau 5 phút.
- Sổ điểm và nhật ký chỉ được thêm, không sửa hay xoá (trigger chặn). Riêng nhật ký quá một năm được tự động xoá.
- Bộ kiểm tra trước mỗi commit chặn việc đưa mật khẩu, khoá lên GitHub.
- Không ghi hình, ghi âm lớp học.

---

## 3. Thiết kế cơ sở dữ liệu

PostgreSQL. `profiles` gắn một-một với tài khoản đăng nhập trong `auth.users`.

**Tổng quan.** Phần lõi chỉ có năm bảng; các bảng còn lại bổ sung cho năm bảng này.

```mermaid
erDiagram
  profiles ||--o{ meetings : "teaches"
  profiles ||--o{ signups : "books"
  meetings ||--o{ signups : "has"
  profiles ||--o{ attendance : "joins, leaves"
  meetings ||--o{ attendance : "records"
  profiles ||--o{ ledger : "has entries"
  meetings |o--o{ ledger : "leads to"

  profiles {
    uuid id PK
    text full_name
  }
  meetings {
    uuid id PK
    uuid tutor_id FK
    timestamptz starts_at
  }
  signups {
    uuid meeting_id PK
    uuid user_id PK
    text status
  }
  attendance {
    text participant_sid PK
    uuid meeting_id FK
    uuid user_id FK
  }
  ledger {
    bigint id PK
    uuid user_id FK
    uuid meeting_id FK
    int amount
  }
```

- `profiles`: người dùng. `meetings`: lớp học.
- `signups`: ai **đã đặt chỗ**. `attendance`: ai **thực sự có mặt**. Hai bảng tách riêng vì điểm thưởng dựa trên việc có mặt, không dựa trên việc đặt chỗ.
- `ledger`: điểm nhận được và đã tiêu.

Ba mục sau trình bày chi tiết theo từng nhóm.

### 3.1. Lớp học và điểm danh

```mermaid
erDiagram
  profiles ||--o{ meetings : "teaches"
  profiles ||--o{ signups : "books"
  meetings ||--o{ signups : "has"
  meetings ||--o{ attendance : "records"
  profiles ||--o{ attendance : "joins, leaves"
  profiles ||--o{ blocks : "blocks, is blocked"
  meetings ||--o{ chat : "has"
  meetings ||--o| tutor_notes : "has"
  meetings ||--o{ student_notes : "has"
  meetings ||--o{ ratings : "is rated"
  profiles ||--o| tutor_applications : "applies"
  profiles |o--o{ class_requests : "asks for"
  class_requests ||--o{ request_people : "has"
  profiles ||--o{ request_people : "joins"
  class_requests |o--o| meetings : "becomes"
  profiles ||--o{ word_memory : "remembers"
  meetings ||--o{ word_memory : "words from"
  profiles ||--o{ letters : "receives"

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
    bool requested
    jsonb questions
    jsonb card
    uuid speaker_id
  }
  signups {
    uuid meeting_id PK
    uuid user_id PK
    text status
    timestamptz hold_expires_at
    bool mic_allowed
    bool cam_blocked
    timestamptz hand_raised_at
    int turns
    int spoken_seconds
    bool from_request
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
  class_requests {
    uuid id PK
    text topic
    timestamptz starts_at
    uuid asked_by FK
    uuid wanted_tutor FK
    uuid meeting_id FK
  }
  request_people {
    uuid request_id PK
    uuid user_id PK
  }
  word_memory {
    uuid user_id PK
    uuid meeting_id PK
    text card PK
    int step
    date due
    timestamptz learned_at
  }
  letters {
    uuid user_id PK
    date week PK
    jsonb body
    bool by_ai
  }
```

| Bảng | Nội dung |
|---|---|
| `profiles` | Người dùng, trạng thái trợ giảng (`none`, `pending`, `approved`), cấp quản trị (`none`, `moderator`, `owner`), lựa chọn nhắc lịch và AI, chuỗi ngày mở trang, số lần thử thách |
| `meetings` | Lớp học, trạng thái (`scheduled`, `live`, `ended`, `cancelled`), cài đặt phòng, câu hỏi chuẩn bị, thẻ và người đang nói |
| `signups` | Chỗ ngồi: `held` (đang giữ), `joined` (đã xác nhận), `removed` (bị mời ra); quyền micro, camera; số lượt nói |
| `attendance` | Mỗi kết nối vào phòng là một dòng, do webhook ghi; máy chủ hỏi lại LiveKit khi cần để bù tin bị mất |
| `class_requests`, `request_people` | Yêu cầu mở lớp và những người đang chờ; `meeting_id` là lớp được tạo từ yêu cầu |
| `tutor_applications` | Đơn làm trợ giảng; ảnh chứng chỉ chỉ người nộp và quản trị viên xem được, xoá ngay khi có quyết định |
| `blocks` | Trợ giảng chặn sinh viên |
| `profile_photos` | Ảnh đại diện do người dùng tự tải lên (đã thu nhỏ); chỉ dùng thay ảnh đại diện của cửa hàng khi `in_use` |
| `chat` | Tin nhắn trong lớp (tối đa 500 ký tự) |
| `tutor_notes`, `student_notes` | Ghi chú của trợ giảng (chung) và của sinh viên (riêng tư) |
| `word_memory` | Từ sinh viên đã thuộc và ngày từ đó quay lại; cùng ngày học được từ đó; lưu mã băm của dòng ghi chú, không lưu nội dung |
| `letters` | Thư hằng tuần của Gió, mỗi người một thư mỗi tuần |
| `ratings` | Đánh giá 1-5 sao, mỗi sinh viên một lần cho mỗi lớp |

### 3.2. Điểm và cửa hàng

```mermaid
erDiagram
  profiles ||--o{ ledger : "has entries"
  meetings |o--o{ ledger : "leads to"
  items |o--o{ ledger : "is bought"
  profiles ||--o{ inventory : "owns"
  items ||--o{ inventory : "is owned in"
  profiles ||--o| profile_photos : "uploads photo"
  profiles ||--o{ lucky : "lucky points"
  profiles ||--o{ spins : "spins"
  profiles ||--o{ shares : "shares"
  items ||--o{ shares : "prize"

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
    text rarity
    int price
    bool active
    bool on_wheel
    int lucky_price
    bool gift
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
    bool wheel_on
    int spin_cost
  }
  lucky {
    uuid user_id PK
    text role PK
    int points
  }
  spins {
    uuid user_id PK
    uuid key PK
    jsonb result
  }
  shares {
    uuid id PK
    uuid user_id FK
    uuid item_id FK
    text win
    bool show_name
    bool show_avatar
  }
  item_pictures {
    uuid id PK
    text image
  }
```

| Bảng | Nội dung |
|---|---|
| `ledger` | Sổ điểm: `earn` (nhận), `spend` (tiêu), `bonus` (thưởng mục tiêu tuần), `correction` (điều chỉnh). **Số dư = tổng các dòng** |
| `settings` | Một dòng duy nhất: điểm sinh viên, điểm trợ giảng, giới hạn mỗi ngày; giá, tỉ lệ và điểm may mắn của vòng quay |
| `items` | Vật phẩm: ảnh đại diện, khung, huy hiệu, mũ, ưu tiên đặt chỗ; năm bậc hiếm (`normal`, `rare`, `epic`, `legendary`, `mythic`) |
| `inventory` | Vật phẩm đang có và đang dùng |
| `item_pictures` | Ảnh vật phẩm do chủ hệ thống tải lên; kiểu dáng của vật phẩm trỏ đến ảnh theo mã |
| `lucky` | Điểm may mắn của mỗi người, tách theo vai trò |
| `spins` | Kết quả mỗi lượt quay, giữ khoảng một ngày để bấm lại không bị tính hai lần |
| `shares` | Phần thưởng được chia sẻ công khai; xoá dòng này thì liên kết hết hiệu lực |

### 3.3. Kỷ luật và vận hành

```mermaid
erDiagram
  meetings ||--o{ flags : "concerns"
  meetings ||--o{ reports : "concerns"
  reports ||--|{ evidence : "includes"
  chat |o--o{ evidence : "is quoted"
  reports ||--o{ warnings : "leads to"
  warnings ||--o| appeals : "is appealed"
  profiles ||--o{ flags : "is flagged"
  profiles ||--o{ warnings : "is warned"
  profiles ||--o{ emails : "receives"
  profiles ||--o{ audit : "acts"
  meetings |o--o{ audit : "concerns"

  events {
    uuid id PK
    text title
    text body
    date starts_on
    date ends_on
  }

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
| `flags` | Cờ vi phạm (đến muộn, huỷ muộn, vắng mặt, trả chỗ muộn) |
| `reports`, `evidence` | Báo cáo vi phạm, bắt buộc có bằng chứng: tệp hoặc tin nhắn lớp |
| `warnings`, `appeals` | Cảnh cáo gian lận và khiếu nại (mỗi cảnh cáo một lần) |
| `events` | Sự kiện do chủ hệ thống đăng, bảng độc lập |
| `emails` | Hàng đợi email chờ gửi |
| `audit` | Nhật ký: ai, làm gì, với ai, lúc nào, giá trị cũ và mới |

### 3.4. Toàn vẹn dữ liệu

Các quy tắc quan trọng được đặt trong CSDL, nên vẫn đúng khi nhiều người thao tác cùng lúc.

| Quy tắc | Cách bảo đảm |
|---|---|
| Không đặt quá số chỗ | Hàm `book()` khoá dòng lớp học khi đặt |
| Mỗi người giữ một chỗ | Chỉ mục duy nhất trên `signups` với trạng thái `held` |
| Không trả điểm hai lần | Cột `paid_at` và chỉ mục duy nhất trên `ledger` |
| Không tiêu quá số điểm | `buy_item()`, `spin()` và `lucky_buy()` dùng chung một khoá theo người dùng |
| Một lượt quay chỉ trả một lần | Mỗi lần bấm có một khoá riêng; cùng khoá thì trả lại kết quả cũ |
| Mỗi yêu cầu chỉ thành một lớp | `host_request()` khoá dòng yêu cầu; tạo lớp, đặt chỗ và xếp email trong một giao dịch |
| Trợ giảng không có hai lớp trùng giờ | `save_class()` và `host_request()` kiểm tra với cùng một khoá theo người |
| Luôn còn ít nhất một chủ hệ thống | `set_admin_level()` chạy tuần tự; không ai tự vô hiệu hoá tài khoản mình |
| Một cảnh cáo cho mỗi người mỗi lớp | Chỉ mục duy nhất trên `warnings` |
| Thao tác nhiều bước không dở dang | Huỷ lớp, xác nhận gian lận, xử khiếu nại đều là một giao dịch |

---

## 4. Luồng dữ liệu

### 4.1. Đăng nhập

```mermaid
sequenceDiagram
  actor U as User
  participant W as Web server
  participant A as Supabase Auth
  participant G as Google
  participant D as Database
  U->>W: Press sign in
  W->>A: Ask for Google sign-in
  A->>G: Redirect to Google
  G-->>A: Verified identity
  A->>D: Create the account (trigger checks @ntu.edu.vn)
  A-->>W: Sign-in code at /auth/callback
  W->>A: Exchange the code for a session
  W->>D: Save the name, write the log
  W-->>U: Session cookie, on to the class list
```

### 4.2. Đặt chỗ

```mermaid
sequenceDiagram
  actor S as Student
  participant W as Web server
  participant D as Database
  S->>W: Hold a seat
  W->>D: book()
  D->>D: Lock the class, check blocks, priority, seats
  D-->>S: Time limit to confirm (10 minutes)
  S->>W: Confirm
  W->>D: confirm_booking()
  D-->>S: Booked
```

### 4.3. Vào phòng và điểm danh

```mermaid
sequenceDiagram
  actor S as Participant
  participant W as Web server
  participant D as Database
  participant L as LiveKit
  S->>W: Open the room
  W->>D: Check time, booking and room lock
  W->>L: Create the room
  W-->>S: 10-minute token with mic and camera rights
  S->>L: Connect, send audio and video
  L->>W: Webhook participant_joined (signed)
  W->>D: Save attendance, live once the tutor is in
  W->>D: If the room is locked, check the new arrival
  W->>L: Apply the rights stored in the database
  L->>W: Webhook participant_left
  W->>D: Save the leaving time
```

Giờ vào, ra lấy từ máy chủ LiveKit, không lấy từ trình duyệt. Webhook gửi trùng hoặc sai thứ tự vẫn cho kết quả đúng, vì mỗi kết nối chỉ có một dòng.

### 4.4. Trong lớp học

- **Điều khiển của trợ giảng:** trình duyệt gửi lệnh đến máy chủ; máy chủ kiểm tra quyền, lưu vào CSDL, ghi nhật ký rồi ra lệnh cho LiveKit.
- **Trạng thái phòng và tin nhắn:** trình duyệt hỏi lại máy chủ 3 giây sau mỗi câu trả lời, nên mạng chậm không làm các câu hỏi dồn lại. Tin nhắn đi qua máy chủ để lưu vào biên bản.
- **Lượt nói:** máy chủ chọn người đang có mặt với ít lượt nhất và tránh gọi một người hai lần liền nếu còn người khác. "Xin giúp" và "nhường lượt" chỉ gửi cho trợ giảng.
- **Ghi chú:** tự lưu khi gõ; nếu ghi chú đã được sửa ở nơi khác thì không ghi đè.
- **Âm thanh, hình ảnh:** đi trực tiếp giữa trình duyệt và LiveKit, không qua máy chủ web và không được lưu.

### 4.5. Từ điểm danh đến điểm thưởng

```mermaid
flowchart TD
  A[attendance] --> B[Merge connections, cut to class time]
  B --> C{Does the class count?}
  C -- No --> D[No points]
  C -- Yes --> E{Tutor confirms within 24 hours?}
  E -- Yes --> F[Those ticked and present 75%]
  E -- No --> G[Everyone present 75%]
  F --> H[pay_meeting: check daily limit and overlaps]
  G --> H
  H --> I[(ledger)]
  I --> J[Balance and shop]
```

### 4.6. Tác vụ định kỳ

`pg_cron` trong CSDL gọi `/api/cron/close-meetings` mỗi phút. Một tác vụ lỗi không làm dừng các tác vụ khác; khi huỷ hoặc đóng lớp, một lớp lỗi cũng không làm dừng các lớp còn lại.

1. Huỷ lớp mà trợ giảng chưa vào sau 15 phút (hỏi lại LiveKit trước khi gắn cờ).
2. Đóng lớp đã đến phút 60.
3. Đóng phòng video của lớp đã huỷ hoặc đã kết thúc, nếu lần đóng trước không thành công.
4. Trả điểm cho lớp quá 24 giờ chưa được xác nhận.
5. Xếp email nhắc lớp (hàm `queue_reminders()`) cho lớp sắp bắt đầu, 10, 30 hoặc 60 phút trước giờ học tuỳ mỗi người chọn: đánh dấu từng người và xếp email trong cùng một câu lệnh nên không gửi trùng; người dùng đổi giờ nhắc hoặc tắt nhắc ở trang Cài đặt (Settings).
6. Gửi email trong hàng đợi qua Resend; gửi lỗi thì thử lại sau một giờ.
7. Mỗi ngày: xoá nhật ký và bằng chứng quá một năm, tệp tải lên không dùng quá một ngày.

### 4.7. Báo cáo và khiếu nại

```mermaid
sequenceDiagram
  actor R as Reporter
  actor M as Admin
  participant W as Web server
  participant ST as Storage
  participant D as Database
  R->>W: Ask where to upload files
  W-->>R: Signed upload URLs
  R->>ST: Upload files directly
  R->>W: Send the report
  W->>ST: Check file type and size
  W->>D: file_report()
  M->>W: View the evidence (logged)
  M->>W: Confirm cheating
  W->>D: confirm_cheating(): warn, take back points, queue email
  Note over M,D: The warned person gets an email and has 7 days to appeal
```

### 4.8. Thư hằng tuần và ôn từ vựng

```mermaid
sequenceDiagram
  actor S as Student
  participant W as Web server
  participant D as Database
  participant A as AI Gateway
  S->>W: Open this week's letter
  W->>D: Read past classes and tutor notes
  W->>D: Save the letter written by the site's rules
  opt The student agreed to use AI
    W->>A: Send facts, without name or email
    A-->>W: A remark and one thing to practise
    W->>W: Check the answer
    W->>D: Replace the letter's words if it passes
  end
  W-->>S: Show the letter
```

- Thư chỉ được viết khi sinh viên mở, mỗi tuần một lần. AI lỗi hoặc hết mức miễn phí thì giữ thư của trang.
- Con số trong phần tổng kết do mã nguồn đếm, không do AI viết.
- Chỉ ba công ty tại Mỹ (Baseten, Together AI, Fireworks AI) được chạy mô hình, với yêu cầu không dùng dữ liệu để huấn luyện.
- **Ôn từ:** mỗi dòng từ vựng hoặc lỗi thành một thẻ. Bấm "I know it" thì từ quay lại sau 3, 7, 21 rồi 60 ngày; bấm "Again" với từ đã quay lại thì bắt đầu lại từ đầu. Phần này không dùng AI và không cộng điểm.

### 4.9. Lưu giữ dữ liệu

| Dữ liệu | Thời gian |
|---|---|
| Sổ điểm | Vĩnh viễn |
| Nhật ký, email đã gửi | 1 năm |
| Bằng chứng | 1 năm kể từ khi báo cáo |
| Ảnh chứng chỉ trong đơn làm trợ giảng | Đến khi đơn được quyết định |
| Kết quả lượt quay (để bấm lại) | Ít nhất 1 ngày, xoá ở lượt quay sau đó |
| Phần thưởng đã chia sẻ | Đến khi người dùng xoá |
| Bản thu âm của thử thách mỗi ngày | Chỉ ở trên máy của người dùng |
| Âm thanh, hình ảnh lớp học | Không lưu |
| Bản sao lưu CSDL | Hằng tuần, lưu ngoài máy chủ, có bản mã hoá |
