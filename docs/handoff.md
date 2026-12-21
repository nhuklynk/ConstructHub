# PROJECT HANDOFF

## Phần mềm quản lý hồ sơ công trình xây dựng và hỗ trợ lập hồ sơ quyết toán

**Loại tài liệu:** Product / Business / Technical Handoff\
**Phiên bản:** 1.0\
**Ngày lập:** 20/12/2026\
**Ngôn ngữ:** Tiếng Việt\
**Trạng thái:** Bản tổng hợp yêu cầu và định hướng; cần xác minh bằng hồ
sơ thực tế của công ty trước khi chốt đặc tả triển khai.

------------------------------------------------------------------------

# 1. Mục đích tài liệu

Tài liệu này tổng hợp các yêu cầu, định hướng nghiệp vụ và phạm vi sản
phẩm đã trao đổi nhằm bàn giao cho Product Owner, Business Analyst,
Solution Architect, Developer và AI Coding Agent tiếp tục phân tích,
thiết kế và xây dựng phần mềm.

Sản phẩm hướng tới việc quản lý **toàn bộ hồ sơ của một công trình xây
dựng**, từ giai đoạn đấu thầu/tiếp nhận dự án, ký hợp đồng, chuẩn bị thi
công, thi công, kiểm soát chất lượng, nghiệm thu, hoàn công, thanh toán,
quyết toán đến bàn giao và bảo hành.

Sản phẩm không chỉ là công cụ lập hồ sơ quyết toán. Quyết toán là một
giai đoạn trong vòng đời quản lý hồ sơ công trình.

# 2. Bối cảnh doanh nghiệp và các quyết định đã thống nhất

## 2.1. Bối cảnh

-   Doanh nghiệp hoạt động trong lĩnh vực thi công công trình giao
    thông.
-   Các loại công trình chính: đường bộ, cầu, cống và các hạng mục phụ
    trợ liên quan.
-   Doanh nghiệp đóng vai trò nhà thầu thi công (Contractor).
-   Phần mềm phục vụ nhân sự nội bộ công ty (Internal).
-   Công việc bao gồm xây dựng mới và bảo dưỡng/sửa chữa.
-   Nguồn vốn có thể là vốn nhà nước, vốn tư nhân hoặc trường hợp hỗn
    hợp.

## 2.2. Ma trận phạm vi

  Dimension             Giá trị
  --------------------- ---------------------------------------------------
  User / Customer       Nhân sự nội bộ doanh nghiệp
  Business role         Contractor
  Work type             Both: xây mới và bảo dưỡng/sửa chữa
  Funding source        Both: nhà nước và tư nhân
  Construction domain   Đường bộ, cầu, cống
  Lifecycle             Từ đầu dự án đến bàn giao, bảo hành và quyết toán
  Automation            AI + quy tắc nghiệp vụ + xác nhận của con người

## 2.3. Phân biệt phạm vi quyết toán

Cần phân biệt hai nghiệp vụ:

1.  **Contract Settlement (quyết toán hợp đồng A--B):** quyết toán giữa
    nhà thầu và chủ đầu tư theo hợp đồng, khối lượng, đơn giá, phát
    sinh, nghiệm thu và các khoản thanh toán.
2.  **Investment Project Finalization (quyết toán vốn đầu tư dự án):**
    nghiệp vụ thuộc phạm vi chủ đầu tư/chủ thể được giao quản lý dự án
    theo quy định tương ứng.

Phạm vi sản phẩm ưu tiên là Contract Settlement của nhà thầu. Không mặc
định nhà thầu phải lập toàn bộ hồ sơ quyết toán vốn đầu tư của chủ đầu
tư.

# 3. Tầm nhìn sản phẩm

Xây dựng một hệ thống tập trung để:

-   Quản lý thông tin dự án, hợp đồng, hạng mục và công việc.
-   Quản lý toàn bộ tài liệu, biểu mẫu và bằng chứng của công trình.
-   Tạo checklist hồ sơ phù hợp với từng loại công trình và điều kiện
    hợp đồng.
-   Tiếp nhận file PDF, Word, Excel, ảnh scan, hình ảnh và các định dạng
    tài liệu phù hợp.
-   Sử dụng AI/OCR để phân loại tài liệu và trích xuất dữ liệu.
-   Liên kết tài liệu với dự án, hợp đồng, hạng mục, công việc, vị
    trí/lý trình và đợt nghiệm thu.
-   Kiểm tra thiếu hồ sơ và tính nhất quán giữa các tài liệu.
-   Quản lý khối lượng, phát sinh, nghiệm thu, thanh toán và quyết toán.
-   Sinh biểu mẫu, bảng tổng hợp và bộ hồ sơ đầu ra theo mẫu được cấu
    hình.
-   Lưu vết phiên bản, người lập, người kiểm tra, người phê duyệt và
    lịch sử thay đổi.

**Nguyên tắc cốt lõi:** mỗi tài liệu không chỉ là một file được lưu trữ.
Tài liệu phải có metadata, trạng thái, phiên bản, quan hệ nghiệp vụ và
căn cứ liên quan.

# 4. Phạm vi nghiệp vụ tổng thể

Sản phẩm cần quản lý các nhóm hồ sơ sau:

1.  Hồ sơ đấu thầu và lựa chọn nhà thầu.
2.  Hồ sơ pháp lý dự án.
3.  Hồ sơ hợp đồng.
4.  Hồ sơ khảo sát và thiết kế.
5.  Hồ sơ chuẩn bị thi công.
6.  Hồ sơ nhân sự và máy móc thiết bị.
7.  Hồ sơ vật liệu và nhà cung cấp.
8.  Hồ sơ quản lý chất lượng.
9.  Hồ sơ thi công và nhật ký.
10. Hồ sơ thí nghiệm và kiểm định.
11. Hồ sơ nghiệm thu.
12. Hồ sơ hoàn công.
13. Hồ sơ khối lượng và phát sinh.
14. Hồ sơ thanh toán.
15. Hồ sơ quyết toán.
16. Hồ sơ bàn giao và bảo hành.
17. Hồ sơ an toàn lao động và môi trường.
18. Hồ sơ quản lý nội bộ và tài chính công trình.

Danh mục trên là taxonomy quản lý sản phẩm, không phải khẳng định tất cả
tài liệu đều bắt buộc trong mọi công trình. Mỗi công trình cần bộ
checklist riêng dựa trên quy định áp dụng, hợp đồng, thiết kế, chỉ dẫn
kỹ thuật, nguồn vốn và yêu cầu chủ đầu tư.

# 5. Danh mục hồ sơ nghiệp vụ

## 5.1. Hồ sơ đấu thầu và lựa chọn nhà thầu

Các loại tài liệu có thể gồm:

-   Hồ sơ mời thầu, hồ sơ yêu cầu.
-   Hồ sơ dự thầu, đơn dự thầu.
-   Hồ sơ năng lực doanh nghiệp.
-   Giấy đăng ký doanh nghiệp.
-   Chứng chỉ năng lực hoạt động xây dựng khi thuộc trường hợp yêu cầu.
-   Hồ sơ kinh nghiệm công trình tương tự.
-   Hồ sơ nhân sự chủ chốt.
-   Hồ sơ máy móc, thiết bị.
-   Biện pháp tổ chức thi công.
-   Tiến độ dự kiến.
-   Đề xuất kỹ thuật và tài chính.
-   Bảng giá dự thầu.
-   Văn bản làm rõ hồ sơ dự thầu.
-   Quyết định phê duyệt kết quả lựa chọn nhà thầu.
-   Thông báo trúng thầu.

## 5.2. Hồ sơ pháp lý dự án

-   Quyết định chủ trương đầu tư nếu áp dụng.
-   Quyết định phê duyệt dự án.
-   Quyết định phê duyệt thiết kế và dự toán.
-   Văn bản thẩm định, chấp thuận liên quan.
-   Giấy phép xây dựng nếu thuộc trường hợp phải có.
-   Hồ sơ mặt bằng, đất đai và giải phóng mặt bằng liên quan.
-   Văn bản chấp thuận thi công trên đường đang khai thác nếu cần.
-   Hồ sơ hành lang an toàn giao thông và các chấp thuận liên quan.

## 5.3. Hồ sơ hợp đồng

-   Hợp đồng thi công.
-   Phụ lục hợp đồng.
-   Biên bản thương thảo.
-   Phạm vi công việc.
-   Bảng khối lượng hợp đồng.
-   Bảng đơn giá.
-   Điều kiện chung và điều kiện riêng.
-   Bảo lãnh thực hiện hợp đồng.
-   Bảo lãnh tạm ứng.
-   Văn bản điều chỉnh giá, phạm vi hoặc tiến độ.
-   Hợp đồng thầu phụ.
-   Hợp đồng cung cấp vật liệu, thiết bị.

Dữ liệu hợp đồng tối thiểu cần trích xuất: số hợp đồng, ngày ký, các
bên, loại hợp đồng, giá trị, thời hạn, phạm vi, điều kiện nghiệm thu,
phương thức thanh toán, tạm ứng, thu hồi tạm ứng, điều chỉnh giá, bảo
hành và các phụ lục.

## 5.4. Hồ sơ khảo sát và thiết kế

-   Khảo sát địa hình.
-   Khảo sát địa chất.
-   Khảo sát thủy văn.
-   Báo cáo khảo sát hiện trạng.
-   Hồ sơ thiết kế cơ sở/kỹ thuật/bản vẽ thi công tùy dự án.
-   Thuyết minh thiết kế.
-   Bản vẽ thiết kế.
-   Chỉ dẫn kỹ thuật.
-   Dự toán và bảng tiên lượng.
-   Hồ sơ thiết kế điều chỉnh.
-   Hồ sơ xử lý kỹ thuật hiện trường.

## 5.5. Hồ sơ chuẩn bị thi công

-   Biện pháp tổ chức thi công.
-   Biện pháp thi công từng hạng mục.
-   Tiến độ tổng thể và chi tiết.
-   Sơ đồ tổ chức công trường.
-   Kế hoạch huy động nhân lực, máy móc.
-   Kế hoạch cung ứng vật liệu.
-   Kế hoạch kiểm tra và nghiệm thu.
-   Kế hoạch an toàn lao động.
-   Kế hoạch bảo vệ môi trường.
-   Biện pháp đảm bảo giao thông.
-   Biên bản bàn giao mặt bằng.
-   Biên bản bàn giao mốc tọa độ/cao độ.

## 5.6. Hồ sơ nhân sự và máy móc

**Nhân sự:** - Quyết định bổ nhiệm chỉ huy trưởng. - Danh sách cán bộ kỹ
thuật, QA/QC và nhân sự liên quan. - Hồ sơ năng lực, chứng chỉ khi thuộc
trường hợp yêu cầu. - Hợp đồng lao động và hồ sơ huấn luyện an toàn theo
phạm vi quản lý. - Danh sách công nhân.

**Máy móc, thiết bị:** - Danh mục thiết bị thi công. - Hồ sơ sở hữu hoặc
thuê. - Đăng kiểm/kiểm định đối với thiết bị thuộc diện yêu cầu. - Nhật
ký vận hành. - Hồ sơ bảo dưỡng, sửa chữa.

## 5.7. Hồ sơ vật liệu và nhà cung cấp

-   Hồ sơ nhà cung cấp.
-   Hợp đồng mua vật liệu.
-   Hóa đơn mua hàng.
-   Phiếu nhập/xuất kho.
-   Phiếu giao nhận vật liệu.
-   Chứng chỉ xuất xưởng.
-   Chứng nhận chất lượng.
-   Chứng nhận hợp quy khi thuộc diện yêu cầu.
-   Kết quả thí nghiệm.
-   Biên bản lấy mẫu.
-   Biên bản nghiệm thu vật liệu đầu vào.
-   Hồ sơ truy xuất nguồn gốc.

Nhóm vật liệu có thể gồm đất, cát, đá, xi măng, thép, bê tông thương
phẩm, nhựa đường, cấp phối đá dăm, cấu kiện cống và các vật liệu khác.

## 5.8. Hồ sơ quản lý chất lượng

-   Kế hoạch kiểm soát chất lượng.
-   Quy trình kiểm tra chất lượng.
-   Hồ sơ kiểm tra vật liệu đầu vào.
-   Hồ sơ kiểm tra trong thi công.
-   Phiếu yêu cầu nghiệm thu.
-   Biên bản kiểm tra hiện trường.
-   Biên bản xử lý sai sót/không phù hợp.
-   Báo cáo chất lượng.
-   Hồ sơ khắc phục và phòng ngừa.
-   Hồ sơ theo dõi các điểm kiểm tra chất lượng.

## 5.9. Hồ sơ thi công và nhật ký

-   Nhật ký thi công.
-   Nhật ký giám sát khi thuộc phạm vi hồ sơ.
-   Báo cáo tiến độ ngày/tuần/tháng.
-   Phiếu giao việc.
-   Biên bản kiểm tra hiện trường.
-   Hình ảnh thi công.
-   Báo cáo nhân lực, máy móc.
-   Báo cáo khối lượng thực hiện.
-   Biên bản bàn giao công việc giữa đội thi công.
-   Biên bản xác nhận điều kiện thi công.

## 5.10. Hồ sơ thí nghiệm và kiểm định

-   Kế hoạch lấy mẫu.
-   Phiếu yêu cầu thí nghiệm.
-   Biên bản lấy mẫu.
-   Phiếu kết quả thí nghiệm.
-   Báo cáo thí nghiệm.
-   Hồ sơ năng lực phòng thí nghiệm theo yêu cầu.
-   Hồ sơ kiểm định thiết bị.
-   Báo cáo kiểm định công trình.
-   Hồ sơ thử tải cầu khi được yêu cầu.
-   Kết quả kiểm tra độ chặt, cường độ, độ bằng phẳng và chỉ tiêu kỹ
    thuật liên quan.

## 5.11. Hồ sơ nghiệm thu

-   Phiếu yêu cầu nghiệm thu.
-   Biên bản nghiệm thu vật liệu.
-   Biên bản nghiệm thu công việc xây dựng.
-   Biên bản nghiệm thu giai đoạn.
-   Biên bản nghiệm thu bộ phận công trình.
-   Biên bản nghiệm thu thiết bị lắp đặt nếu có.
-   Biên bản nghiệm thu hoàn thành hạng mục.
-   Biên bản nghiệm thu hoàn thành công trình/phạm vi hợp đồng.
-   Biên bản kiểm tra tồn tại.
-   Biên bản nghiệm thu sửa chữa, khắc phục.

## 5.12. Hồ sơ hoàn công

-   Bản vẽ hoàn công.
-   Hồ sơ đo đạc hoàn công.
-   Hồ sơ xác nhận kích thước, cao độ.
-   Hồ sơ xác nhận vị trí/lý trình.
-   Hồ sơ điều chỉnh thiết kế đã được chấp thuận.
-   Tài liệu thể hiện thay đổi thực tế so với thiết kế.

## 5.13. Hồ sơ khối lượng và phát sinh

-   Bảng tiên lượng hợp đồng.
-   Bảng tính khối lượng thi công.
-   Bảng xác nhận khối lượng.
-   Bảng đối chiếu thiết kế và thực tế.
-   Hồ sơ khối lượng phát sinh.
-   Phiếu yêu cầu phát sinh.
-   Biên bản xác nhận hiện trường.
-   Bản vẽ phát sinh.
-   Dự toán phát sinh.
-   Văn bản chấp thuận theo thẩm quyền.
-   Phụ lục hợp đồng điều chỉnh nếu cần.

## 5.14. Hồ sơ thanh toán

-   Hồ sơ đề nghị thanh toán.
-   Bảng xác định giá trị khối lượng hoàn thành.
-   Biên bản nghiệm thu khối lượng.
-   Bảng tính giá trị thanh toán.
-   Hóa đơn.
-   Chứng từ thanh toán.
-   Hồ sơ tạm ứng.
-   Hồ sơ thu hồi tạm ứng.
-   Biên bản đối chiếu công nợ.
-   Xác nhận giá trị thanh toán giữa các bên.

## 5.15. Hồ sơ quyết toán

-   Hồ sơ nghiệm thu hoàn thành phạm vi hợp đồng.
-   Bảng tính giá trị quyết toán hợp đồng.
-   Bảng tổng hợp khối lượng hoàn thành.
-   Bảng tổng hợp giá trị phát sinh.
-   Bảng tổng hợp giá trị đã thanh toán.
-   Bảng đối chiếu công nợ.
-   Bảng xác định giá trị còn phải thanh toán.
-   Các tài liệu khác theo hợp đồng và quy định áp dụng.

## 5.16. Hồ sơ bàn giao và bảo hành

-   Biên bản nghiệm thu bàn giao.
-   Biên bản bàn giao đưa vào sử dụng.
-   Hồ sơ bảo hành và cam kết bảo hành.
-   Tài liệu vận hành/bảo trì nếu thuộc phạm vi.
-   Biên bản kiểm tra trong thời gian bảo hành.
-   Biên bản sửa chữa tồn tại.
-   Biên bản xác nhận hoàn thành bảo hành.

## 5.17. Hồ sơ an toàn lao động và môi trường

-   Kế hoạch an toàn lao động.
-   Đánh giá rủi ro.
-   Biện pháp an toàn thi công.
-   Hồ sơ huấn luyện an toàn.
-   Biên bản kiểm tra an toàn.
-   Hồ sơ cấp phát bảo hộ.
-   Biên bản sự cố/tai nạn nếu có.
-   Kế hoạch bảo vệ môi trường.
-   Hồ sơ quản lý chất thải.
-   Hồ sơ kiểm tra bụi, tiếng ồn, nước thải khi áp dụng.
-   Hồ sơ đảm bảo an toàn giao thông khi thi công.

## 5.18. Hồ sơ quản lý nội bộ và tài chính công trình

Nhóm này phục vụ quản trị nội bộ, không mặc định là tài liệu phải nộp
cho chủ đầu tư:

-   Dự toán nội bộ.
-   Kế hoạch ngân sách.
-   Phiếu đề nghị mua hàng.
-   Đơn đặt hàng.
-   Phiếu nhập/xuất kho.
-   Bảng chấm công, bảng lương.
-   Theo dõi nhiên liệu.
-   Chi phí máy thi công.
-   Chi phí nhân công, vật liệu, thầu phụ.
-   Báo cáo lãi/lỗ công trình.
-   Công nợ nhà cung cấp.
-   Công nợ chủ đầu tư.

# 6. Hồ sơ đặc thù theo loại công trình

## 6.1. Đường bộ xây dựng mới

Các nhóm công việc và bằng chứng có thể gồm:

-   Nền đường: đào, đắp, xử lý nền, kiểm tra độ chặt và cao độ.
-   Lớp móng: vật liệu, cấp phối, thi công, thí nghiệm và nghiệm thu.
-   Mặt đường: bê tông nhựa hoặc bê tông xi măng, kiểm tra vật liệu và
    chất lượng.
-   Thoát nước: cống, rãnh, hố ga.
-   An toàn giao thông: biển báo, vạch sơn, hộ lan khi có.
-   Đo đạc: lý trình, mặt cắt, cao độ, kích thước.
-   Hoàn công và nghiệm thu.

## 6.2. Cầu

-   Móng, cọc và các thí nghiệm liên quan.
-   Mố, trụ.
-   Cốt thép, cốp pha, bê tông.
-   Dầm cầu: chế tạo, vận chuyển, lắp đặt và kiểm tra.
-   Bản mặt cầu.
-   Gối cầu.
-   Khe co giãn.
-   Lan can và hạng mục phụ trợ.
-   Kiểm định/thử tải khi thiết kế, quy định hoặc yêu cầu dự án yêu cầu.
-   Hoàn công và nghiệm thu.

## 6.3. Cống

-   Đào móng.
-   Nghiệm thu nền/móng cống.
-   Cốt thép, bê tông hoặc cấu kiện đúc sẵn.
-   Lắp đặt cống.
-   Thân cống, tường đầu, tường cánh.
-   Đắp trả và kiểm tra độ chặt.
-   Kích thước, cao độ và khả năng thoát nước theo yêu cầu.
-   Hoàn công và nghiệm thu.

## 6.4. Bảo dưỡng và sửa chữa đường bộ/cầu/cống

-   Hồ sơ giao việc hoặc yêu cầu sửa chữa.
-   Khảo sát và ghi nhận hiện trạng.
-   Vị trí, lý trình, tọa độ nếu có.
-   Hình ảnh trước thi công.
-   Biện pháp sửa chữa được chấp thuận khi cần.
-   Nhật ký thực hiện.
-   Vật liệu và kết quả thí nghiệm.
-   Khối lượng thực tế.
-   Hình ảnh sau thi công.
-   Biên bản nghiệm thu.
-   Hồ sơ phát sinh nếu có.

Đối với công việc sửa chữa đường bộ, hệ thống nên hỗ trợ vị trí theo
tuyến, Km/lý trình, trái/phải tuyến và tọa độ GPS.

# 7. Các thông tin đầu vào hệ thống phải thu thập

## 7.1. Thông tin dự án

-   Tên/mã dự án, tên công trình.
-   Chủ đầu tư, nhà thầu, tư vấn giám sát và các bên liên quan.
-   Địa điểm, tuyến, phạm vi.
-   Loại công trình: đường/cầu/cống.
-   Loại công việc: xây mới/sửa chữa/bảo dưỡng.
-   Nguồn vốn.
-   Ngày khởi công, tiến độ và ngày hoàn thành.
-   Người phụ trách hồ sơ.
-   Đại diện, chức danh và thẩm quyền của các bên.

## 7.2. Thông tin hợp đồng

-   Số, ngày hợp đồng.
-   Các bên ký.
-   Loại hợp đồng.
-   Giá trị và cơ cấu giá.
-   Phạm vi công việc.
-   Thời gian thực hiện.
-   Điều kiện nghiệm thu.
-   Phương thức thanh toán.
-   Tạm ứng và thu hồi tạm ứng.
-   Điều chỉnh giá.
-   Bảo hành.
-   Phụ lục và văn bản điều chỉnh.

## 7.3. Thông tin thiết kế và dự toán

-   Bản vẽ và phiên bản bản vẽ.
-   Thuyết minh.
-   Chỉ dẫn kỹ thuật.
-   Dự toán.
-   Bảng tiên lượng.
-   Mã công việc, tên công việc, đơn vị tính.
-   Khối lượng và đơn giá.
-   Các thay đổi được chấp thuận.

## 7.4. Thông tin thi công

Mỗi bản ghi công việc nên có:

-   Dự án, hạng mục và mã công việc.
-   Vị trí/lý trình/tọa độ.
-   Ngày thi công.
-   Nội dung thực hiện.
-   Nhân lực, máy móc.
-   Vật liệu sử dụng.
-   Khối lượng thực hiện.
-   Điều kiện hiện trường.
-   Hình ảnh/bằng chứng.
-   Người lập và người xác nhận.

## 7.5. Thông tin chất lượng và nghiệm thu

-   Yêu cầu kỹ thuật áp dụng.
-   Vật liệu/lô vật liệu.
-   Mẫu thử và kết quả thí nghiệm.
-   Ngày lấy mẫu, ngày thử.
-   Vị trí/hạng mục liên quan.
-   Biên bản nghiệm thu.
-   Thành phần tham gia, chữ ký và chức danh.
-   Kết luận, tồn tại và xử lý.

## 7.6. Thông tin khối lượng

Phần mềm phải phân biệt:

1.  Khối lượng hợp đồng.
2.  Khối lượng thực tế thi công.
3.  Khối lượng đã nghiệm thu.
4.  Khối lượng phát sinh.
5.  Khối lượng đề nghị thanh toán/quyết toán.

Mỗi dòng cần liên kết với mã công việc, đơn vị tính, đơn giá, vị trí,
bảng tính, bản vẽ, nhật ký, biên bản nghiệm thu và căn cứ phát sinh nếu
có.

## 7.7. Thông tin tài chính

-   Giá trị hợp đồng ban đầu.
-   Giá trị điều chỉnh.
-   Giá trị phát sinh được chấp thuận.
-   Giá trị nghiệm thu.
-   Các lần thanh toán.
-   Tạm ứng và thu hồi tạm ứng.
-   Các khoản giữ lại/khấu trừ.
-   Thuế và điều chỉnh liên quan.
-   Công nợ và số tiền còn phải thanh toán.

## 7.8. Thông tin bàn giao và bảo hành

-   Biên bản bàn giao.
-   Tài liệu hoàn công.
-   Tài liệu vận hành/bảo trì khi áp dụng.
-   Thời hạn và điều kiện bảo hành.
-   Tồn tại và lịch sử xử lý.

# 8. Thiết kế Document Management

## 8.1. Metadata tối thiểu cho mỗi tài liệu

-   `documentCode`
-   `documentName`
-   `documentType`
-   `documentCategory`
-   `projectId`
-   `contractId`
-   `workItemId` / `constructionItemId`
-   `locationOrChainage`
-   `documentDate`
-   `issuingOrganization`
-   `preparedBy`
-   `signatories`
-   `version`
-   `fileFormat`
-   `storageReference`
-   `reviewStatus`
-   `approvalStatus`
-   `confidentiality`
-   `relatedDocuments`
-   `sourceAndLegalBasis`

Không phải trường nào cũng bắt buộc với mọi loại tài liệu. Metadata cần
được định nghĩa theo document type.

## 8.2. Trạng thái tài liệu đề xuất

-   `UPLOADED`
-   `PROCESSING`
-   `NEEDS_REVIEW`
-   `CONFIRMED`
-   `REJECTED`
-   `SUPERSEDED`
-   `ARCHIVED`

Trạng thái checklist có thể tách riêng:

-   `NOT_STARTED`
-   `MISSING`
-   `UPLOADED`
-   `PROCESSING`
-   `NEEDS_REVIEW`
-   `CONFIRMED`
-   `REJECTED`
-   `NOT_APPLICABLE`

Không gộp trạng thái của file với trạng thái hoàn thành checklist.

## 8.3. Phân loại mức độ yêu cầu

-   `REQUIRED`: bắt buộc theo bộ quy tắc đã chọn.
-   `CONDITIONAL`: bắt buộc nếu điều kiện áp dụng xảy ra.
-   `OPTIONAL`: tài liệu hỗ trợ/tham khảo.

Checklist phải có giải thích căn cứ, điều kiện áp dụng và phiên bản quy
tắc.

# 9. Checklist Engine

Không hard-code hàng trăm checkbox trong frontend. Xây dựng Checklist
Engine có khả năng sinh checklist theo cấu hình.

## 9.1. Các dimension tạo checklist

-   Loại công trình: đường/cầu/cống.
-   Loại công việc: xây mới/bảo dưỡng/sửa chữa.
-   Nguồn vốn: nhà nước/tư nhân/hỗn hợp.
-   Loại hợp đồng: trọn gói/đơn giá cố định/đơn giá điều chỉnh/loại
    khác.
-   Hạng mục và công việc thực tế.
-   Yêu cầu chủ đầu tư.
-   Quy định và tiêu chuẩn áp dụng theo thời điểm.

## 9.2. Bảng dữ liệu gợi ý

  Table                           Trách nhiệm
  ------------------------------- ----------------------
  `document_categories`           Nhóm tài liệu
  `document_types`                Loại tài liệu
  `checklist_templates`           Bộ checklist mẫu
  `checklist_template_versions`   Phiên bản checklist
  `checklist_items`               Mục checklist
  `checklist_conditions`          Điều kiện áp dụng
  `project_checklists`            Checklist công trình
  `project_checklist_items`       Trạng thái từng mục
  `checklist_evidence`            Tài liệu chứng minh
  `checklist_reviews`             Lịch sử kiểm tra

## 9.3. Ví dụ rule

``` json
{
  "code": "BRIDGE_PILE_TEST",
  "name": "Hồ sơ thí nghiệm cọc",
  "category": "QUALITY",
  "applicability": {
    "workTypes": ["NEW_CONSTRUCTION"],
    "structureTypes": ["BRIDGE"],
    "workItems": ["PILE_FOUNDATION"]
  },
  "requirement": "CONDITIONAL",
  "blocking": true,
  "evidenceTypes": [
    "PILE_TEST_REPORT",
    "PILE_ACCEPTANCE_RECORD"
  ]
}
```

`blocking` phải được người có thẩm quyền nghiệp vụ cấu hình và phê
duyệt. Không tự động coi mọi tài liệu thiếu là lý do chặn xuất hồ sơ.

# 10. AI capabilities

AI là công cụ hỗ trợ, không thay thế người có thẩm quyền lập, kiểm tra,
ký và phê duyệt hồ sơ.

## 10.1. Các capability đề xuất

  -----------------------------------------------------------------------
  Capability                          Nhiệm vụ
  ----------------------------------- -----------------------------------
  Document Classifier                 Nhận diện loại tài liệu

  OCR / Layout Parser                 Đọc PDF scan, ảnh và bố cục

  Contract Extractor                  Trích xuất thông tin hợp đồng

  Drawing / Table Extractor           Hỗ trợ đọc bảng và tài liệu thiết
                                      kế phù hợp

  Quantity Extractor                  Trích xuất khối lượng, đơn vị và
                                      đơn giá

  Test Report Extractor               Trích xuất kết quả thí nghiệm

  Acceptance Extractor                Trích xuất thông tin nghiệm thu

  Document Matcher                    Đề xuất liên kết tài liệu

  Missing Document Detector           Phát hiện mục checklist thiếu

  Cross-Document Validator            Đối chiếu thông tin giữa tài liệu

  Settlement Assistant                Hỗ trợ tổng hợp quyết toán

  Document Generator                  Hỗ trợ điền biểu mẫu đầu ra
  -----------------------------------------------------------------------

## 10.2. Pipeline đề xuất

``` text
Upload
  -> File validation
  -> OCR / Parsing
  -> Document classification
  -> Structured data extraction
  -> Confidence scoring
  -> Human review
  -> Save structured data
  -> Link to project / contract / work item
  -> Checklist matching
  -> Cross-document validation
  -> Findings and correction
  -> Approved data
  -> Generate documents
```

## 10.3. Nguyên tắc AI

-   Lưu nguồn trích xuất và trang/vị trí trong tài liệu nếu có thể.
-   Lưu confidence score.
-   Trường quan trọng phải cho người dùng xác nhận.
-   Không tự bịa số liệu, ngày tháng, người ký, khối lượng hoặc kết quả
    thí nghiệm.
-   Không tự kết luận pháp lý nếu không có rule và căn cứ đã được phê
    duyệt.
-   Giữ nguyên file gốc.
-   Lưu lịch sử chỉnh sửa dữ liệu do AI trích xuất.
-   Nếu không đọc được, yêu cầu người dùng nhập hoặc kiểm tra thủ công.
-   AI chỉ đề xuất liên kết; người dùng xác nhận khi liên kết có rủi ro.

# 11. Validation Engine

Các nhóm rule cần triển khai:

1.  **Completeness:** thiếu tài liệu theo checklist.
2.  **Metadata:** thiếu mã, ngày, số hiệu, bên lập hoặc người ký.
3.  **Chronology:** trình tự ngày tháng bất hợp lý giữa thi công, thí
    nghiệm, nghiệm thu.
4.  **Quantity:** khối lượng hợp đồng, thực hiện, nghiệm thu, thanh toán
    và quyết toán không khớp.
5.  **Contract:** giá trị/đơn giá/phạm vi không khớp hợp đồng hoặc phụ
    lục.
6.  **Variation:** phát sinh chưa có căn cứ hoặc trạng thái chấp thuận
    phù hợp.
7.  **Quality:** kết quả thí nghiệm không đạt hoặc thiếu liên kết.
8.  **Acceptance:** thiếu nghiệm thu hoặc thông tin nghiệm thu chưa đầy
    đủ.
9.  **Version:** sử dụng bản vẽ/tài liệu đã bị thay thế.
10. **Financial:** tổng hợp thanh toán, tạm ứng, thu hồi và khấu trừ
    không nhất quán.

Mỗi finding nên có:

-   Mã rule.
-   Mức độ: error/warning/info.
-   Tài liệu và bản ghi liên quan.
-   Mô tả vấn đề.
-   Căn cứ/rule version.
-   Đề xuất xử lý.
-   Người chịu trách nhiệm.
-   Trạng thái xử lý.
-   Lịch sử giải quyết.

# 12. Calculation và Settlement Engine

## 12.1. Dữ liệu tính toán

-   Khối lượng hợp đồng.
-   Đơn giá hợp đồng.
-   Khối lượng nghiệm thu.
-   Đơn giá áp dụng.
-   Phát sinh tăng/giảm.
-   Điều chỉnh giá nếu hợp đồng cho phép.
-   Giá trị các đợt thanh toán.
-   Tạm ứng và thu hồi tạm ứng.
-   Khoản giữ lại, khấu trừ và thuế theo điều kiện áp dụng.

## 12.2. Nguyên tắc

-   Không dùng một công thức chung cho mọi loại hợp đồng.
-   Phải cấu hình logic theo loại hợp đồng và điều khoản cụ thể.
-   Tách dữ liệu gốc, dữ liệu tính toán và kết quả được phê duyệt.
-   Lưu phiên bản bảng tính và lịch sử thay đổi.
-   Mọi kết quả phải truy ngược về khối lượng, đơn giá và tài liệu căn
    cứ.
-   Không tự động chấp nhận phát sinh chỉ vì có khối lượng thực tế.
-   Có đối chiếu giữa nghiệm thu, thanh toán và quyết toán.

# 13. Workflow tổng thể

``` mermaid
flowchart TD
    A[Create Project] --> B[Configure Project and Funding]
    B --> C[Create Contract]
    C --> D[Import Design and BOQ]
    D --> E[Generate Project Checklist]
    E --> F[Prepare Construction]
    F --> G[Collect Site and Quality Records]
    G --> H[Upload and Classify Documents]
    H --> I[Extract Data with AI]
    I --> J[Human Review]
    J --> K[Link Evidence to Work Items]
    K --> L[Acceptance and As-built]
    L --> M[Quantity Reconciliation]
    M --> N[Payment Management]
    N --> O[Settlement Preparation]
    O --> P[Validation and Audit]
    P --> Q{Findings resolved?}
    Q -- No --> R[Correct / Supplement]
    R --> P
    Q -- Yes --> S[Generate Final Document Package]
    S --> T[Handover and Warranty]
```

# 14. Các module phần mềm đề xuất

``` text
apps/
  web/
  backend/
  worker/

modules/
  projects/
  bidding-packages/
  contracts/
  legal-documents/

  document-management/
  document-classification/
  document-extraction/
  document-review/

  engineering/
    road/
    bridge/
    culvert/
    maintenance/

  quality-management/
  material-management/
  laboratory-management/
  construction-diaries/
  acceptance-management/
  as-built-management/

  quantity-management/
  variation-management/
  payment-management/
  settlement-management/

  checklist-engine/
  validation-engine/
  calculation-engine/
  template-management/
  document-generator/

  approval-workflow/
  audit-logs/
  reporting/
```

Các domain road/bridge/culvert có thể là feature/module trong cùng
backend; không cần tách thành microservice ngay từ đầu.

# 15. Các màn hình nghiệp vụ chính

1.  Dashboard tổng quan.
2.  Danh sách dự án.
3.  Chi tiết dự án.
4.  Quản lý hợp đồng và phụ lục.
5.  Quản lý hạng mục/công việc.
6.  Quản lý thiết kế và dự toán.
7.  Quản lý nhân sự, thiết bị.
8.  Quản lý vật liệu và nhà cung cấp.
9.  Nhật ký thi công.
10. Quản lý thí nghiệm/kiểm định.
11. Quản lý nghiệm thu.
12. Quản lý bản vẽ hoàn công.
13. Quản lý khối lượng và phát sinh.
14. Quản lý thanh toán.
15. Quản lý quyết toán.
16. Kho tài liệu.
17. Checklist hồ sơ.
18. AI review và validation findings.
19. Workflow phê duyệt.
20. Sinh và xuất bộ hồ sơ.
21. Báo cáo quản trị và tài chính nội bộ.
22. Quản trị danh mục, template và rule.

# 16. Roadmap phát triển đề xuất

## Phase 0 -- Discovery và chuẩn hóa nghiệp vụ

-   Thu thập bộ hồ sơ thực tế đã hoàn thành.
-   Phỏng vấn người lập hồ sơ, kỹ sư, QA/QC, kế toán và người quản lý.
-   Chọn tối thiểu một dự án đường và một dự án cầu/cống.
-   Xác định biểu mẫu thực tế, luồng ký và yêu cầu của chủ đầu tư.
-   Chuẩn hóa taxonomy và data dictionary.
-   Xác định rule pháp lý, kỹ thuật và hợp đồng.
-   Chốt phạm vi MVP.

**Exit criteria:** có bộ tài liệu mẫu đã được chuyên gia nghiệp vụ xác
nhận; data dictionary và checklist baseline được duyệt.

## Phase 1 -- Project, Contract và Document Management

-   Quản lý dự án.
-   Quản lý hợp đồng/phụ lục.
-   Quản lý hạng mục và công việc.
-   Kho tài liệu, upload/download.
-   Metadata, versioning và phân quyền.
-   Tìm kiếm và liên kết tài liệu.

## Phase 2 -- Checklist và AI Document Processing

-   Document taxonomy.
-   Checklist template/version.
-   Điều kiện áp dụng checklist.
-   OCR và phân loại.
-   Trích xuất dữ liệu.
-   Human review.
-   Liên kết bằng chứng.

## Phase 3 -- Construction, Quality và Acceptance

-   Nhật ký thi công.
-   Vật liệu và lô vật liệu.
-   Thí nghiệm/kiểm định.
-   Quản lý nghiệm thu.
-   Quản lý hình ảnh và vị trí.
-   Bản vẽ hoàn công.
-   Liên kết công việc và bằng chứng.

## Phase 4 -- Quantity, Variation và Payment

-   Import BOQ.
-   Quản lý khối lượng.
-   Đối chiếu hợp đồng/thực tế/nghiệm thu.
-   Phát sinh.
-   Thanh toán từng đợt.
-   Tạm ứng và thu hồi.
-   Đối chiếu công nợ.

## Phase 5 -- Settlement, Validation và Document Generation

-   Calculation engine.
-   Settlement statement.
-   Validation engine.
-   Báo cáo thiếu hồ sơ.
-   Template Word/Excel/PDF.
-   Đóng gói hồ sơ.
-   Workflow review/approval.
-   Audit trail.

## Phase 6 -- Mở rộng và tối ưu

-   Báo cáo đa dự án.
-   Phân tích chi phí.
-   Mobile/site data capture.
-   Tích hợp chữ ký số nếu cần.
-   Tích hợp hệ thống kế toán/ERP nếu có.
-   Phân tích dữ liệu và AI nâng cao.

# 17. Nguyên tắc kiến trúc và dữ liệu

1.  Xây dựng modular monolith trước; chỉ tách service khi có nhu cầu rõ
    ràng.
2.  Tách file storage khỏi structured database.
3.  Lưu file gốc bất biến; version tài liệu mới là bản ghi riêng.
4.  Mỗi tài liệu có metadata và quan hệ nghiệp vụ.
5.  Checklist và validation phải version hóa.
6.  Cấu hình rule theo dự án/hợp đồng, không hard-code theo một mẫu duy
    nhất.
7.  Phân quyền theo vai trò và phạm vi dự án.
8.  Có audit log cho thao tác quan trọng.
9.  Dữ liệu AI trích xuất phải qua review phù hợp.
10. Hỗ trợ truy xuất nguồn gốc của số liệu và kết quả.
11. Thiết kế để một tài liệu có thể liên kết nhiều đối tượng nghiệp vụ
    khi hợp lệ, tránh upload trùng.
12. Phân biệt tài liệu nội bộ với tài liệu được phát hành/nộp cho bên
    ngoài.

# 18. Rủi ro và các điểm cần xác minh

Các nội dung sau chưa được xác nhận đầy đủ trong trao đổi và không được
tự giả định khi triển khai:

-   Danh sách biểu mẫu thực tế công ty đang dùng.
-   Cấu trúc bộ hồ sơ theo từng chủ đầu tư/ban quản lý.
-   Số lượng bản giấy/bản điện tử và yêu cầu đóng quyển.
-   Luồng ký, người ký và thẩm quyền.
-   Loại hợp đồng phổ biến.
-   Các tiêu chuẩn kỹ thuật và tần suất thí nghiệm áp dụng.
-   Quy trình nội bộ QA/QC.
-   Quy trình quản lý phát sinh.
-   Quy tắc tính thanh toán, tạm ứng, thu hồi và khấu trừ.
-   Các biểu mẫu Excel/Word hiện hành.
-   Hệ thống kế toán/ERP đang sử dụng.
-   Nhu cầu quản lý hồ sơ nhà thầu phụ.
-   Quy định lưu trữ, bảo mật và thời hạn lưu hồ sơ.
-   Phạm vi xử lý CAD/BIM và bản vẽ scan.
-   Chữ ký số và tích hợp với hệ thống bên ngoài.

**Quan trọng:** danh mục tài liệu trong handoff là khung taxonomy để
phân tích và xây dựng sản phẩm. Không được coi mọi mục là nghĩa vụ bắt
buộc trong mọi dự án. Cần xác minh căn cứ pháp luật hiện hành, quy định
chuyển tiếp, loại công trình, nguồn vốn, hợp đồng, thiết kế, chỉ dẫn kỹ
thuật và yêu cầu chủ đầu tư trước khi cấu hình checklist chính thức.

# 19. Bộ tài liệu cần tạo tiếp theo

Để chuyển handoff thành đặc tả có thể triển khai, cần tạo các
deliverable sau:

  -----------------------------------------------------------------------
  Deliverable                         Nội dung
  ----------------------------------- -----------------------------------
  D01 -- BRD                          Business Requirements Document

  D02 -- Process Maps                 Quy trình chi tiết từng nghiệp vụ

  D03 -- Document Taxonomy            Danh mục tài liệu đến cấp biểu mẫu

  D04 -- Data Dictionary              Định nghĩa trường dữ liệu

  D05 -- Database Design              ERD và schema

  D06 -- Checklist Catalog            Checklist theo loại công trình và
                                      điều kiện

  D07 -- Validation Catalog           Rule kiểm tra và căn cứ

  D08 -- AI Specification             OCR, extraction, confidence, review

  D09 -- API Specification            API và event contract

  D10 -- UI/UX Specification          Màn hình, form, bảng và workflow

  D11 -- Permission Matrix            Vai trò và quyền

  D12 -- Test Plan                    Test nghiệp vụ, dữ liệu và AI
  -----------------------------------------------------------------------

# 20. Việc cần làm đầu tiên

Trước khi bắt đầu code, yêu cầu công ty cung cấp:

1.  Một bộ hồ sơ công trình đường đã hoàn thành.
2.  Một bộ hồ sơ công trình cầu hoặc cống đã hoàn thành.
3.  Một bộ hồ sơ sửa chữa/bảo dưỡng nếu công ty có thực hiện.
4.  Hợp đồng và phụ lục tương ứng.
5.  Bảng tiên lượng/BOQ và bảng quyết toán.
6.  Các mẫu nhật ký, nghiệm thu, thí nghiệm, hoàn công.
7.  Các biểu mẫu Word/Excel nội bộ.
8.  Quy trình thực tế từ lúc nhận công trình đến khi bàn giao.

Thông tin nhạy cảm có thể được che trước khi cung cấp. Ưu tiên bộ hồ sơ
đã được chủ đầu tư chấp nhận để đối chiếu cấu trúc đầu ra thực tế.

Từ các mẫu này, BA và Developer cần lập bảng mapping:

`Document Type -> Required Metadata -> Related Entity -> Checklist Rule -> Validation Rule -> Output Template`

Đây là bước then chốt để hệ thống có thể tự động hỗ trợ hoàn thiện hồ sơ
đúng nghiệp vụ.

------------------------------------------------------------------------

# 21. Tóm tắt định hướng bàn giao

Sản phẩm cần được hiểu là:

**Construction Project Document & Settlement Management Platform for
Road, Bridge and Culvert Contractors.**

Nó quản lý vòng đời hồ sơ công trình từ đầu đến cuối, với bốn năng lực
lõi:

1.  **Manage:** quản lý dự án, hợp đồng, công việc và tài liệu.
2.  **Understand:** AI đọc, phân loại và trích xuất dữ liệu.
3.  **Validate:** checklist và rule engine kiểm tra tính đầy đủ, nhất
    quán.
4.  **Generate:** tổng hợp dữ liệu và sinh bộ hồ sơ đầu ra có thể kiểm
    tra, phê duyệt và phát hành.

Mục tiêu không phải để AI tự tạo ra giấy tờ hoặc tự xác nhận những việc
chưa xảy ra. Mục tiêu là giúp nhân sự công ty quản lý bằng chứng thực
tế, giảm nhập liệu lặp lại, phát hiện thiếu sót sớm và tạo bộ hồ sơ có
căn cứ, có thể truy xuất và kiểm soát.
