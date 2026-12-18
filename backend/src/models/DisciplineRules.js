const { Schema, model } = require('mongoose');
const { trainingTypes, weekdays } = require('../services/disciplinePolicy');

function quota() {
  return { type: Number, min: 0, max: 7, required: true, validate: Number.isInteger };
}

const ruleSchema = new Schema({
  name: { type: String, trim: true, minlength: 2, maxlength: 80, required: true },
  workoutType: { type: String, enum: trainingTypes, required: true },
  allowedDays: {
    type: [{ type: Number, enum: weekdays }],
    validate: (days) => days.length === new Set(days).size,
  },
  minSessionsPerWeek: quota(),
  maxSessionsPerWeek: quota(),
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, required: true },
  updatedAt: { type: Date, required: true },
});

const disciplineRulesSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  revision: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  rules: { type: [ruleSchema], default: [] },
}, { timestamps: true, collection: 'disciplinerules' });

module.exports = model('DisciplineRules', disciplineRulesSchema);
