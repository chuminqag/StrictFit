# Hợp đồng REST API của StrictFit

URL gốc trên máy chạy backend là `http://127.0.0.1:4000/api`. Điện thoại dùng địa chỉ Wi-Fi của máy đó. Gửi JSON với `Content-Type: application/json`. Các route ghi **JWT** yêu cầu header `Authorization: Bearer <token>`. Máy chủ lấy chủ sở hữu từ token. [Cấu hình Express](../backend/src/app.js) · [Middleware xác thực](../backend/src/middleware/auth.js)

Thành công có dạng `{"success":true,"data":...}`. Mặc định HTTP 200. Đăng ký, tạo quy tắc và xác nhận giáo án trả 201. Khi có lỗi, phản hồi chứa `success: false` và `error` với `code`, `message` cùng `fields` nếu có lỗi theo trường. `null` có thể là kết quả hợp lệ khi chưa có hồ sơ, giáo án hoặc buổi hôm nay.

## Truy cập và hồ sơ

| Method và đường dẫn | Quyền | Gửi lên | Nhận về |
| --- | --- | --- | --- |
| `GET /api/health` | Công khai | — | `service`, `status`, `database`. HTTP 503 khi MongoDB mất kết nối. |
| `POST /api/auth/register` | Công khai | `fullName, email, password` | `user, token`. Mật khẩu ít nhất 8 ký tự và tối đa 72 byte UTF-8. |
| `POST /api/auth/login` | Công khai | `email, password` | `user, token`. Mobile lưu JWT vào SecureStore. |
| `GET /api/auth/me` | JWT | — | Thông tin tài khoản đang đăng nhập. |
| `PUT /api/auth/me` | JWT | `fullName, email`, thêm `currentPassword` khi đổi email | Tài khoản sau cập nhật. Đăng xuất thực hiện trên thiết bị. |
| `GET /api/profile` | JWT | — | Hồ sơ và `metrics` hoặc `null`. |
| `PUT /api/profile` | JWT | Hồ sơ đầy đủ theo ví dụ dưới | Hồ sơ vừa lưu, cân nặng ban đầu và chỉ số tính lại. |

Ví dụ body hợp lệ cho `PUT /api/profile` của người mới tập ở nhà. Giá trị hợp lệ cho mục tiêu là `fat_loss`, `muscle_gain` hoặc `maintenance`. Trình độ nhận `beginner`, `intermediate` hoặc `advanced`. [Giới hạn và tập giá trị](../backend/src/config/profileOptions.js)

```json
{
  "age": 22, "sex": "unspecified", "heightCm": 170, "currentWeightKg": 65,
  "targetWeightKg": 62, "goal": "fat_loss", "level": "beginner",
  "sessionsPerWeek": 3, "minutesPerSession": 35, "location": "home",
  "equipment": [], "timeZone": "Asia/Ho_Chi_Minh"
}
```

## Thư viện bài tập

| Method và đường dẫn | Quyền | Gửi lên | Nhận về |
| --- | --- | --- | --- |
| `GET /api/exercises` | Công khai | Query `q, muscleGroup, workoutType, equipment, difficulty, page, limit` tùy chọn | `items, page, limit, total, hasMore`. Mặc định 20 bài, tối đa 50/trang. `equipment=bodyweight` lọc các bài không cần dụng cụ. |
| `GET /api/exercises/:id` | Công khai | ObjectId của bài tập | Tên song ngữ, yêu cầu thiết bị, thông số hiệp, khoảng mục tiêu, thời gian nghỉ và hướng dẫn động tác. |

## Giáo án

Tất cả route bên dưới yêu cầu JWT. `previewToken` do API tạo giáo án cấp, có hiệu lực 30 phút. Một phần tử `changes` xác định bài bằng `date` và `slot` tính từ 0. Chỉ gửi các giá trị muốn sửa trong `exerciseId, sets, targetMin, targetMax, weightKg`. [Kiểm tra đầu vào](../backend/src/validators/plans.js)

| Method và đường dẫn | Gửi lên | Nhận về hoặc tác dụng |
| --- | --- | --- |
| `POST /api/plans/generate` | Body rỗng | `plan, previewToken, activePlanId`. Bản xem trước gồm 28 ngày. |
| `POST /api/plans/preview` | `changes` và một trong hai trường `previewToken` hoặc `planId` | Nội dung giáo án đã áp dụng chỉnh sửa, dùng để xem trước. |
| `GET /api/plans/replacements/:exerciseId` | Query `planId` tùy chọn | Danh sách bài tương đương, mỗi bài có `id, nameVi, nameEn`. |
| `POST /api/plans` | `previewToken` và `changes` tùy chọn | Xác nhận, lưu và trả phiên bản đầu của chu kỳ mới, HTTP 201. |
| `GET /api/plans` | Query `beforeRevision` tùy chọn | `items, nextBeforeRevision`, tối đa 20 phiên bản, mới nhất trước. |
| `GET /api/plans/active` | — | Phiên bản đang áp dụng hoặc `null`. |
| `GET /api/plans/:id` | ObjectId của phiên bản | Chi tiết phiên bản thuộc tài khoản. |
| `PUT /api/plans/:id` | `changes` có ít nhất một chỉnh sửa | Trả phiên bản sau khi áp dụng. Nếu thực sự có thay đổi, thêm phiên bản trong cùng chu kỳ. |

## Quy tắc kỷ luật

Các route yêu cầu JWT và trả cấu hình sau thao tác, gồm `items, revision, effective, minRestDays, profileIssue`. `id` ở đây là ID của một quy tắc trong mảng. Thứ Hai là 1, Chủ nhật là 7. Ví dụ quy tắc Cardio Chủ nhật có `workoutType: "cardio"`, `allowedDays: [7]`, giới hạn tuần từ 1 đến 1.

| Method và đường dẫn | Gửi lên | Tác dụng |
| --- | --- | --- |
| `GET /api/rules` | — | Đọc quy tắc đã lưu và các giới hạn đang áp dụng. |
| `POST /api/rules` | `name, workoutType, allowedDays, minSessionsPerWeek, maxSessionsPerWeek` và `isActive` tùy chọn | Tạo quy tắc, HTTP 201. |
| `PUT /api/rules/:id` | Cùng các trường với yêu cầu tạo | Sửa quy tắc, kiểm tra lại giao các ngày và hạn mức. |
| `DELETE /api/rules/:id` | — | Xóa quy tắc đã chọn và tính lại cấu hình hiệu lực. |

## Lịch và thực hiện buổi tập

Tất cả yêu cầu cần JWT. Lấy `id` từ buổi tập API trả về, dạng `<cycleId>.YYYY-MM-DD`. `planId` là ObjectId của **phiên bản** đang xem. `start`, `end`, `before` và `targetDate` dùng ngày lịch `YYYY-MM-DD`. [Kiểm tra ngày và ID](../backend/src/validators/workoutActions.js)

| Method và đường dẫn | Gửi lên | Nhận về hoặc tác dụng |
| --- | --- | --- |
| `GET /api/workouts` | Tùy chọn cặp query `start, end`, tối đa 62 ngày kể cả hai đầu | `days` và thông tin lịch. Bỏ cả hai để xem chu kỳ đang áp dụng. |
| `GET /api/workouts/today` | — | Chi tiết ngày hôm nay hoặc `null`. Có thể là ngày nghỉ. |
| `GET /api/workouts/history` | Query `before` tùy chọn | `items, nextBefore`. Tối đa 20 nhật ký, ngày mới nhất trước. |
| `GET /api/workouts/:id` | — | Buổi, bài, `planId`, `execution`, quyền thao tác và `rescheduleDates`. |
| `GET /api/workouts/:id/eligibility` | — | `allowed, status, code, message` để giải thích quyền check-in. |
| `POST /api/workouts/:id/start` | `planId` tùy chọn | Tạo hoặc mở lại nhật ký, trả chi tiết buổi. |
| `PUT /api/workouts/:id/check-in` | `slot, setNumber, checked` và giá trị thực tế khi ghi | Ghi hoặc bỏ một set, trả buổi và tiến độ. `slot` bắt đầu ở 0, `setNumber` bắt đầu ở 1. |
| `POST /api/workouts/:id/pause` | — | Lưu thời điểm tạm dừng. |
| `POST /api/workouts/:id/resume` | — | Tiếp tục buổi đang tập trong ngày hợp lệ. |
| `POST /api/workouts/:id/complete` | — | Hoàn thành sau khi ghi đủ set và buổi đang mở. |
| `POST /api/workouts/:id/rest` | `planId`, `reason` tùy chọn | Ghi ngày nghỉ phục hồi, trả thông tin phiên bản. |
| `POST /api/workouts/:id/reschedule` | `planId, targetDate`, `reason` tùy chọn | Dời sang ngày còn trống hợp lệ trong cùng tuần, trả thông tin phiên bản. |

Ví dụ với bài tính theo số lần, gửi `{"slot":0,"setNumber":1,"checked":true,"reps":10}`. Bài tính theo thời gian dùng `seconds`. Có thể gửi `weightKg` khi bài cho phép dùng tạ. Bỏ ghi nhận bằng `{"slot":0,"setNumber":1,"checked":false}`. Gửi lại bộ giá trị đã ghi thành công giữ nguyên tổng số set.

## Tiến độ

| Method và đường dẫn | Quyền | Gửi lên | Nhận về |
| --- | --- | --- | --- |
| `GET /api/progress/overview` | JWT | — | `today, profile, completed, missed, completedSets, streak, due, disciplineScore, plan, weeks`. |
| `GET /api/progress/weight` | JWT | Query `before` tùy chọn | `items, nextBefore`. Tối đa 30 số đo theo ngày, mới nhất trước. |
| `POST /api/progress/weight` | JWT | Ví dụ `{"weightKg":64.5}` | Hồ sơ và chỉ số mới. Cập nhật số đo nếu hôm nay đã có. |

## Các lỗi thường gặp khi demo

| HTTP | Ví dụ `error.code` | Cách xử lý trên app |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Kiểm tra trường bị báo lỗi và đơn vị đo. |
| 401 | `UNAUTHORIZED` | Đăng nhập để lấy phiên hợp lệ. |
| 403 | `PASSWORD_CONFIRMATION` | Nhập đúng mật khẩu hiện tại khi thay email. |
| 404 | `PLAN_NOT_FOUND`, `WORKOUT_NOT_FOUND` | Mở tài nguyên thuộc tài khoản hiện tại. |
| 409 | `ACTIVE_PLAN_CHANGED`, `PLAN_PREVIEW_STALE`, `SET_ALREADY_CHECKED` | Tải lại lịch hoặc tạo lại bản xem trước. Muốn sửa kết quả set đã ghi, bỏ check-in rồi nhập lại. |
| 422 | `PLAN_RULE_CONFLICT`, `WORKOUT_FUTURE`, `WORKOUT_INCOMPLETE` | Đọc `message` để điều chỉnh quy tắc, đợi đúng ngày tập hoặc ghi đủ set. |
| 503 | `DATABASE_UNAVAILABLE` | Kiểm tra kết nối MongoDB rồi gọi lại health check. |
