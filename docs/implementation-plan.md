# Kế hoạch triển khai StrictFit

| Phase | Phạm vi | Tiêu chí kiểm thử trước checkpoint |
| --- | --- | --- |
| 1. Nền tảng | Khảo sát môi trường, khởi tạo Expo và Express, cấu hình Mongoose, health check và màn hình kết nối | API thật ping MongoDB, Axios đọc kết quả, Expo kiểm tra dependency và xuất bundle Android. Mở ứng dụng bằng Expo Go khi có thiết bị. |
| 2. Xác thực và hồ sơ | Register, login, JWT, SecureStore, thiết lập mục tiêu và sở thích tập, BMI/BMR/TDEE | Kiểm thử dữ liệu sai, xác thực token, quyền truy cập hồ sơ, khôi phục phiên và công thức. |
| 3. Thư viện bài tập | Seed 40–60 bài có hướng dẫn Việt–Anh, danh sách, bộ lọc, chi tiết | Chạy lại seed, kiểm thử tìm kiếm và lọc kết hợp, kiểm tra dữ liệu hiển thị trên mobile. |
| 4. Tạo giáo án | Tạo lịch 4 tuần, chọn split và bài tập, xem trước, chỉnh sửa, thay thế, xác nhận và lưu lịch sử | Kiểm thử lịch, giới hạn thời lượng, thiết bị và set/rep. Chỉ lưu khi người dùng xác nhận. Xây bộ kiểm tra lịch tối thiểu để bảo vệ tính hợp lệ ngay trong phase này. |
| 5. Kỷ luật tập luyện | Lưu và sửa quy tắc, phát hiện xung đột, xác minh dời lịch, nghỉ phục hồi và quyền check-in | Kiểm thử khóa Cardio, xung đột, ngày tương lai, nghỉ hợp lệ và các trường hợp dời lịch. |
| 6. Lịch và thực hiện | Tuần/tháng, buổi tập, bắt đầu/tạm dừng/tiếp tục, check-in và bỏ check-in từng set, đồng hồ nghỉ và lịch sử | Kiểm thử ghi set đồng thời, hoàn thành, tiếp tục sau khi mở lại app và trạng thái MISSED qua nửa đêm. |
| 7. Tiến độ | Nhật ký cân nặng, biểu đồ, số liệu giáo án và Discipline Score | Kiểm thử ngày nghỉ, lịch tương lai, mẫu số bằng 0 và số liệu đối chiếu với log. |
| 8. Hoàn thiện | Rà soát thiết kế, lỗi và khả năng sử dụng, luồng Android, dữ liệu demo, hướng dẫn APK | Chạy luồng từ đăng ký đến hoàn thành buổi tập trên Android, kiểm thử lại API và thuật toán. |
| 9. Tài liệu | Kiến trúc, schema, REST API, thuật toán, Mermaid use case/ER/sequence và kịch bản demo | Kiểm tra hướng dẫn trên bản cài mới, đối chiếu tài liệu với hợp đồng API và mã chạy thực tế. |

Checkpoint Phase 9 ngày 05/12/2026 đã hoàn thành tài liệu và kiểm tra cài mới trên D. Nghiệm thu bổ sung ngày 08/12/2026 đã build và mở APK trên máy ảo, đồng thời xác nhận luồng Expo Go trên điện thoại thật. Còn chờ cài APK trực tiếp trên điện thoại và URI Atlas. [Kết quả và cách chạy lại](testing.md)
