# ConstructHub: hướng dẫn cho AI coding agent

Đọc [README.md](README.md) và đặc tả MVP trước khi code. Handoff gốc ở [docs/handoff.md](docs/handoff.md).

## Quy tắc nghiệp vụ không được vi phạm

- Tiền là số nguyên VND. Khối lượng và tỷ lệ tối đa 4 chữ số thập phân. Không tính tiền bằng phép nhân số thực: dùng `@constructhub/calc-engine`.
- Làm tròn half away from zero (như ROUND của Excel), ở từng dòng rồi mới cộng.
- Khối lượng chỉ vào thanh toán khi đã có tài liệu CONFIRMED và người dùng đã xác nhận. Dữ liệu AI trích xuất không bao giờ tự đi vào tính tiền.
- Không tự chấp nhận phát sinh; chỉ phát sinh "Được chấp thuận" có văn bản căn cứ mới được tính.
- File gốc bất biến. Phiên bản mới là bản ghi mới. Không xóa cứng dữ liệu nghiệp vụ.
- Bản ghi đã chốt (đợt thanh toán, quyết toán) chỉ đọc; mở lại phải ghi audit log.
- Checklist và rule có phiên bản. Không hard-code danh mục hồ sơ trong frontend.
- `blocking` của mục checklist do chuyên gia nghiệp vụ đặt; không tự suy ra.
- Trạng thái file tài liệu tách khỏi trạng thái mục checklist.

## Quy tắc kỹ thuật

- `packages/calc-engine` và validation rules là hàm thuần: không đọc DB, không đọc đồng hồ. Mọi thay đổi công thức phải có test với số tính tay.
- Backend là 3 service NestJS trong `apps/<tên>-service` (auth, core, document), dùng chung CSDL và `packages/service-kit` (Prisma, guard, audit). Mỗi module nghiệp vụ là một NestJS module trong service sở hữu nó; service không gọi HTTP sang nhau. Thêm route mới thì cập nhật `apps/web/src/lib/services.ts`. Route của dự án nằm dưới `/projects/:projectId/...`, dùng `ProjectAccessGuard` và `@ProjectRoles(...)` theo ma trận quyền ở mục 4 của đặc tả; mọi truy vấn lọc theo `projectId`.
- Mỗi thay đổi dữ liệu nghiệp vụ ghi `AuditService.record` trong cùng transaction.
- Tiền gửi qua API là chuỗi chữ số, tỷ lệ là chuỗi thập phân 0..1; không dùng số thực.
- Web (Next.js) chỉ gọi API từ server qua `src/lib/api.ts`; quyền trên giao diện chỉ để ẩn nút, không thay kiểm tra ở API.
- Đổi schema: sửa `packages/service-kit/prisma/schema.prisma` rồi `pnpm db:migrate`; không sửa migration đã có.
- Next.js 16 có thay đổi lớn: đọc `apps/web/node_modules/next/dist/docs/` trước khi dùng API lạ. shadcn ở đây dùng Base UI (prop `render`, không có `asChild`).
- Chạy `pnpm test` và `pnpm typecheck` trước khi báo xong.
