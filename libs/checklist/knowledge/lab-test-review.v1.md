<!--
Kiến thức cho AI kiểm tra phiếu kết quả thí nghiệm.
BẢN NHÁP: chuyên gia nghiệp vụ phải duyệt trước khi dùng cho dự án thật.
Sửa nội dung = tạo file phiên bản mới (lab-test-review.v2.md) và đổi tên trong src/skills.ts, không sửa file đã dùng.
-->

# Kiến thức kiểm tra phiếu kết quả thí nghiệm

## 1. Thông tin phiếu

- Có số phiếu, tên và mã số phòng thí nghiệm, tên công trình, đơn vị yêu cầu.
- Có loại vật liệu hoặc hạng mục, vị trí hoặc lý trình lấy mẫu, số lượng và ký hiệu mẫu.
- Có tiêu chuẩn hoặc phương pháp thí nghiệm.

## 2. Ngày tháng

- Ngày lấy mẫu không sau ngày thí nghiệm; ngày thí nghiệm không sau ngày phát hành phiếu.
- Mẫu bê tông: tuổi mẫu ghi trên phiếu bằng ngày thí nghiệm trừ ngày đúc.

## 3. Kết quả

- Từng chỉ tiêu có kết quả, đơn vị và giá trị yêu cầu để so sánh.
- So từng kết quả với giá trị yêu cầu ghi trên phiếu. Kết luận "đạt" khi có chỉ tiêu không đạt là lỗi.
- Giá trị trung bình bằng trung bình của các kết quả đơn lẻ, nếu phiếu ghi đủ số; cho phép lệch do làm tròn.
- Độ chặt K bằng dung trọng khô hiện trường chia dung trọng khô lớn nhất, nếu phiếu ghi đủ số.
- Phiếu không ghi giá trị yêu cầu thì nêu là chưa đủ căn cứ kết luận, không tự đưa ra mức yêu cầu.

## 4. Chữ ký

- Có người thí nghiệm, người kiểm tra hoặc trưởng phòng ký và dấu của phòng thí nghiệm. Chỉ xét có hay không có, không kết luận thật hay giả.
