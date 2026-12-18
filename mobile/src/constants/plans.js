export const splitLabels = {
  cardio_only: 'Cardio',
  full_body: 'Toàn thân',
  upper_lower: 'Thân trên / Thân dưới',
  push_pull_legs: 'Đẩy / Kéo / Chân',
  muscle_group_split: 'Chia theo nhóm cơ',
};

export const workoutLabels = { strength: 'Sức mạnh', cardio: 'Cardio', rest: 'Nghỉ' };

const weekdayLabels = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const loadEquipment = ['dumbbells', 'barbell', 'kettlebell', 'cable_machine', 'exercise_machine'];

export function planDate(date, includeYear = true) {
  const [year, month, day] = date.split('-');
  return includeYear ? `${day}/${month}/${year}` : `${day}/${month}`;
}

export function planWeekday(date) {
  return weekdayLabels[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

export function localPlanDate(timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${date.year}-${date.month}-${date.day}`;
}

export function supportsPlanWeight(exercise) {
  return exercise.workoutType === 'strength' && exercise.equipment.some((item) => loadEquipment.includes(item));
}
