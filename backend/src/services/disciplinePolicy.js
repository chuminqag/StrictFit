const { defaultPlanningPolicy } = require('../config/workoutPlanning');
const { ApiError } = require('../middleware/errors');

const trainingTypes = ['strength', 'cardio'];
const weekdays = [1, 2, 3, 4, 5, 6, 7];
const typeNames = { strength: 'Sức mạnh', cardio: 'Cardio' };

function limitsFor(policy, level) {
  return {
    strength: {
      min: policy.strengthMin,
      max: Math.min(policy.strengthMax, policy.strengthDays.length, policy.strengthLimits[level] ?? 7),
    },
    cardio: {
      min: policy.cardioMin,
      max: Math.min(policy.cardioMax, policy.cardioDays.length),
    },
  };
}

function capacityFor(policy, limits) {
  const allowed = new Set(trainingTypes.flatMap((type) => limits[type].max > 0 ? policy[`${type}Days`] : []));
  return Math.min(7 - policy.minRestDays, allowed.size, limits.strength.max + limits.cardio.max);
}

function detectRuleConflicts(policy, profile) {
  const limits = limitsFor(policy, profile?.level);
  const capacity = capacityFor(policy, limits);
  const minimum = limits.strength.min + limits.cardio.min;

  for (const type of trainingTypes) {
    if (limits[type].min > limits[type].max) {
      return `${typeNames[type]} yêu cầu tối thiểu ${limits[type].min} buổi nhưng chỉ có thể xếp ${limits[type].max} buổi. Kiểm tra ngày cho phép, giới hạn và trình độ.`;
    }
  }
  if (minimum > capacity) {
    return `Các quy tắc yêu cầu ít nhất ${minimum} buổi, nhưng ngày được phép và ngày phục hồi chỉ còn chỗ cho ${capacity} buổi.`;
  }
  if (profile && (profile.sessionsPerWeek < minimum || profile.sessionsPerWeek > capacity)) {
    return `Hồ sơ chọn ${profile.sessionsPerWeek} buổi mỗi tuần. Các quy tắc và ngày phục hồi cho phép từ ${minimum} đến ${capacity} buổi.`;
  }
  return null;
}

function resolvePlanningPolicy(rules) {
  const policy = { ...defaultPlanningPolicy };
  for (const type of trainingTypes) {
    const active = rules.filter((rule) => rule.isActive && rule.workoutType === type);
    if (!active.length) continue;

    // Các quy tắc đang bật của một loại tập đều phải được thỏa mãn.
    policy[`${type}Days`] = weekdays.filter((day) => active.every((rule) => rule.allowedDays.includes(day)));
    policy[`${type}Min`] = Math.max(...active.map((rule) => rule.minSessionsPerWeek));
    policy[`${type}Max`] = Math.min(...active.map((rule) => rule.maxSessionsPerWeek));
  }
  const reason = detectRuleConflicts(policy);
  if (reason) throw new ApiError(422, 'DISCIPLINE_RULE_CONFLICT', reason);
  return policy;
}

module.exports = { trainingTypes, weekdays, limitsFor, capacityFor, detectRuleConflicts, resolvePlanningPolicy };
