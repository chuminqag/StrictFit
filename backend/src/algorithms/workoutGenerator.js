const { createHash } = require('node:crypto');
const { ApiError } = require('../middleware/errors');
const { cycleWeeks, defaultPlanningPolicy, maxExercisesPerSession } = require('../config/workoutPlanning');
const { groupsOverlap, validateWorkoutPlan } = require('../services/disciplinePlanning');
const { limitsFor, capacityFor, detectRuleConflicts } = require('../services/disciplinePolicy');
const { addDays } = require('../utils/localDates');
const { chooseSplit, splitTemplates } = require('./workoutSplits');
const { exerciseSnapshot, isExerciseEligible, recommendExercise, estimateSessionSeconds } = require('./exercisePrescription');

const preferredDays = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5] };

function combinations(days, count) {
  if (count === 0) return [[]];
  return days.flatMap((day, index) =>
    combinations(days.slice(index + 1), count - 1).map((rest) => [day, ...rest]));
}

function priorityForCardio({ goal, sessionsPerWeek }) {
  if (goal === 'fat_loss') return sessionsPerWeek >= 5 ? 2 : Number(sessionsPerWeek >= 2);
  return Number(goal === 'maintenance' && sessionsPerWeek >= 4);
}

function fitsRecovery(days, templates) {
  return days.every((day, index) => index === 0 || day - days[index - 1] > 1 ||
    !groupsOverlap(templates[index - 1].groups, templates[index].groups));
}

function chooseWeeklySchedule(preferences, policy, hasCardio = true, hasStrength = true, requiredWeekday) {
  const { sessionsPerWeek, level } = preferences;
  const rulesConflict = detectRuleConflicts(policy, preferences);
  if (rulesConflict) throw new ApiError(422, 'PLAN_RULE_CONFLICT', rulesConflict);
  const limits = limitsFor(policy, level);
  if (!hasStrength) limits.strength.max = 0;
  if (!hasCardio) limits.cardio.max = 0;
  const maxCardio = limits.cardio.max;
  const capacity = capacityFor(policy, limits);
  if (sessionsPerWeek > capacity || limits.strength.min > limits.strength.max || limits.cardio.min > maxCardio) {
    throw new ApiError(422, 'NO_ELIGIBLE_EXERCISES', 'Chưa đủ bài phù hợp để đạt số buổi Sức mạnh và Cardio theo quy tắc. Kiểm tra hồ sơ và dữ liệu seed.');
  }

  const candidates = Array.from({ length: maxCardio + 1 }, (_, index) => index)
    .sort((first, second) => Math.abs(first - priorityForCardio(preferences)) - Math.abs(second - priorityForCardio(preferences)));

  for (const cardioCount of candidates) {
    const strengthCount = sessionsPerWeek - cardioCount;
    if (strengthCount < limits.strength.min || strengthCount > limits.strength.max ||
        cardioCount < limits.cardio.min) continue;
    const split = chooseSplit(strengthCount, preferences);
    const templates = Array.from({ length: cycleWeeks }, (_, week) => splitTemplates(split, strengthCount, week));
    const score = (days) => days.reduce((total, day, index) => total + Math.abs(day - preferredDays[strengthCount][index]), 0);
    const daysOptions = combinations([...policy.strengthDays].sort(), strengthCount).sort((a, b) => score(a) - score(b));

    for (const strengthDays of daysOptions) {
      if (!templates.every((week) => fitsRecovery(strengthDays, week))) continue;
      if (strengthDays.at(-1) === 7 && strengthDays[0] === 1 &&
          templates.slice(1).some((next, index) => groupsOverlap(templates[index].at(-1).groups, next[0].groups))) {
        continue;
      }
      const openDays = policy.cardioDays.filter((day) => !strengthDays.includes(day));
      // Seed demo có thể yêu cầu một ngày cụ thể. Cả ngày tập và số buổi vẫn phải thỏa quy tắc.
      const needsCardioToday = requiredWeekday !== undefined && !strengthDays.includes(requiredWeekday);
      if (needsCardioToday && (!cardioCount || !openDays.includes(requiredWeekday))) continue;
      const cardioDays = needsCardioToday
        ? [requiredWeekday, ...openDays.filter((day) => day !== requiredWeekday).slice(0, cardioCount - 1)]
        : openDays.slice(0, cardioCount);
      if (cardioDays.length === cardioCount) return { split, strengthDays, cardioDays, templates };
    }
  }

  throw new ApiError(422, 'PLAN_RULE_CONFLICT', 'Không xếp được đủ buổi tập và ngày phục hồi theo quy tắc hiện tại.');
}

function limitForTime(minutes) {
  if (minutes <= 20) return 3;
  if (minutes <= 35) return 4;
  if (minutes <= 60) return 5;
  return maxExercisesPerSession;
}

function equipmentPriority(exercise, location) {
  return location === 'gym' ? Number(exercise.equipment.length === 0) : Number(exercise.equipment.length > 0);
}

function orderCandidates(candidates, context, date) {
  const scores = new Map(candidates.map((exercise) => [exercise.id,
    createHash('sha256').update(`${context.seed}|${date}|${exercise.id}`).digest('hex')]));
  return [...candidates].sort((first, second) =>
    (context.usage.get(first.id) ?? 0) - (context.usage.get(second.id) ?? 0) ||
    equipmentPriority(first, context.preferences.location) - equipmentPriority(second, context.preferences.location) ||
    (scores.get(first.id) < scores.get(second.id) ? -1 : 1));
}

function makeSession(date, week, workoutType, name, exercises, context) {
  const groups = [];
  for (const { exerciseId } of exercises) {
    context.usage.set(exerciseId, (context.usage.get(exerciseId) ?? 0) + 1);
    const exercise = context.byId.get(exerciseId);
    context.snapshots.set(exerciseId, exerciseSnapshot(exercise));
    if (!groups.includes(exercise.muscleGroup)) groups.push(exercise.muscleGroup);
  }
  return {
    date, week, workoutType, name, primaryMuscleGroups: groups,
    durationMinutes: Math.ceil(estimateSessionSeconds(workoutType, exercises) / 60), exercises,
  };
}

function strengthSession(date, week, template, context) {
  const { preferences, byGroup, savedWeights } = context;
  const exercises = [];
  const used = new Set();
  const secondsLimit = preferences.minutesPerSession * 60;
  const maximum = limitForTime(preferences.minutesPerSession);
  const ordered = template.groups.map((group) => orderCandidates(byGroup.get(group) ?? [], context, date));

  // Đi qua các nhóm cơ trước. Nếu còn chỗ và thời gian, mới thêm bài thứ hai của từng nhóm.
  for (let pass = 0; pass < 2; pass += 1) {
    for (const options of ordered) {
      if (exercises.length === maximum) break;
      for (const exercise of options) {
        if (used.has(exercise.id)) continue;
        const recommendation = recommendExercise(exercise, preferences, savedWeights);
        if (estimateSessionSeconds('strength', [...exercises, recommendation]) <= secondsLimit) {
          exercises.push(recommendation);
          used.add(exercise.id);
          break;
        }
      }
    }
  }

  const covered = new Set(exercises.map(({ exerciseId }) => context.byId.get(exerciseId).muscleGroup));
  const requiredGroups = template.groups.slice(0, Math.min(template.groups.length, context.minimumGroups));
  if (!requiredGroups.every((group) => covered.has(group))) {
    throw new ApiError(422, 'NO_ELIGIBLE_EXERCISES', `Chưa đủ bài phù hợp cho buổi ${template.name} trong ${preferences.minutesPerSession} phút. Kiểm tra thư viện, thiết bị hoặc tăng thời lượng.`);
  }
  return makeSession(date, week, 'strength', template.name, exercises, context);
}

function generateWorkoutPlan(preferences, catalog, { seed, startDate, savedWeights = new Map(), policy = defaultPlanningPolicy, requiredWeekday }) {
  const available = catalog.filter((exercise) => isExerciseEligible(exercise, preferences));
  if (!available.length) {
    throw new ApiError(422, 'NO_ELIGIBLE_EXERCISES', 'Thư viện chưa có bài phù hợp. Kiểm tra dữ liệu seed và thiết bị trong hồ sơ.');
  }
  const byGroup = new Map();
  for (const exercise of available) {
    if (!byGroup.has(exercise.muscleGroup)) byGroup.set(exercise.muscleGroup, []);
    byGroup.get(exercise.muscleGroup).push(exercise);
  }

  const cardioOptions = byGroup.get('cardio') ?? [];
  const hasStrength = available.some((exercise) => exercise.workoutType === 'strength');
  const schedule = chooseWeeklySchedule(preferences, policy, cardioOptions.length > 0, hasStrength, requiredWeekday);
  const context = {
    preferences, seed, savedWeights, byGroup,
    byId: new Map(available.map((exercise) => [exercise.id, exercise])),
    usage: new Map(), snapshots: new Map(), minimumGroups: schedule.split === 'full_body' ? 3 : 2,
  };
  const sessions = Array.from({ length: cycleWeeks * 7 }, (_, index) => {
    const date = addDays(startDate, index);
    const week = Math.floor(index / 7) + 1;
    const day = index % 7 + 1;
    const strengthIndex = schedule.strengthDays.indexOf(day);
    if (strengthIndex !== -1) return strengthSession(date, week, schedule.templates[week - 1][strengthIndex], context);
    if (schedule.cardioDays.includes(day)) {
      const exercise = orderCandidates(cardioOptions, context, date)[0];
      return makeSession(date, week, 'cardio', 'Cardio', [recommendExercise(exercise, preferences)], context);
    }
    return makeSession(date, week, 'rest', 'Nghỉ phục hồi', [], context);
  });
  const draft = {
    split: schedule.split, startDate, endDate: sessions.at(-1).date, preferences,
    sessions, exerciseSnapshots: [...context.snapshots.values()],
  };
  validateWorkoutPlan(draft, policy);
  return draft;
}

module.exports = { generateWorkoutPlan, chooseWeeklySchedule };
