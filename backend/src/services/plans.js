const { createHash } = require('node:crypto');
const { Types } = require('mongoose');
const WorkoutPlan = require('../models/WorkoutPlan');
const { ApiError } = require('../middleware/errors');
const { generateWorkoutPlan } = require('../algorithms/workoutGenerator');
const { applyPlanChanges } = require('../algorithms/planEdits');
const { isExerciseEligible } = require('../algorithms/exercisePrescription');
const { localDate, nextMonday } = require('../utils/localDates');
const { getProfile } = require('./profiles');
const { getRulePolicy } = require('./disciplineRules');
const { ensureUnstartedAssignments, recentWorkoutWeights } = require('./workoutExecution');
const { readTrainingCatalog } = require('./exercises');
const { issuePreviewToken, verifyPreviewToken } = require('./planPreviewTokens');

const historyLimit = 20;

function digest(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function readPlanContent(plan) {
  return {
    split: plan.split,
    startDate: plan.startDate,
    endDate: plan.endDate,
    preferences: plan.preferences,
    sessions: plan.sessions.map((session) => ({
      ...session,
      exercises: session.exercises.map((item) => ({ ...item, exerciseId: String(item.exerciseId) })),
    })),
    exerciseSnapshots: plan.exerciseSnapshots.map((item) => ({ ...item, exerciseId: String(item.exerciseId) })),
  };
}

function summary(plan, activeRevision) {
  return {
    id: String(plan._id), revision: plan.revision, cycleId: String(plan.cycleId),
    previousPlanId: plan.previousPlanId ? String(plan.previousPlanId) : null,
    source: plan.source, isActive: plan.revision === activeRevision, createdAt: plan.createdAt,
    split: plan.split, startDate: plan.startDate, endDate: plan.endDate, preferences: plan.preferences,
  };
}

function fullPlan(plan, activeRevision) {
  return { ...summary(plan, activeRevision), ...readPlanContent(plan) };
}

function latest(userId) {
  return WorkoutPlan.findOne({ userId }).sort({ revision: -1 });
}

function versionConflict() {
  return new ApiError(409, 'ACTIVE_PLAN_CHANGED', 'Giáo án đang áp dụng đã thay đổi. Mở lại giáo án mới nhất rồi thử lại.');
}

function stalePreview() {
  return new ApiError(409, 'PLAN_PREVIEW_STALE', 'Hồ sơ, quy tắc, thư viện, kết quả tập hoặc ngày bắt đầu đã thay đổi. Hãy tạo bản xem trước mới.');
}

async function ownedPlan(userId, planId) {
  const plan = await WorkoutPlan.findOne({ _id: planId, userId }).lean();
  if (!plan) throw new ApiError(404, 'PLAN_NOT_FOUND', 'Không tìm thấy giáo án.');
  return plan;
}

function savedWeights(active) {
  const entries = new Map();
  for (const session of active?.sessions ?? []) {
    for (const item of session.exercises) {
      if (item.weightKg !== null) entries.set(String(item.exerciseId), item.weightKg);
    }
  }
  return entries;
}

function preferencesFor(profile) {
  const { goal, level, location, equipment, timeZone, sessionsPerWeek, minutesPerSession } = profile;
  return { goal, level, location, equipment, timeZone, sessionsPerWeek, minutesPerSession };
}

async function generationInputs(userId) {
  const [profile, active, catalog, rules, workoutWeights] = await Promise.all([
    getProfile(userId), latest(userId).lean(), readTrainingCatalog(), getRulePolicy(userId), recentWorkoutWeights(userId),
  ]);
  if (!profile) throw new ApiError(422, 'PROFILE_REQUIRED', 'Hãy hoàn tất hồ sơ tập luyện trước khi tạo giáo án.');
  return { profile, active, catalog, rules, workoutWeights };
}

function draftFor({ profile, active, catalog, rules, workoutWeights }, draftId, startDate) {
  return generateWorkoutPlan(preferencesFor(profile), catalog, {
    seed: draftId, startDate, savedWeights: new Map([...savedWeights(active), ...workoutWeights]), policy: rules.policy,
  });
}

async function prepareDraft(userId, claim, changes) {
  const input = await generationInputs(userId);
  if ((input.active?.revision ?? 0) !== claim.baseRevision) throw versionConflict();

  const today = localDate(input.profile.timeZone);
  if (claim.startDate < today || claim.ruleRevision !== input.rules.revision ||
      new Date(input.profile.updatedAt).toISOString() !== claim.profileUpdatedAt) {
    throw stalePreview();
  }

  const draft = draftFor(input, claim.draftId, claim.startDate);
  if (digest(draft) !== claim.digest) throw stalePreview();
  return { active: input.active, content: applyPlanChanges(draft, changes, input.catalog, today, input.rules.policy) };
}

async function appendRevision(userId, active, content, { id, cycleId, source, changeHash }) {
  const plan = await WorkoutPlan.create({
    ...content, _id: id, userId, cycleId, source, changeHash,
    revision: (active?.revision ?? 0) + 1,
    previousPlanId: active?._id ?? null,
  });
  return fullPlan(plan.toObject(), plan.revision);
}

async function confirmedRetry(userId, id, changeHash) {
  const saved = await WorkoutPlan.findOne({ _id: id, userId }).lean();
  if (!saved) return null;
  if (saved.changeHash !== changeHash) {
    throw new ApiError(409, 'PREVIEW_ALREADY_SAVED', 'Bản xem trước này đã được xác nhận. Hãy mở giáo án đã lưu để chỉnh sửa.');
  }
  const head = await latest(userId).select('revision').lean();
  return fullPlan(saved, head?.revision);
}

function createPlanService(secret) {
  return {
    async generate(userId) {
      const input = await generationInputs(userId);
      const draftId = new Types.ObjectId().toString();
      const startDate = nextMonday(localDate(input.profile.timeZone));
      const plan = draftFor(input, draftId, startDate);
      const previewToken = issuePreviewToken(userId, {
        draftId, startDate, baseRevision: input.active?.revision ?? 0, ruleRevision: input.rules.revision,
        profileUpdatedAt: new Date(input.profile.updatedAt).toISOString(), digest: digest(plan),
      }, secret);
      return { plan, previewToken, activePlanId: input.active ? String(input.active._id) : null };
    },

    async preview(userId, { previewToken, planId, changes }) {
      if (previewToken) {
        const claim = verifyPreviewToken(previewToken, userId, secret);
        return (await prepareDraft(userId, claim, changes)).content;
      }
      const [source, head, catalog, rules] = await Promise.all([
        ownedPlan(userId, planId), latest(userId).select('revision').lean(), readTrainingCatalog(), getRulePolicy(userId),
      ]);
      if (source.revision !== head?.revision) throw versionConflict();
      await ensureUnstartedAssignments(userId, source, changes);
      return applyPlanChanges(readPlanContent(source), changes, catalog, localDate(source.preferences.timeZone), rules.policy);
    },

    async replacements(userId, exerciseId, planId) {
      const [catalog, source] = await Promise.all([
        readTrainingCatalog(),
        planId ? ownedPlan(userId, planId) : getProfile(userId),
      ]);
      if (!source) throw new ApiError(422, 'PROFILE_REQUIRED', 'Hãy hoàn tất hồ sơ tập luyện trước khi chọn bài.');
      const original = source.exerciseSnapshots?.find((entry) => String(entry.exerciseId) === exerciseId)
        ?? catalog.find((entry) => entry.id === exerciseId);
      if (!original) throw new ApiError(404, 'EXERCISE_NOT_FOUND', 'Không tìm thấy bài tập.');
      const preferences = planId ? source.preferences : preferencesFor(source);
      return catalog.filter((entry) => entry.id !== exerciseId &&
        entry.muscleGroup === original.muscleGroup &&
        entry.workoutType === original.workoutType &&
        isExerciseEligible(entry, preferences))
        .map(({ id, nameVi, nameEn }) => ({ id, nameVi, nameEn }))
        .sort((first, second) => first.nameVi.localeCompare(second.nameVi, 'vi'));
    },

    async confirm(userId, { previewToken, changes }) {
      const claim = verifyPreviewToken(previewToken, userId, secret);
      const changeHash = digest(changes);
      const alreadySaved = await confirmedRetry(userId, claim.draftId, changeHash);
      if (alreadySaved) return alreadySaved;

      try {
        const { content, active } = await prepareDraft(userId, claim, changes);
        return await appendRevision(userId, active, content, {
          id: claim.draftId, cycleId: claim.draftId, source: 'generated', changeHash,
        });
      } catch (error) {
        if (error.code !== 11000 && error.code !== 'ACTIVE_PLAN_CHANGED') throw error;
        const retry = await confirmedRetry(userId, claim.draftId, changeHash);
        if (retry) return retry;
        throw versionConflict();
      }
    },

    async active(userId) {
      const plan = await latest(userId).lean();
      return plan ? fullPlan(plan, plan.revision) : null;
    },

    async list(userId, beforeRevision) {
      const filter = { userId };
      if (beforeRevision) filter.revision = { $lt: beforeRevision };
      const [head, plans] = await Promise.all([
        latest(userId).select('revision').lean(),
        WorkoutPlan.find(filter).sort({ revision: -1 }).limit(historyLimit + 1)
          .select('revision cycleId previousPlanId source createdAt split startDate endDate preferences').lean(),
      ]);
      const page = plans.slice(0, historyLimit);
      return {
        items: page.map((plan) => summary(plan, head?.revision)),
        nextBeforeRevision: plans.length > historyLimit ? page.at(-1).revision : null,
      };
    },

    async get(userId, planId) {
      const [plan, head] = await Promise.all([ownedPlan(userId, planId), latest(userId).select('revision').lean()]);
      return fullPlan(plan, head?.revision);
    },

    async changeSchedule(userId, planId, event, transform) {
      const changeHash = digest(event);
      const [source, head, rules] = await Promise.all([
        ownedPlan(userId, planId), latest(userId).select('revision').lean(), getRulePolicy(userId),
      ]);
      const findRetry = () => WorkoutPlan.findOne({
        userId, source: event.source, previousPlanId: planId, changeHash,
      }).lean();

      if (source.revision !== head?.revision) {
        const retry = await findRetry();
        if (retry) return fullPlan(retry, head?.revision);
        throw versionConflict();
      }

      const content = await transform(readPlanContent(source), String(source.cycleId), rules.policy);
      try {
        return await appendRevision(userId, source, content, {
          id: new Types.ObjectId(), cycleId: source.cycleId, source: event.source, changeHash,
        });
      } catch (error) {
        if (error.code !== 11000) throw error;
        const retry = await findRetry();
        if (retry) {
          const current = await latest(userId).select('revision').lean();
          return fullPlan(retry, current?.revision);
        }
        throw versionConflict();
      }
    },

    async update(userId, planId, changes) {
      const changeHash = digest(changes);
      const findRetry = () => WorkoutPlan.findOne({
        userId, source: 'edited', previousPlanId: planId, changeHash,
      }).lean();
      const [source, head] = await Promise.all([ownedPlan(userId, planId), latest(userId).select('revision').lean()]);

      if (source.revision !== head?.revision) {
        const retry = await findRetry();
        if (retry) return fullPlan(retry, head?.revision);
        throw versionConflict();
      }

      await ensureUnstartedAssignments(userId, source, changes);
      const before = readPlanContent(source);
      const [catalog, rules] = await Promise.all([readTrainingCatalog(), getRulePolicy(userId)]);
      const content = applyPlanChanges(before, changes, catalog, localDate(source.preferences.timeZone), rules.policy);
      if (digest(before) === digest(content)) return fullPlan(source, head.revision);
      try {
        return await appendRevision(userId, source, content, {
          id: new Types.ObjectId(), cycleId: source.cycleId, source: 'edited', changeHash,
        });
      } catch (error) {
        if (error.code !== 11000) throw error;
        const retry = await findRetry();
        if (retry) {
          const current = await latest(userId).select('revision').lean();
          return fullPlan(retry, current?.revision);
        }
        throw versionConflict();
      }
    },
  };
}

module.exports = { createPlanService };
