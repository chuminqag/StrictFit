# Kiểm thử và chạy lại bản demo

Checkpoint 05/12/2026 dùng bản sao mã nguồn mới trong `D:\StrictFit\.local`, không sao chép `node_modules` hay `.env` đang dùng. Cả hai ứng dụng được cài lại từ lockfile. MongoDB dùng dữ liệu thử riêng. Tài khoản và lịch demo thường dùng của sinh viên được giữ nguyên.

## Chạy lại trên máy phát triển

Chuẩn bị Node/npm và MongoDB trên D theo README. Nếu đây là lần cài đầu, chạy `npm.cmd ci` cho cả `backend` và `mobile`. Bộ tích hợp sử dụng cả client Axios của mobile. [Hướng dẫn cài và cấu hình Atlas](../README.md#chạy-backend)

**PowerShell 1** chạy MongoDB cục bộ trong suốt quá trình thử.

```powershell
cd D:\StrictFit
.\scripts\Start-LocalMongo.ps1
```

**PowerShell 2** kiểm tra các quy tắc và kết quả qua API. Các bộ tích hợp dùng database `strictfit_test_…` riêng theo lần chạy ở `127.0.0.1:27018`.

```powershell
cd D:\StrictFit
.\scripts\Use-StrictFitDrive.ps1
cd backend
npm.cmd test
npm.cmd run test:integration
```

**PowerShell 3** kiểm tra dependency Expo và xuất bundle JavaScript/Hermes cho Android.

```powershell
cd D:\StrictFit
.\scripts\Use-StrictFitDrive.ps1
cd mobile
npm.cmd run check:deps
npm.cmd run build:android-js -- --max-workers 1
```

Để kiểm tra kết nối của ứng dụng, bật backend theo README. Trong `mobile` của PowerShell 3 chạy các lệnh dưới đây. Sau đó mở ứng dụng bằng script LAN để thử tuyến mạng từ thiết bị thật.

```powershell
$env:EXPO_PUBLIC_API_URL = 'http://127.0.0.1:4000/api'
npm.cmd run smoke:health
Remove-Item Env:EXPO_PUBLIC_API_URL
```

## Kết quả đã quan sát

| Kiểm tra | Dữ liệu hoặc thao tác | Kết quả |
| --- | --- | --- |
| Cài mới, Phase 9 | `npm.cmd ci` trong cả hai app, `npm.cmd run setup:env` với backend, tạo `mobile/.env` từ mẫu | Cài thành công với công cụ trên D, backend tự sinh khóa JWT. |
| Unit, Phase 9 | `npm.cmd test` | **34/34 đạt**. Bao gồm BMI/BMR, xếp lịch 28 ngày, lọc thiết bị, set/rep, mốc nửa đêm và Discipline Score khi mẫu số bằng 0. |
| Tích hợp, Phase 9 | `npm.cmd run test:integration` trên MongoDB cục bộ | **34/34 đạt**. Có đăng ký/đăng nhập, JWT, cách ly tài khoản, bản xem trước cũ, dời lịch, nghỉ phục hồi, ghi trùng set, hoàn thành, ghi cân và tải dữ liệu Trang chủ. |
| Seed và kết nối, Phase 9 | Seed thư viện trên DB trống, seed demo hai lần, đăng nhập qua HTTP và gọi `/workouts/today` | Có 53 bài. Lần seed thứ hai giữ lịch. Buổi hôm nay là `PENDING` và có quyền bắt đầu. Client Axios của mobile nhận `database: connected`. |
| Expo, Phase 9 | `check:deps` và `build:android-js -- --max-workers 1` | Phiên bản tương thích, xuất thành công bundle Hermes vào `mobile/dist` của bản cài mới. |
| Giao diện Android, Phase 8 | Android 36, Expo Go. Đăng ký, qua ba bước hồ sơ, xác nhận lịch, mở năm tab, ghi cân, bắt đầu và tạm dừng/tiếp tục. | Đã nhập 1 set từ giao diện, chuẩn bị 5 set qua API kiểm thử và bấm hoàn thành trên Android. Đối chiếu được 6 set và cân nặng 64,5 kg trong dữ liệu trả về. |

Bộ tài liệu cũng được đối chiếu theo từng method và đường dẫn với 36 route Express, theo tên với 6 collection trong schema Mongoose và theo liên kết giữa các tệp Markdown. Mermaid đã phân tích thành công cả bốn sơ đồ kiến trúc, ca sử dụng, ER và trình tự.

## Nghiệm thu bổ sung · 08/12/2026

| Kiểm tra | Kết quả thực tế |
| --- | --- |
| Unit và tích hợp | `npm.cmd test`: **34/34**. `npm.cmd run test:integration`: **35/35** với MongoDB cục bộ. |
| Seed và lịch demo | Seed thư viện có 53 bài. Seed demo lần hai giữ lịch hiện có. Buổi 08/12/2026 là `PENDING`, `canStart: true`. |
| Điện thoại thật qua Expo Go | Người dùng xác nhận đã ghi một set, đóng/mở lại app vẫn thấy set. Nhật ký đã được đối chiếu trong MongoDB cục bộ. |
| APK native | Đã build APK release cho `arm64-v8a` và `x86_64`, xác minh chữ ký, cài và mở trên AVD Android 36. |
| Tệp APK | `D:\StrictFit\.local\android\StrictFit-0.1.0-demo.apk`, SHA-256 `19A9AFC85432CCA5EF9CDA5B6CF7EACF8912647CB330D9315CDC9931ACC40A72`. |
| Atlas | Chưa thử được. `backend/.env.atlas.local` tồn tại nhưng `MONGODB_URI` đang trống. |
| Cài APK lên điện thoại thật | Chưa thử bằng ADB vì `adb devices -l` không liệt kê thiết bị. APK có thể chép sang điện thoại để cài thủ công. |

APK hiện nhúng API `http://192.168.200.104:4000/api`, là IPv4 của máy demo lúc build. Nếu đổi mạng, hãy build lại với IPv4 hiện tại. Muốn kiểm tra Atlas, điền URI có quyền vào `D:\StrictFit\backend\.env.atlas.local`, giữ nguyên file trong `.gitignore`, rồi chạy API riêng ở cổng 4100 theo [README](../README.md#thử-atlas-song-song). Không dùng `seed:workout-demo` với Atlas.

### Việc còn mở

1. Chép APK trên sang điện thoại Android, cài và đăng nhập khi điện thoại truy cập được API tại địa chỉ đã nhúng. Nếu IPv4 hiện tại khác, build lại theo [hướng dẫn APK](../README.md#tạo-apk-demo-cục-bộ-trên-windows).
2. Cấu hình `MONGODB_URI` trong file Atlas riêng nếu cần trình diễn Atlas. Hiện chưa có URI được lưu trong workspace.
3. Tăng tải thích ứng qua nhiều buổi là hướng phát triển, không thuộc MVP đã nghiệm thu.
