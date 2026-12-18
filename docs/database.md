# Dữ liệu MongoDB của StrictFit

Một tài khoản có thể đăng ký trước khi tạo hồ sơ hay giáo án. Sau khi người dùng xác nhận giáo án đầu tiên, MongoDB lưu đủ lịch của chu kỳ. Nhật ký buổi tập chỉ xuất hiện khi người dùng bắt đầu tập.

## Sơ đồ quan hệ

Sơ đồ thể hiện sáu collection và các tham chiếu chính. Các mảng nhúng được mô tả trong bảng bên dưới. Mỗi tài liệu gốc có `_id`, `createdAt` và `updatedAt`. [Các schema Mongoose](../backend/src/models)

```mermaid
erDiagram
    users ||--o| userprofiles : "có hồ sơ"
    users ||--o| disciplinerules : "cấu hình quy tắc"
    users ||--o{ workoutplans : "lưu phiên bản"
    users ||--o{ workoutlogs : "ghi buổi tập"
    workoutplans ||--o{ workoutlogs : "phiên bản lúc bắt đầu"
    workoutplans }o--o{ exercises : "bài được giao"
    workoutlogs }o--o{ exercises : "bài đã ghi set"
    users {
        ObjectId _id PK
        string email UK
    }
    userprofiles {
        ObjectId userId FK
        number currentWeightKg
        array weightHistory
    }
    disciplinerules {
        ObjectId userId FK
        int revision
        array rules
    }
    workoutplans {
        ObjectId userId FK
        ObjectId cycleId FK
        ObjectId previousPlanId FK
        int revision
        array sessions
        array exerciseSnapshots
    }
    workoutlogs {
        ObjectId userId FK
        ObjectId planId FK
        ObjectId cycleId FK
        string originDate
        string date
        array sets
    }
    exercises {
        ObjectId _id PK
        string slug UK
        string muscleGroup
    }
```

| Collection | Dữ liệu cần nhận biết khi mở MongoDB | Ràng buộc đáng chú ý |
| --- | --- | --- |
| `users` | `fullName`, `email` và `passwordHash`. | Email chuẩn hóa là duy nhất. Truy vấn mặc định loại hash khỏi kết quả. |
| `userprofiles` | Thể trạng, mục tiêu, trình độ, nơi tập, thiết bị, thời lượng, số buổi, múi giờ, `initialWeightKg` và `weightHistory[{date, weightKg, recordedAt}]`. | `userId` duy nhất. Mỗi ngày địa phương có một số đo. Cân ban đầu giữ nguyên khi cập nhật. |
| `exercises` | `slug`, tên Việt/Anh, nhóm cơ, loại, thiết bị, độ khó, khoảng set và rep/giây, thời gian nghỉ, hướng dẫn hai ngôn ngữ. Biểu tượng minh họa do mobile chọn theo nhóm cơ. | `slug` duy nhất để chạy lại seed và giữ ID. Có index theo nhóm cơ, theo loại/độ khó và theo thiết bị. |
| `disciplinerules` | Mỗi tài khoản có thể lưu một tài liệu với `revision` và mảng `rules`. Mỗi rule có ID, ngày được phép, số buổi tối thiểu/tối đa, loại và trạng thái bật. | `userId` duy nhất. Khi chưa cấu hình, backend tính bộ quy tắc mặc định khi đọc. |
| `workoutplans` | Một tài liệu là một phiên bản. `preferences` giữ điều kiện tạo lịch. `sessions` có 28 ngày. `exerciseSnapshots` giữ tên và hướng dẫn của các bài được dùng. | Cặp `(userId, revision)` duy nhất. Phiên bản số lớn nhất là bản đang áp dụng. |
| `workoutlogs` | Một tài liệu là một buổi đã bắt đầu. Có `planId, cycleId, originDate, date, timeZone, status, totalSets`, thời điểm bắt đầu/tạm dừng/hoàn thành và `sets`. | Hai khóa duy nhất `(userId, cycleId, originDate)` và `(userId, date)`. Trong buổi, `(slot, setNumber)` xác định một set. |

## Vì sao có sáu collection?

- **Lịch 28 ngày nằm trong giáo án.** Một lần ghi lưu cả phiên bản và các ngày. Dời buổi tạo phiên bản khác trong cùng `cycleId`. `previousPlanId` dẫn đến phiên bản trước. Giáo án mới mở một chu kỳ mới. Nhật ký vẫn mở được bài tập theo `planId` ở thời điểm bắt đầu.
- **Cân nặng theo ngày nằm trong hồ sơ.** Khi ghi cân, một lần lưu MongoDB cập nhật cả số đo theo ngày và cân hiện tại. Mongoose kiểm tra phiên bản để tránh hai lần ghi đồng thời làm mất dữ liệu. Với lịch sử rất dài, có thể tách số đo ra collection riêng và phân trang ở database.
- **Ngày tập và thời điểm có cách lưu riêng.** `date` là ngày lịch `YYYY-MM-DD` theo múi giờ của chu kỳ. `startedAt, recordedAt, completedAt` là thời điểm tuyệt đối. Khi ngày tập kết thúc, API suy ra `MISSED` từ lịch và nhật ký. Trong MongoDB một log còn dở vẫn có thể có `status: "IN_PROGRESS"`.

## Mở dữ liệu để trình diễn

Trong MongoDB Compass, kết nối tới `mongodb://127.0.0.1:27018` và mở database `strictfit`. Mở `users`, lọc theo email demo và sao chép `_id`. Trong `workoutlogs` lọc `{ userId: ObjectId("…") }` với ID vừa lấy, rồi sắp xếp `{ date: -1 }`. Mở `sets` để chỉ cho giảng viên thấy vị trí bài (`slot`), số thứ tự set (`setNumber`), số lần hoặc số giây thực tế, mức tạ và thời điểm ghi. Sau khi check-in trên app, bấm làm mới để thấy kết quả. Có thể đối chiếu `workoutlogs.planId` với `workoutplans._id` và `sets.exerciseId` với `exercises._id`. [Schema nhật ký](../backend/src/models/WorkoutLog.js)
