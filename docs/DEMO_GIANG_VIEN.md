# StrictFit · Demo với giảng viên trong 10 phút

Bắt đầu ở **Trang chủ** của tài khoản demo. Đích đến của buổi trình bày là cho thấy một set đi từ giáo án, qua thao tác check-in trên điện thoại, vào MongoDB rồi xuất hiện trong **Tiến độ**.

## Lệnh demo trên máy đã cài

Mở ba cửa sổ PowerShell riêng. Các lệnh này dùng MongoDB cục bộ và tài khoản demo đã cấu hình trong `backend/.env`. Nếu mới tải source, hoàn thành các bước cài lần đầu trong [README](../README.md#chạy-backend).

```powershell
# Cửa sổ 1
cd D:\StrictFit
.\scripts\Start-LocalMongo.ps1
```

```powershell
# Cửa sổ 2
cd D:\StrictFit
.\scripts\Use-StrictFitDrive.ps1
cd backend
npm.cmd run seed:workout-demo
npm.cmd run dev
```

```powershell
# Cửa sổ 3
cd D:\StrictFit
.\scripts\Start-MobileLan.ps1
```

## Chuẩn bị trước giờ trình bày

- Bật MongoDB và backend, chạy `npm.cmd run seed:workout-demo` trong `D:\StrictFit\backend` sau khi nạp môi trường ổ D. Lệnh chuẩn bị buổi tập theo ngày chạy. [Hướng dẫn khởi động](../README.md#chạy-backend)
- Cho điện thoại và máy tính dùng cùng Wi-Fi, chạy `D:\StrictFit\scripts\Start-MobileLan.ps1` rồi quét QR bằng Expo Go. Đăng nhập trước bằng tài khoản demo cố định trong `backend/.env` và thử **Kiểm tra kết nối**. Khi đổi mạng, chạy lại script và quét QR mới. [Hướng dẫn Android](../README.md#chạy-trên-android)
- Thử tạo bản xem trước rồi quay lại. Kiểm tra **Lịch tập → Về hôm nay → Xem ngày tập** có buổi bắt đầu được. Khi tập dượt cùng ngày, để buổi chính ở trạng thái sẵn sàng hoặc đang tập để còn trình diễn check-in.

## Mở đầu · Khoảng 30 giây

> Thưa thầy cô, StrictFit giúp người tập chọn bài phù hợp với điều kiện của mình và theo dõi mình có tập đúng lịch hay không. Em đã làm hồ sơ cá nhân, thư viện 53 bài và bộ tạo giáo án bốn tuần. Người tập có thể dời buổi, xin nghỉ phục hồi, ghi từng set rồi xem tiến độ và cân nặng. Sau đây em sẽ tạo một bản xem trước và ghi một set để thầy cô thấy số liệu thay đổi ở đâu.

## Lịch trình 10 phút

| Thời gian | Thao tác | Ý cần trình bày |
| --- | --- | --- |
| 0:00–0:30 | Mở **Trang chủ**. | Nói phần mở đầu và chỉ buổi hôm nay. |
| 0:30–1:30 | Vào **Cá nhân**, chỉ mục tiêu, số buổi, thời lượng, thiết bị. Mở **Thư viện bài tập** và tìm `day nguc`. | Những điều kiện trong hồ sơ quyết định backend có thể chọn bài nào từ thư viện. |
| 1:30–3:30 | **Giáo án → Tạo giáo án mới → Tạo bản xem trước**. Chọn tuần đầu, mở một bài để xem hoặc chỉnh số set. Sau đó quay lại. | Giải thích từ nhóm cơ đến bài cụ thể bằng ví dụ bên dưới. Khi chỉ xem trước, buổi demo hôm nay vẫn còn. |
| 3:30–5:00 | **Lịch tập** → chọn một buổi sắp tới → **Xem ngày tập**. Đọc lý do khóa. Xem các ngày dời hợp lệ nếu có. | Backend kiểm tra đúng ngày và quy tắc của tài khoản. Nghỉ phục hồi và buổi bỏ lỡ có ý nghĩa khác nhau khi tính điểm. |
| 5:00–7:00 | Quay về **Trang chủ → Bắt đầu buổi tập** hoặc **Mở buổi đang tập**. Nhập rep hoặc giây, check-in một set. Tạm dừng rồi mở lại buổi. | Chỉ cho thấy set vẫn còn sau khi mở lại. Mỗi set có vị trí bài và số thứ tự. Nếu hôm nay đã hoàn thành, mở kết quả đã lưu để giải thích. |
| 7:00–8:30 | Mở **Tiến độ**. Chỉ **Set đã ghi**, Discipline Score và tỷ lệ giáo án. Vào **Nhật ký cân nặng** để ghi một số đo thử. | Một set làm tăng tổng set. Điểm kỷ luật chỉ tính thêm buổi hôm nay khi hoàn thành. Sửa cân lần hai trong ngày cập nhật cùng một điểm. |
| 8:30–9:30 | Trong MongoDB mở `strictfit → workoutlogs`, chọn log của tài khoản demo và mở mảng `sets`. | Đối chiếu `reps` hoặc `seconds` của set vừa ghi. `planId` cho biết phiên bản giáo án dùng khi buổi bắt đầu. [Cách tìm đúng log](database.md#mở-dữ-liệu-để-trình-diễn) |
| 9:30–10:00 | Trở lại **Trang chủ** và kết luận. | Backend đạt 34/34 unit test và 35/35 integration test. APK đã được cài và mở trên máy ảo Android 36; điện thoại thật đã xác nhận lưu và khôi phục một set qua Expo Go. [Kết quả](testing.md) |

## Các mục còn mở

- Cài APK lên điện thoại thật và đăng nhập. APK hiện dùng API tại `192.168.200.104:4000`; nếu đổi Wi-Fi, cần build lại với IPv4 mới. Tệp APK nằm tại `D:\StrictFit\.local\android\StrictFit-0.1.0-demo.apk`.
- Atlas chưa được kiểm tra vì `D:\StrictFit\backend\.env.atlas.local` chưa có giá trị `MONGODB_URI`.
- Hệ thống dùng lại mức tạ đã ghi cho cùng bài. Gợi ý tăng tải qua nhiều buổi và đánh giá hiệu quả dài hạn là hướng phát triển.

## Thuật toán và công thức đang dùng

### 1. Các chỉ số trên hồ sơ

- **BMI** = cân nặng (kg) ÷ chiều cao² (m²). App làm tròn đến một chữ số thập phân.
- **BMR (Mifflin–St Jeor)** = `10 × cân nặng (kg) + 6,25 × chiều cao (cm) − 5 × tuổi + hệ số`. Hệ số là `+5` với nam và `−161` với nữ. BMR là năng lượng ước tính khi cơ thể nghỉ.
- **TDEE** = BMR chưa làm tròn × hệ số hoạt động. StrictFit dùng `1,375` với 1–2 buổi/tuần, `1,55` với 3–5 buổi và `1,725` từ 6 buổi. Hồ sơ chưa cung cấp giới tính vẫn hiển thị BMI, còn BMR và TDEE để trống.
- **Khoảng thời gian tham khảo** lấy độ chênh cân nặng hiện tại và mục tiêu chia cho `0,5` và `0,25 kg/tuần`, rồi làm tròn lên từng đầu mút. Đây là một kịch bản thay đổi cân nặng. Lượng mỡ thay đổi có thể khác.

**Ví dụ minh họa.** Nam 22 tuổi, cao 170 cm, nặng 65 kg, mục tiêu 62 kg và tập 3 buổi/tuần. Kết quả là BMI **22,5**, BMR **1.608 kcal/ngày**, TDEE **2.492 kcal/ngày** và khoảng **6–12 tuần** theo giả định trên. [Mã tính chỉ số](../backend/src/services/profileMetrics.js)

### 2. Tạo giáo án 4 tuần

1. Đọc mục tiêu, trình độ, số buổi, thời lượng, nơi tập và thiết bị. Xác định số buổi sức mạnh và Cardio từ mục tiêu và giới hạn lịch, rồi chọn cách chia nhóm cơ.
2. Thử các tổ hợp ngày được phép. Lịch cần đủ số buổi, có ngày nghỉ và tránh hai ngày sức mạnh liên tiếp trùng nhóm cơ chính.
3. Chọn bài phù hợp từ thư viện, dựa trên nhóm cơ, độ khó và đủ thiết bị yêu cầu. Đề xuất số set, khoảng rep hoặc số giây và thời gian nghỉ. Với buổi sức mạnh, hệ thống ước tính tổng thời gian từ khởi động, thực hiện từng set, nghỉ giữa set và chuyển bài để giữ buổi trong thời lượng cho phép.

**Ví dụ.** Với mục tiêu giảm mỡ, người mới, tập tại nhà 3 buổi/tuần và 35 phút/buổi, quy tắc mặc định cho lịch **2 buổi sức mạnh, 1 buổi Cardio và 4 ngày nghỉ** mỗi tuần. Lịch kiểm tra hợp lệ rồi hiển thị bản xem trước để người dùng xác nhận. [Mã tạo giáo án](../backend/src/algorithms/workoutGenerator.js) · [Mã đề xuất set và rep](../backend/src/algorithms/exercisePrescription.js)

Khi giảng viên hỏi vì sao chọn nhóm cơ, số set hoặc cách tăng độ khó, tham khảo mục [Nguyên tắc xây dựng giáo án](architecture.md#nguyên-tắc-xây-dựng-giáo-án) trong tài liệu kỹ thuật.

### 3. Quy tắc kỷ luật hoạt động ra sao?

**Lúc xếp lịch.** Ví dụ, một quy tắc cho tập Cardio thứ Bảy hoặc Chủ nhật, từ một đến hai buổi mỗi tuần. Nếu bật thêm một quy tắc chỉ cho tập đúng một buổi vào Chủ nhật, app xếp **một buổi Cardio vào Chủ nhật**. Đây là ngày thỏa cả hai quy tắc. Nếu bật thêm quy tắc bắt buộc tập vào thứ Bảy, app sẽ báo rằng hai yêu cầu không có ngày chung và nhắc người dùng sửa quy tắc. [Mã ghép quy tắc](../backend/src/services/disciplinePolicy.js)

**Lúc mở buổi tập.** Giả sử buổi Cardio đã được xếp vào Chủ nhật. Nếu mở lịch vào thứ Bảy, app cho xem buổi tập và báo rằng phải đợi đến ngày tập mới ghi được kết quả. Đến Chủ nhật, máy chủ kiểm tra lại ngày và quy tắc rồi cho bắt đầu nếu buổi vẫn hợp lệ. Qua hết Chủ nhật, buổi còn trong lịch mà chưa hoàn thành sẽ hiện **Bỏ tập**. [Mã kiểm tra ngày tập](../backend/src/services/workoutSchedule.js)

**Nếu bận hoặc cần nghỉ.** Với lịch cho phép Cardio cả hai ngày cuối tuần, người dùng có thể chuyển buổi thứ Bảy sang Chủ nhật nếu Chủ nhật còn trống và buổi chưa bắt đầu. Bài tập và số set đi theo buổi đó. Nếu cần nghỉ, người dùng có thể chọn **Nghỉ phục hồi** trước khi bắt đầu và ghi lý do. Lịch sẽ hiện ngày đó là ngày nghỉ. [Mã xử lý dời lịch và nghỉ](../backend/src/services/workoutSchedule.js)

### 4. Tính tiến độ trong buổi tập

**Tiến độ (%) = số set đã ghi ÷ số set bắt buộc × 100**, làm tròn đến số nguyên. Ghi 1 trong 6 set sẽ hiện **17%**. Đồng hồ nghỉ lấy giờ ghi set gần nhất cộng số giây nghỉ của bài đó. [Mã ghi buổi tập](../backend/src/services/workoutExecution.js) · [Màn hình thực hiện](../mobile/src/screens/WorkoutExecutionScreen.js)

## Ba câu hỏi có thể gặp

1. **Giáo án được cá nhân hóa ở đâu?** Backend lấy hồ sơ, quy tắc có hiệu lực và thư viện bài tập. Thuật toán xếp ngày theo ràng buộc, lọc bài và xác định khối lượng theo thời lượng buổi. Backend kiểm tra lại khi lưu. [Workout Generator](../backend/src/algorithms/workoutGenerator.js)
2. **Nếu sửa quy tắc sau khi đã có giáo án thì sao?** Giáo án đã lưu vẫn xem được. Khi người dùng mở buổi tập, backend áp dụng quy tắc đang bật cho quyền check-in. Nếu đang giữ bản xem trước tạo trước khi sửa quy tắc, người dùng cần tạo lại bản xem trước rồi mới lưu. [Mã xác nhận giáo án](../backend/src/services/plans.js)
3. **Mở lại app hoặc đổi giáo án có mất kết quả không?** Nhật ký lưu từng set và tham chiếu đến phiên bản giáo án lúc bắt đầu. Khi đọc lịch sử, hệ thống vẫn lấy được kết quả từ các chu kỳ cũ. [Kiến trúc lưu nhật ký](architecture.md#lịch-và-nhật-ký-buổi-tập)

## Nếu thời gian hoặc mạng gặp vấn đề

- Nếu sắp hết giờ, ưu tiên **tạo bản xem trước → khóa buổi tương lai → check-in và mở lại buổi tập**. Dời lịch, nghỉ phục hồi và hoàn thành đủ set có thể giải thích ngay trên màn hình tương ứng.
- Nếu Wi-Fi trường chặn kết nối giữa hai thiết bị, chuyển cả hai sang cùng hotspot rồi mở lại Expo. Chuẩn bị ảnh chụp ba màn hình chính sau khi chạy thử để vẫn trình bày được nếu kết nối gián đoạn.
- Dùng kết quả MongoDB cục bộ và bundle Android đã ghi nhận trong báo cáo. [Kiểm thử bản nộp](testing.md)
