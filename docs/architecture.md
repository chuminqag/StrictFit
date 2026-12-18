# Kiến trúc StrictFit

```mermaid
flowchart LR
    UI["Expo / React Native"] --> Client["Axios"]
    Client -->|REST JSON| API["Express API"]
    API --> Domain["Service và thuật toán"]
    Domain --> ODM["Mongoose"]
    API -->|Health check| ODM
    ODM --> DB[("MongoDB Atlas / MongoDB cục bộ")]
```

Trang chủ, Lịch tập, Giáo án, Tiến độ và Cá nhân dùng chung client Axios. Express cung cấp REST API, gọi các service nghiệp vụ và truy cập MongoDB qua Mongoose. Mobile chỉ cần biết URL công khai của API. Backend đọc URI MongoDB và quản lý kết nối.

| Khu vực | Trách nhiệm |
| --- | --- |
| `mobile/src/screens`, `components` và `theme` | Giao diện tối tiếng Việt, năm tab chính và các màn hình chi tiết dùng chung thành phần hiển thị. |
| `mobile/src/api` | Client Axios, timeout và xử lý hợp đồng REST. |
| `mobile/src/contexts` và `navigation` | Context cất token trong SecureStore. React Navigation chọn màn hình theo phiên và tình trạng hồ sơ. |
| `backend/src/routes`, `controllers`, `validators` và `middleware` | Định tuyến, kiểm tra JWT, xác minh dữ liệu đầu vào và chuẩn hóa phản hồi lỗi. |
| `backend/src/services` và `algorithms` | Cá nhân hóa, xếp lịch có ràng buộc và áp dụng quy tắc kỷ luật. |
| `backend/src/models` | Mongoose schemas, tham chiếu, validation và index. |

## Tài khoản và hồ sơ

`users` giữ email chuẩn hóa, tên hiển thị, hash bcrypt và timestamp. `userprofiles` dùng `userId` tham chiếu tới `users`, với unique index để mỗi tài khoản có một hồ sơ. `PUT /api/profile` upsert theo danh tính lấy từ JWT và lưu cân nặng ban đầu ở lần tạo. BMI, BMR, TDEE và khoảng tuần được tính từ hồ sơ khi tạo phản hồi.

| API | Kết quả |
| --- | --- |
| `POST /api/auth/register` | HTTP 201 trả tài khoản và JWT mới. Email trùng trả 409. |
| `POST /api/auth/login` | HTTP 200 trả tài khoản và JWT. Sai thông tin đăng nhập trả 401. |
| `GET /api/auth/me` và `PUT /api/auth/me` | Đọc và sửa tên, email của người đăng nhập. Đổi email yêu cầu mật khẩu hiện tại. |
| `GET /api/profile` | HTTP 200 trả hồ sơ và chỉ số. Tài khoản mới nhận `data: null`. |
| `PUT /api/profile` | HTTP 200 trả hồ sơ đã lưu. Lỗi dữ liệu trả 400 kèm trường lỗi. |

Đăng nhập tạo JWT HS256 có hạn 7 ngày. Middleware kiểm tra chữ ký, hạn, issuer, audience và tài khoản. Khi mở lại app, Context đọc SecureStore rồi gọi `/auth/me` và `/profile`. Khi token hết hiệu lực, app xóa phiên. Khi mất kết nối, app giữ token và cho phép thử lại. Đăng xuất xóa token trên thiết bị.

## Thư viện bài tập

Collection `exercises` giữ tên Việt và Anh, nhóm cơ, loại tập, độ khó, thiết bị, thông số tham khảo, thời lượng, hướng dẫn song ngữ và timestamps. Unique index trên `slug` cho phép seed bằng upsert, giữ ObjectId khi cập nhật dữ liệu. Tìm kiếm dựa trên phiên bản tên đã chuẩn hóa. Tên và hướng dẫn được biên soạn cho StrictFit, với biểu tượng minh họa theo nhóm được đóng gói trong ứng dụng. [Tài liệu MongoDB về bulk write](https://www.mongodb.com/docs/drivers/node/current/crud/bulk-write/) · [Hướng dẫn động tác sức mạnh của NHS](https://www.nhs.uk/live-well/exercise/strength-exercises/)

| API công khai | Kết quả |
| --- | --- |
| `GET /api/exercises` | HTTP 200 trả `items`, `page`, `limit`, `total`, `hasMore`. Hỗ trợ `q`, `muscleGroup`, `equipment`, `workoutType`, `difficulty`, `page` và `limit`. Mặc định 20 bài/trang, tối đa 50. |
| `GET /api/exercises/:id` | HTTP 200 trả chi tiết và các bước `{vi,en}`. Mã sai định dạng trả 400. Mã hợp lệ nhưng không tìm thấy trả 404. |

API lọc `equipment=bodyweight` lấy bài có danh sách thiết bị rỗng. Một mã thiết bị cụ thể lọc các bài có yêu cầu thiết bị đó. Khi tạo giáo án, bộ chọn bài đối chiếu đủ mọi thiết bị mà bài yêu cầu. Mục tiêu mỗi hiệp có đơn vị `reps` hoặc `seconds`, kèm `perSide` để diễn đạt bài làm từng bên.

## Tạo và chỉnh sửa giáo án

`workoutplans` lưu cùng một tài liệu cho một phiên bản hoàn chỉnh, gồm 28 ngày và bản sao thông tin mỗi bài được dùng. Các buổi tham chiếu bản sao bằng ID để chia sẻ tên và hướng dẫn trong phạm vi phiên bản. `revision` lớn nhất của tài khoản là bản đang áp dụng. Unique index `{ userId, revision }` cho phép một lần công bố ở mỗi số phiên bản. Lưu phiên bản gồm một thao tác ghi MongoDB và chạy được với MongoDB cục bộ standalone. [Tài liệu MongoDB về tính nguyên tử của thao tác ghi](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/)

`cycleId` xác định một chu kỳ. Chỉnh sửa giữ `cycleId` và gắn `previousPlanId` để có thể đọc bản trước. Tạo và xác nhận một lịch mới sinh chu kỳ mới. Khi thực hiện buổi tập, nhật ký giữ cả `cycleId`, `planId` và ngày gốc để tra lại kết quả qua các phiên bản.

| API yêu cầu JWT | Kết quả |
| --- | --- |
| `POST /api/plans/generate` | Tạo lịch 4 tuần theo hồ sơ hiện tại. Trả `plan`, `previewToken` và `activePlanId`. |
| `POST /api/plans/preview` | Kiểm tra danh sách `changes` với `previewToken` hoặc `planId`. Trả bản xem trước đã tính lại. |
| `GET /api/plans/replacements/:exerciseId` | Trả các bài thay thế cùng nhóm cơ, loại tập và phù hợp thiết bị, địa điểm, độ khó. `planId` tùy chọn dùng cấu hình của phiên bản đã lưu. |
| `POST /api/plans` | Xác nhận `previewToken` và `changes`. Lưu chu kỳ mới. |
| `GET /api/plans` | Trả lịch sử mới trước. Dùng `beforeRevision` để tải tiếp. |
| `GET /api/plans/active` và `GET /api/plans/:id` | Trả chi tiết bản đang áp dụng hoặc một bản của chủ tài khoản. |
| `PUT /api/plans/:id` | Xác nhận thay đổi của bản đang áp dụng và lưu phiên bản mới trong cùng chu kỳ. |

Token xem trước sống 30 phút và ràng buộc với người dùng, mã nháp, hồ sơ và phiên bản đang áp dụng. Backend dựng lại bản gốc và so dấu vân tay dữ liệu trước khi kiểm tra chỉnh sửa. Mỗi chỉnh sửa trỏ đến một ngày và vị trí bài tập, với các trường thay bài, số hiệp, khoảng mục tiêu hoặc mức tạ. Backend tính lại thời lượng, kiểm tra quy tắc và từ chối hồ sơ xung đột hoặc bản xem trước đã cũ.

### Quy tắc Phase 4

- Dùng ngày lịch trong múi giờ của hồ sơ. Chu kỳ bắt đầu vào thứ Hai hiện tại hoặc thứ Hai kế tiếp và luôn có 28 ngày.
- Thử các tổ hợp ngày được phép. Mặc định sức mạnh vào thứ Hai đến thứ Sáu, Cardio cuối tuần, tối thiểu một ngày nghỉ. Tránh hai ngày sức mạnh liên tiếp trùng nhóm cơ chính. Giới hạn sức mạnh theo trình độ là 3, 4 hoặc 5 buổi mỗi tuần.
- Chọn Full Body, Upper/Lower, Push/Pull/Legs hoặc Muscle Group Split theo mục tiêu, trình độ và số buổi sức mạnh. Mỗi bài phải phù hợp nhóm cơ, độ khó, địa điểm và đủ tất cả thiết bị.
- Ước tính buổi sức mạnh từ khởi động, số hiệp, đầu trên khoảng rep hoặc thời gian giữ, nghỉ và chuyển bài. Mức tạ đã lưu trong giáo án trước có thể được dùng lại cho đúng bài. Phase 6 ưu tiên mức tạ thực tế mới nhất của cùng bài từ các buổi hoàn thành.
- `disciplinePlanning.js` kiểm tra lịch, phục hồi, thiết bị, mục tiêu, thời lượng và tải khi tạo hoặc sửa. Policy của trình tạo giáo án lấy từ cấu hình hiệu lực của từng tài khoản.

### Nguyên tắc xây dựng giáo án

Giáo án được xây dựng theo mục tiêu và điều kiện của người tập. Các quyết định trong bộ tạo giáo án được đối chiếu với khuyến nghị của ACSM về tập theo mục tiêu, cá nhân hóa và tăng dần mức tập dành cho người trưởng thành khỏe mạnh. [Khuyến nghị tập sức mạnh của ACSM, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/)

| Nguyên tắc | Cách áp dụng trong StrictFit |
| --- | --- |
| **Tập theo mục tiêu** | Hệ thống dùng mục tiêu để quyết định ưu tiên Cardio và khoảng rep. Tập luyện hỗ trợ mục tiêu giảm cân cùng với cân bằng năng lượng. [CDC về vận động và cân nặng](https://www.cdc.gov/healthy-weight-growth/physical-activity/index.html) |
| **Cá nhân hóa mức khởi đầu** | Bộ tạo giáo án lọc bài theo trình độ, dụng cụ và nơi tập, rồi kiểm tra số phút mỗi buổi để chọn số bài và số set phù hợp. |
| **Phân bố buổi tập và hồi phục** | Hệ thống dành ngày nghỉ và tránh xếp hai buổi sức mạnh liên tiếp nếu trùng nhóm cơ chính. Các ràng buộc được kiểm tra lại khi đổi lịch. |
| **Theo dõi khối lượng tập** | Giáo án quy định số set theo từng bài. App lưu số rep, thời lượng hoặc mức tạ thực tế. Có thể phát triển thêm việc tổng hợp số set theo nhóm cơ trong tuần và giữ một số bài chính qua nhiều buổi để so sánh kết quả. |
| **Tăng dần mức tập** | Khi tạo giáo án mới, app có thể dùng lại mức tạ thực tế của cùng bài từ nhật ký. Bước tiếp theo là dùng kết quả của nhiều buổi để đề xuất giữ mức hiện tại hoặc tăng dần khi người tập đã thích nghi. |

**Ví dụ cho bước tăng dần mức tập.** Với bài đẩy ngực tạ đơn có mục tiêu 2 set, mỗi set 8–12 rep, người dùng ghi 10 và 9 rep thì giữ mức tạ để tiếp tục theo dõi. Nếu qua vài buổi họ đều đạt 12 rep ở cả hai set và xác nhận vẫn kiểm soát tốt động tác, hệ thống có thể đề xuất nấc tạ nhỏ tiếp theo. Quy tắc tăng tải này là hướng phát triển sau MVP.

Kiểm thử hiện tại xác minh giáo án phù hợp với quy tắc và ghi đúng số liệu buổi tập. Để đánh giá hiệu quả đạt mục tiêu, cần theo dõi kết quả thực tế qua thời gian, chẳng hạn mức tạ và số rep trên cùng một bài, hoặc xu hướng cân nặng với mục tiêu giảm cân.

## Quy tắc động và điều chỉnh lịch

Collection `disciplinerules` chứa một tài liệu theo `userId`, với mảng quy tắc có ID riêng và timestamps. API quản lý từng quy tắc. Khi cập nhật, backend đối chiếu `revision` của cả cấu hình để kiểm tra xung đột lại nếu hai yêu cầu ghi đến cùng lúc.

- Với từng loại tập, ngày hiệu lực là giao của các quy tắc đang bật. Hệ thống lấy mức tối thiểu lớn nhất và mức tối đa nhỏ nhất. Nếu một loại tập chưa có quy tắc đang bật, dùng cấu hình mặc định của loại đó. Hạn mức sức mạnh theo trình độ và ít nhất một ngày phục hồi vẫn được áp dụng.
- Trình tạo giáo án dùng cấu hình hiệu lực và kiểm tra xem có đáp ứng được số buổi trong hồ sơ hay không. Token xem trước chứa phiên bản quy tắc. Sửa quy tắc khiến người dùng cần tạo bản xem trước mới.
- API lịch tính trạng thái theo ngày địa phương của chu kỳ. `canCheckIn` kiểm tra ngày tập, loại ngày và giới hạn số buổi. Khi sửa quy tắc, lịch đã lưu vẫn đọc được. Các buổi sai ngày hoặc vượt hạn mức mới bị khóa check-in.
- Có thể nghỉ phục hồi cho buổi tập hôm nay hoặc sắp tới, kèm lý do tùy chọn. Dời lịch chỉ đến ngày nghỉ còn trống trong cùng tuần, phù hợp loại tập, hạn mức và khoảng phục hồi nhóm cơ. Việc dời giữ nguyên bài tập và khối lượng.
- Nghỉ và dời lịch tạo phiên bản mới trong cùng `cycleId`. ID trên API lịch dùng `cycleId.date` để chọn ngày. `scheduleChange.originDate` giữ ngày gốc khi buổi tập được dời, để nhật ký buổi tập dùng được cùng một định danh sau khi dời.

| API yêu cầu JWT | Kết quả |
| --- | --- |
| `GET /api/rules` | Trả quy tắc của tài khoản, giới hạn hiệu lực, ngày nghỉ tối thiểu và xung đột với hồ sơ nếu có. |
| `POST /api/rules`, `PUT /api/rules/:id`, `DELETE /api/rules/:id` | Tạo, sửa hoặc xóa quy tắc. Mâu thuẫn giữa các quy tắc đang bật trả HTTP 422. |
| `GET /api/workouts`, `GET /api/workouts/today` | Trả lịch của chu kỳ đang áp dụng và buổi hôm nay nếu có. |
| `GET /api/workouts/:id`, `GET /api/workouts/:id/eligibility` | Trả chi tiết, các ngày dời được phép hoặc trạng thái và lý do check-in. |
| `POST /api/workouts/:id/rest`, `POST /api/workouts/:id/reschedule` | Lưu phiên bản điều chỉnh lịch. Gửi `planId` của phiên bản đang xem, `reason` tùy chọn và `targetDate` khi dời. |

## Lịch và nhật ký buổi tập

`workoutlogs` lưu ID người dùng, phiên bản giáo án lúc bắt đầu, chu kỳ, ngày tập thực tế, ngày gốc, múi giờ, số set yêu cầu, trạng thái và thời điểm bắt đầu/tạm dừng/hoàn thành. Mỗi set dùng vị trí bài và thứ tự set trên phiên bản đã khóa, kèm rep hoặc số giây, mức tạ tùy chọn và thời điểm ghi.

- Unique index `{userId, cycleId, originDate}` giữ một nhật ký cho một buổi đã lên lịch, kể cả khi buổi được dời. Unique index `{userId, date}` giới hạn một nhật ký mỗi ngày của tài khoản.
- Backend một tiến trình thực hiện lần lượt các yêu cầu ghi liên quan của từng tài khoản để việc bắt đầu và việc sửa lịch dùng cùng trạng thái. Khi ghi vào một nhật ký, Mongoose kiểm tra phiên bản tài liệu. Gửi lại cùng kết quả set trả trạng thái hiện tại, còn kết quả khác yêu cầu bỏ check-in trước.
- Ngày đã bắt đầu được giữ nguyên khi chỉnh giáo án, nghỉ hoặc dời. Nếu xác nhận chu kỳ khác, có thể mở lại buổi đã ghi từ lịch sử và tiếp tục trong ngày tập theo phiên bản gốc.
- Trạng thái buổi chưa hoàn thành chuyển thành `MISSED` khi sang ngày địa phương kế tiếp. Đây là trạng thái khi đọc lịch, còn dữ liệu các set đã ghi vẫn giữ trong MongoDB. Ngày nghỉ và ngày đã chuyển không bị tính là bỏ tập.
- Đồng hồ nghỉ lấy thời điểm ghi set gần nhất cộng số giây nghỉ. App suy ra thời gian còn lại khi mở lại. Khoảng nghỉ vẫn trôi khi buổi tập tạm dừng. Hoàn thành yêu cầu đủ mọi set trong lịch đã khóa.

| API yêu cầu JWT | Kết quả |
| --- | --- |
| `GET /api/workouts?start=YYYY-MM-DD&end=YYYY-MM-DD` | Trả lịch trong khoảng tối đa 62 ngày. Giữ kết quả đã ghi ở chu kỳ cũ và những ngày trước khi chu kỳ bị thay thế. |
| `GET /api/workouts/history?before=YYYY-MM-DD` | Trả nhật ký tập từ mới đến cũ, mỗi trang tối đa 20 buổi. |
| `POST /api/workouts/:id/start` | Kiểm tra ngày và quy tắc rồi tạo nhật ký. Client có thể gửi `planId` đang xem để phát hiện lịch vừa đổi. |
| `PUT /api/workouts/:id/check-in` | Ghi `slot`, `setNumber`, `checked: true`, `reps` hoặc `seconds`, và `weightKg` nếu phù hợp. Gửi `checked: false` cùng vị trí để bỏ set. |
| `POST /api/workouts/:id/pause`, `/resume`, `/complete` | Cập nhật trạng thái nhật ký và trả tiến độ mới. |

## Tiến độ và nhật ký cân nặng

| API yêu cầu JWT | Kết quả |
| --- | --- |
| `GET /api/progress/overview` | Trả thông tin hồ sơ, tổng buổi hoàn thành và bỏ lỡ, số set đã ghi, chuỗi buổi, tỷ lệ giáo án đang áp dụng và số buổi hoàn thành trong sáu tuần. |
| `GET /api/progress/weight` | Trả tối đa 30 số đo gần nhất theo ngày. Gửi `before` để xem trang cũ hơn. |
| `POST /api/progress/weight` | Nhận `{ weightKg }`, ghi hoặc cập nhật số đo hôm nay theo múi giờ hồ sơ và trả hồ sơ cùng chỉ số đã tính lại. |

- Điểm kỷ luật lấy số buổi hoàn thành chia cho tổng số buổi hoàn thành và đã bỏ lỡ. Buổi hôm nay còn mở chỉ đi vào tổng khi hoàn thành hoặc khi đã hết ngày theo múi giờ của chu kỳ. Ngày nghỉ và ngày gốc đã dời được bỏ qua. Điểm trả `null` khi chưa có buổi đến hạn. Chuỗi được tính theo thứ tự buổi và về 0 khi gặp buổi bỏ lỡ.
- Tỷ lệ giáo án lấy số buổi hoàn thành trong chu kỳ hiện tại chia cho toàn bộ buổi tập của chu kỳ, gồm cả buổi sắp tới. Tổng set lấy từ nhật ký thực, kể cả set đã ghi trong buổi dở dang.
- Nhật ký nằm trong `userprofiles.weightHistory`. Cùng một lần ghi cập nhật cân hiện tại và số đo theo ngày. Mongoose kiểm tra phiên bản tài liệu và thử lại nếu hai cập nhật đến cùng lúc. Cân ban đầu giữ nguyên. Hồ sơ cũ giữ cân hiện tại và bắt đầu nhật ký khi có số đo mới.

## Ca sử dụng

Người tập là tác nhân chính. Các chức năng cá nhân dùng danh tính từ phiên đăng nhập. Thư viện bài tập và health check có API đọc công khai. Sơ đồ dùng các hình bo tròn để biểu diễn ca sử dụng.

```mermaid
flowchart LR
    U["Người tập"]
    subgraph SF["StrictFit"]
        A(["Đăng ký, đăng nhập"])
        P(["Thiết lập hồ sơ và mục tiêu"])
        L(["Tra cứu bài tập"])
        G(["Xem trước, sửa và xác nhận giáo án"])
        C(["Xem lịch, dời buổi hoặc nghỉ"])
        R(["Quản lý quy tắc kỷ luật"])
        W(["Bắt đầu, ghi set và hoàn thành"])
        S(["Ghi cân nặng và xem tiến độ"])
    end
    U --> A
    U --> P
    U --> L
    U --> G
    U --> C
    U --> R
    U --> W
    U --> S
```

## Trình tự tạo và xác nhận giáo án

```mermaid
sequenceDiagram
    actor U as Người tập
    participant M as Ứng dụng Android
    participant A as API giáo án
    participant G as Bộ tạo lịch và kiểm tra quy tắc
    participant D as MongoDB
    U->>M: Chọn Tạo bản xem trước
    M->>A: POST /api/plans/generate với JWT
    A->>D: Đọc hồ sơ, quy tắc, bài tập, giáo án và lịch sử tạ
    A->>G: Xếp 28 ngày và kiểm tra ràng buộc
    alt Không có lịch hợp lệ
        A-->>M: Lỗi 422 kèm lý do
    else Lịch hợp lệ
        A-->>M: Giáo án và token xem trước
        opt Người tập chỉnh set hoặc thay bài
            M->>A: POST /api/plans/preview với danh sách thay đổi
            A->>G: Áp dụng thay đổi và kiểm tra lại
            A-->>M: Giáo án sau chỉnh sửa
        end
        U->>M: Xác nhận lưu
        M->>A: POST /api/plans với token và thay đổi
        A->>D: Đọc lại dữ liệu và phiên bản đang áp dụng
        alt Bản xem trước đã cũ
            A-->>M: Lỗi 409, yêu cầu tải lại
        else Bản xem trước còn hiệu lực
            A->>G: Dựng lại và xác minh giáo án cuối
            A->>D: Lưu phiên bản giáo án
            A-->>M: HTTP 201 và giáo án đã lưu
        end
    end
```

## Phạm vi của bản nộp và hướng phát triển

- Đã xác minh Expo Go trên điện thoại thật qua Wi-Fi với MongoDB cục bộ. APK độc lập đã build, ký, cài và mở trên máy ảo Android 36. Còn cần cài thử APK trên điện thoại thật và kiểm tra Atlas sau khi có URI được cấp quyền. [Hướng dẫn chạy và build](../README.md)
- Các thay đổi lịch và set của cùng tài khoản được tuần tự hóa trong một tiến trình Express. Mở rộng sang nhiều tiến trình cần phối hợp ghi ở cấp database. Lịch sử cân nặng dài và truy vấn tiến độ nhiều năm là hai trường hợp nên đo hiệu năng trước khi thay đổi mô hình.
- Bộ tạo lịch hiện dùng quy tắc, giới hạn thời gian và tạ đã ghi. Tổng hợp khối lượng theo nhóm cơ qua nhiều tuần và gợi ý tăng tải dựa trên nhiều buổi là hai hướng phát triển. [Thuật toán chi tiết](algorithms.md) · [Sơ đồ dữ liệu](database.md)
