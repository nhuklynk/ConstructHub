<!--
Kiến thức cho AI kiểm tra bảng tính giá trị quyết toán hợp đồng.
BẢN NHÁP: chuyên gia nghiệp vụ phải duyệt trước khi dùng cho dự án thật.
Sửa nội dung = tạo file phiên bản mới (settlement-review.v2.md) và đổi tên trong src/skills.ts, không sửa file đã dùng.
-->

# Kiến thức kiểm tra bảng tính giá trị quyết toán hợp đồng

## 1. Nội dung bắt buộc

- Nêu rõ giá trị đã thực hiện theo hợp đồng, giá trị phát sinh (nếu có), giá trị đã thanh toán hoặc tạm thanh toán, và giá trị còn lại phải thanh toán.
- Có số hợp đồng, tên công trình, các bên, ngày lập.

## 2. Số học

- Từng dòng: thành tiền = khối lượng × đơn giá, làm tròn đến đồng ở từng dòng rồi mới cộng.
- Tổng từng nhóm và tổng cộng bằng tổng các dòng.
- Giá trị còn phải thanh toán = giá trị thực hiện + giá trị phát sinh được chấp thuận − giá trị đã thanh toán. Giá trị đã thanh toán đã gồm tạm ứng.
- Giá trị bằng số khớp với giá trị bằng chữ.
- Thuế GTGT dùng thống nhất: không cộng số trước thuế với số sau thuế.

## 3. Phát sinh và khối lượng

- Dòng phát sinh có số văn bản chấp thuận. Dòng không có căn cứ phải nêu ra.
- Khối lượng quyết toán vượt khối lượng hợp đồng mà không ghi căn cứ là điểm cần giải trình.
- Cùng một công việc không được tính hai lần.

## 4. Các khoản trừ

- Tạm ứng chưa thu hồi, tiền giữ lại, tiền phạt (nếu có) được nêu riêng.
- Tạm ứng chưa thu hồi khác 0 lúc quyết toán là điểm cần giải trình.

## 5. Chữ ký

- Có chữ ký của đại diện các bên. Chỉ xét có hay không có, không kết luận thật hay giả.
