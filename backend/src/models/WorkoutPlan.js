const { Schema, model } = require('mongoose');
const { equipmentOptions, profileChoices, isTimeZone } = require('../config/profileOptions');
const { muscleGroups } = require('../config/exerciseOptions');
const { cycleWeeks, maxExercisesPerSession } = require('../config/workoutPlanning');
const { splitKeys } = require('../algorithms/workoutSplits');

const date = { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ };
const types = ['strength', 'cardio', 'rest'];
const withoutId = { _id: false };
const exerciseRef = { type: Schema.Types.ObjectId, required: true, ref: 'Exercise' };

function integer(min, max) {
  return { type: Number, min, max, required: true, validate: Number.isInteger };
}

const targetSchema = new Schema({
  min: integer(1, 3600),
  max: integer(1, 3600),
  unit: { type: String, enum: ['reps', 'seconds'], required: true },
}, withoutId);

const assignmentSchema = new Schema({
  exerciseId: exerciseRef,
  sets: integer(1, 10),
  target: { type: targetSchema, required: true },
  perSide: { type: Boolean, required: true },
  restSeconds: integer(0, 300),
  weightKg: { type: Number, min: 0, max: 500, default: null },
}, withoutId);

const dateField = { ...date, required: false };
const scheduleChangeSchema = new Schema({
  kind: { type: String, enum: ['recovery', 'rescheduled_from', 'rescheduled_to'], required: true },
  reason: { type: String, default: '', maxlength: 240 },
  relatedDate: dateField,
  originDate: dateField,
  previousWorkoutType: { type: String, enum: ['strength', 'cardio'], required: true },
}, withoutId);

const sessionSchema = new Schema({
  date,
  week: integer(1, cycleWeeks),
  workoutType: { type: String, enum: types, required: true },
  name: { type: String, required: true, maxlength: 100 },
  primaryMuscleGroups: [{ type: String, enum: muscleGroups }],
  durationMinutes: integer(0, 120),
  scheduleChange: { type: scheduleChangeSchema, default: undefined },
  exercises: { type: [assignmentSchema], validate: (items) => items.length <= maxExercisesPerSession },
}, withoutId);

const stepSchema = new Schema({
  vi: { type: String, required: true, maxlength: 280 },
  en: { type: String, required: true, maxlength: 280 },
}, withoutId);

const exerciseSnapshot = new Schema({
  exerciseId: exerciseRef,
  nameVi: { type: String, required: true, maxlength: 100 },
  nameEn: { type: String, required: true, maxlength: 100 },
  muscleGroup: { type: String, enum: muscleGroups, required: true },
  workoutType: { type: String, enum: ['strength', 'cardio'], required: true },
  difficulty: { type: String, enum: profileChoices.level, required: true },
  equipment: [{ type: String, enum: equipmentOptions }],
  instructions: { type: [stepSchema], validate: (items) => items.length >= 3 && items.length <= 6 },
}, withoutId);

const preferencesSchema = new Schema({
  goal: { type: String, enum: profileChoices.goal, required: true },
  level: { type: String, enum: profileChoices.level, required: true },
  location: { type: String, enum: profileChoices.location, required: true },
  equipment: [{ type: String, enum: equipmentOptions }],
  timeZone: { type: String, required: true, validate: isTimeZone },
  sessionsPerWeek: integer(1, 7),
  minutesPerSession: integer(15, 120),
}, withoutId);

const workoutPlanSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  revision: { type: Number, min: 1, required: true, validate: Number.isSafeInteger },
  cycleId: { type: Schema.Types.ObjectId, ref: 'WorkoutPlan', required: true },
  previousPlanId: { type: Schema.Types.ObjectId, ref: 'WorkoutPlan', default: null },
  source: { type: String, enum: ['generated', 'edited', 'recovery', 'rescheduled'], required: true },
  changeHash: { type: String, required: true, match: /^[a-f\d]{64}$/ },
  split: { type: String, enum: splitKeys, required: true },
  startDate: date,
  endDate: date,
  preferences: { type: preferencesSchema, required: true },
  sessions: { type: [sessionSchema], validate: (items) => items.length === cycleWeeks * 7 },
  exerciseSnapshots: { type: [exerciseSnapshot], required: true },
}, { timestamps: true, collection: 'workoutplans' });

// Chỉ chấp nhận một lần công bố cho mỗi số phiên bản của người dùng.
workoutPlanSchema.index({ userId: 1, revision: -1 }, { unique: true });

module.exports = model('WorkoutPlan', workoutPlanSchema);
