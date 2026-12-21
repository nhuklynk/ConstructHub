# ConstructHub

Phần mềm nội bộ quản lý hồ sơ công trình giao thông (đường, cầu, cống) và hỗ trợ lập hồ sơ quyết toán hợp đồng A–B cho nhà thầu.

- Handoff gốc: [docs/handoff.md](docs/handoff.md)
- Đặc tả MVP: https://claude.ai/artifact/HWXiChHcCS9JCfk67knjVz

## Stack

| Phần | Công nghệ |
| --- | --- |
| Web | Next.js 16 (App Router, server actions), shadcn/ui (Base UI), Tailwind 4 |
| Backend | 3 service NestJS 11 dùng chung một PostgreSQL 16 qua Prisma 7, JWT |
| Worker | BullMQ trên Redis (chưa có bộ xử lý) |
| Dùng chung | `packages/calc-engine` (tính thanh toán, quyết toán), `packages/checklist` (template checklist) |

Các service không gọi nhau: mỗi service tự kiểm tra token bằng `JWT_SECRET` chung và đọc quyền dự án trong CSDL chung, nên audit log vẫn ghi trong cùng transaction với thay đổi. Web chọn service theo đường dẫn (`apps/web/src/lib/services.ts`).

Web không gọi API từ trình duyệt: server component và server action của Next.js gọi API kèm token lưu trong cookie httpOnly. Mọi kiểm tra quyền nằm ở API.

## Cấu trúc

```
apps/
  auth-service/      Đăng nhập, người dùng                      :3100
  core-service/      Dự án, thành viên, hợp đồng                :3200
  document-service/  Bộ hồ sơ quyết toán: upload, tải file, zip :3300
  web/        Next.js + shadcn
  worker/     Xử lý nền (OCR, trích xuất, xuất hồ sơ) - mới có khung
packages/
  service-kit/  Dùng chung cho các service: schema Prisma và migration, guard đăng nhập và quyền dự án, audit log
  calc-engine/  Công thức thanh toán và quyết toán (đặc tả mục 8), có test số tính tay
  checklist/    Template checklist YAML (đặc tả mục 9)
infra/        Script khởi tạo Postgres (tạo thêm CSDL test)
```

## Chạy local

Yêu cầu: Node.js 22, pnpm, Docker Desktop.

```powershell
pnpm install
```

```powershell
Copy-Item .env.example .env
```

```powershell
pnpm infra:up
```

Postgres trong Docker dùng cổng **5433** để không đụng PostgreSQL cài sẵn trên máy.

```powershell
pnpm --filter "./packages/*" build
```

```powershell
pnpm db:migrate
```

```powershell
pnpm db:seed
```

Seed tạo tài khoản quản trị dev theo `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` trong `.env`. Sau đó chạy các service và web ở hai terminal (lệnh đầu build `service-kit` rồi chạy cả 3 service):

```powershell
pnpm dev:services
```

```powershell
pnpm dev:web
```

Web: http://localhost:3001 · Kiểm tra service: http://localhost:3100/api/health, :3200, :3300

Sửa code trong `packages/service-kit` thì chạy lại `pnpm dev:services` để build lại.

## Kiểm tra

```powershell
pnpm test
```

```powershell
pnpm typecheck
```

Test của các service là test e2e chạy trên CSDL `constructhub_test` (tạo tự động khi Postgres khởi tạo lần đầu), nên cần Postgres đang chạy.

## Đã có

- Đăng nhập (S01), danh sách dự án (S02), tổng quan dự án với thành viên và vai trò theo dự án (S03), hợp đồng với điều khoản thanh toán có ngày hiệu lực (S04).
- Phân quyền theo dự án ở API: người ngoài dự án nhận 404, vai trò không đủ quyền nhận 403.
- Audit log cho mọi thay đổi, ghi trong cùng transaction.
- **Bộ hồ sơ quyết toán** trên trang hợp đồng: danh mục theo checklist, upload nhiều file vào từng mục, trạng thái Đã có / Thiếu, tải từng file hoặc cả bộ dạng zip (mỗi mục một thư mục). File lưu bất biến theo SHA-256 trên Cloudflare R2 khi đặt `S3_BUCKET` (xem `.env.example`), nếu không thì trong `apps/document-service/storage` (`FILE_STORAGE_DIR`); gỡ file chỉ ẩn khỏi bộ hồ sơ, không xóa.

## Chưa có

Theo lộ trình trong đặc tả: các bên và người đại diện, phụ lục hợp đồng, BOQ và import, lý trình, kho file S3 thay ổ đĩa local (image MinIO trên Docker Hub đã ngừng), metadata tài liệu và AI đọc file, đánh dấu "Không áp dụng" cho mục checklist, nghiệm thu, phát sinh, đợt thanh toán, quyết toán, checklist, validation, AI. Trang quản trị người dùng cũng chưa có; hiện tạo người dùng qua `POST /api/users`.
