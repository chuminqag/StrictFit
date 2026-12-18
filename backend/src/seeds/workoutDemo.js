const path = require('node:path');
const { createHash } = require('node:crypto');
const { Types } = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const WorkoutPlan = require('../models/WorkoutPlan');
const WorkoutLog = require('../models/WorkoutLog');
const DisciplineRules = require('../models/DisciplineRules');
const { readConfig } = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { addDays, localDate, weekday } = require('../utils/localDates');
const { generateWorkoutPlan } = require('../algorithms/workoutGenerator');
const { resolvePlanningPolicy, weekdays } = require('../services/disciplinePolicy');
const { createRule, listRules } = require('../services/disciplineRules');
const { canCheckIn } = require('../services/workoutSchedule');
const { loginAccount, registerAccount } = require('../services/accounts');
const { getProfile, upsertProfile } = require('../services/profiles');
const { readTrainingCatalog } = require('../services/exercises');
const { validateRegistration } = require('../validators/auth');

const demoPreferences = {
  goal: 'maintenance', level: 'beginner', location: 'home', equipment: [],
  sessionsPerWeek: 1, minutesPerSession: 20, timeZone: 'Asia/Ho_Chi_Minh',
};

async function findOrRegisterDemo(credentials) {
  if (!(await User.exists({ email: credentials.email }))) {
    try {
      return await registerAccount(credentials);
    } catch (error) {
      if (error.code !== 'EMAIL_EXISTS') throw error;
    }
  }
  return loginAccount(credentials);
}

async function createWorkoutDemo({ email, password }, now = new Date()) {
  const credentials = validateRegistration({ fullName: 'Người dùng Demo', email, password });
  const user = await findOrRegisterDemo(credentials);
  const userId = user._id;
  const profile = await getProfile(userId);
  const timeZone = profile?.timeZone ?? demoPreferences.timeZone;
  const today = localDate(timeZone, now);
  const [active, existingLog, rules] = await Promise.all([
    WorkoutPlan.findOne({ userId }).sort({ revision: -1 }).lean(),
    WorkoutLog.exists({ userId, date: today }),
    listRules(userId),
  ]);
  const policy = resolvePlanningPolicy(rules.items);
  const day = active?.sessions.find((session) => session.date === today);
  const result = { email: credentials.email, today, createdPlan: false };
  if (existingLog || day?.scheduleChange || (day && canCheckIn(day, active, today, policy).allowed)) return result;

  const todayWeekday = weekday(today);
  const customRules = rules.items.some((rule) => rule.isActive);
  const preferences = customRules && profile
    ? Object.fromEntries(Object.keys(demoPreferences).map((key) => [key, profile[key]]))
    : { ...demoPreferences, timeZone };
  let demoRule;
  if (!customRules && !policy.strengthDays.includes(todayWeekday)) {
    demoRule = {
      name: 'Ngày tập cho tài khoản demo', workoutType: 'strength', allowedDays: weekdays,
      minSessionsPerWeek: policy.strengthMin, maxSessionsPerWeek: policy.strengthMax, isActive: true,
    };
  }

  // Tài khoản đã tự đặt quy tắc giữ nguyên ngày tập và hạn mức từng loại.
  const effectivePolicy = demoRule ? resolvePlanningPolicy([...rules.items, demoRule]) : policy;
  const id = new Types.ObjectId();
  const plan = generateWorkoutPlan(preferences, await readTrainingCatalog(), {
    seed: String(id),
    startDate: addDays(today, 1 - todayWeekday),
    policy: effectivePolicy, requiredWeekday: todayWeekday,
  });

  if (!profile) {
    await upsertProfile(userId, {
      ...preferences, age: 25, sex: 'unspecified', heightCm: 170, currentWeightKg: 65, targetWeightKg: 65,
    });
  }
  if (demoRule) await createRule(userId, demoRule, { ensureByName: true });
  try {
    await WorkoutPlan.create({
      ...plan, _id: id, cycleId: id, userId, source: 'generated',
      revision: (active?.revision ?? 0) + 1, previousPlanId: active?._id ?? null,
      changeHash: createHash('sha256').update('demo.' + id).digest('hex'),
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const saved = await WorkoutPlan.findOne({ userId }).sort({ revision: -1 }).lean();
    const savedDay = saved?.sessions.find((session) => session.date === today);
    if (savedDay && canCheckIn(savedDay, saved, today, effectivePolicy).allowed) return result;
    throw new Error('Giáo án vừa được cập nhật. Hãy chạy lại lệnh demo.');
  }
  return { ...result, createdPlan: true };
}

async function main() {
  dotenv.config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });
  try {
    const { mongoUri } = readConfig(process.env);
    if (!/^mongodb:\/\/(?:127\.0\.0\.1|localhost):27018\/[^/?]+(?:\?.*)?$/.test(mongoUri)) {
      throw new Error('Lệnh demo dùng MongoDB StrictFit cục bộ tại 127.0.0.1:27018.');
    }
    const email = process.env.STRICTFIT_DEMO_EMAIL;
    const password = process.env.STRICTFIT_DEMO_PASSWORD;
    if (!email || !password) {
      throw new Error('Đặt STRICTFIT_DEMO_EMAIL và STRICTFIT_DEMO_PASSWORD trong backend/.env.');
    }
    await connectDatabase(mongoUri);
    await Promise.all([User.init(), UserProfile.init(), WorkoutPlan.init(), WorkoutLog.init(), DisciplineRules.init()]);
    const account = await createWorkoutDemo({ email, password });
    console.log(account.createdPlan ? 'Đã chuẩn bị lịch demo ngày ' + account.today + '.' : 'Đã giữ lịch demo ngày ' + account.today + '.');
    console.log('Email demo: ' + account.email);
  } finally {
    await disconnectDatabase();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Chưa tạo được tài khoản demo. ' + Object.values(error.details ?? {}).concat(error.message).join(' '));
    process.exitCode = 1;
  });
}

module.exports = { createWorkoutDemo };
