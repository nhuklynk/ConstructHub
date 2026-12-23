# ConstructHub

Phần mềm nội bộ quản lý hồ sơ công trình giao thông (đường, cầu, cống) và hỗ trợ lập hồ sơ quyết toán hợp đồng A–B cho nhà thầu.

- Handoff gốc: [docs/handoff.md](docs/handoff.md)
- Đặc tả MVP: https://claude.ai/artifact/HWXiChHcCS9JCfk67knjVz

## Stack

| Phần | Công nghệ |
| --- | --- |
| Web | Next.js 16 (App Router, server actions), shadcn/ui (Base UI), Tailwind 4 |
| Backend | 3 service NestJS 11 dùng chung một PostgreSQL 16 qua Prisma 7, JWT |
| Worker | BullMQ trên Redis: đọc Word, Excel, PDF thành văn bản cho AI phân tích |
| Dùng chung | `libs/calc-engine` (tính thanh toán, quyết toán), `libs/checklist` (template checklist) |

Các service không gọi nhau: mỗi service tự kiểm tra token bằng `JWT_SECRET` chung và đọc quyền dự án trong CSDL chung, nên audit log vẫn ghi trong cùng transaction với thay đổi. Web chọn service theo đường dẫn (`apps/web/src/config/services.ts`).

Web không gọi API từ trình duyệt: server component và server action của Next.js gọi API kèm token lưu trong cookie httpOnly. Mọi kiểm tra quyền nằm ở API.

## Cấu trúc

```
apps/
  auth-service/      Đăng nhập, người dùng                      :3100
  core-service/      Dự án, thành viên, hợp đồng                :3200
  document-service/  Bộ hồ sơ quyết toán: upload, tải file, zip :3300
  web/        Next.js + shadcn
  worker/     Đọc .docx, .xlsx, PDF có chữ thành văn bản, nhận việc qua hàng đợi
libs/
  service-kit/  Dùng chung cho các service: schema Prisma và migration, guard đăng nhập và quyền dự án, audit log
  llm/          Gọi LLM (Claude, OpenAI, Gemini) trả về JSON theo schema: import `LlmModule`, gọi `LlmService.ask`, chọn bằng `AI_PROVIDER`
  calc-engine/  Công thức thanh toán và quyết toán (đặc tả mục 8), có test số tính tay
  checklist/    Template checklist YAML (đặc tả mục 9)
infra/        Script khởi tạo Postgres (tạo thêm CSDL test)
```

Mỗi module trong một service gồm `*.controller.ts` (route, quyền), `*.service.ts` (nghiệp vụ, truy vấn) và `*.model.ts` (DTO, kiểu dữ liệu). Code dùng chung cho nhiều service nằm trong `libs/`.

## Chạy local

Yêu cầu: Node.js 22, pnpm, [Kiri](https://runkiri.com/runtime/) (cần WSL 2 trên Windows).

```powershell
pnpm install
```

```powershell
Copy-Item .env.example .env
```

Tạo khóa ngẫu nhiên rồi dán vào `JWT_SECRET` trong `.env` (thiếu khóa này các service không khởi động):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

```powershell
pnpm infra:up
```

Postgres chạy trong Kiri dùng cổng **5433** để không đụng PostgreSQL cài sẵn trên máy.

```powershell
pnpm --filter "./libs/*" build
```

```powershell
pnpm db:migrate
```

```powershell
pnpm db:seed
```

Seed tạo tài khoản quản trị dev theo `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` trong `.env`. Sau đó chạy các service và web ở hai terminal (lệnh đầu build `libs/` rồi chạy cả 3 service và worker):

```powershell
pnpm dev:services
```

```powershell
pnpm dev:web
```

Web: http://localhost:3001 · Kiểm tra service: http://localhost:3100/api/health, :3200, :3300

Sửa code trong `libs/` thì chạy lại `pnpm dev:services` để build lại.

## Cấu hình R2

Upload vào bộ hồ sơ cần R2 ở cả máy dev: đặt các biến `S3_*` trong `.env`, rồi trong trang Settings của bucket trên Cloudflare:

- **CORS policy**: dán nội dung `infra/r2-cors.json`. Khi có tên miền thật thì thêm vào `AllowedOrigins`.
- **Object lifecycle rules**: xóa object có prefix `tmp/` sau 1 ngày, để dọn file upload dở.

## Kiểm tra

```powershell
pnpm test
```

```powershell
pnpm typecheck
```

Test của các service là test e2e chạy trên CSDL `constructhub_test` (tạo tự động khi Postgres khởi tạo lần đầu), nên cần Postgres đang chạy.

## Đã có

- Đăng nhập (S01) bằng mật khẩu hoặc Google (cần `GOOGLE_*`, xem `.env.example`; email chưa có tài khoản được tự tạo tài khoản vai trò Xem, chờ quản trị duyệt ở trang Quản lý người dùng rồi mới vào được), danh sách dự án (S02), tổng quan dự án với thành viên và vai trò theo dự án (S03), hợp đồng với điều khoản thanh toán có ngày hiệu lực (S04).
- Xóa dự án (Quản lý dự án hoặc quản trị hệ thống): chỉ đánh dấu và ẩn, không xóa dữ liệu. Chưa có màn hình khôi phục.
- Mật khẩu: người dùng tự đổi ở menu tài khoản, quản trị đặt lại ở trang Quản lý người dùng; các phiên đăng nhập cũ hết hiệu lực ngay. Sai 10 lần trong 15 phút thì tài khoản đó tạm ngưng đăng nhập bằng mật khẩu đến hết 15 phút.
- Phân quyền theo dự án ở API: người ngoài dự án nhận 404, vai trò không đủ quyền nhận 403. Mỗi người dùng có một vai trò, dùng cho mọi dự án họ tham gia. Có 5 vai trò mặc định; quản trị sửa quyền của vai trò, tạo vai trò mới ở trang Phân quyền, và gán vai trò, tạo, khóa tài khoản ở trang Quản lý người dùng.
- Audit log cho mọi thay đổi, ghi trong cùng transaction.
- **Bộ hồ sơ quyết toán** trên trang hợp đồng: danh mục theo checklist, upload nhiều file vào từng mục, trạng thái Đã có / Thiếu, tải từng file hoặc cả bộ dạng zip (mỗi mục một thư mục). Trình duyệt gửi file thẳng lên Cloudflare R2 bằng link có hạn 10 phút, document-service tự phát hiện file, lưu bất biến theo SHA-256 rồi cho AI đọc và kiểm tra ở nền (đúng loại, đủ thông tin, trùng); kết quả luôn cần người xác nhận. Cần R2, Redis và worker, xem "Cấu hình R2"; gỡ file chỉ ẩn khỏi bộ hồ sơ, không xóa.
- **Kiểm tra bản vẽ** (tab riêng `/drawings`, không gắn với bộ hồ sơ): tải một PDF, ảnh hoặc file AutoCAD (`.dwg .dxf .dwt .dws .dwf .dwfx .bak .sv$ .plt`) tối đa 20 MB, AI nêu điểm sai, thiếu trên bản vẽ. Không lưu file và kết quả. File AutoCAD do worker đọc nên cần Redis; máy chủ Linux cần cài font có tiếng Việt (ví dụ `fonts-dejavu`). Worker dùng `@mlightcad/libredwg-web`, giấy phép GPL-3.0: xem lại trước khi phân phối phần mềm cho bên khác. Tiêu chí ở `libs/checklist/knowledge/drawing-review.v1.md` (bản nháp, cần chuyên gia duyệt).
- **Tiêu chí review cho AI (skill)**: file `.md` có phiên bản trong `libs/checklist/knowledge/`, gắn với bộ hồ sơ hoặc loại tài liệu ở `libs/checklist/src/skills.ts`. Hệ thống tự lấy skill theo loại tài liệu. Thêm: viết `<tên>.v1.md` rồi khai báo một dòng. Sửa: tạo `.v2.md` rồi đổi tên trong `skills.ts`. Đã có cho bộ hồ sơ và mọi loại tài liệu trừ bản vẽ hoàn công (kiểm tra ở `/drawings`); tất cả là bản nháp, cần chuyên gia duyệt.

## Chưa có

Theo lộ trình trong đặc tả: các bên và người đại diện, phụ lục hợp đồng, BOQ và import, lý trình, kho file S3 thay ổ đĩa local (image MinIO trên Docker Hub đã ngừng), metadata tài liệu và AI đọc file, đánh dấu "Không áp dụng" cho mục checklist, nghiệm thu, phát sinh, đợt thanh toán, quyết toán, checklist, validation, AI.
