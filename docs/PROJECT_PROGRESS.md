# Tiến độ StrictFit

## Phase 1 · Nền tảng

Checkpoint ngày 26/11/2026. Mã nguồn Phase 1 và kiểm thử trên máy phát triển đã xong. Đã dừng để chạy thử trên điện thoại trước Phase 2.

### Đã triển khai

- Khởi tạo Git cục bộ và hai ứng dụng JavaScript trong monorepo. Có hai file khóa dependency và hai mẫu biến môi trường.
- Expo SDK 58 với giao diện tiếng Việt, nền tối và điểm nhấn lime. Màn hình gọi Express qua Axios và hiển thị trạng thái đang tải, sẵn sàng, lỗi kết nối hoặc MongoDB chưa sẵn sàng.
- Express 5 đọc cấu hình bằng dotenv và kết nối MongoDB qua Mongoose 9. `GET /api/health` ping MongoDB, trả HTTP 200 khi sẵn sàng hoặc HTTP 503 khi mất kết nối. Middleware dùng định dạng lỗi chung.
- Có hướng dẫn chạy bằng MongoDB cục bộ hoặc Atlas, chạy Expo Go và xử lý lỗi kết nối LAN.

| Khu vực | Tệp đã tạo |
| --- | --- |
| Quy ước và hướng dẫn | `AGENTS.md`, `.gitignore`, `README.md`, `docs/implementation-plan.md`, `docs/architecture.md`, `docs/PROJECT_PROGRESS.md` |
| Backend | `backend/server.js`, `backend/src/app.js`, `backend/src/config/{env,database}.js`, `backend/src/middleware/errors.js`, `backend/src/routes/health.js`, `backend/tests/health.test.js` |
| Mobile | `mobile/App.js`, `mobile/index.js`, `mobile/app.json`, `mobile/src/api/health.mjs`, `mobile/src/screens/ConnectionScreen.js`, `mobile/src/theme/colors.js`, `mobile/tests/health-smoke.mjs` |
| Cấu hình | `package.json`, `package-lock.json`, `.env.example` trong mỗi ứng dụng. Hai file `.env` dùng để chạy tại máy phát triển và được Git bỏ qua. |

### Kết quả thực tế

Môi trường Windows có Node.js 24.14.0, npm 11.9.0, Git 2.45.1 và MongoDB 8.2.6 đang chạy cục bộ.

| Kiểm tra | Kết quả |
| --- | --- |
| Backend `npm.cmd test` | 6/6 qua, gồm HTTP 200, 503, 404, JSON sai và cấu hình. |
| MongoDB cục bộ | `mongosh` trả `{"ok":1}`. API thật trả HTTP 200, `database: connected` qua IP loopback và IPv4 Wi-Fi. |
| Backend với URI không truy cập được | Báo lỗi kết nối và thoát với mã 1. |
| Mobile `npm.cmd run smoke:health` | Client Axios dùng trong app nhận được phản hồi sẵn sàng từ API thật qua IPv4 Wi-Fi. Chạy client bằng Node.js. |
| Mobile `npm.cmd run check:deps` và Expo Doctor 1.21.8 | Dependency khớp SDK, Expo Doctor đạt 20/20. |
| Mobile `npm.cmd run build:android-js` | Xuất được bundle Android Hermes và font Ionicons. Tạo được fingerprint Android. |
| Metro trên LAN | HTTP 200 cho manifest `exposdk:58.0.0` và cho bundle phát triển Android. Gửi yêu cầu từ máy phát triển. |
| `npm audit` | 0 cảnh báo ở cả hai ứng dụng sau lần cập nhật cuối. |

Expo SDK 58.0.26 dùng React Native 0.88.1 và React 19.3.0. Khai báo `expo-font` trực tiếp theo yêu cầu của Expo Doctor. Khóa `minimatch@11.0.9` riêng dưới `@expo/fingerprint` để xử lý cảnh báo [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249). Kiểm tra lại Expo Doctor, bundle và fingerprint sau khi cập nhật. Có thể bỏ override khi phiên bản Expo tương thích đã nâng dependency đó.

### Chạy thử và phần cần xác nhận

1. Từ `D:\StrictFit`, chạy `.\scripts\Start-LocalMongo.ps1` để bật MongoDB dự án trên cổng 27018.
2. Nạp `.\scripts\Use-StrictFitDrive.ps1` trong PowerShell mới. Bật backend bằng `npm.cmd run dev` trong `backend/` và mở `http://127.0.0.1:4000/api/health`.
3. Nạp `.\scripts\Use-StrictFitDrive.ps1` trong PowerShell khác. Dùng IPv4 Wi-Fi hiện tại trong `mobile/.env`, chạy `npm.cmd start -- --go --lan` trong `mobile/` và quét QR bằng Expo Go SDK 58.
4. Xác nhận màn hình báo **Hệ thống sẵn sàng**. Các tùy chọn cấu hình và cài dependency có trong [README](../README.md).

Chưa mở được app trên thiết bị thật hoặc emulator trong môi trường kiểm thử. Chưa kiểm chứng kết nối Atlas vì chưa có URI được cấp quyền. Phase 1 kiểm chứng với dịch vụ MongoDB cục bộ đang chạy.

### Nội dung bảo vệ

Mobile gọi REST API. Express dùng Mongoose để truy vấn MongoDB và giữ URI trên server. Health check gửi lệnh ping thật, nhờ đó có thể phân biệt API đang chạy với tình trạng database. `0.0.0.0` cho phép backend lắng nghe trên các giao diện mạng, còn điện thoại dùng IPv4 Wi-Fi cụ thể của máy chạy backend.

### Cập nhật môi trường ổ D · 26/11/2026

- `scripts/Use-StrictFitDrive.ps1` nạp Node/npm, Git, ADB và JDK từ ổ D. Thư mục cấu hình Expo, cache npm, tệp tạm, Gradle và cấu hình Android nằm trong `D:\StrictFit\.local`. Git bỏ qua thư mục này.
- `scripts/Install-LocalTools.ps1` tải bản ZIP và xác minh SHA-256 của MinGit 2.56.1 và MongoDB 8.2.12. `scripts/Start-LocalMongo.ps1` chạy MongoDB riêng của StrictFit tại `127.0.0.1:27018`. Đã cập nhật `backend/.env.example` và cấu hình cục bộ.
- Xác nhận đường dẫn của các công cụ và thư mục tạm của Node, thư mục cấu hình thực tế của Expo, cache Metro phát sinh trong `.local/tmp` và log npm trong `.local/npm-cache`. Xác nhận MongoDB chạy từ ổ D và sử dụng `.local/mongodb/data` cùng `.local/mongodb/mongod.log`.
- Chạy lại backend **6/6**, kiểm tra dependency Expo và xuất bundle Android thành công. API trả `database: connected` với MongoDB chạy trên D. Smoke test bằng chính client Axios của mobile cũng qua.
- Android SDK và JDK có sẵn trên D. Việc mở ứng dụng trên thiết bị vẫn là bước chạy thử tại checkpoint. Với emulator, tạo AVD của StrictFit trong đường dẫn trên D do script cấu hình.

## Phase 2 · Xác thực và hồ sơ

Checkpoint ngày 26/11/2026. Mã nguồn và kiểm thử trên máy phát triển đã xong. Dừng tại đây để xác nhận thao tác trên Android trước Phase 3.

### Rà soát Phase 1

Đã đọc lại source và tài liệu. Chạy lại bản Phase 1 trước khi sửa, được 6/6 bài kiểm thử và HTTP 200 với MongoDB thật trên ổ D. Sau cập nhật, API health và client Axios tiếp tục trả về `database: connected`. Màn hình **Kiểm tra kết nối** có trong luồng đăng nhập và hồ sơ.

### Đã triển khai

- **Backend** đăng ký và đăng nhập với email chuẩn hóa, bcryptjs, JWT HS256 hạn 7 ngày, kiểm tra JWT ở API được bảo vệ và thông báo lỗi theo trường. `PUT /api/auth/me` hỗ trợ sửa tên và email. Đổi email cần xác nhận mật khẩu hiện tại.
- **Mobile** dùng React Navigation, Context API và SecureStore. Có đăng nhập, đăng ký, đăng xuất, khôi phục phiên, xử lý lỗi mạng và luồng hồ sơ ba bước. Giao diện giữ nền tối và màu lime.
- **Hồ sơ** lưu thể trạng, cân nặng mục tiêu, mục tiêu tập, trình độ, số buổi, thời lượng, nơi tập và thiết bị trong MongoDB. Giữ cân nặng ban đầu từ lần tạo. Múi giờ mặc định `Asia/Ho_Chi_Minh`.
- **Chỉ số** trả BMI, BMR, TDEE và khoảng thời gian tham khảo để đạt cân nặng mục tiêu. Tài khoản chọn không cung cấp giới tính vẫn nhận BMI. BMR và TDEE để trống trong trường hợp đó.

| Khu vực | Tệp tạo hoặc sửa |
| --- | --- |
| Backend | `src/models/{User,UserProfile}.js`, `src/controllers/{auth,profile}.js`, `src/routes/{auth,profile}.js`, `src/middleware/{auth,errors}.js`, `src/validators/{auth,profile,validation}.js`, `src/services/{accounts,tokens,profiles,profileMetrics}.js`, `src/config/{env,profileOptions}.js`, `src/app.js`, `server.js` |
| Cấu hình backend | `scripts/setup-env.js`, `.env.example`, `package.json`, `package-lock.json`. Khóa JWT được sinh trong `backend/.env` cục bộ. |
| Mobile | `App.js`, `app.json`, `src/navigation/RootNavigator.js`, `src/contexts/AuthContext.js`, `src/services/session.mjs`, `src/api/{client,account,health}.mjs`, `src/components/ui.js`, `src/constants/profile.js`, các màn hình trong `src/screens/`, `package.json` và `package-lock.json` |
| Kiểm thử và tài liệu | `backend/tests/health.test.js`, `backend/tests/profileMetrics.test.js`, `backend/tests/integration/auth-profile.test.js`, `README.md`, `docs/architecture.md`, `docs/implementation-plan.md`, `docs/PROJECT_PROGRESS.md` |

### Kết quả thực tế

| Lệnh hoặc phép kiểm tra | Kết quả |
| --- | --- |
| Backend `npm.cmd test` | **10/10** qua, gồm 6 bài hồi quy Phase 1, công thức và xác thực dữ liệu hồ sơ. |
| Backend `npm.cmd run test:integration` | **6/6** qua với MongoDB 8.2.12 trên D. Có dữ liệu sai, băm mật khẩu, email trùng khi đăng ký đồng thời, JWT sai hoặc hết hạn, quyền sở hữu hồ sơ, nhiều lần lưu đồng thời, đổi email và client mobile khôi phục phiên. |
| Mobile `npm.cmd run smoke:health` | Client Axios truy cập thành công API đang chạy với MongoDB thật. Health check trả HTTP 200. |
| Mobile `npm.cmd run check:deps`, Expo Doctor 1.21.8 | Khớp Expo SDK 58. Expo Doctor **20/20**. |
| Mobile `npm.cmd run build:android-js` | Xuất thành công bundle Hermes Android. |
| `npm audit` | **0** cảnh báo ở cả hai ứng dụng. |

ADB chưa thấy thiết bị hay emulator kết nối. Bài tích hợp khôi phục phiên dùng client Axios thật và bộ lưu token trong bộ nhớ để kiểm thử logic. Cần xác nhận SecureStore trên điện thoại bằng cách đóng hẳn app rồi mở lại. Kết nối Atlas vẫn cần URI được cấp quyền để kiểm chứng.

### Chạy thử

1. Tại `D:/StrictFit`, chạy `scripts/Start-LocalMongo.ps1`.
2. Trong PowerShell mới, nạp `scripts/Use-StrictFitDrive.ps1`. Vào `backend/`, chạy `npm.cmd ci`, `npm.cmd run setup:env`, rồi `npm.cmd run dev`.
3. Trong PowerShell khác, nạp cùng script ổ D. Vào `mobile/`, chạy `npm.cmd ci` và `npm.cmd start -- --go --lan`. Dùng Expo Go SDK 58 để quét QR.
4. Dùng tài khoản giả để đăng ký, lưu hồ sơ, chỉnh cân nặng, đóng và mở lại app, đăng xuất và đăng nhập lại. Xem [kịch bản demo](../README.md#demo-phase-2).

### Nội dung bảo vệ

- Bcryptjs băm mật khẩu khi đăng ký. Đăng nhập so sánh mật khẩu người dùng nhập với hash đã lưu. API trả JWT và thông tin công khai của tài khoản. Backend xác định chủ hồ sơ từ ID trong JWT đã xác minh.
- BMI lấy cân nặng chia bình phương chiều cao theo mét. BMR dùng Mifflin–St Jeor. TDEE nhân BMR với hệ số quy ước của MVP theo lịch dự kiến. Hệ số là 1,375 cho 1–2 buổi/tuần, 1,55 cho 3–5 buổi và 1,725 cho 6–7 buổi. [Công thức gốc Mifflin–St Jeor](https://pubmed.ncbi.nlm.nih.gov/2305711/)
- Khoảng thời gian lấy chênh lệch cân nặng chia cho tốc độ giả định 0,25–0,5 kg/tuần rồi làm tròn lên. Đây là kịch bản tham khảo cho cân nặng. Lượng mỡ là một đại lượng riêng.

## Phase 3 · Thư viện bài tập

Checkpoint ngày 26/11/2026. Mã nguồn, dữ liệu seed và kiểm thử trên máy phát triển đã xong. Dừng tại đây để chạy thử trên Android trước Phase 4.

### Đã triển khai

- Đọc lại checkpoint Phase 2 và xác nhận bộ kiểm thử hồi quy trước khi thay đổi. Sau khi thêm thư viện, xác thực, hồ sơ và health check tiếp tục qua kiểm thử.
- Tạo schema `exercises` và seed **53 bài cho 11 nhóm**. Có 47 bài sức mạnh, gồm một số bài giữ tư thế theo thời gian, và 6 bài Cardio. Các bài có tên và ba bước hướng dẫn bằng tiếng Việt và tiếng Anh.
- Thêm API danh mục và chi tiết. Danh mục tìm theo tên có dấu hoặc không dấu, kết hợp bộ lọc nhóm cơ, thiết bị, loại bài tập và độ khó, rồi phân trang. Lỗi bộ lọc hoặc ID trả thông báo chuẩn.
- Thêm nút **Thư viện bài tập** trong hồ sơ. Màn hình có tìm kiếm, bộ lọc, xem thêm, trạng thái tải, rỗng và lỗi. Chi tiết dùng biểu tượng minh họa cục bộ theo nhóm cơ, hiển thị số hiệp, khoảng mục tiêu, thời gian nghỉ và hướng dẫn đổi ngôn ngữ.

| Khu vực | Tệp tạo hoặc sửa |
| --- | --- |
| Backend | `src/models/Exercise.js`, `src/config/exerciseOptions.js`, `src/utils/exerciseSearch.js`, `src/validators/exercises.js`, `src/services/exercises.js`, `src/controllers/exercises.js`, `src/routes/exercises.js`, `src/seeds/exercises.js` và `src/seeds/data/`, `src/app.js`, `server.js`, `package.json` |
| Mobile | `src/api/{client,account,exercises}.mjs`, `src/components/ExerciseVisual.js`, `src/constants/exercises.js`, `src/screens/{ExerciseLibraryScreen,ExerciseDetailScreen,ProfileScreen}.js`, `src/navigation/RootNavigator.js` |
| Kiểm thử và tài liệu | `backend/tests/exercises.test.js`, `backend/tests/integration/exercises.test.js`, `README.md`, `docs/architecture.md`, `docs/implementation-plan.md`, `docs/PROJECT_PROGRESS.md` |

### Kết quả thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| Backend `npm.cmd test` | **14/14** qua, gồm hồi quy Phase 1–2, kiểm tra schema, dữ liệu mẫu và chuẩn hóa tìm kiếm. |
| Backend `npm.cmd run test:integration` | **12/12** qua với MongoDB thật trên D. Gồm trạng thái rỗng, seed lặp giữ 53 ObjectId, tìm kiếm hai ngôn ngữ, lọc kết hợp, phân trang, chi tiết và client Axios của mobile. |
| Seed và API trên database `strictfit` | Lần đầu thêm 53, lần hai thêm 0. Health check trả `connected`. Tìm `day nguc` cùng bốn bộ lọc trả đúng Barbell Bench Press với ba bước hướng dẫn. Mobile health smoke qua. |
| Expo | Dependency khớp SDK 58, Expo Doctor **20/20**, xuất thành công bundle Hermes Android. |

ADB chưa thấy thiết bị Android kết nối. Cần xác nhận thao tác tìm, lọc và mở chi tiết trên điện thoại tại checkpoint. Kết nối Atlas vẫn cần URI được cấp quyền để kiểm chứng.

### Chạy thử và nội dung bảo vệ

- Bật MongoDB bằng `scripts/Start-LocalMongo.ps1`. Nạp môi trường ổ D trước khi chạy backend và Expo. Trong `backend/`, chạy `npm.cmd run seed:exercises` rồi `npm.cmd run dev`. Mở Expo Go rồi chọn **Thư viện bài tập** từ màn hình hồ sơ để tìm, lọc và mở chi tiết. [Các lệnh và kịch bản demo](../README.md#demo-phase-3)
- Mỗi bài có `slug` duy nhất. Seed dùng mã này để cập nhật hoặc chèn và giữ nguyên ObjectId, thuận tiện khi giáo án và lịch sử tham chiếu bài tập.
- API đưa tên và từ khóa về chữ thường, bỏ dấu và chuẩn hóa `đ` thành `d`. Các từ trong truy vấn được ghép với bộ lọc tại backend. Bài không thiết bị có danh sách `equipment` rỗng. Bài dùng thời gian và bài dùng rep có đơn vị riêng.

## Phase 4 · Tạo giáo án

Checkpoint ngày 26/11/2026. Mã nguồn và kiểm thử trên máy phát triển đã xong. Dừng tại đây để xác nhận luồng mobile trên Android trước Phase 5.

### Đã triển khai

- Chạy lại toàn bộ 26 bài kiểm thử hồi quy Phase 3 trước khi thay đổi. Xác nhận MongoDB trên D và thư viện 53 bài.
- Tạo lịch 28 ngày bằng Full Body, Upper/Lower, Push/Pull/Legs hoặc Muscle Group Split. Chọn bài từ MongoDB dựa trên mục tiêu, trình độ, thiết bị, địa điểm và thời lượng. Mỗi ngày có loại buổi và thông số bài tập hoặc lịch nghỉ.
- Kiểm tra ràng buộc sức mạnh trong tuần, Cardio cuối tuần, số buổi và phục hồi. Cấu hình không khả thi trả lỗi giải thích để người dùng điều chỉnh hồ sơ.
- Xem theo tuần, lấy bài thay thế cùng nhóm và loại, chỉnh số hiệp, mục tiêu và mức tạ. Mỗi lần áp dụng thay đổi vào bản xem trước được backend kiểm tra. Các buổi đã qua được giữ trong bản lưu.
- Chỉ xác nhận mới tạo chu kỳ hoặc phiên bản đã lưu. Mỗi lần lưu chỉnh sửa tạo phiên bản mới của cùng chu kỳ. Phiên bản cũ có thể mở từ lịch sử.

| Khu vực | Tệp tạo hoặc sửa |
| --- | --- |
| Thuật toán | `backend/src/algorithms/{workoutGenerator,workoutSplits,exercisePrescription,planEdits}.js`, `src/config/workoutPlanning.js`, `src/utils/localDates.js`, `src/services/disciplinePlanning.js` |
| API và dữ liệu | `backend/src/models/WorkoutPlan.js`, `src/services/{plans,planPreviewTokens,exercises}.js`, `src/controllers/plans.js`, `src/routes/plans.js`, `src/validators/plans.js`, `src/app.js` và `server.js` |
| Mobile | `mobile/src/api/plans.mjs`, `src/constants/plans.js`, `src/components/{PlanWorkspace,PlanExerciseDialog}.js`, `src/screens/{WorkoutPlanScreens,ProfileScreen}.js`, `src/navigation/RootNavigator.js` |
| Kiểm thử và tài liệu | `backend/tests/workoutPlans.test.js`, `backend/tests/integration/plans.test.js`, `README.md`, `docs/architecture.md`, `docs/implementation-plan.md`, `docs/PROJECT_PROGRESS.md` |

### Kết quả thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| Backend `npm.cmd test` | **20/20** qua. Có kiểm tra múi giờ, 28 ngày, đủ bốn split, thiết bị, 15 phút, ngày nghỉ và chỉnh sửa. |
| Backend `npm.cmd run test:integration` | **17/17** qua với MongoDB thật trên D. Có quyền sở hữu, xem trước, xác nhận đồng thời, bản cũ khi hồ sơ thay đổi, thay bài và lưu lịch sử. Có luồng tạo và xác nhận bằng client Axios của mobile. |
| Chạy mẫu thuật toán | **306/306** tổ hợp hồ sơ khả thi đã thử tạo ra giáo án, với ba trình độ, ba mục tiêu, ba địa điểm và thời lượng 15 hoặc 45 phút. |
| Backend thật | Khởi động trên cổng kiểm tra 4104. Health trả 200, thư viện có 53 bài và truy cập giáo án thiếu JWT trả 401. |
| Expo | Dependency khớp SDK 58. Expo Doctor **20/20**. Xuất thành công bundle Hermes Android. |

ADB chưa thấy thiết bị Android kết nối. Cần kiểm chứng trên điện thoại luồng xem trước, đổi bài và mở lại lịch sử. MongoDB Atlas sẽ được xác nhận khi có kết nối được cấp quyền.

### Chạy thử và nội dung bảo vệ

- Bật MongoDB, backend và Expo như các phase trước. Trong hồ sơ chọn **Giáo án**, tạo bản xem trước, sửa một bài, xác nhận rồi mở **Lịch sử giáo án**. [Kịch bản demo Phase 4](../README.md#demo-phase-4)
- Thuật toán duyệt các tổ hợp ngày phù hợp, chọn split rồi đối chiếu bài tập và số hiệp với giới hạn của hồ sơ. Diễn giải ngày nghỉ, giới hạn thời lượng và xung đột bằng kết quả kiểm tra ở backend.
- Một tài liệu chứa trọn một phiên bản. Unique index theo người dùng và số phiên bản giữ một thứ tự công bố, còn `cycleId` liên kết các lần chỉnh sửa với cùng chu kỳ. Xem trước và xác nhận lại dựa trên cùng dữ liệu đã kiểm tra.

## Phase 5 · Discipline Engine

Checkpoint ngày 26/11/2026. Mã nguồn và kiểm thử trên máy phát triển đã xong. Dừng tại đây để chạy thử trên Android trước Phase 6.

### Đã triển khai

- Rà soát và chạy lại toàn bộ 37 bài kiểm thử Phase 4 trước khi thay đổi. Xác nhận MongoDB trên D và thư viện 53 bài.
- Tạo collection `disciplinerules`, API và màn hình thêm, sửa, bật/tắt, xóa quy tắc theo tài khoản. Hiển thị ngày và hạn mức đang áp dụng cùng thông báo khi hồ sơ mâu thuẫn.
- Nối quy tắc vào trình tạo giáo án, xem trước, xác nhận và chỉnh bài. Backend khóa bản xem trước cũ khi cấu hình thay đổi.
- Thêm lịch theo tuần trong **Điều chỉnh lịch**, chi tiết ngày, quyền check-in và lý do khóa do ngày, hạn mức, ngày nghỉ hoặc thời điểm. Phân biệt ngày tương lai, ngày đã qua, nghỉ phục hồi và ngày dời.
- Thêm nghỉ phục hồi kèm lý do và dời lịch sang ngày còn trống trong cùng tuần. Kiểm tra loại buổi, ngày hợp lệ và khoảng phục hồi tại backend. Dời lịch giữ khối lượng tập. Lịch sử giữ phiên bản trước.

| Khu vực | Tệp tạo hoặc sửa |
| --- | --- |
| Quy tắc và thuật toán | `backend/src/models/DisciplineRules.js`, `src/services/{disciplinePolicy,disciplinePlanning,disciplineRules,plans}.js`, `src/config/workoutPlanning.js`, `src/algorithms/{workoutGenerator,workoutSplits,planEdits}.js` |
| Lịch và API | `backend/src/models/WorkoutPlan.js`, `src/services/{workoutSchedule,workouts}.js`, `src/controllers/{disciplineRules,workouts}.js`, `src/routes/{disciplineRules,workouts}.js`, `src/validators/{disciplineRules,workoutActions}.js`, `src/app.js`, `server.js` |
| Mobile | `mobile/src/api/discipline.mjs`, `src/constants/{discipline,plans}.js`, `src/screens/{DisciplineRulesScreen,DisciplineScheduleScreens,WorkoutPlanScreens}.js`, `src/hooks/useSessionResource.js`, `src/components/{ResourceStatus,PlanWorkspace}.js`, `src/navigation/RootNavigator.js` |
| Kiểm thử và tài liệu | `backend/tests/discipline.test.js`, `backend/tests/integration/discipline.test.js`, `README.md`, `docs/architecture.md`, `docs/implementation-plan.md`, `docs/PROJECT_PROGRESS.md` |

### Kết quả thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| Backend `npm.cmd test` | **26/26** qua. Gồm giao các ngày cho phép, hạn mức, xung đột, Cardio, tương lai/hôm nay/đã qua, nghỉ phục hồi và dời lịch. |
| Backend `npm.cmd run test:integration` | **22/22** qua sau khi bật lại MongoDB cục bộ trên D. Gồm quyền sở hữu, thêm quy tắc đồng thời, cập nhật bản xem trước, gửi lại yêu cầu dời và client Axios của mobile. |
| Backend thật | HTTP 200 cho health với MongoDB thật. `/rules`, `/workouts` và `/workouts/today` trả 401 khi thiếu JWT. Mobile health smoke qua. |
| Expo | Kiểm tra dependency khớp SDK 58, Expo Doctor **20/20**, xuất thành công bundle Hermes Android. |

ADB chưa thấy thiết bị Android. Cần chạy trực tiếp luồng tùy chỉnh quy tắc, dời lịch và nghỉ phục hồi trên điện thoại. Kết nối Atlas sẽ được xác nhận khi có URI được cấp quyền.

### Chạy thử và nội dung bảo vệ

- Bật MongoDB, backend và Expo theo README. Mở **Giáo án → Quy tắc kỷ luật** hoặc **Giáo án → Điều chỉnh lịch**. [Kịch bản demo Phase 5](../README.md#demo-phase-5)
- Ví dụ hai quy tắc Cardio chỉ thứ Bảy và chỉ Chủ nhật, mỗi quy tắc bắt buộc ít nhất một buổi. Giao của hai tập ngày rỗng, nên backend từ chối lưu xung đột.
- Quy tắc và ngày địa phương được kiểm tra ở backend. Quyền check-in là một kết quả có mã và lý do, cho phép UI hiển thị trạng thái theo API. Khi nghỉ hoặc dời, lịch hiện tại chuyển sang một phiên bản mới để có thể đọc lịch sử.

## Phase 6 · Lịch và thực hiện

Checkpoint ngày 26/11/2026. Mã nguồn, kiểm thử cục bộ và dữ liệu demo theo ngày đã xong. Dừng tại đây để chạy thử trên Android trước Phase 7.

### Đã triển khai

- Chạy lại toàn bộ 48 bài kiểm thử Phase 5 trước khi thay đổi.
- Thêm lịch tuần/tháng, chọn ngày, xem trước lịch sắp tới và màu trạng thái. Lịch giữ kết quả tập đã ghi khi thay chu kỳ. Chi tiết ngày tiếp tục hỗ trợ nghỉ phục hồi, dời lịch và lý do khóa check-in.
- Thêm bắt đầu, tạm dừng, tiếp tục, ghi hoặc bỏ check-in từng set. Hỗ trợ rep thực tế, thời gian thực tế và mức tạ nếu phù hợp. Chỉ hoàn thành khi đủ số set của phiên bản giáo án lúc bắt đầu.
- Lưu nhật ký vào `workoutlogs`. Chống tạo trùng buổi hoặc set khi gửi lại. Đồng hồ nghỉ khôi phục từ thời điểm ghi gần nhất. Màn hình lịch sử mở được từng kết quả đã ghi.
- Thêm lệnh demo cục bộ để tạo tài khoản giả có buổi hợp lệ hôm nay. Dùng dữ liệu nhật ký hoàn thành để gợi ý mức tạ cho đúng bài trong lần tạo giáo án tiếp theo.

| Khu vực | Tệp tạo hoặc sửa |
| --- | --- |
| Backend | `src/models/WorkoutLog.js`, `src/services/{workoutExecution,workoutMutationLock,workoutCalendar,workoutViews,workouts,plans}.js`, `src/validators/{workoutActions,workoutExecution}.js`, `src/controllers/{workouts,plans,disciplineRules}.js`, `src/routes/workouts.js`, `src/app.js`, `server.js` |
| Demo và kiểm thử | `backend/src/seeds/workoutDemo.js`, `backend/package.json`, `backend/tests/workoutExecution.test.js` và `backend/tests/integration/workoutExecution.test.js` |
| Mobile | `src/screens/{WorkoutCalendarScreen,WorkoutExecutionScreen,WorkoutHistoryScreen,DisciplineScheduleScreens,ProfileScreen}.js`, `src/components/{WorkoutStatus,WorkoutRestTimer}.js`, `src/utils/calendarDates.mjs`, `src/api/discipline.mjs`, `src/constants/discipline.js`, `src/navigation/RootNavigator.js` |
| Tài liệu | `README.md`, `docs/architecture.md`, `docs/implementation-plan.md`, `docs/PROJECT_PROGRESS.md` |

### Kết quả thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| Backend `npm.cmd test` | **31/31** qua. Gồm lưới lịch, mốc nửa đêm, đồng hồ nghỉ và validate dữ liệu set. |
| Backend `npm.cmd run test:integration` | **30/30** qua với MongoDB trên D. Gồm chống ghi trùng, khôi phục và tiếp tục qua client Axios, điều kiện hoàn thành, xuất hiện trong lịch sử, dời Cardio, chặn buổi tương lai và bắt đầu/nghỉ đồng thời. |
| Backend thật và lệnh demo | Health trả HTTP 200 với MongoDB. Lịch sử và bắt đầu trả 401 khi thiếu JWT. `npm.cmd run seed:workout-demo` chạy thành công trong database kiểm thử riêng, và tài khoản demo được kiểm tra qua API. |
| Expo | Dependency khớp SDK 58, Expo Doctor **20/20**, xuất thành công bundle Hermes Android. |

ADB chưa thấy thiết bị Android. Cần kiểm tra trực tiếp các thao tác lịch, nhập set và khôi phục app trên điện thoại. Atlas sẽ được kiểm tra khi có URI được cấp quyền.

### Chạy thử và nội dung bảo vệ

- Bật MongoDB, backend và Expo theo README. Trong `backend/`, chạy `npm.cmd run seed:workout-demo` để chuẩn bị buổi hôm nay. Đăng nhập bằng tài khoản cố định trong `backend/.env` rồi vào **Lịch tập → Xem ngày tập → Bắt đầu buổi tập**. [Kịch bản demo Phase 6](../README.md#demo-phase-6)
- Một nhật ký giữ phiên bản giáo án lúc bắt đầu, còn từng set có khóa vị trí bài và số thứ tự. Unique index và kiểm tra phiên bản ngăn ghi trùng khi hai yêu cầu đến gần nhau.
- Ngày tập dựa trên múi giờ hồ sơ đã lưu trong chu kỳ. Trạng thái bỏ tập chỉ xuất hiện sau khi ngày kết thúc. Giữ kết quả đã hoàn thành và lý do nghỉ để Phase 7 tính thống kê từ dữ liệu thực.

### Cập nhật tài khoản demo cố định · 27/11/2026

- Lệnh seed đọc thông tin đăng nhập demo từ `backend/.env`. Với email đã có, lệnh xác thực mật khẩu và giữ hồ sơ cùng nhật ký. Nếu hôm nay cần giáo án mới, lệnh lưu phiên bản có liên kết với giáo án trước.
- Kiểm thử backend **31/31** và tích hợp MongoDB **31/31** qua. Đã chạy lệnh seed hai lần trên MongoDB cục bộ. Lần đầu chuẩn bị lịch, lần sau giữ lịch. Đăng nhập và lấy buổi tập hôm nay đều trả HTTP 200, buổi tập ở trạng thái `PENDING` và có thể bắt đầu.

### Tự lấy IPv4 Wi-Fi khi mở Expo · 27/11/2026

- `scripts/Start-MobileLan.ps1` chọn IPv4 trên card Wi-Fi vật lý đang kết nối, đặt địa chỉ cho Expo Go và API trong phiên chạy. Sau khi đổi Wi-Fi, dừng Expo rồi chạy lại script để lấy địa chỉ mới.
- Đã kiểm tra trên máy Windows có card mạng VMware ảo. Script chọn đúng Wi-Fi. Manifest Expo, bundle Android và `/api/health` đều trả HTTP 200 qua IPv4 Wi-Fi, và bundle chứa đúng URL API. Tình huống giả lập Wi-Fi ngắt kết nối báo lỗi đúng. Chưa kiểm tra từ điện thoại trên Wi-Fi trường.

## Phase 7 · Tiến độ

Checkpoint 03/12/2026. Màn hình **Tiến độ** mở từ hồ sơ.

### Đã triển khai

- Tổng buổi hoàn thành và bỏ lỡ, tổng set đã ghi, chuỗi tuân thủ, tỷ lệ hoàn thành giáo án và Discipline Score. Biểu đồ tập luyện hiển thị số buổi hoàn thành theo tuần.
- Nhật ký lưu một số đo mỗi ngày theo múi giờ hồ sơ. Cân hiện tại, cân ban đầu, cân mục tiêu, BMI, BMR và biểu đồ cân nặng dùng dữ liệu thật. Thay đổi cân nặng cập nhật hồ sơ ngay khi lưu.
- Lưu nhật ký cân nặng cùng hồ sơ bằng một lần ghi MongoDB để cân hiện tại và số đo đồng bộ. Hồ sơ cũ bắt đầu có điểm biểu đồ từ lúc ghi số đo tiếp theo. Biểu đồ dùng các thành phần React Native.

| Khu vực | Tệp tạo hoặc sửa |
| --- | --- |
| Backend | `src/app.js`, `src/routes/progress.js`, `src/controllers/progress.js`, `src/services/progress.js`, `src/services/progressMetrics.js`, `src/services/profiles.js`, `src/models/UserProfile.js` |
| Mobile | `src/api/progress.mjs`, `src/components/ProgressCharts.js`, `src/screens/ProgressScreens.js`, `src/screens/ProfileScreen.js`, `src/contexts/AuthContext.js`, `src/navigation/RootNavigator.js` |
| Kiểm thử và cấu hình | `backend/tests/progress.test.js`, `backend/tests/integration/workoutExecution.test.js`, `mobile/package.json`, `mobile/package-lock.json` |
| Tài liệu | `README.md`, `docs/architecture.md`, `docs/implementation-plan.md`, `docs/PROJECT_PROGRESS.md` |

### Kết quả thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| Checkpoint Phase 6 | **31/31** bài backend và **31/31** bài tích hợp đạt trước khi triển khai. |
| Backend `npm.cmd test` | **34/34** đạt. Có mốc nửa đêm, loại trừ ngày nghỉ và buổi còn mở, và quy tắc chuỗi hoàn thành. |
| Backend `npm.cmd run test:integration` | **33/33** đạt trên MongoDB cục bộ. Có lưu cân từ client Axios, xử lý ghi đồng thời và đến muộn, phân trang và truy cập theo tài khoản. |
| API cục bộ | Health, đăng nhập tài khoản demo và hai API đọc tiến độ đều trả HTTP 200. Yêu cầu thiếu JWT trả 401. |
| Android và Expo | Cập nhật `expo` lên `58.1.1` trong SDK 58, kiểm tra tương thích đạt, audit mobile báo 0 lỗ hổng và xuất bundle Android thành công. ADB chưa phát hiện thiết bị. |

### Chạy thử và nội dung bảo vệ

- Mở **Tiến độ → Nhật ký cân nặng** để lưu hoặc sửa số đo ngày hiện tại. Thực hiện và hoàn thành một buổi tập để kiểm tra số set, tỷ lệ giáo án và biểu đồ tuần. [Hướng dẫn demo Phase 7](../README.md#demo-phase-7)
- Tỷ lệ giáo án tính trên toàn bộ lịch của chu kỳ hiện tại. Discipline Score tính trên buổi đã hoàn thành hoặc đã hết ngày tập. Ví dụ, đã hoàn thành 1 buổi và bỏ lỡ 1 buổi thì điểm là 50%, dù lịch còn nhiều buổi sắp tới.
- Kiểm tra giao diện và thao tác trực tiếp trên thiết bị Android ở bước tiếp theo. Kết nối Atlas vẫn cần cấu hình được cấp quyền.

## Phase 8 · Hoàn thiện

Checkpoint 04/12/2026. Giao diện và luồng chạy thử trên Android đã được xác minh.

### Đã triển khai

- **Trang chủ** đọc buổi hôm nay, lịch tuần, điểm kỷ luật và tỷ lệ giáo án qua API. Người dùng có thể bắt đầu buổi tập, tiếp tục hoặc mở kết quả ngay từ đây.
- Điều hướng năm tab **Trang chủ**, **Lịch tập**, **Giáo án**, **Tiến độ**, **Cá nhân**. Các màn hình thực hiện, chỉnh sửa và lịch sử dùng ngăn xếp chi tiết. Trạng thái tab được giữ khi điều hướng và dữ liệu được tải lại khi quay về.
- Thêm lệnh tạo APK demo trong thư mục `.local/android` trên D. Với backend HTTP, bản demo cho phép HTTP đúng máy chủ API đã chọn. Bản dùng HTTPS theo cấu hình mặc định của Android. [Cấu hình mạng Android](https://developer.android.com/privacy-and-security/security-config)

| Khu vực | Tệp tạo hoặc sửa |
| --- | --- |
| Trang chủ và điều hướng | `mobile/src/screens/HomeScreen.js`, `mobile/src/services/home.mjs`, `mobile/src/navigation/AppTabs.js`, `mobile/src/navigation/RootNavigator.js` |
| Giao diện | `mobile/src/components/ui.js`, `mobile/src/screens/{ProfileScreen,ProgressScreens,WorkoutCalendarScreen,WorkoutPlanScreens,WorkoutHistoryScreen}.js` |
| Android | `mobile/app.config.js`, `scripts/Build-AndroidDemo.ps1`, `mobile/package.json`, `mobile/package-lock.json` |
| Kiểm thử và tài liệu | `backend/tests/integration/workoutExecution.test.js`, `README.md`, `docs/DEMO_GIANG_VIEN.md`, `docs/implementation-plan.md`, `docs/PROJECT_PROGRESS.md` |

### Kết quả thực tế

| Kiểm tra | Kết quả |
| --- | --- |
| Backend | `npm.cmd test` **34/34** đạt. `npm.cmd run test:integration` **34/34** đạt trên MongoDB ổ D. |
| Expo | Kiểm tra dependency đạt với Bottom Tabs 7.22 trên SDK 58. Android bundle đã xuất bằng `npm.cmd run build:android-js -- --max-workers 1`. |
| Máy ảo Android 36, Expo Go | Đã đăng ký, lưu hồ sơ, xác nhận giáo án, duyệt năm tab, ghi cân nặng, bắt đầu, tạm dừng và tiếp tục buổi tập. Ghi 1 set từ giao diện, chuẩn bị 5 set còn lại qua API kiểm thử, rồi hoàn thành buổi từ giao diện. MongoDB lưu đủ 6 set, trạng thái `COMPLETED` và cân nặng 64,5 kg. |
| APK cục bộ | Expo Prebuild đã sinh Manifest và cấu hình mạng đúng máy chủ. Gradle dừng tại NDK `27.1.12297006` thiếu `source.properties`. Chưa xuất được APK. [Hướng dẫn cài NDK](https://developer.android.com/studio/projects/install-ndk) |

### Chạy thử và nội dung bảo vệ

- Mở app bằng Expo Go theo hướng dẫn trên D, đăng nhập tài khoản demo rồi bắt đầu buổi tập từ **Trang chủ**. Khi thao tác xong, kiểm tra **Lịch tập** và **Tiến độ**. [Hướng dẫn demo và build APK](../README.md#demo-phase-8)
- Tab chính giữ bối cảnh điều hướng. Trang chủ lấy trạng thái từ API. Backend kiểm tra quyền bắt đầu và ghi set theo lịch, thời điểm và cấu hình của tài khoản.
- Luồng đã được thử trên máy ảo. Bản APK cục bộ cần cài đủ NDK trước khi chạy lại Gradle.

## Phase 9 · Tài liệu

Checkpoint 05/12/2026. Bộ tài liệu nộp đồ án đã được đối chiếu với backend và kiểm tra trên bản cài mới ở ổ D.

| Tệp tạo hoặc cập nhật | Nội dung dùng để bảo vệ |
| --- | --- |
| [README](../README.md), [kế hoạch](implementation-plan.md), `docs/PROJECT_PROGRESS.md` | Hướng dẫn cài trên D, mục lục tài liệu và checkpoint cuối. |
| [Kiến trúc](architecture.md) | Kiến trúc mobile–API–MongoDB, ca sử dụng, sơ đồ trình tự xem trước và xác nhận, giới hạn MVP. |
| [Cơ sở dữ liệu](database.md) | Sáu collection, tham chiếu và chỉ mục, sơ đồ ER, cách tìm một set theo tài khoản demo. |
| [REST API](api.md) | 36 tổ hợp method và đường dẫn, quyền, dữ liệu gửi nhận, phân trang, ví dụ và mã lỗi. |
| [Thuật toán](algorithms.md) | Từ hồ sơ đến tổ hợp bài, thời lượng, quy tắc kỷ luật, số liệu thực và cách tính điểm. |
| [Kiểm thử](testing.md), [demo 10 phút](DEMO_GIANG_VIEN.md) | Lệnh chạy, kết quả đo được, lịch trình trên app, cách đối chiếu MongoDB và phần còn mở. |

### Kiểm tra đã thực hiện

- Cài mới từ hai lockfile bằng `npm.cmd ci` trong bản sao trên D, sinh cấu hình từ mẫu. Seed được **53 bài** trên database trống. Seed demo lần hai giữ nguyên lịch. Đăng nhập thành công, buổi hôm nay là `PENDING` và `canStart` bật. Client Axios mobile gọi health check thành công.
- `npm.cmd test` đạt **34/34** và `npm.cmd run test:integration` đạt **35/35** với MongoDB cục bộ sau khi bổ sung kiểm thử giữ quy tắc cho lịch demo. `npm.cmd run check:deps` xác nhận tương thích. `npm.cmd run build:android-js -- --max-workers 1` xuất thành công bundle Hermes Android.
- Đối chiếu tự động tài liệu với **36/36** route của Express và **6/6** collection Mongoose. Trình phân tích Mermaid đọc thành công bốn sơ đồ gồm kiến trúc, ca sử dụng, trình tự và ER. Các liên kết nội bộ và đích tiêu đề trong Markdown đã được kiểm tra.

### Chạy thử và nội dung bảo vệ

Mở ba PowerShell theo mục [Lệnh demo trên máy đã cài](DEMO_GIANG_VIEN.md#lệnh-demo-trên-máy-đã-cài). Tạo bản xem trước rồi quay lại, ghi một set của buổi hôm nay và đối chiếu `sets` trong `workoutlogs` với tổng set ở tab **Tiến độ**. Khi trình bày, giải thích vì sao một set đã ghi làm tăng tổng set ngay, còn Discipline Score chỉ thay đổi theo các buổi hoàn thành hoặc đã hết hạn.

### Nghiệm thu bổ sung · 08/12/2026

Các phase 1–9 đã hoàn tất. Nghiệm thu bổ sung sau khi cấu hình Android SDK trên D ghi nhận:

- Kiểm thử backend: unit **34/34**, tích hợp **35/35**. Lịch demo ngày 08/12/2026 vẫn giữ nguyên và buổi hôm nay trả `PENDING`, `canStart: true`.
- Seed thư viện có **53 bài**. Chạy seed demo lại không ghi đè lịch đã có.
- Người dùng đã thử trên điện thoại thật bằng Expo Go: ghi một set, đóng/mở lại và vẫn thấy set. Nhật ký tương ứng đã được xác nhận trong MongoDB cục bộ.
- APK release đã build cho `arm64-v8a` và `x86_64`, chữ ký APK hợp lệ, cài và mở được trên máy ảo Android 36. Tệp: `D:\StrictFit\.local\android\StrictFit-0.1.0-demo.apk`. SHA-256: `19A9AFC85432CCA5EF9CDA5B6CF7EACF8912647CB330D9315CDC9931ACC40A72`.
- APK hiện nhúng API HTTP tại `192.168.200.104:4000`; địa chỉ này có thể đổi theo Wi-Fi. Khi mạng đổi, cần build lại bằng IPv4 mới.
- ADB hiện chưa liệt kê điện thoại thật. Cài APK và đăng nhập trực tiếp trên điện thoại vẫn cần người dùng thử.
- `backend/.env.atlas.local` đang để trống `MONGODB_URI`. Chưa thể kiểm tra Atlas nếu chưa có URI hợp lệ và quyền IP/database user.

Cách demo và lệnh cài APK được cập nhật trong [README](../README.md), [kịch bản 10 phút](DEMO_GIANG_VIEN.md) và [kết quả kiểm thử](testing.md). Phần còn cần phối hợp là cài thử APK trên điện thoại thật và cấu hình URI Atlas.
