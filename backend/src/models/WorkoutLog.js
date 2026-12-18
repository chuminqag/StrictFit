const { Schema, model } = require('mongoose');
const { isTimeZone } = require('../config/profileOptions');
const { maxExercisesPerSession } = require('../config/workoutPlanning');

const date = { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ };
const reference = (ref) => ({ type: Schema.Types.ObjectId, required: true, ref });
const integer = (min, max) => ({ type: Number, min, max, required: true, validate: Number.isInteger });
const optionalInteger = (max) => ({ type: Number, min: 1, max, default: null, validate: (value) => value === null || Number.isInteger(value) });

const setSchema = new Schema({
  slot: integer(0, maxExercisesPerSession - 1),
  setNumber: integer(1, 10),
  exerciseId: reference('Exercise'),
  reps: optionalInteger(100),
  seconds: optionalInteger(3600),
  weightKg: { type: Number, min: 0, max: 500, default: null },
  recordedAt: { type: Date, required: true },
}, { _id: false });

const workoutLogSchema = new Schema({
  userId: reference('User'),
  planId: reference('WorkoutPlan'),
  cycleId: reference('WorkoutPlan'),
  date,
  originDate: date,
  timeZone: { type: String, required: true, validate: isTimeZone },
  name: { type: String, required: true, maxlength: 100 },
  workoutType: { type: String, enum: ['strength', 'cardio'], required: true },
  totalSets: integer(1, maxExercisesPerSession * 10),
  startedAt: { type: Date, required: true },
  pausedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  status: { type: String, enum: ['IN_PROGRESS', 'COMPLETED'], default: 'IN_PROGRESS', required: true },
  sets: {
    type: [setSchema], default: [],
    validate(items) {
      const keys = items.map(({ slot, setNumber }) => `${slot}:${setNumber}`);
      return keys.length === new Set(keys).size && items.length <= this.totalSets;
    },
  },
}, { timestamps: true, optimisticConcurrency: true, collection: 'workoutlogs' });

workoutLogSchema.index({ userId: 1, cycleId: 1, originDate: 1 }, { unique: true });
workoutLogSchema.index({ userId: 1, date: -1 }, { unique: true });

module.exports = model('WorkoutLog', workoutLogSchema);
