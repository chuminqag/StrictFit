const { Schema, model } = require('mongoose');
const { profileNumbers, profileChoices, equipmentOptions, defaultTimeZone, isTimeZone } = require('../config/profileOptions');

const numbers = {};
for (const [field, { min, max, integer }] of Object.entries(profileNumbers)) {
  numbers[field] = { type: Number, required: true, min, max };
  if (integer) numbers[field].validate = Number.isInteger;
}

const choices = {};
for (const [field, values] of Object.entries(profileChoices)) {
  choices[field] = { type: String, required: true, enum: values };
}

const weightEntry = new Schema({
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  weightKg: { ...numbers.currentWeightKg },
  recordedAt: { type: Date, required: true },
}, { _id: false });

const profileSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  ...numbers,
  ...choices,
  initialWeightKg: { ...numbers.currentWeightKg, immutable: true },
  weightHistory: {
    type: [weightEntry],
    default: [],
    select: false,
    validate: (entries) => new Set(entries.map((entry) => entry.date)).size === entries.length,
  },
  equipment: {
    type: [{ type: String, enum: equipmentOptions }],
    default: [],
    validate: (items) => items.length === new Set(items).size,
  },
  timeZone: { type: String, default: defaultTimeZone, validate: isTimeZone },
}, { timestamps: true, optimisticConcurrency: true, collection: 'userprofiles' });

module.exports = model('UserProfile', profileSchema);
