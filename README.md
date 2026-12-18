# StrictFit

StrictFit là ứng dụng Android quản lý và cá nhân hóa lịch tập luyện. Dự án kết hợp giáo án theo luật, kiểm tra lịch tập tại backend và lưu tiến độ trên MongoDB.

StrictFit hiện có tài khoản, hồ sơ, thư viện 53 bài, giáo án 4 tuần, quy tắc kỷ luật, lịch tuần/tháng, nhật ký từng set, điểm kỷ luật và biểu đồ tiến độ. Xem [kế hoạch](docs/implementation-plan.md), [kiến trúc](docs/architecture.md) và [tiến độ](docs/PROJECT_PROGRESS.md).

## Tài liệu để chạy demo và bảo vệ

| Bạn muốn tìm gì? | Mở tài liệu |
| --- | --- |
| Bắt đầu buổi trình bày và chọn thao tác trong 10 phút | [Kịch bản demo với giảng viên](docs/DEMO_GIANG_VIEN.md) |
| Giải thích năm tab, luồng qua backend và thời điểm lưu giáo án | [Kiến trúc, sơ đồ ca sử dụng và sơ đồ trình tự](docs/architecture.md) |
| Mở đúng collection và chỉ ra một set vừa ghi | [Schema, chỉ mục và sơ đồ ER](docs/database.md) |
| Trình bày cách chọn ngày, bài tập, set, rep và cách tính điểm | [Thuật toán và công thức](docs/algorithms.md) |
| Tra method, đường dẫn, quyền truy cập và dữ liệu gửi nhận | [Hợp đồng REST API](docs/api.md) |
| Chạy lại kiểm thử và phân biệt các kết quả đã kiểm chứng | [Hướng dẫn kiểm thử](docs/testing.md) · [Nhật ký theo phase](docs/PROJECT_PROGRESS.md) |

## Môi trường trên ổ D

- Cài Node.js 24 và npm trên ổ D (ví dụ `D:\Nodejs`), thêm thư mục chứa `node.exe` và `npm.cmd` vào `PATH`. Expo SDK 58 dùng React Native 0.88 và React 19.3. [Ma trận SDK](https://docs.expo.dev/versions/v58.0.0/)
- MongoDB cục bộ của StrictFit chạy trên ổ D. Express 5, Mongoose 9 và Axios được khóa phiên bản bằng hai file `package-lock.json`.
- Điện thoại Android cùng Wi-Fi với máy tính và Expo Go tương thích SDK 58. [Tải Expo Go cho Android](https://expo.dev/go)

### Chuẩn bị một lần

```powershell
cd D:\StrictFit
.\scripts\Install-LocalTools.ps1
```

Script tải và kiểm tra SHA-256 của MinGit và MongoDB Community trước khi giải nén vào `.local/tools`. [MinGit](https://gitforwindows.org/mingit) · [MongoDB ZIP trên Windows](https://www.mongodb.com/docs/v8.2/tutorial/install-mongodb-on-windows-zip/)

Mỗi cửa sổ PowerShell mới chạy `.\scripts\Use-StrictFitDrive.ps1` từ thư mục gốc để đưa bộ công cụ ổ D lên PATH và đặt cache npm, Expo, Gradle cùng tệp tạm trong `D:\StrictFit\.local`. Thay đổi có hiệu lực trong cửa sổ đó. Khi có SDK tại `D:\AndStu`, script dùng SDK đó và đặt thư mục cấu hình Android và AVD của dự án trong `.local/android`. [Biến môi trường Android SDK](https://developer.android.com/tools/variables)

## Chạy backend

Trong PowerShell thứ nhất, bật MongoDB của StrictFit.

```powershell
cd D:\StrictFit
.\scripts\Start-LocalMongo.ps1
```

Trong PowerShell thứ hai, bật backend.

```powershell
cd D:\StrictFit
.\scripts\Use-StrictFitDrive.ps1
cd backend
npm.cmd ci
npm.cmd run setup:env
npm.cmd run seed:exercises
npm.cmd run dev
```

Lệnh `setup:env` tạo `backend/.env` nếu thiếu và sinh khóa JWT ngẫu nhiên khi chưa có khóa. Cấu hình mẫu dùng MongoDB cục bộ tại `127.0.0.1:27018`. Dữ liệu nằm trong `.local/mongodb/data` và nhật ký nằm trong `.local/mongodb/mongod.log`. Trong PowerShell khác, kiểm tra API.

```powershell
Invoke-RestMethod http://127.0.0.1:4000/api/health
```

Phản hồi HTTP 200 chứa `data.status = ok` và `data.database = connected`. Khi một backend đang chạy mất kết nối MongoDB, API trả HTTP 503 với mã `DATABASE_UNAVAILABLE`. Nếu không kết nối được MongoDB lúc khởi động, tiến trình dừng và in hướng dẫn kiểm tra.

### Dùng MongoDB Atlas

Trong Atlas, chọn cluster, tạo database user có quyền đọc/ghi trên database `strictfit` và thêm IP public của máy chạy backend vào IP Access List của project. Trong **Connect → Drivers**, lấy URI, điền thông tin database user, chỉ định database `strictfit`, rồi đặt giá trị vào `MONGODB_URI` trong `backend/.env`. Mã hóa URL các ký tự đặc biệt trong mật khẩu trước khi đưa vào URI. Khởi động lại backend và gọi lại health check. [Hướng dẫn kết nối Atlas](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)

### Thử Atlas song song với bản demo cục bộ

Tại máy demo, cấu hình cục bộ nằm trong `backend/.env`. Để kiểm tra riêng Atlas, mở `backend/.env.atlas.local` trên ổ D và điền `MONGODB_URI=` bằng chuỗi kết nối lấy từ **Connect → Drivers** của cluster. Thay mật khẩu của database user, điền tên database thử trước dấu `?` và cho phép IP của máy chạy backend. File riêng này được Git bỏ qua. [Kết nối Atlas](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)

Trong một PowerShell mới, chạy một bản API riêng ở cổng 4100. Backend vẫn đọc các giá trị còn thiếu, như khóa JWT, từ `backend/.env`.

```powershell
cd D:\StrictFit
.\scripts\Use-StrictFitDrive.ps1
cd backend
$env:PORT = '4100'
$env:HOST = '127.0.0.1'
node.exe --env-file=.env.atlas.local server.js
```

Từ một PowerShell khác, chạy `Invoke-RestMethod http://127.0.0.1:4100/api/health` để kiểm tra API vừa mở. Để nghiệm thu quyền ghi, đăng ký một tài khoản giả qua API cổng 4100, lưu hồ sơ và đối chiếu `userprofiles.userId` với tài khoản đó trong Atlas. Dùng Ctrl+C trong cửa sổ cổng 4100 để kết thúc. Bản demo trên Wi-Fi tiếp tục dùng cổng 4000.

## Chạy trên Android

Trong PowerShell thứ ba.

Với điện thoại Android thật, kết nối điện thoại và máy tính vào cùng Wi-Fi hoặc hotspot. Nếu mới tải dự án, nạp `.\scripts\Use-StrictFitDrive.ps1` từ thư mục gốc rồi chạy `npm.cmd ci` trong `mobile/` một lần. Sau đó chạy từ thư mục gốc.

```powershell
cd D:\StrictFit
.\scripts\Start-MobileLan.ps1
```

Script lấy IPv4 từ card Wi-Fi đang kết nối. Expo tạo mã QR và app gọi API qua cùng địa chỉ. Cấu hình URL có hiệu lực trong lần chạy đó. Khi chuyển Wi-Fi, nhấn `Ctrl+C`, chạy lại script và quét QR mới. Nếu đã đổi cổng backend, truyền `-ApiPort` với cổng tương ứng.

Quét QR bằng Expo Go rồi chọn **Kiểm tra kết nối** trên màn hình đăng nhập. Nếu lỗi, mở URL API script in ra và thêm `/health` trên trình duyệt điện thoại. Nếu Wi-Fi trường chặn thiết bị kết nối với nhau, thử cho cả hai thiết bị dùng cùng hotspot. [Hướng dẫn chạy Expo](https://docs.expo.dev/get-started/start-developing/)

Với Android Emulator chuẩn, dùng `mobile/.env` với URL `http://10.0.2.2:4000/api`. Tạo AVD ở thư mục trên D và chạy trong `mobile/` sau khi nạp cấu hình môi trường.

```powershell
cd D:\StrictFit
.\scripts\Use-StrictFitDrive.ps1
cd mobile
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd start -- --go --lan
```

## Demo Phase 2

1. Chạy MongoDB, backend và Expo theo hướng dẫn ở trên. Dùng hotspot hoặc mạng riêng khi demo với backend HTTP cục bộ.
2. Chọn **Tạo tài khoản mới**. Dùng họ tên giả và email riêng cho lượt demo, ví dụ `strictfit-demo-01@example.test`.
3. Đi qua ba bước **Thể trạng**, **Mục tiêu** và **Điều kiện tập luyện**. Thử tuổi 22, chiều cao 170 cm, cân nặng 65 kg, mục tiêu 62 kg, tập 3 buổi mỗi tuần và 45 phút mỗi buổi.
4. Lưu hồ sơ để xem chỉ số tham khảo. Thử sửa cân nặng hiện tại và đối chiếu cân nặng ban đầu. Đóng hẳn app rồi mở lại để kiểm tra khôi phục phiên.
5. Thử **Đăng xuất** rồi đăng nhập lại. Trong **Thông tin tài khoản**, đổi email cần nhập mật khẩu hiện tại.

## Demo Phase 3

1. Bật MongoDB và chạy `npm.cmd run seed:exercises` trong `backend/` sau khi nạp môi trường ổ D. Lệnh seed khởi tạo 53 bài mẫu. Chạy lại lệnh sẽ cập nhật theo mã bài và giữ ObjectId.
2. Mở ứng dụng, đăng nhập, hoàn tất hồ sơ rồi chọn **Thư viện bài tập**. Gõ `day nguc` hoặc `Bench Press`.
3. Thử lọc **Ngực**, **Tạ đòn**, **Sức mạnh** và **Trung cấp**. Mở bài đẩy ngực tạ đòn để xem thiết bị, số hiệp, khoảng rep và thời gian nghỉ. Chuyển ngôn ngữ hướng dẫn bằng nút **English**.
4. Xóa từ khóa và bộ lọc rồi chọn **Xem thêm** để thử phân trang. Lọc **Cardio** để xem các bài có mục tiêu theo thời gian.

Kiểm tra API trực tiếp khi backend chạy.

```powershell
Invoke-RestMethod 'http://127.0.0.1:4000/api/exercises?muscleGroup=chest&equipment=barbell'
```

## Demo Phase 4

1. Bật MongoDB, backend và Expo theo ba cửa sổ PowerShell ở trên. Nếu thư viện trống, chạy `npm.cmd run seed:exercises` trong `backend/`.
2. Trong hồ sơ, thử chọn **Giảm mỡ**, **Mới bắt đầu**, **3 buổi/tuần**, **35 phút/buổi** và địa điểm **Tại nhà**. Lưu hồ sơ rồi mở **Giáo án → Tạo giáo án → Tạo bản xem trước**.
3. Chọn từng tuần để xem ngày sức mạnh, Cardio và nghỉ. Với cấu hình trên, mỗi tuần có hai buổi sức mạnh, một buổi Cardio và bốn ngày nghỉ.
4. Chạm vào một bài sức mạnh, giảm số hiệp từ 2 xuống 1 hoặc chọn bài thay thế nếu có. Bấm **Áp dụng vào bản xem trước**, rồi **Xác nhận giáo án** để lưu.
5. Mở giáo án đang áp dụng và chỉnh một bài sắp tới. Sau khi bấm **Lưu thay đổi**, mở **Lịch sử giáo án** để so sánh hai phiên bản. Bạn cũng có thể tạo bản xem trước mới và quay lại để kiểm tra giáo án hiện tại vẫn áp dụng.

## Demo Phase 5

1. Bật MongoDB, backend và Expo như ở trên. Dùng tài khoản demo mới hoặc tài khoản đang dùng quy tắc mặc định. Tạo và xác nhận giáo án **Giảm mỡ**, **Mới bắt đầu**, **3 buổi/tuần**.
2. Từ **Giáo án → Điều chỉnh lịch**, mở một buổi Cardio thứ Bảy. App lấy trạng thái check-in từ backend. Nếu buổi tập còn ở tương lai, check-in đang khóa.
3. Chọn **Dời lịch**, chọn Chủ nhật nếu còn trống rồi xác nhận. Ngày cũ hiện **Đã dời**. Mở ngày mới để kiểm tra bài tập vẫn giữ số hiệp và mục tiêu.
4. Mở một buổi sức mạnh sắp tới, chọn **Nghỉ phục hồi**, nhập lý do và xác nhận. Ngày đó hiện **Nghỉ** và có thể đọc lại lý do.
5. Vào **Giáo án → Quy tắc kỷ luật**. Thêm quy tắc Cardio chỉ Chủ nhật với tối thiểu và tối đa đều là 1. Tạo bản xem trước mới để so sánh với lịch cũ. Thử thêm một quy tắc Cardio chỉ thứ Bảy, cũng yêu cầu tối thiểu 1, để xem thông báo xung đột.

## Demo Phase 6

1. Bật MongoDB, backend và Expo theo các cửa sổ PowerShell ở trên. Nếu bạn dùng giáo án thật, mở buổi đủ điều kiện trong ngày. Để thử ngay, chuẩn bị buổi tập cho tài khoản demo cục bộ bằng lệnh bên dưới.
2. Trong app, mở tab **Lịch tập**. Thử chuyển **Tuần/Tháng**, chọn một ngày và mở chi tiết. Buổi tương lai hiển thị lý do check-in đang khóa.
3. Vào ngày demo và bấm **Bắt đầu buổi tập**. Nhập số lần hoặc số giây thực tế. Với bài dùng tạ, có thể ghi thêm mức tạ. Sau khi check-in một set, thử **Bỏ check-in**.
4. Ghi một set rồi tạm dừng, đóng app và mở lại. Vào **Lịch tập → Về hôm nay → Xem ngày tập → Mở buổi đang tập**. Xác nhận set đã ghi vẫn còn rồi tiếp tục.
5. Ghi đủ set, bấm **Hoàn thành buổi tập** và mở **Lịch sử tập luyện** để kiểm tra kết quả. Buổi hoàn thành cũng đổi sang màu xanh lá trên lịch.

### Chuẩn bị buổi tập hôm nay cho tài khoản demo cố định

Điền email và mật khẩu bạn chọn vào `STRICTFIT_DEMO_EMAIL` và `STRICTFIT_DEMO_PASSWORD` trong `backend/.env`. Nếu email đã tồn tại, dùng đúng mật khẩu hiện tại. Sau khi bật MongoDB cục bộ và seed 53 bài tập, chạy lệnh sau. Có thể chạy trước khi mở backend hoặc trong một PowerShell riêng.

```powershell
cd D:\StrictFit
.\scripts\Use-StrictFitDrive.ps1
cd backend
npm.cmd run seed:workout-demo
```

Lệnh in email và ngày demo theo múi giờ của hồ sơ. Đăng nhập trên Expo Go bằng mật khẩu đã đặt trong `backend/.env`. Mỗi lần chạy dùng cùng tài khoản, giữ hồ sơ và nhật ký, đồng thời chuẩn bị buổi tập nếu hôm đó chưa có. Buổi đã ghi nhận, nghỉ phục hồi hoặc đã dời được giữ nguyên khi chạy lại trong ngày. Lệnh dùng MongoDB StrictFit cục bộ tại cổng `27018`.

## Demo Phase 7

1. Bật MongoDB, backend và ứng dụng Android theo các cửa sổ PowerShell ở trên. Đăng nhập rồi mở tab **Tiến độ**.
2. Mở **Nhật ký cân nặng**, nhập số đo cho hôm nay và lưu. App quay lại Tiến độ để cập nhật cân hiện tại, BMI và biểu đồ. Sửa lại trong cùng ngày sẽ cập nhật số đo ngày đó. Biểu đồ nối các ngày đã ghi khi có nhiều số đo.
3. Để thử số liệu tập, chuẩn bị buổi hôm nay bằng tài khoản demo như ở Phase 6. Ghi một set rồi quay lại Tiến độ để xem số set đã tăng. Ghi đủ set và hoàn thành buổi để xem điểm kỷ luật, tỷ lệ giáo án và cột buổi tập trong tuần đổi theo nhật ký.

## Demo Phase 8

1. Mở **Trang chủ** để xem buổi hôm nay, tuần hiện tại và các số liệu tiến độ. Có thể bắt đầu buổi hợp lệ ngay trên Trang chủ.
2. Dùng năm tab **Trang chủ**, **Lịch tập**, **Giáo án**, **Tiến độ** và **Cá nhân**. Khi quay lại từ màn hình chi tiết, ứng dụng tải lại dữ liệu của tab đang mở.
3. Chạy luồng đăng ký → lưu hồ sơ → tạo và xác nhận giáo án → xem lịch. Bộ tạo giáo án mặc định xếp từ thứ Hai hiện tại hoặc thứ Hai kế tiếp theo múi giờ hồ sơ. Muốn thực hiện buổi ngay trong ngày demo, dùng tài khoản đã chuẩn bị ở Phase 6.

### Tạo APK demo cục bộ trên Windows

Chuẩn bị Node/npm, JDK và Android SDK trên ổ D. Script dùng `ANDROID_HOME` và `JAVA_HOME` do `Use-StrictFitDrive.ps1` thiết lập. Máy phát triển StrictFit đã có NDK **27.1.12297006**, Platform và Build Tools trên D. Trên máy khác, cài đúng phiên bản NDK mà Gradle báo thiếu trong Android SDK trên D. [Hướng dẫn cài Android NDK](https://developer.android.com/studio/projects/install-ndk) · [Hướng dẫn build cục bộ của Expo](https://docs.expo.dev/guides/local-app-production/)

Bật backend. Với điện thoại thật, nhập IPv4 Wi-Fi của máy tính. Với máy ảo Android chuẩn, dùng `http://10.0.2.2:4000/api`.

```powershell
cd D:\StrictFit
ipconfig
$strictFitDemoIp = Read-Host 'Nhap IPv4 Wi-Fi cua may tinh'
.\scripts\Build-AndroidDemo.ps1 -ApiUrl "http://${strictFitDemoIp}:4000/api"
```

Script build trong `D:\StrictFit\.local\android`, sau đó chép APK thành `D:\StrictFit\.local\android\StrictFit-0.1.0-demo.apk` và in SHA-256. Có thể cài bằng `adb install` hoặc chép file sang điện thoại để cài thủ công. URL API được nhúng khi build. APK đã nghiệm thu trên máy này dùng `http://192.168.200.104:4000/api`; IPv4 có thể đổi theo Wi-Fi. Nếu đổi IP, build lại APK với địa chỉ mới hoặc dùng Expo Go cùng `Start-MobileLan.ps1`.

Với bản demo HTTP, Android chỉ cho phép kết nối không mã hóa đến máy chủ API đã chọn. Có thể truyền URL HTTPS nếu backend dùng HTTPS. Bản APK demo sử dụng chữ ký debug có sẵn của template Expo để cài thử tại chỗ. [Cấu hình mạng Android](https://developer.android.com/privacy-and-security/security-config)

## Kiểm thử

Nạp `scripts/Use-StrictFitDrive.ps1` trong terminal trước khi chạy kiểm thử.

- Từ `backend/`, chạy `npm.cmd test` để kiểm tra health check, hồ sơ, thư viện, giáo án, quy tắc, khung lịch và ghi nhận buổi tập.
- Từ `backend/`, chạy `npm.cmd run test:integration` khi MongoDB cục bộ đang chạy. Cài dependency của cả hai ứng dụng trước khi chạy, vì bộ test kiểm tra cả client Axios của mobile. Tài khoản giả, thư viện, giáo án và nhật ký kiểm thử nằm trong database `strictfit_test_…` riêng theo từng lần chạy.
- Từ `mobile/`, chạy `npm.cmd run check:deps` và `npm.cmd run build:android-js` để kiểm tra tương thích dependency và xuất bundle Metro cho Android.
- Khi backend đang chạy, từ `mobile/` đặt `$env:EXPO_PUBLIC_API_URL = 'http://127.0.0.1:4000/api'` trong PowerShell trên máy tính rồi chạy `npm.cmd run smoke:health`. Lệnh chạy chính client Axios của mobile qua Node.js. Sau khi chạy, bỏ biến override bằng `Remove-Item Env:EXPO_PUBLIC_API_URL` trước khi khởi động Expo từ terminal đó.
