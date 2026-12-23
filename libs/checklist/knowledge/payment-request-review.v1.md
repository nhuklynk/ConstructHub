<!--
Kiến thức cho AI kiểm tra hồ sơ đề nghị thanh toán.
BẢN NHÁP: chuyên gia nghiệp vụ phải duyệt trước khi dùng cho dự án thật.
Sửa nội dung = tạo file phiên bản mới (payment-request-review.v2.md) và đổi tên trong src/skills.ts, không sửa file đã dùng.
-->

# Kiến thức kiểm tra hồ sơ đề nghị thanh toán

## 1. Thông tin cơ bản

- Có số đợt thanh toán, ngày đề nghị, số hợp đồng, tên công trình, kỳ hoặc giai đoạn thanh toán.
- Có tên, tài khoản nhận tiền của nhà thầu. Tài khoản ghi thống nhất ở mọi chỗ.

## 2. Khối lượng

- Khối lượng lũy kế đến hết kỳ này = lũy kế đến hết kỳ trước + thực hiện kỳ này, ở từng dòng.
- Khối lượng lũy kế vượt khối lượng hợp đồng mà không ghi căn cứ là điểm cần giải trình.
- Khối lượng kỳ này có dẫn chiếu biên bản nghiệm thu.
- Khối lượng phát sinh tách riêng và có số văn bản chấp thuận. Dòng phát sinh không có căn cứ là lỗi.

## 3. Giá trị

- Thành tiền từng dòng = khối lượng × đơn giá, làm tròn đến đồng ở từng dòng rồi mới cộng; tổng bằng tổng các dòng.
- Giá trị đề nghị kỳ này = giá trị thực hiện kỳ này − thu hồi tạm ứng − tiền giữ lại − các khoản trừ khác, theo đúng các khoản mà hồ sơ liệt kê.
- Thu hồi tạm ứng lũy kế không vượt số tạm ứng đã nhận. Tạm ứng còn lại = tạm ứng đã nhận − thu hồi lũy kế.
- Giá trị chủ đầu tư xác nhận lớn hơn giá trị nhà thầu đề nghị là bất thường. Nhỏ hơn thì cần có lý do.
- Giá trị bằng số khớp với giá trị bằng chữ. Thuế GTGT dùng thống nhất, không cộng số trước thuế với số sau thuế.

## 4. Chữ ký

- Có chữ ký của nhà thầu, tư vấn giám sát (nếu có) và chủ đầu tư ở phần xác nhận. Chỉ xét có hay không có, không kết luận thật hay giả.
