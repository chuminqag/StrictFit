const { Schema, model } = require('mongoose');
const { equipmentOptions } = require('../config/profileOptions');
const { muscleGroups, workoutTypes, difficulties } = require('../config/exerciseOptions');
const { normalizeExerciseSearch } = require('../utils/exerciseSearch');

function integer(min, max) {
  return { type: Number, min, max, required: true, validate: Number.isInteger };
}

function rangeFields(maximum) {
  return {
    min: integer(1, maximum),
    max: {
      ...integer(1, maximum),
      validate: function validMax(value) {
        return Number.isInteger(value) && value >= this.min;
      },
    },
  };
}

const setRange = new Schema(rangeFields(10), { _id: false });
const targetRange = new Schema({
  ...rangeFields(3600),
  unit: { type: String, enum: ['reps', 'seconds'], required: true },
}, { _id: false });
const prescriptionSchema = new Schema({
  sets: { type: setRange, required: true },
  target: { type: targetRange, required: true },
  restSeconds: integer(0, 300),
  perSide: { type: Boolean, default: false },
}, { _id: false });
const stepSchema = new Schema({
  vi: { type: String, trim: true, required: true, maxlength: 280 },
  en: { type: String, trim: true, required: true, maxlength: 280 },
}, { _id: false });

const exerciseSchema = new Schema({
  slug: {
    type: String, required: true, unique: true, immutable: true,
    match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  },
  nameVi: { type: String, required: true, trim: true, maxlength: 100 },
  nameEn: { type: String, required: true, trim: true, maxlength: 100 },
  searchText: { type: String, required: true },
  muscleGroup: { type: String, enum: muscleGroups, required: true },
  workoutType: { type: String, enum: workoutTypes, required: true },
  difficulty: { type: String, enum: difficulties, required: true },
  equipment: {
    type: [{ type: String, enum: equipmentOptions }],
    default: [],
    validate: (items) => items.length === new Set(items).size,
  },
  prescription: { type: prescriptionSchema, required: true },
  estimatedDurationMinutes: integer(1, 120),
  instructions: {
    type: [stepSchema],
    validate: (steps) => steps.length >= 3 && steps.length <= 6,
  },
}, { timestamps: true, collection: 'exercises' });

exerciseSchema.index({ muscleGroup: 1, nameEn: 1, _id: 1 });
exerciseSchema.index({ workoutType: 1, difficulty: 1, nameEn: 1 });
exerciseSchema.index({ equipment: 1 });

exerciseSchema.pre('validate', function validateTypeAndSearch() {
  this.searchText = normalizeExerciseSearch([this.nameVi, this.nameEn, this.slug].filter(Boolean).join(' '));
  if ((this.muscleGroup === 'cardio') !== (this.workoutType === 'cardio')) {
    this.invalidate('workoutType', 'Nhóm Cardio và loại Cardio phải đi cùng nhau.');
  }

  const target = this.prescription?.target;
  if (this.workoutType === 'cardio' && target?.unit !== 'seconds') {
    this.invalidate('prescription.target.unit', 'Cardio dùng mục tiêu theo thời gian.');
  }
  if (target?.unit === 'reps' && target.max > 100) {
    this.invalidate('prescription.target.max', 'Số lần lặp tham khảo tối đa là 100.');
  }
});

module.exports = model('Exercise', exerciseSchema);
