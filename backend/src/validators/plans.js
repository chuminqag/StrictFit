const { ApiError } = require('../middleware/errors');
const { cycleWeeks, maxExercisesPerSession } = require('../config/workoutPlanning');

const objectId = /^[a-f\d]{24}$/i;
const editFields = ['exerciseId', 'sets', 'targetMin', 'targetMax', 'weightKg'];

function invalid(message) {
  throw new ApiError(400, 'VALIDATION_ERROR', message);
}

function requireShape(value, keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some((key) => !keys.includes(key))) {
    invalid('Dữ liệu giáo án có trường không hợp lệ.');
  }
}

function validatePlanId(id) {
  if (typeof id !== 'string' || !objectId.test(id)) invalid('Mã giáo án chưa hợp lệ.');
  return id.toLowerCase();
}

function validateChanges(value = []) {
  if (!Array.isArray(value) || value.length > cycleWeeks * 7 * maxExercisesPerSession) {
    invalid('Danh sách chỉnh sửa giáo án chưa hợp lệ.');
  }

  const seen = new Set();
  const changes = value.map((item) => {
    requireShape(item, ['date', 'slot', ...editFields]);
    if (typeof item.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.date) ||
        !Number.isInteger(item.slot) || item.slot < 0 || item.slot >= maxExercisesPerSession) {
      invalid('Ngày hoặc vị trí bài tập cần sửa chưa hợp lệ.');
    }
    const key = `${item.date}:${item.slot}`;
    if (seen.has(key)) invalid('Mỗi bài chỉ nhận một chỉnh sửa trong cùng yêu cầu.');
    seen.add(key);

    const change = { date: item.date, slot: item.slot };
    for (const field of editFields) {
      if (Object.hasOwn(item, field)) change[field] = item[field];
    }
    if (!editFields.some((field) => Object.hasOwn(change, field))) invalid('Chỉnh sửa chưa có giá trị mới.');

    if (Object.hasOwn(change, 'exerciseId')) {
      if (typeof change.exerciseId !== 'string' || !objectId.test(change.exerciseId)) invalid('Mã bài thay thế chưa hợp lệ.');
      change.exerciseId = change.exerciseId.toLowerCase();
    }
    for (const field of ['sets', 'targetMin', 'targetMax']) {
      const max = field === 'sets' ? 10 : 3600;
      if (Object.hasOwn(change, field) && (!Number.isInteger(change[field]) || change[field] < 1 || change[field] > max)) {
        invalid('Số hiệp và mục tiêu phải là số nguyên trong giới hạn.');
      }
    }
    if (Object.hasOwn(change, 'weightKg') && change.weightKg !== null &&
        (!Number.isFinite(change.weightKg) || change.weightKg < 0 || change.weightKg > 500)) {
      invalid('Mức tạ phải nằm trong khoảng 0–500 kg.');
    }
    return change;
  });

  return changes.sort((first, second) => first.date.localeCompare(second.date) || first.slot - second.slot);
}

function validatePreviewBody(body, allowSavedPlan = false) {
  requireShape(body, allowSavedPlan ? ['previewToken', 'planId', 'changes'] : ['previewToken', 'changes']);
  const changes = validateChanges(body.changes);
  if (allowSavedPlan && Object.hasOwn(body, 'planId') && !Object.hasOwn(body, 'previewToken')) {
    return { planId: validatePlanId(body.planId), changes };
  }
  if (typeof body.previewToken !== 'string' || !body.previewToken || body.previewToken.length > 2000 ||
      Object.hasOwn(body, 'planId')) {
    invalid('Cần mã xem trước hợp lệ để tiếp tục.');
  }
  return { previewToken: body.previewToken, changes };
}

function validateEditBody(body) {
  requireShape(body, ['changes']);
  const changes = validateChanges(body.changes);
  if (!changes.length) invalid('Giáo án chưa có thay đổi cần lưu.');
  return changes;
}

function validateHistoryQuery(query) {
  requireShape(query, ['beforeRevision']);
  const { beforeRevision } = query;
  if (beforeRevision === undefined) return null;
  if (typeof beforeRevision !== 'string' || !/^\d+$/.test(beforeRevision) ||
      !Number.isSafeInteger(Number(beforeRevision)) || Number(beforeRevision) < 1) {
    invalid('Phiên bản dùng để tải lịch sử chưa hợp lệ.');
  }
  return Number(beforeRevision);
}

module.exports = { validatePlanId, validatePreviewBody, validateEditBody, validateHistoryQuery };
