# StrictFit

- Giữ phạm vi ở MVP cho bài tập lớn cá nhân. Triển khai và kiểm tra từng phase theo [kế hoạch](docs/implementation-plan.md). Cập nhật [tiến độ](docs/PROJECT_PROGRESS.md) sau mỗi phase.
- Dùng JavaScript. Mobile dùng Expo và React Native, React Navigation, Context API, Axios, SecureStore và StyleSheet. Server dùng Express, MongoDB và Mongoose.
- Kiểm tra tài liệu Expo và ma trận phiên bản trước khi thêm native dependency. Cài các gói native bằng `npx expo install` rồi chạy `npx expo install --check`. Giữ package lock của cả hai ứng dụng.
- Tách màn hình, client API, middleware, service, thuật toán và model. Đặt Workout Generator và Discipline Engine trong các module độc lập có thể kiểm thử.
- Quyền sở hữu, quy tắc tạo hoặc đổi lịch, check-in và điều kiện hoàn thành được xác thực tại backend. Tính ngày lịch theo múi giờ hồ sơ, mặc định `Asia/Ho_Chi_Minh`. Giữ lịch sử khi thay giáo án.
- Mọi đường dẫn API bắt đầu bằng `/api`. Phản hồi thành công có `success: true` và `data`. Phản hồi lỗi có `success: false` và `error.code`, `error.message`. Mã lỗi ổn định phục vụ UI.
- Lưu cấu hình trong biến môi trường, chỉ theo dõi `.env.example`. Token lưu trong SecureStore. Giữ bí mật, hash mật khẩu và lỗi nội bộ ở server.
- Giao diện mặc định tiếng Việt, nền tối và điểm nhấn lime. Có trạng thái đang tải, rỗng và lỗi ở các luồng có dữ liệu. Các chỉ số thể trạng mang tính tham khảo.
- Viết kiểm thử cho nghiệp vụ trọng yếu. Mỗi checkpoint ghi lệnh kiểm thử, kết quả thực tế, phần việc còn mở và nội dung có thể trình bày khi bảo vệ.
- Làm việc trên ổ D. Nạp `scripts/Use-StrictFitDrive.ps1` trước khi chạy công cụ trong mỗi PowerShell. Giữ cache, tệp tạm, cấu hình và dữ liệu MongoDB cục bộ trong `.local/`. Dùng công cụ trên ổ D.
