# ConstructHub

Quản lý hợp đồng thi công, bộ hồ sơ quyết toán và thanh toán.

## Tài liệu trong hồ sơ

**Mục checklist**:
Một đầu tài liệu mà bộ hồ sơ quyết toán phải có, ví dụ CON-01.
_Avoid_: pipeline, thư mục

**Yêu cầu upload**:
Lời xin gửi một file vào một mục checklist. Chưa phải tài liệu, nên không làm mục checklist thành "Đã có".
_Avoid_: tài liệu chờ

**Tài liệu**:
Một file gốc đã nằm trong kho và thuộc một mục checklist. File gốc không bao giờ thay đổi.
_Avoid_: PO, bản upload

**Trạng thái xử lý**:
Mức độ AI đã đọc và kiểm tra xong một tài liệu. "Đạt" không có nghĩa là đã xác nhận.
_Avoid_: trạng thái tài liệu

**Bản nháp AI**:
Các giá trị AI đọc được từ tài liệu. Chỉ là gợi ý, không bao giờ vào tính tiền.
_Avoid_: dữ liệu đã trích xuất

**Xác nhận**:
Việc một người đối chiếu các giá trị với file gốc và chịu trách nhiệm về chúng.
_Avoid_: duyệt, đạt

**Tài liệu trùng**:
Tài liệu có nội dung file y hệt, hoặc cùng loại và cùng số, với một tài liệu khác còn trong cùng hợp đồng.
