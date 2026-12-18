# Từ hồ sơ cá nhân đến một buổi tập

Giả sử một người mới tập ở nhà, muốn giảm mỡ, chọn 3 buổi mỗi tuần và có 35 phút mỗi buổi. Với thư viện mẫu và quy tắc mặc định, StrictFit chọn **2 buổi sức mạnh toàn thân, 1 buổi Cardio và 4 ngày nghỉ** mỗi tuần. Người dùng có thể xem bài nào được giao và chỉnh sửa trước khi lưu. [Bộ tạo giáo án](../backend/src/algorithms/workoutGenerator.js)

## Hệ thống chọn bài như thế nào?

1. **Đọc điều kiện.** Backend lấy mục tiêu, trình độ, lịch rảnh theo số buổi và số phút, địa điểm, thiết bị, múi giờ, thư viện bài tập và quy tắc của tài khoản. Chu kỳ bắt đầu vào thứ Hai hôm nay hoặc thứ Hai sắp tới.
2. **Chia số buổi.** Với mục tiêu giảm mỡ, bộ tạo ưu tiên 1 buổi Cardio nếu tập 2–4 buổi/tuần, 2 buổi nếu tập từ 5 buổi. Sau đó thử các số buổi Cardio gần mức ưu tiên, trong giới hạn của quy tắc và phục hồi. Số buổi sức mạnh quyết định cách chia nhóm cơ như bảng dưới.
3. **Xếp ngày trong tuần.** Backend thử các tổ hợp ngày được phép cho sức mạnh, chừa chỗ cho Cardio. Những tổ hợp có hai ngày sức mạnh liền nhau trùng nhóm cơ chính bị loại, kể cả ranh giới Chủ nhật–thứ Hai. Mặc định giữ tối thiểu 1 ngày nghỉ và tối đa 3/4/5 buổi sức mạnh cho người mới/trung cấp/nâng cao.
4. **Lập một buổi.** Với buổi toàn thân đầu tiên, bộ tạo lần lượt tìm bài cho đùi trước, ngực, lưng, rồi đến các nhóm tiếp theo nếu còn thời gian. Bài phải vừa trình độ, đủ **tất cả** thiết bị và phù hợp nơi tập. Thuật toán lấy tối đa một bài mỗi nhóm ở lượt đầu, sau đó mới cân nhắc bài thứ hai. Cùng một bài chỉ xuất hiện một lần trong buổi. Buổi dài 35 phút chứa tối đa 4 bài và thực tế có thể ít hơn.
5. **Xếp thứ tự giữa các bài phù hợp.** Ưu tiên bài ít xuất hiện trong chu kỳ, sau đó xét thiết bị theo nơi tập. Nếu vẫn bằng nhau, dùng giá trị tính từ mã bản nháp, ngày và ID bài để phân thứ tự. Vì vậy tạo một bản nháp mới có thể đổi tên bài. Khi xác nhận cùng bản nháp, máy chủ dựng lại đúng lựa chọn ban đầu. [Cách xếp hạng và chọn bài](../backend/src/algorithms/workoutGenerator.js)
6. **Kiểm tra và lưu.** Backend kiểm tra đủ ngày, đúng loại, nhóm cơ, thời lượng và mục tiêu set. Nếu thiếu bài phù hợp hoặc quy tắc xung đột, ứng dụng hiển thị lý do. Khi người dùng xác nhận, backend kiểm tra lại hồ sơ, bản nháp, phiên bản quy tắc và các chỉnh sửa, rồi mới lưu vào MongoDB. [Dịch vụ giáo án](../backend/src/services/plans.js)

| Số buổi **sức mạnh** mỗi tuần | Cách chia lịch trong mã nguồn |
| --- | --- |
| 0 | Chỉ Cardio nếu bộ quy tắc cho phép. |
| 1–2 | Toàn thân. Riêng 2 buổi, mục tiêu tăng cơ và trình độ nâng cao dùng thân trên/thân dưới. |
| 3 | Đẩy/kéo/chân cho người tăng cơ ở trình độ trung cấp hoặc nâng cao. Trường hợp còn lại dùng toàn thân. |
| 4 | Thân trên/thân dưới. |
| 5 | Chia theo nhóm cơ cho mục tiêu tăng cơ. Các mục tiêu khác dùng đẩy/kéo/chân. |

Các nhóm cơ và cách luân phiên tuần được khai báo riêng để có thể kiểm thử độc lập. [Quyết định cách chia lịch](../backend/src/algorithms/workoutSplits.js)

### Số set, số rep, mức tạ và thời gian

- Bài sức mạnh bắt đầu ở 2 set khi người tập là người mới, thời lượng tối đa 25 phút hoặc mục tiêu giảm mỡ. Các trường hợp còn lại bắt đầu ở 3 set. Kết quả bị chặn bởi số set tối đa của bài. Với bài tính theo rep, hệ thống ưu tiên 10–15 rep cho giảm mỡ, 8–12 cho tăng cơ hoặc duy trì. Nếu khoảng giao với khung bài tập có ít hơn hai giá trị, dùng khung tham khảo của bài.
- Mục tiêu tăng cơ dùng thời gian nghỉ ít nhất 75 giây giữa hai set. Một buổi sức mạnh dành 180 giây khởi động, 20 giây chuyển cho mỗi bài và ước tính 3 giây mỗi rep ở đầu trên của khoảng rep. Ví dụ, một bài 2 × 10 rep, nghỉ 60 giây, thực hiện hai bên cùng lúc, đóng góp `2 × 10 × 3 + 60 + 20 = 140` giây. Nếu thêm bài làm cả buổi vượt thời lượng, bộ tạo bỏ qua bài đó.
- Cardio lấy một bài, một set tính theo giây trong thời lượng cho phép. Với bài sức mạnh có tạ, hệ thống ưu tiên số kg thực tế của đúng bài trong tối đa 20 buổi hoàn thành gần đây có ghi tạ dương, sau đó mới dùng số kg đã gán trong giáo án đang áp dụng. Nếu thiếu cả hai, ô mức tạ để trống. [Công thức đề xuất](../backend/src/algorithms/exercisePrescription.js) · [Đọc lịch sử tạ](../backend/src/services/workoutExecution.js)

Các con số trên là tham số của MVP. Cơ sở tham khảo, phần có thể trình bày trong báo cáo và giới hạn khi đánh giá hiệu quả dài hạn nằm ở mục [Nguyên tắc xây dựng giáo án](architecture.md#nguyên-tắc-xây-dựng-giáo-án).

## Quy tắc kỷ luật có ích gì?

Người dùng có thể tin rằng ngày còn trống trên lịch thật sự phù hợp để dời buổi và điểm tuân thủ phản ánh những buổi đã đến hạn. Ví dụ, người đang có lịch Cardio thứ Bảy muốn đổi sang Chủ nhật vì lịch học. Backend kiểm tra Chủ nhật còn trống trong cùng tuần, loại tập được phép và buổi chưa bắt đầu. Nếu đạt, toàn bộ bài và set chuyển sang Chủ nhật. Khi mở app vào thứ Bảy, người dùng thấy buổi đã dời. Nếu cần hồi phục, họ có thể ghi lý do nghỉ trước khi buổi bắt đầu.

- Quy tắc bật cùng loại được áp dụng đồng thời. Ngày hợp lệ là giao các tập ngày. Mức sàn là số lớn nhất trong các mức tối thiểu, mức trần là số nhỏ nhất trong các mức tối đa. Nếu yêu cầu 1 buổi nhưng giao ngày trống, API trả lỗi. Khi một loại tập chưa có quy tắc bật, hệ thống dùng mặc định cho loại đó. [Tính và kiểm tra chính sách](../backend/src/services/disciplinePolicy.js)
- Khi bắt đầu và ghi set, server kiểm tra buổi, ngày địa phương và quyền thao tác. Mobile hiển thị lý do server trả về. Buổi còn mở hôm nay chuyển thành bỏ tập khi đã sang ngày mới. Ngày nghỉ hợp lệ và ngày gốc đã dời được giữ trên lịch. [Kiểm tra lịch và dời lịch](../backend/src/services/workoutSchedule.js) · [Kiểm tra nhật ký](../backend/src/services/workoutExecution.js)

## Cách đọc các chỉ số

| Chỉ số | Cách tính và ví dụ |
| --- | --- |
| Tiến độ một buổi | Số set đã ghi / số set bắt buộc × 100, làm tròn. Ghi 1/6 set được 17%. |
| Discipline Score | Số buổi hoàn thành / (hoàn thành + bỏ lỡ) × 100. Đã hoàn thành 2 buổi và bỏ 1 buổi được 67%. Buổi hôm nay còn mở, buổi tương lai và ngày nghỉ được loại khỏi mẫu số. Khi chưa có buổi đến hạn, API trả `null`. |
| Tỷ lệ giáo án | Số buổi đã hoàn thành của chu kỳ hiện tại / tổng buổi tập của chu kỳ × 100. Nếu cùng 2 buổi hoàn thành đó thuộc chu kỳ có 12 buổi, tỷ lệ là 17%. |
| Chuỗi tuân thủ | Đếm liên tiếp các buổi hoàn thành theo thứ tự ngày tập. Nghỉ đúng lịch giữ chuỗi. Bỏ một buổi làm chuỗi về 0. |
| BMI | Cân nặng (kg) / chiều cao² (m²), làm tròn 1 chữ số. |
| BMR và TDEE | Mifflin–St Jeor dùng `10 × kg + 6,25 × cm − 5 × tuổi`, cộng 5 với nam hoặc trừ 161 với nữ. BMR và TDEE để trống khi chưa chọn giới tính tính toán. TDEE lấy BMR trước khi làm tròn nhân 1,375 / 1,55 / 1,725 cho 1–2 / 3–5 / 6–7 buổi mỗi tuần. |
| Khoảng tuần tham khảo | Lấy chênh lệch cân nặng tuyệt đối chia lần lượt cho 0,5 và 0,25 kg/tuần, làm tròn lên. Đây là kịch bản thay đổi cân nặng. App không đo lượng mỡ hay chẩn đoán thể trạng. |

Các chỉ số dùng số liệu đã ghi của tài khoản. Biểu đồ buổi tập đếm số lần hoàn thành trong sáu tuần. [Tổng hợp tiến độ](../backend/src/services/progressMetrics.js) · [Chỉ số hồ sơ](../backend/src/services/profileMetrics.js)
