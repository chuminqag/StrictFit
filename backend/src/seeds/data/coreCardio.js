const { strength, cardio } = require('./exerciseEntry');

module.exports = [
  strength('core', {
    slug: 'forearm-plank', nameVi: 'Plank cẳng tay', nameEn: 'Forearm Plank',
    target: [20, 40], unit: 'seconds', restSeconds: 45, estimatedDurationMinutes: 5,
    steps: [
      ['Đặt khuỷu dưới vai, chống mũi chân và hướng mắt xuống.', 'Set the elbows beneath the shoulders, tuck the toes, and look down.'],
      ['Nâng thân thành đường thẳng, siết bụng và mông nhẹ.', 'Lift the body into a straight line and gently brace the abdomen and glutes.'],
      ['Thở đều trong lúc giữ tư thế, kết thúc khi thân khó giữ thẳng.', 'Breathe steadily while holding and finish when you can no longer keep the body in line.'],
    ],
  }),
  strength('core', {
    slug: 'dead-bug', nameVi: 'Duỗi tay chân đối bên nằm ngửa', nameEn: 'Dead Bug',
    target: [6, 10], perSide: true, restSeconds: 45, estimatedDurationMinutes: 7,
    steps: [
      ['Nằm ngửa, đưa tay lên và gập hông, gối khoảng 90 độ.', 'Lie on your back, reach the arms up, and bend the hips and knees to about 90 degrees.'],
      ['Duỗi một chân và tay đối bên mà vẫn giữ vùng thắt lưng ổn định.', 'Extend one leg and the opposite arm while keeping the lower back steady.'],
      ['Thu tay chân về rồi đổi bên, điều chỉnh biên độ để giữ được tư thế.', 'Bring the arm and leg back, switch sides, and adjust the range to maintain position.'],
    ],
  }),
  strength('core', {
    slug: 'side-plank', nameVi: 'Plank nghiêng', nameEn: 'Side Plank',
    difficulty: 'intermediate', target: [15, 30], unit: 'seconds', perSide: true,
    restSeconds: 45, estimatedDurationMinutes: 6,
    steps: [
      ['Nằm nghiêng, đặt khuỷu dưới vai và xếp hai chân chồng hoặc so le.', 'Lie on your side, place the elbow below the shoulder, and stack or stagger the feet.'],
      ['Nâng hông để giữ vai, hông và chân gần thẳng hàng.', 'Lift the hips to bring the shoulder, hip, and legs roughly into line.'],
      ['Thở đều và giữ hông hướng về trước, hạ xuống chậm rồi đổi bên.', 'Breathe steadily and keep the hips facing forward, then lower slowly and switch sides.'],
    ],
  }),
  strength('core', {
    slug: 'bird-dog', nameVi: 'Duỗi tay chân đối bên khi chống bốn điểm', nameEn: 'Bird Dog',
    target: [6, 10], perSide: true, restSeconds: 45, estimatedDurationMinutes: 7,
    steps: [
      ['Chống hai tay dưới vai và hai gối dưới hông.', 'Set the hands beneath the shoulders and the knees beneath the hips.'],
      ['Duỗi một tay và chân đối diện đến khi gần ngang thân, giữ hông hướng xuống.', 'Extend one arm and the opposite leg roughly in line with the trunk, keeping the hips square to the floor.'],
      ['Thu về từ từ rồi đổi bên, giữ bụng căng nhẹ.', 'Return slowly and switch sides while keeping a gentle abdominal brace.'],
    ],
  }),
  strength('core', {
    slug: 'cable-pallof-press', nameVi: 'Đẩy cáp chống xoay thân', nameEn: 'Cable Pallof Press',
    equipment: ['cable_machine'], difficulty: 'intermediate', perSide: true,
    target: [8, 12], restSeconds: 45, estimatedDurationMinutes: 8,
    steps: [
      ['Đặt ròng rọc ngang ngực, đứng nghiêng với máy và giữ tay cầm sát ngực.', 'Set the pulley at chest height, stand sideways to it, and hold the handle near the chest.'],
      ['Đẩy tay cầm ra thẳng trước mặt trong khi giữ vai và hông hướng trước.', 'Press the handle straight ahead while keeping the shoulders and hips facing forward.'],
      ['Thu tay về từ từ và lặp lại khi quay sang hướng đối diện.', 'Bring the handle back slowly and repeat facing the opposite direction.'],
    ],
  }),
  cardio({
    slug: 'brisk-walking', nameVi: 'Đi bộ nhanh', nameEn: 'Brisk Walking', minutes: [10, 25],
    steps: [
      ['Bắt đầu đi chậm trên đoạn đường bằng và thông thoáng.', 'Start at an easy pace on a flat, clear route.'],
      ['Tăng tốc đến mức vẫn nói được thành câu, để tay đánh tự nhiên.', 'Pick up the pace while keeping a conversation possible and swinging the arms naturally.'],
      ['Giảm nhịp dần trong vài phút cuối.', 'Gradually reduce the pace over the last few minutes.'],
    ],
  }),
  cardio({
    slug: 'march-in-place', nameVi: 'Đi bộ tại chỗ', nameEn: 'March in Place', minutes: [5, 10],
    steps: [
      ['Chọn nền phẳng có chỗ trống, đứng thẳng và thả lỏng vai.', 'Choose a flat, clear space and stand tall with relaxed shoulders.'],
      ['Nhấc luân phiên từng chân cùng nhịp tay, đặt bàn chân xuống nhẹ nhàng.', 'Lift alternate feet with a matching arm swing and land softly.'],
      ['Giữ nhịp đều trong thời gian tập, giảm dần nhịp trước khi dừng.', 'Maintain an even rhythm and gradually slow down before stopping.'],
    ],
  }),
  cardio({
    slug: 'low-impact-step-jack', nameVi: 'Bước tách chân kết hợp tay', nameEn: 'Low-Impact Step Jack', minutes: [3, 8],
    steps: [
      ['Đứng hai chân gần nhau với cánh tay cạnh thân.', 'Stand with the feet close together and arms by your sides.'],
      ['Bước một chân sang ngang rồi đưa tay lên trong biên độ thoải mái.', 'Step one foot out to the side while raising the arms through a comfortable range.'],
      ['Thu chân và hạ tay rồi đổi bên, luôn giữ một chân trên sàn.', 'Bring the foot and arms back, then switch sides while keeping one foot on the floor.'],
    ],
  }),
  cardio({
    slug: 'easy-jog', nameVi: 'Chạy bộ nhẹ', nameEn: 'Easy Jog',
    difficulty: 'intermediate', minutes: [8, 20],
    steps: [
      ['Đi bộ vài phút để khởi động ở khu vực bằng phẳng.', 'Warm up with a few minutes of walking on a flat route.'],
      ['Chạy nhẹ với bước tự nhiên và nhịp thở vẫn cho phép nói thành câu.', 'Jog easily with a natural stride at a pace that still allows you to speak in sentences.'],
      ['Chèn các đoạn đi bộ nếu cần và giảm về đi bộ sau khi kết thúc.', 'Insert walking breaks as needed and finish by slowing to a walk.'],
    ],
  }),
  cardio({
    slug: 'treadmill-walking', nameVi: 'Đi bộ trên máy', nameEn: 'Treadmill Walking',
    equipment: ['treadmill'], minutes: [8, 20],
    steps: [
      ['Kiểm tra máy, gắn kẹp dừng an toàn và khởi động ở tốc độ thấp.', 'Check the treadmill, attach the safety clip, and start at low speed.'],
      ['Tăng tốc dần với bước đi tự nhiên, mắt hướng trước.', 'Increase speed gradually with a natural stride and eyes forward.'],
      ['Giảm tốc và đợi băng tải dừng hẳn trước khi bước xuống.', 'Slow down and wait for the belt to stop completely before stepping off.'],
    ],
  }),
  cardio({
    slug: 'stationary-cycling', nameVi: 'Đạp xe tại chỗ', nameEn: 'Stationary Cycling',
    equipment: ['stationary_bike'], minutes: [8, 20],
    steps: [
      ['Chỉnh yên để gối còn hơi cong khi bàn đạp ở thấp nhất.', 'Set the saddle so the knee stays slightly bent at the bottom of the pedal stroke.'],
      ['Bắt đầu với lực cản nhẹ, đạp đều và giữ vai thả lỏng.', 'Begin with light resistance, pedal smoothly, and relax the shoulders.'],
      ['Giảm lực cản và tốc độ từ từ trong phần cuối buổi.', 'Gradually reduce resistance and cadence toward the end.'],
    ],
  }),
];
