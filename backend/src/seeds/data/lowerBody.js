const { strength } = require('./exerciseEntry');

module.exports = [
  strength('quadriceps', {
    slug: 'bodyweight-squat', nameVi: 'Squat không tạ', nameEn: 'Bodyweight Squat',
    steps: [
      ['Đứng với chân khoảng ngang vai, hướng nhẹ mũi chân ra ngoài.', 'Stand with feet about shoulder-width apart and toes slightly out.'],
      ['Gập hông và gối để hạ người trong biên độ kiểm soát, gối đi cùng hướng mũi chân.', 'Bend at the hips and knees through a controlled range, letting the knees follow the toes.'],
      ['Đạp đều cả bàn chân để đứng lên, giữ gót tiếp xúc mặt sàn.', 'Drive through the whole foot to stand, keeping the heels in contact with the floor.'],
    ],
  }),
  strength('quadriceps', {
    slug: 'reverse-lunge', nameVi: 'Chùng chân bước lùi', nameEn: 'Reverse Lunge',
    perSide: true, target: [8, 10], estimatedDurationMinutes: 8,
    steps: [
      ['Đứng vững rồi bước một chân ra sau, đặt mũi chân xuống.', 'Stand tall, step one foot backward, and land on the ball of that foot.'],
      ['Gập hai gối và hạ thân thẳng xuống theo biên độ thoải mái.', 'Bend both knees and lower the torso straight down within a comfortable range.'],
      ['Đạp chân trước để về tư thế đứng, lặp lại cho cả hai bên.', 'Press through the front foot to stand, then repeat on both sides.'],
    ],
  }),
  strength('quadriceps', {
    slug: 'bodyweight-split-squat', nameVi: 'Squat chân trước chân sau', nameEn: 'Bodyweight Split Squat',
    difficulty: 'intermediate', perSide: true, restSeconds: 75, estimatedDurationMinutes: 8,
    steps: [
      ['Đứng so le với hai chân cách nhau đủ để giữ thăng bằng.', 'Adopt a split stance with enough width to balance.'],
      ['Giữ nguyên vị trí bàn chân, gập hai gối và hạ hông theo phương thẳng đứng.', 'Keep both feet planted, bend both knees, and lower the hips vertically.'],
      ['Đẩy qua chân trước để đứng lên, hoàn thành lượt rồi đổi chân.', 'Drive through the front foot to rise, then switch legs after the set.'],
    ],
  }),
  strength('quadriceps', {
    slug: 'kettlebell-goblet-squat', nameVi: 'Squat ôm tạ ấm', nameEn: 'Kettlebell Goblet Squat',
    equipment: ['kettlebell'], difficulty: 'intermediate', restSeconds: 90, estimatedDurationMinutes: 8,
    steps: [
      ['Cầm tạ ấm bằng hai tay sát ngực, đặt chân ngang vai.', 'Hold the kettlebell close to the chest with both hands and set your feet shoulder-width apart.'],
      ['Ngồi xuống giữa hai chân với bàn chân bám sàn và gối nhìn theo mũi chân.', 'Squat between the feet, keeping them in contact with the floor and the knees tracking the toes.'],
      ['Đứng lên bằng cả hai chân, giữ tạ gần ngực trong suốt lượt.', 'Stand through both feet while keeping the load close to your chest.'],
    ],
  }),
  strength('quadriceps', {
    slug: 'leg-press', nameVi: 'Đạp chân trên máy', nameEn: 'Leg Press',
    equipment: ['exercise_machine'], difficulty: 'intermediate', sets: [3, 4],
    target: [8, 12], restSeconds: 120, estimatedDurationMinutes: 11,
    steps: [
      ['Chỉnh ghế và chốt an toàn, đặt hai bàn chân vững trên bàn đạp.', 'Adjust the seat and safeties, then place both feet firmly on the platform.'],
      ['Gập gối từ từ đến mức vẫn giữ được hông và lưng dưới áp vào đệm.', 'Bend the knees slowly while keeping the hips and lower back supported by the pad.'],
      ['Đạp bàn đạp ra xa có kiểm soát và gài chốt an toàn khi kết thúc.', 'Press the platform away with control and engage the safeties when finished.'],
    ],
  }),
  strength('hamstrings', {
    slug: 'bodyweight-good-morning', nameVi: 'Gập hông đứng không tạ', nameEn: 'Bodyweight Good Morning',
    steps: [
      ['Đứng chân ngang hông và gập gối nhẹ, bắt chéo tay trước ngực.', 'Stand with feet hip-width apart, soften the knees, and cross your arms over the chest.'],
      ['Đẩy hông ra sau để thân nghiêng nhẹ trong khi giữ cột sống tự nhiên.', 'Send the hips back to tip the torso forward while keeping a natural spine position.'],
      ['Siết cơ phía sau đùi và đẩy hông về trước để đứng thẳng.', 'Engage the back of the thighs and bring the hips forward to stand tall.'],
    ],
  }),
  strength('hamstrings', {
    slug: 'hamstring-walkout', nameVi: 'Bước gót ở tư thế cầu mông', nameEn: 'Hamstring Walkout',
    difficulty: 'intermediate', target: [5, 8], estimatedDurationMinutes: 7,
    steps: [
      ['Nằm ngửa, gập gối và đẩy gót xuống để nâng hông khỏi sàn.', 'Lie on your back, bend your knees, and drive the heels down to raise the hips.'],
      ['Bước từng gót ra xa bằng các bước nhỏ, giữ hông cân bằng.', 'Walk the heels away one at a time in short steps while keeping the hips level.'],
      ['Bước gót về gần mông rồi hạ hông. Một lượt đi và về tính là một rep.', 'Walk the heels back in and lower the hips. One trip out and back is one rep.'],
    ],
  }),
  strength('hamstrings', {
    slug: 'dumbbell-romanian-deadlift', nameVi: 'Deadlift Romania với tạ đơn', nameEn: 'Dumbbell Romanian Deadlift',
    equipment: ['dumbbells'], difficulty: 'intermediate', restSeconds: 90, estimatedDurationMinutes: 9,
    steps: [
      ['Đứng với hai tạ trước đùi, gối hơi cong và bàn chân ngang hông.', 'Stand holding two dumbbells in front of the thighs, knees soft and feet hip-width apart.'],
      ['Đẩy hông ra sau cho tạ trượt sát chân đến khi thấy đùi sau căng nhẹ.', 'Hinge at the hips and guide the weights close to your legs until you feel a light hamstring stretch.'],
      ['Ép bàn chân xuống sàn và đưa hông về trước để đứng, giữ lưng ổn định.', 'Press into the floor and bring the hips forward to stand, keeping the back steady.'],
    ],
  }),
  strength('hamstrings', {
    slug: 'seated-leg-curl', nameVi: 'Gập chân máy ngồi', nameEn: 'Seated Leg Curl',
    equipment: ['exercise_machine'], target: [10, 15], restSeconds: 75, estimatedDurationMinutes: 7,
    steps: [
      ['Chỉnh trục máy ngang gối và đặt đệm tì ở phía trên gót chân.', 'Align the machine pivot with the knees and place the roller just above the heels.'],
      ['Giữ đùi trên ghế rồi gập gối để kéo đệm xuống dưới.', 'Keep the thighs against the seat and bend the knees to pull the roller down.'],
      ['Đưa chân trở về gần duỗi thẳng chậm, giữ lưng tựa ghế.', 'Return slowly to nearly straight legs while keeping the back supported.'],
    ],
  }),
  strength('glutes', {
    slug: 'glute-bridge', nameVi: 'Cầu mông', nameEn: 'Glute Bridge',
    target: [10, 15], restSeconds: 45,
    steps: [
      ['Nằm ngửa, gập gối và đặt bàn chân ngang hông trên sàn.', 'Lie on your back with bent knees and feet flat, hip-width apart.'],
      ['Đẩy qua gót và siết mông để nhấc hông đến khi vai, hông và gối gần thẳng hàng.', 'Drive through the heels and squeeze the glutes until the shoulders, hips, and knees roughly line up.'],
      ['Tạm dừng ở trên rồi hạ hông chậm, giữ xương sườn ổn định.', 'Pause at the top and lower slowly while keeping the rib cage steady.'],
    ],
  }),
  strength('glutes', {
    slug: 'single-leg-glute-bridge', nameVi: 'Cầu mông một chân', nameEn: 'Single-Leg Glute Bridge',
    difficulty: 'intermediate', perSide: true, target: [8, 10], estimatedDurationMinutes: 8,
    steps: [
      ['Nằm ngửa, đặt một chân vững trên sàn và nhấc chân còn lại.', 'Lie on your back, plant one foot securely, and lift the other leg.'],
      ['Đẩy chân trụ xuống để nâng hông, giữ hai bên xương chậu ngang nhau.', 'Press through the planted foot to lift the hips while keeping both sides of the pelvis level.'],
      ['Hạ hông chậm và hoàn thành số lần ở hai bên.', 'Lower the hips slowly and complete the repetitions on both sides.'],
    ],
  }),
  strength('glutes', {
    slug: 'side-lying-hip-abduction', nameVi: 'Nâng chân bên khi nằm nghiêng', nameEn: 'Side-Lying Hip Abduction',
    perSide: true, target: [10, 15], restSeconds: 45, estimatedDurationMinutes: 7,
    steps: [
      ['Nằm nghiêng với chân dưới gập nhẹ và chân trên duỗi theo thân.', 'Lie on your side with the bottom leg slightly bent and the top leg in line with the body.'],
      ['Nâng chân trên sang bên với mũi chân hướng trước.', 'Raise the top leg to the side with the toes pointing forward.'],
      ['Hạ chân có kiểm soát, giữ hông không lăn ra sau rồi đổi bên.', 'Lower under control, keeping the hips from rolling backward, then switch sides.'],
    ],
  }),
  strength('glutes', {
    slug: 'dumbbell-hip-thrust', nameVi: 'Đẩy hông tạ đơn trên ghế', nameEn: 'Dumbbell Hip Thrust',
    equipment: ['dumbbells', 'bench'], difficulty: 'intermediate',
    sets: [3, 4], restSeconds: 90, estimatedDurationMinutes: 10,
    steps: [
      ['Tựa phần lưng trên vào ghế tập chắc chắn và giữ một tạ ở nếp gập hông.', 'Rest the upper back against a stable bench and hold a dumbbell at the hip crease.'],
      ['Đạp bàn chân xuống để nâng hông đến khi thân và đùi gần thẳng hàng.', 'Drive through both feet to raise the hips until the trunk and thighs roughly line up.'],
      ['Giữ cằm thu nhẹ, siết mông rồi hạ hông từ từ.', 'Keep the chin slightly tucked, squeeze the glutes, and lower the hips slowly.'],
    ],
  }),
  strength('glutes', {
    slug: 'band-lateral-walk', nameVi: 'Bước ngang với dây kháng lực', nameEn: 'Band Lateral Walk',
    equipment: ['resistance_band'], perSide: true, target: [8, 12], estimatedDurationMinutes: 7,
    steps: [
      ['Đeo dây vòng ngay trên gối, đứng chân rộng và hơi gập hông, gối.', 'Place a loop band just above the knees and stand wide with a slight bend in the hips and knees.'],
      ['Bước sang một bên, giữ ngón chân hướng trước và thân ít dao động.', 'Step sideways with the toes forward and the trunk steady.'],
      ['Kéo chân còn lại theo vừa đủ để giữ dây căng, sau đó đổi hướng.', 'Follow with the trailing foot while retaining band tension, then reverse direction.'],
    ],
  }),
  strength('calves', {
    slug: 'standing-calf-raise', nameVi: 'Nhón gót hai chân', nameEn: 'Standing Calf Raise',
    target: [12, 18], restSeconds: 45,
    steps: [
      ['Đứng thẳng chân ngang hông. Có thể chạm nhẹ tường để giữ thăng bằng.', 'Stand tall with feet hip-width apart. Touch a wall lightly for balance if needed.'],
      ['Nhấc cả hai gót và dồn lực vào phần trước bàn chân.', 'Lift both heels and press through the balls of the feet.'],
      ['Hạ gót có kiểm soát về sàn và lặp lại.', 'Lower the heels to the floor under control and repeat.'],
    ],
  }),
  strength('calves', {
    slug: 'single-leg-calf-raise', nameVi: 'Nhón gót một chân', nameEn: 'Single-Leg Calf Raise',
    difficulty: 'intermediate', perSide: true, target: [10, 15], estimatedDurationMinutes: 7,
    steps: [
      ['Đứng trên một chân, dùng tay chạm tường nhẹ để giữ thăng bằng.', 'Stand on one leg and use a light touch on a wall for balance.'],
      ['Nhấc gót chân trụ, giữ bàn chân hướng về trước và thân thẳng.', 'Lift the heel of the standing leg with the foot facing forward and the trunk tall.'],
      ['Hạ gót chậm, hoàn thành lượt rồi đổi chân.', 'Lower the heel slowly and switch sides after the set.'],
    ],
  }),
  strength('calves', {
    slug: 'seated-dumbbell-calf-raise', nameVi: 'Nhón gót ngồi với tạ đơn', nameEn: 'Seated Dumbbell Calf Raise',
    equipment: ['dumbbells', 'bench'], target: [12, 18], restSeconds: 45,
    steps: [
      ['Ngồi trên ghế vững và đặt tạ trên đùi ngay phía trên gối, dùng tay giữ tạ.', 'Sit on a stable bench and secure the weights on the thighs just above the knees.'],
      ['Nhấc gót lên với phần trước bàn chân vẫn tì sàn.', 'Raise the heels while keeping the balls of the feet on the floor.'],
      ['Tạm dừng ở trên rồi hạ gót từ từ.', 'Pause at the top, then lower the heels slowly.'],
    ],
  }),
  strength('calves', {
    slug: 'machine-calf-raise', nameVi: 'Nhón gót trên máy đứng', nameEn: 'Standing Machine Calf Raise',
    equipment: ['exercise_machine'], difficulty: 'intermediate',
    target: [10, 15], restSeconds: 75, estimatedDurationMinutes: 7,
    steps: [
      ['Chỉnh đệm vai và đặt phần trước hai bàn chân lên bục máy.', 'Adjust the shoulder pads and set the balls of both feet on the platform.'],
      ['Nâng gót bằng cổ chân, giữ thân và gối ở vị trí ổn định.', 'Rise through the ankles while keeping the trunk and knees steady.'],
      ['Hạ gót trong biên độ thoải mái rồi đưa tải về vị trí an toàn khi kết thúc.', 'Lower through a comfortable range and return the load to its safe position when finished.'],
    ],
  }),
];
