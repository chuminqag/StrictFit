export const profileChoices = {
  sex: [['male', 'Nam'], ['female', 'Nữ'], ['unspecified', 'Không cung cấp']],
  goal: [['fat_loss', 'Giảm mỡ'], ['muscle_gain', 'Tăng cơ'], ['maintenance', 'Duy trì vóc dáng']],
  level: [['beginner', 'Mới bắt đầu'], ['intermediate', 'Trung cấp'], ['advanced', 'Nâng cao']],
  location: [['home', 'Tại nhà'], ['gym', 'Phòng gym'], ['outdoors', 'Ngoài trời']],
  equipment: [
    ['dumbbells', 'Tạ đơn'], ['barbell', 'Tạ đòn'], ['bench', 'Ghế tập'],
    ['resistance_band', 'Dây kháng lực'], ['pull_up_bar', 'Xà đơn'],
    ['cable_machine', 'Máy kéo cáp'], ['exercise_machine', 'Máy tập lực'],
    ['kettlebell', 'Tạ ấm'], ['treadmill', 'Máy chạy bộ'], ['stationary_bike', 'Xe đạp tập'],
  ],
};

export const profileSteps = [
  {
    title: 'Thể trạng hiện tại',
    detail: 'Nhập thông tin để ước tính các chỉ số thể trạng.',
    fields: [
      { key: 'age', label: 'Tuổi', min: 18, max: 100, integer: true },
      { key: 'sex', label: 'Giới tính dùng trong công thức BMR' },
      { key: 'heightCm', label: 'Chiều cao (cm)', min: 100, max: 250 },
      { key: 'currentWeightKg', label: 'Cân nặng hiện tại (kg)', min: 25, max: 400 },
    ],
  },
  {
    title: 'Mục tiêu tập luyện',
    detail: 'Chọn mục tiêu và trình độ phù hợp với bạn.',
    fields: [
      { key: 'goal', label: 'Mục tiêu' },
      { key: 'level', label: 'Trình độ' },
      { key: 'targetWeightKg', label: 'Cân nặng mục tiêu (kg)', min: 25, max: 400 },
    ],
  },
  {
    title: 'Điều kiện tập luyện',
    detail: 'Chọn thời gian và thiết bị bạn có thể sử dụng.',
    fields: [
      { key: 'sessionsPerWeek', label: 'Số buổi mỗi tuần', min: 1, max: 7, integer: true },
      { key: 'minutesPerSession', label: 'Số phút mỗi buổi', min: 15, max: 120, integer: true },
      { key: 'location', label: 'Nơi tập' },
      { key: 'equipment', label: 'Thiết bị (có thể chọn nhiều hoặc để trống)' },
    ],
  },
];

export function choiceLabel(group, value) {
  return profileChoices[group].find(([key]) => key === value)?.[1] ?? value;
}
