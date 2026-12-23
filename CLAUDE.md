# ConstructHub: hướng dẫn cho AI coding agent

Đọc [README.md](README.md) và đặc tả MVP trước khi code. Handoff gốc ở [docs/handoff.md](docs/handoff.md).

## Quy trình bắt buộc khi làm cái mới

Áp dụng cho tính năng, module, màn hình mới hoặc thay đổi hành vi, nghiệp vụ. Sửa lỗi nhỏ, sửa chữ, cấu hình thì bỏ qua bước 1. Gọi skill bằng công cụ Skill; thiếu skill nào thì báo người dùng, không lặng lẽ bỏ bước.

1. **Chốt phương án:** gọi `mattpocock-skills:grilling` và `mattpocock-skills:domain-modeling` (chính là nội dung của `/mattpocock-skills:grill-with-docs`, lệnh chỉ người dùng gõ được). Hỏi đến khi không còn điểm nào phải đoán, rồi tóm tắt phương án. Chưa viết code khi người dùng chưa xác nhận phương án.
2. **Viết code:** gọi `ponytail:ponytail` trước khi sửa file; làm thay đổi nhỏ nhất đáp ứng đủ phương án đã chốt. Các quy tắc bên dưới luôn được ưu tiên hơn việc viết ít code.
3. **Review:** khi code xong và `pnpm test`, `pnpm typecheck` đã qua, gọi `open-code-review:delegate-review` cho toàn bộ thay đổi của việc đó (chưa commit: mặc định; đã commit: `--from <commit trước khi bắt đầu>`). Review hết mọi file `ocr` liệt kê thuộc việc đó, đối chiếu cả quy tắc trong file này. Sửa lỗi High và Medium rõ ràng; lỗi mà cách sửa làm đổi phương án đã chốt hoặc công thức tính tiền thì hỏi trước. Sửa xong chạy lại test và typecheck.
4. **Báo cáo:** nêu số file đã review trên tổng số, lỗi đã sửa, lỗi còn lại.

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

- `libs/calc-engine` và validation rules là hàm thuần: không đọc DB, không đọc đồng hồ. Mọi thay đổi công thức phải có test với số tính tay.
- Backend là 3 service NestJS trong `apps/<tên>-service` (auth, core, document), dùng chung CSDL và `libs/service-kit` (Prisma, guard, audit). Mỗi module nghiệp vụ là một NestJS module trong service sở hữu nó; chia thành `<tên>.controller.ts` (chỉ route, quyền, đọc request), `<tên>.service.ts` (nghiệp vụ, truy vấn, audit) và `<tên>.model.ts` (DTO, kiểu và các trường trả về; bảng dữ liệu nằm ở schema Prisma). Code dùng chung cho nhiều service đặt trong `libs/`; gọi LLM chỉ qua `LlmService` của `@constructhub/llm`, không dùng SDK trực tiếp; service không gọi HTTP sang nhau. Thêm route mới thì cập nhật `apps/web/src/config/services.ts`. Route của dự án nằm dưới `/projects/:projectId/...`, dùng `ProjectAccessGuard` và `@ProjectPermission("...")`; mỗi người dùng có một vai trò chung cho mọi dự án (khác mục 4 của đặc tả), vai trò và các quyền của nó nằm ở bảng `roles`; thêm quyền mới thì migration thêm luôn vào các vai trò mặc định; mọi truy vấn lọc theo `projectId`.
- Mỗi thay đổi dữ liệu nghiệp vụ ghi `AuditService.record` trong cùng transaction.
- Tiền gửi qua API là chuỗi chữ số, tỷ lệ là chuỗi thập phân 0..1; không dùng số thực.
- Chữ trên giao diện dùng key `t("<nhóm>.<tên>")`, thêm vào cả `vi.json` và `en.json` trong `apps/web/public/locales`; thông báo từ API nằm ở nhóm `api.*`, tra theo câu tiếng Việt nên phải khớp đúng câu API trả về.
- Web (Next.js) chỉ gọi API từ server qua `src/services/api.ts`; quyền trên giao diện chỉ để ẩn nút, không thay kiểm tra ở API.
- Cấu trúc `apps/web`: `app/` chỉ có route, layout và route handler; `page.tsx` chỉ re-export component trang trong `src/pages`. Component của một trang nằm ở `src/components/<tên trang>`, server action và gọi API ở `src/services`, hook ở `src/hooks`, hằng số ở `src/constants`, kiểu dữ liệu ở `src/types`. Giữ thư mục `apps/web/pages` trống: thiếu nó, Next.js coi `src/pages` là Pages Router.
- Đổi schema: sửa `libs/service-kit/prisma/schema.prisma` rồi `pnpm db:migrate`; không sửa migration đã có.
- Next.js 16 có thay đổi lớn: đọc `apps/web/node_modules/next/dist/docs/` trước khi dùng API lạ. shadcn ở đây dùng Base UI (prop `render`, không có `asChild`).
- Chạy `pnpm test` và `pnpm typecheck` trước khi báo xong.
