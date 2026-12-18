const { strength } = require('./exerciseEntry');

module.exports = [
  strength('chest', {
    slug: 'push-up', nameVi: 'Chống đẩy', nameEn: 'Push-Up', difficulty: 'intermediate',
    steps: [
      ['Chống hai tay hơi rộng hơn vai, duỗi chân và siết bụng.', 'Place your hands just wider than your shoulders, extend your legs, and brace your abdomen.'],
      ['Gập khuỷu hơi hướng về sau, hạ ngực với thân người giữ thẳng.', 'Bend the elbows slightly back and lower your chest while keeping your body in line.'],
      ['Đẩy sàn để trở về vị trí đầu, giữ hông và vai nâng cùng nhau.', 'Press the floor away, letting the shoulders and hips rise together.'],
    ],
  }),
  strength('chest', {
    slug: 'knee-push-up', nameVi: 'Chống đẩy quỳ gối', nameEn: 'Knee Push-Up',
    steps: [
      ['Đặt đầu gối trên thảm và chống hai tay hơi rộng hơn vai.', 'Rest the knees on a mat and place your hands just wider than your shoulders.'],
      ['Giữ đường thẳng từ vai đến gối và hạ ngực bằng cách gập khuỷu.', 'Keep a straight line from shoulders to knees as you bend the elbows and lower the chest.'],
      ['Đẩy trở lên chậm, sau đó lặp lại với cùng biên độ.', 'Press back up with control and repeat through the same range.'],
    ],
  }),
  strength('chest', {
    slug: 'dumbbell-floor-press', nameVi: 'Đẩy ngực tạ đơn nằm sàn', nameEn: 'Dumbbell Floor Press',
    equipment: ['dumbbells'],
    steps: [
      ['Nằm ngửa gập gối, cầm tạ trên ngực và giữ cổ tay thẳng.', 'Lie on your back with knees bent and hold the dumbbells over your chest with straight wrists.'],
      ['Gập khuỷu chéo xuống cho đến khi cánh tay trên chạm sàn nhẹ.', 'Bend the elbows on a diagonal until the upper arms gently touch the floor.'],
      ['Đẩy tạ lên phía trên ngực và kiểm soát khi hạ xuống.', 'Press the weights above your chest and control the way down.'],
    ],
  }),
  strength('chest', {
    slug: 'barbell-bench-press', nameVi: 'Đẩy ngực tạ đòn trên ghế', nameEn: 'Barbell Bench Press',
    equipment: ['barbell', 'bench'], difficulty: 'intermediate',
    sets: [3, 4], target: [6, 10], restSeconds: 120, estimatedDurationMinutes: 12,
    steps: [
      ['Nằm trên ghế trong giàn có chốt an toàn hoặc có người hỗ trợ. Đặt chắc hai bàn chân.', 'Lie on a bench with rack safeties or a spotter in place. Plant both feet.'],
      ['Nắm thanh bằng cả ngón cái, kéo bả vai về sau rồi hạ thanh có kiểm soát tới giữa ngực.', 'Grip with the thumbs wrapped, draw the shoulder blades back, and lower the bar toward mid-chest with control.'],
      ['Đẩy thanh trở lên, giữ mông trên ghế, rồi đặt thanh lại vào giá sau set.', 'Press the bar up with your hips on the bench, and rerack the bar after the set.'],
    ],
  }),
  strength('chest', {
    slug: 'cable-chest-fly', nameVi: 'Ép ngực với cáp', nameEn: 'Cable Chest Fly',
    equipment: ['cable_machine'], difficulty: 'intermediate', target: [10, 15],
    steps: [
      ['Đặt hai tay cáp gần ngang ngực và đứng so le chân để giữ thăng bằng.', 'Set both handles around chest height and adopt a staggered stance for balance.'],
      ['Giữ khuỷu hơi cong rồi đưa hai tay về trước ngực theo hình vòng cung.', 'Keep a soft bend in the elbows and bring the handles forward in an arc.'],
      ['Mở tay chậm về vị trí bắt đầu trong biên độ vai thấy thoải mái.', 'Slowly open the arms to the starting position within a comfortable shoulder range.'],
    ],
  }),
  strength('back', {
    slug: 'prone-w-raise', nameVi: 'Nâng tay chữ W nằm sấp', nameEn: 'Prone W Raise',
    target: [10, 15], restSeconds: 45,
    steps: [
      ['Nằm sấp, hướng mắt xuống và gập hai tay thành hình chữ W.', 'Lie face down, look at the floor, and bend your arms into a W.'],
      ['Kéo bả vai về nhau và nhấc hai tay nhẹ khỏi sàn.', 'Draw the shoulder blades together and lift the hands slightly off the floor.'],
      ['Hạ tay chậm, giữ bụng và hông ổn định.', 'Lower the arms slowly while keeping the abdomen and hips steady.'],
    ],
  }),
  strength('back', {
    slug: 'prone-lat-pulldown', nameVi: 'Kéo khuỷu về sườn nằm sấp', nameEn: 'Prone Lat Pulldown',
    target: [10, 15], restSeconds: 45,
    steps: [
      ['Nằm sấp, duỗi tay qua đầu và giữ đầu cùng đường với cột sống.', 'Lie face down, reach the arms overhead, and keep the head aligned with the spine.'],
      ['Nhấc tay nhẹ và kéo khuỷu về sát hai bên lồng ngực.', 'Lift the hands slightly and draw the elbows toward the sides of the rib cage.'],
      ['Duỗi tay trở lại chậm trong khi giữ hông trên sàn.', 'Slowly reach overhead again while keeping the hips on the floor.'],
    ],
  }),
  strength('back', {
    slug: 'one-arm-dumbbell-row', nameVi: 'Kéo tạ đơn một tay', nameEn: 'One-Arm Dumbbell Row',
    equipment: ['dumbbells'], perSide: true, estimatedDurationMinutes: 8,
    steps: [
      ['Đứng so le chân, gập hông và tựa tay trống lên đùi trước.', 'Take a staggered stance, hinge at the hips, and support the free hand on the front thigh.'],
      ['Kéo tạ về phía hông, giữ khuỷu sát thân và vai hướng xuống.', 'Pull the dumbbell toward the hip with the elbow near the trunk and the shoulder down.'],
      ['Hạ tạ tới khi tay gần duỗi, giữ thân ổn định rồi đổi bên.', 'Lower to a nearly straight arm, keep the trunk steady, and switch sides.'],
    ],
  }),
  strength('back', {
    slug: 'seated-resistance-band-row', nameVi: 'Kéo lưng với dây kháng lực', nameEn: 'Seated Resistance Band Row',
    equipment: ['resistance_band'], target: [10, 15],
    steps: [
      ['Ngồi thẳng, gập gối nhẹ và quấn dây ở giữa lòng hai bàn chân mang giày.', 'Sit tall with a slight knee bend and loop the band around the soles of both shoes.'],
      ['Giữ dây chắc ở hai đầu và kéo khuỷu về sát thân.', 'Hold both ends securely and draw the elbows back close to the trunk.'],
      ['Đưa tay ra trước từ từ. Kiểm tra dây vẫn nằm chắc trên chân giữa các set.', 'Reach forward slowly. Check that the band remains secure on the feet between sets.'],
    ],
  }),
  strength('back', {
    slug: 'lat-pulldown', nameVi: 'Kéo xô máy', nameEn: 'Lat Pulldown',
    equipment: ['cable_machine'], sets: [3, 4], restSeconds: 90, estimatedDurationMinutes: 9,
    steps: [
      ['Chỉnh đệm giữ đùi rồi nắm thanh với hai tay hơi rộng hơn vai.', 'Adjust the thigh pad and grip the bar just wider than your shoulders.'],
      ['Giữ ngực hướng lên và kéo khuỷu xuống để thanh tiến gần ngực trên.', 'Lift the chest and pull the elbows down to bring the bar toward the upper chest.'],
      ['Đưa thanh lên có kiểm soát và giữ góc thân người ổn định.', 'Guide the bar back up and maintain a steady trunk angle.'],
    ],
  }),
  strength('back', {
    slug: 'pull-up', nameVi: 'Kéo xà tay sấp', nameEn: 'Pull-Up',
    equipment: ['pull_up_bar'], difficulty: 'advanced', sets: [3, 4],
    target: [4, 8], restSeconds: 120, estimatedDurationMinutes: 10,
    steps: [
      ['Nắm xà chắc bằng tay sấp, giữ bụng căng trước khi bắt đầu.', 'Use a secure overhand grip and brace your abdomen before starting.'],
      ['Kéo khuỷu về hai bên ngực cho đến khi cằm qua xà trong biên độ phù hợp.', 'Drive the elbows toward the ribs until the chin clears the bar within your available range.'],
      ['Hạ xuống có kiểm soát, giữ thân hạn chế đung đưa.', 'Lower with control and keep swinging to a minimum.'],
    ],
  }),
  strength('shoulders', {
    slug: 'wall-slide', nameVi: 'Trượt tay trên tường', nameEn: 'Wall Slide', target: [10, 15], restSeconds: 45,
    steps: [
      ['Đứng lưng gần tường, gập khuỷu và để cánh tay hướng lên.', 'Stand with your back near a wall, elbows bent, and forearms pointing up.'],
      ['Trượt tay lên trong biên độ thoải mái khi vẫn giữ ngực và xương sườn ổn định.', 'Slide the arms up through a comfortable range while keeping the rib cage steady.'],
      ['Đưa tay xuống chậm và lặp lại ở cùng biên độ.', 'Lower your arms slowly and repeat through the same range.'],
    ],
  }),
  strength('shoulders', {
    slug: 'pike-push-up', nameVi: 'Chống đẩy chữ V', nameEn: 'Pike Push-Up',
    difficulty: 'intermediate', target: [6, 10], restSeconds: 75, estimatedDurationMinutes: 7,
    steps: [
      ['Chống hai tay ngang vai và nâng hông để thân tạo hình chữ V ngược.', 'Place the hands shoulder-width apart and lift the hips into an inverted V.'],
      ['Gập khuỷu chéo về sau và hạ đầu về điểm giữa và trước hai bàn tay.', 'Bend the elbows diagonally back and lower the head toward a point just in front of the hands.'],
      ['Đẩy sàn để duỗi tay, giữ hông cao và đầu rời sàn trong suốt động tác.', 'Press away from the floor, keeping the hips high and the head off the floor throughout.'],
    ],
  }),
  strength('shoulders', {
    slug: 'dumbbell-overhead-press', nameVi: 'Đẩy vai tạ đơn qua đầu', nameEn: 'Dumbbell Overhead Press',
    equipment: ['dumbbells'], difficulty: 'intermediate', restSeconds: 90, estimatedDurationMinutes: 8,
    steps: [
      ['Đứng chân vững và đặt tạ ngang vai với cổ tay ngay trên khuỷu.', 'Stand firmly and hold the weights at shoulder level with wrists above elbows.'],
      ['Siết bụng rồi đẩy tạ lên cao theo đường thẳng thoải mái của vai.', 'Brace the abdomen and press the weights overhead along a comfortable path.'],
      ['Hạ tạ về vai chậm, giữ thắt lưng ổn định.', 'Lower slowly to the shoulders and keep the lower back steady.'],
    ],
  }),
  strength('shoulders', {
    slug: 'dumbbell-lateral-raise', nameVi: 'Nâng tạ đơn sang ngang', nameEn: 'Dumbbell Lateral Raise',
    equipment: ['dumbbells'], target: [10, 15], restSeconds: 45,
    steps: [
      ['Đứng với tạ nhẹ hai bên hông, khuỷu hơi cong.', 'Stand holding light dumbbells at your sides with soft elbows.'],
      ['Nâng khuỷu sang ngang, hơi chếch trước thân, đến gần ngang vai.', 'Raise the elbows out and slightly forward until the arms approach shoulder height.'],
      ['Hạ hai tay từ từ, giữ thân người ổn định.', 'Lower both arms slowly while keeping the trunk still.'],
    ],
  }),
  strength('shoulders', {
    slug: 'band-pull-apart', nameVi: 'Kéo giãn dây ngang ngực', nameEn: 'Band Pull-Apart',
    equipment: ['resistance_band'], target: [12, 15], restSeconds: 45,
    steps: [
      ['Giữ dây trước ngực, tay hơi rộng hơn vai và khuỷu hơi cong.', 'Hold the band in front of the chest with hands just wider than shoulder-width and soft elbows.'],
      ['Tách hai tay sang ngang trong khi kéo bả vai nhẹ về nhau.', 'Pull the hands apart as you gently draw the shoulder blades together.'],
      ['Trở lại chậm để kiểm soát lực kéo của dây.', 'Return slowly to control the tension in the band.'],
    ],
  }),
  strength('biceps', {
    slug: 'self-resisted-biceps-curl', nameVi: 'Gập tay trước tự kháng lực', nameEn: 'Self-Resisted Biceps Curl',
    target: [8, 12], perSide: true, restSeconds: 45,
    steps: [
      ['Giữ khuỷu tay tập sát thân, hướng lòng bàn tay lên.', 'Keep the working elbow near the trunk with the palm facing up.'],
      ['Dùng tay kia ấn nhẹ lên cẳng tay tập trong khi gập khuỷu lên.', 'Use the other hand to press gently on the working forearm as you curl up.'],
      ['Hạ tay chậm với lực cản vừa phải và đổi bên sau set.', 'Lower slowly against moderate resistance and switch sides after the set.'],
    ],
  }),
  strength('biceps', {
    slug: 'dumbbell-biceps-curl', nameVi: 'Gập tay trước với tạ đơn', nameEn: 'Dumbbell Biceps Curl',
    equipment: ['dumbbells'], target: [10, 15],
    steps: [
      ['Cầm tạ dọc hai bên thân, hướng lòng bàn tay về trước.', 'Hold the weights at your sides with palms facing forward.'],
      ['Gập khuỷu để nâng tạ, giữ cánh tay trên sát thân.', 'Bend the elbows to lift the weights, keeping the upper arms near the trunk.'],
      ['Hạ tạ từ từ về vị trí đầu, giữ cổ tay thẳng.', 'Lower the weights slowly to the starting position with straight wrists.'],
    ],
  }),
  strength('biceps', {
    slug: 'dumbbell-hammer-curl', nameVi: 'Gập tay kiểu búa', nameEn: 'Dumbbell Hammer Curl',
    equipment: ['dumbbells'], target: [10, 15],
    steps: [
      ['Cầm tạ với hai lòng bàn tay hướng vào thân.', 'Hold the dumbbells with palms facing inward.'],
      ['Giữ khuỷu cạnh sườn và nâng tạ lên mà vẫn giữ tư thế bàn tay.', 'Keep the elbows by your ribs and curl without changing the hand position.'],
      ['Hạ tạ chậm, giữ vai thả lỏng và thân vững.', 'Lower with control while keeping the shoulders relaxed and torso steady.'],
    ],
  }),
  strength('biceps', {
    slug: 'standing-cable-curl', nameVi: 'Gập tay trước với cáp', nameEn: 'Standing Cable Curl',
    equipment: ['cable_machine'], target: [10, 15],
    steps: [
      ['Gắn tay cầm ở ròng rọc thấp và đứng cách máy đủ để dây căng nhẹ.', 'Attach a handle to a low pulley and stand far enough away for light tension.'],
      ['Giữ khuỷu gần thân và gập tay để kéo tay cầm về vai.', 'Keep the elbows close to the trunk and curl the handle toward the shoulders.'],
      ['Duỗi tay chậm, giữ lực căng của cáp đến cuối động tác.', 'Straighten the arms slowly, maintaining cable tension through the end.'],
    ],
  }),
  strength('triceps', {
    slug: 'close-grip-wall-push-up', nameVi: 'Chống đẩy tay hẹp vào tường', nameEn: 'Close-Grip Wall Push-Up',
    target: [10, 15], restSeconds: 45,
    steps: [
      ['Chống tay vào tường ngang ngực, hai bàn tay cách nhau khoảng ngang vai.', 'Place your hands on a wall at chest height, about shoulder-width apart.'],
      ['Lùi chân một đoạn, giữ thân thẳng và gập khuỷu sát hai bên thân.', 'Step back, keep the body straight, and bend the elbows close to your sides.'],
      ['Đẩy tường để duỗi tay và trở lại điểm đầu.', 'Press into the wall to straighten the arms and return to the start.'],
    ],
  }),
  strength('triceps', {
    slug: 'close-grip-push-up', nameVi: 'Chống đẩy tay hẹp', nameEn: 'Close-Grip Push-Up',
    difficulty: 'intermediate', target: [6, 12], restSeconds: 75, estimatedDurationMinutes: 7,
    steps: [
      ['Đặt hai tay dưới vai hoặc hẹp hơn một chút, giữ thân vững.', 'Place your hands under the shoulders or slightly narrower and brace the trunk.'],
      ['Hạ người bằng cách gập khuỷu dọc hai bên thân.', 'Lower your body by bending the elbows alongside the trunk.'],
      ['Đẩy trở lại và giữ hông, ngực di chuyển cùng nhau.', 'Press back up, keeping the hips and chest moving together.'],
    ],
  }),
  strength('triceps', {
    slug: 'dumbbell-overhead-triceps-extension',
    nameVi: 'Duỗi tay sau với tạ đơn qua đầu', nameEn: 'Dumbbell Overhead Triceps Extension',
    equipment: ['dumbbells'], difficulty: 'intermediate', target: [10, 15],
    steps: [
      ['Giữ một tạ nhẹ bằng hai tay trên đầu, bàn chân đặt vững.', 'Hold a light dumbbell with both hands overhead and plant your feet.'],
      ['Gập khuỷu để đưa tạ ra sau đầu trong biên độ vai thấy thoải mái.', 'Bend the elbows to lower the weight behind the head within a comfortable shoulder range.'],
      ['Duỗi khuỷu để nâng tạ, giữ cánh tay trên gần vị trí ban đầu.', 'Extend the elbows to raise the weight while keeping the upper arms near their starting position.'],
    ],
  }),
  strength('triceps', {
    slug: 'triceps-pushdown', nameVi: 'Đẩy cáp tay sau', nameEn: 'Triceps Pushdown',
    equipment: ['cable_machine'], target: [10, 15],
    steps: [
      ['Dùng ròng rọc cao và giữ tay cầm ở ngang ngực dưới.', 'Use a high pulley and hold the handle around lower chest height.'],
      ['Giữ khuỷu sát thân và ấn tay cầm xuống để duỗi tay.', 'Keep the elbows near the trunk and press the handle down to extend the arms.'],
      ['Gập khuỷu có kiểm soát để đưa tay cầm về vị trí đầu.', 'Bend the elbows with control to guide the handle back to the start.'],
    ],
  }),
];
