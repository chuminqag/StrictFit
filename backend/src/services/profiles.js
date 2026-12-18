const UserProfile = require('../models/UserProfile');
const { profileNumbers, profileChoices } = require('../config/profileOptions');
const { ApiError } = require('../middleware/errors');
const { localDate } = require('../utils/localDates');
const { calculateProfileMetrics } = require('./profileMetrics');

const exposedFields = [
  ...Object.keys(profileNumbers), ...Object.keys(profileChoices),
  'initialWeightKg', 'equipment', 'timeZone', 'updatedAt',
];

function profileData(profile) {
  if (!profile) return null;
  const data = Object.fromEntries(exposedFields.map((field) => [field, profile[field]]));
  return { ...data, metrics: calculateProfileMetrics(data) };
}

async function getProfile(userId) {
  return profileData(await UserProfile.findOne({ userId }).lean());
}

function appendWeight(profile, weightKg, now) {
  const date = localDate(profile.timeZone, now);
  const previous = profile.weightHistory.find((item) => item.date === date);
  if (previous?.recordedAt > now) return;
  const newest = !profile.weightHistory.some((item) => item.recordedAt > now);
  // Giữ số đo mới hơn khi yêu cầu cũ đến muộn, kể cả khi hai yêu cầu nằm qua nửa đêm.
  profile.weightHistory = [
    ...profile.weightHistory.filter((item) => item.date !== date),
    { date, weightKg, recordedAt: now },
  ];
  if (newest) profile.currentWeightKg = weightKg;
}

async function mutateProfile(userId, update) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const existing = await UserProfile.findOne({ userId }).select('+weightHistory');
    const profile = update(existing);
    try {
      return profileData(await profile.save());
    } catch (error) {
      if (error.name !== 'VersionError' && error.code !== 11000) throw error;
    }
  }
  throw new ApiError(409, 'PROFILE_CHANGED', 'Hồ sơ vừa cập nhật. Hãy thử lại.');
}

function upsertProfile(userId, { currentWeightKg, ...details }, now = new Date()) {
  return mutateProfile(userId, (existing) => {
    const profile = existing ?? new UserProfile({ userId, initialWeightKg: currentWeightKg });
    profile.set(details);
    if (profile.currentWeightKg !== currentWeightKg) appendWeight(profile, currentWeightKg, now);
    return profile;
  });
}

function recordWeight(userId, weightKg, now) {
  return mutateProfile(userId, (profile) => {
    if (!profile) throw new ApiError(422, 'PROFILE_REQUIRED', 'Hoàn tất hồ sơ trước khi ghi cân nặng.');
    appendWeight(profile, weightKg, now);
    return profile;
  });
}

async function getWeightHistory(userId, before) {
  const profile = await UserProfile.findOne({ userId }).select('weightHistory').lean();
  const limit = 30;
  const entries = [...(profile?.weightHistory ?? [])].filter((entry) => !before || entry.date < before)
    .sort((first, second) => second.date.localeCompare(first.date));
  const items = entries.slice(0, limit);
  return { items, nextBefore: entries.length > limit ? items.at(-1).date : null };
}

module.exports = { getProfile, upsertProfile, recordWeight, getWeightHistory };
