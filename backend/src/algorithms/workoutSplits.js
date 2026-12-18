const upper = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'core'];
const lower = ['quadriceps', 'hamstrings', 'glutes', 'calves'];

const splits = {
  cardio_only: [],
  full_body: [
    { name: 'Toàn thân', groups: ['quadriceps', 'chest', 'back', 'hamstrings', 'shoulders', 'core', 'glutes', 'calves'] },
    { name: 'Toàn thân · Đùi sau và lưng', groups: ['hamstrings', 'back', 'chest', 'glutes', 'core', 'quadriceps', 'shoulders', 'calves'] },
    { name: 'Toàn thân · Mông và vai', groups: ['glutes', 'shoulders', 'back', 'chest', 'quadriceps', 'hamstrings', 'core', 'calves'] },
  ],
  upper_lower: [
    { name: 'Thân trên', groups: upper },
    { name: 'Thân dưới', groups: lower },
  ],
  push_pull_legs: [
    { name: 'Đẩy · Ngực, vai và tay sau', groups: ['chest', 'shoulders', 'triceps'] },
    { name: 'Kéo · Lưng và tay trước', groups: ['back', 'biceps', 'core'] },
    { name: 'Chân', groups: lower },
  ],
  muscle_group_split: [
    { name: 'Ngực và tay sau', groups: ['chest', 'triceps'] },
    { name: 'Lưng và tay trước', groups: ['back', 'biceps'] },
    { name: 'Đùi trước và bắp chân', groups: ['quadriceps', 'calves'] },
    { name: 'Vai và cơ trung tâm', groups: ['shoulders', 'core'] },
    { name: 'Mông và đùi sau', groups: ['glutes', 'hamstrings'] },
  ],
};

function chooseSplit(strengthCount, { level, goal }) {
  if (strengthCount === 0) return 'cardio_only';
  if (strengthCount === 5) return goal === 'muscle_gain' ? 'muscle_group_split' : 'push_pull_legs';
  if (strengthCount === 4 || (strengthCount === 2 && goal === 'muscle_gain' && level === 'advanced')) return 'upper_lower';
  if (strengthCount === 3 && goal === 'muscle_gain' && level !== 'beginner') return 'push_pull_legs';
  return 'full_body';
}

function splitTemplates(split, strengthCount, week) {
  const templates = splits[split];
  const offset = split === 'full_body' ? week : (split === 'push_pull_legs' ? week * strengthCount : 0);
  return Array.from({ length: strengthCount }, (_, index) => templates[(offset + index) % templates.length]);
}

module.exports = { splitKeys: Object.keys(splits), chooseSplit, splitTemplates };
