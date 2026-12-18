import { profileChoices } from './profile';

export const exerciseOptions = {
  muscleGroup: [
    ['chest', 'Ngực'], ['back', 'Lưng'], ['shoulders', 'Vai'], ['biceps', 'Tay trước'],
    ['triceps', 'Tay sau'], ['quadriceps', 'Đùi trước'], ['hamstrings', 'Đùi sau'],
    ['glutes', 'Mông'], ['calves', 'Bắp chân'], ['core', 'Cơ trung tâm'], ['cardio', 'Cardio'],
  ],
  workoutType: [['strength', 'Sức mạnh'], ['cardio', 'Cardio']],
  difficulty: profileChoices.level,
  equipment: [['bodyweight', 'Trọng lượng cơ thể'], ...profileChoices.equipment],
};

export function exerciseLabel(field, value) {
  return exerciseOptions[field].find(([key]) => key === value)?.[1] ?? value;
}

export function equipmentText(equipment) {
  if (equipment.length === 0) return exerciseLabel('equipment', 'bodyweight');
  return equipment.map((item) => exerciseLabel('equipment', item)).join(', ');
}

export function rangeText({ min, max }) {
  return min === max ? String(min) : `${min}–${max}`;
}

export function targetText({ target, perSide }) {
  let text = `${rangeText(target)} lần`;
  if (target.unit === 'seconds') {
    const wholeMinutes = target.min >= 60 && target.min % 60 === 0 && target.max % 60 === 0;
    text = wholeMinutes
      ? `${rangeText({ min: target.min / 60, max: target.max / 60 })} phút`
      : `${rangeText(target)} giây`;
  }
  return perSide ? `${text} mỗi bên` : text;
}
