const profileNumbers = {
  age: { label: 'Tuổi', min: 18, max: 100, integer: true },
  heightCm: { label: 'Chiều cao', min: 100, max: 250 },
  currentWeightKg: { label: 'Cân nặng hiện tại', min: 25, max: 400 },
  targetWeightKg: { label: 'Cân nặng mục tiêu', min: 25, max: 400 },
  sessionsPerWeek: { label: 'Số buổi mỗi tuần', min: 1, max: 7, integer: true },
  minutesPerSession: { label: 'Số phút mỗi buổi', min: 15, max: 120, integer: true },
};

const profileChoices = {
  sex: ['male', 'female', 'unspecified'],
  goal: ['fat_loss', 'muscle_gain', 'maintenance'],
  level: ['beginner', 'intermediate', 'advanced'],
  location: ['home', 'gym', 'outdoors'],
};

const equipmentOptions = [
  'dumbbells', 'barbell', 'bench', 'resistance_band', 'pull_up_bar',
  'cable_machine', 'exercise_machine', 'kettlebell', 'treadmill', 'stationary_bike',
];

const defaultTimeZone = 'Asia/Ho_Chi_Minh';

function isTimeZone(value) {
  if (typeof value !== 'string' || value.length > 64 || !/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(value)) {
    return false;
  }
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

module.exports = { profileNumbers, profileChoices, equipmentOptions, defaultTimeZone, isTimeZone };
