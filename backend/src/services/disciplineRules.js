const { Types } = require('mongoose');
const DisciplineRules = require('../models/DisciplineRules');
const { ApiError } = require('../middleware/errors');
const { resolvePlanningPolicy, detectRuleConflicts, limitsFor } = require('./disciplinePolicy');
const { getProfile } = require('./profiles');
const { chooseWeeklySchedule } = require('../algorithms/workoutGenerator');

function readRules(userId) {
  return DisciplineRules.findOne({ userId }).lean();
}

async function getRulePolicy(userId) {
  const record = await readRules(userId);
  return { policy: resolvePlanningPolicy(record?.rules ?? []), revision: record?.revision ?? 0 };
}

function ruleData({ _id, name, workoutType, allowedDays, minSessionsPerWeek, maxSessionsPerWeek, isActive, createdAt, updatedAt }) {
  return { id: String(_id), name, workoutType, allowedDays, minSessionsPerWeek, maxSessionsPerWeek, isActive, createdAt, updatedAt };
}

async function describeRules(userId, record) {
  const rules = record?.rules ?? [];
  const policy = resolvePlanningPolicy(rules);
  const profile = await getProfile(userId);
  const limits = limitsFor(policy, profile?.level);
  let profileIssue = profile ? detectRuleConflicts(policy, profile) : null;
  if (profile && !profileIssue) {
    try {
      chooseWeeklySchedule(profile, policy);
    } catch (error) {
      if (error.code !== 'PLAN_RULE_CONFLICT') throw error;
      profileIssue = error.message;
    }
  }

  return {
    items: rules.map(ruleData),
    revision: record?.revision ?? 0,
    effective: ['strength', 'cardio'].map((workoutType) => ({
      workoutType, allowedDays: policy[`${workoutType}Days`],
      minSessionsPerWeek: limits[workoutType].min, maxSessionsPerWeek: limits[workoutType].max,
      usesDefaults: !rules.some((rule) => rule.isActive && rule.workoutType === workoutType),
    })),
    minRestDays: policy.minRestDays,
    profileIssue,
  };
}

async function mutateRules(userId, update) {
  // Một tài liệu cho mỗi tài khoản. So phiên bản để không bỏ sót xung đột khi sửa đồng thời.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const current = await readRules(userId);
    const rules = update(current?.rules ?? []);
    if (rules === current?.rules) return describeRules(userId, current);
    resolvePlanningPolicy(rules);

    if (current) {
      const saved = await DisciplineRules.findOneAndUpdate(
        { userId, revision: current.revision },
        { $set: { rules }, $inc: { revision: 1 } },
        { returnDocument: 'after', runValidators: true },
      ).lean();
      if (saved) return describeRules(userId, saved);
    } else {
      try {
        const saved = await DisciplineRules.create({ userId, revision: 1, rules });
        return describeRules(userId, saved.toObject());
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
    }
  }

  throw new ApiError(409, 'DISCIPLINE_RULES_CHANGED', 'Quy tắc vừa được cập nhật. Hãy tải lại và thử lại.');
}

function replaceRule(rules, id, replace) {
  const index = rules.findIndex((rule) => String(rule._id) === id);
  if (index < 0) throw new ApiError(404, 'DISCIPLINE_RULE_NOT_FOUND', 'Không tìm thấy quy tắc.');
  const next = [...rules];
  next.splice(index, 1, ...replace(rules[index]));
  return next;
}

function listRules(userId) {
  return readRules(userId).then((record) => describeRules(userId, record));
}

function createRule(userId, values, { ensureByName = false } = {}) {
  const now = new Date();
  const item = { ...values, _id: new Types.ObjectId(), createdAt: now, updatedAt: now };
  return mutateRules(userId, (rules) => ensureByName &&
    rules.some((rule) => rule.name === item.name && rule.workoutType === item.workoutType && rule.isActive)
    ? rules : [...rules, item]);
}

function updateRule(userId, id, values) {
  return mutateRules(userId, (rules) => replaceRule(rules, id, (old) => [
    { ...old, ...values, updatedAt: new Date() },
  ]));
}

function removeRule(userId, id) {
  return mutateRules(userId, (rules) => replaceRule(rules, id, () => []));
}

module.exports = { getRulePolicy, listRules, createRule, updateRule, removeRule };
