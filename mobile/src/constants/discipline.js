import { colors } from '../theme/colors';

export const dayOptions = [
  [1, 'Thứ Hai'], [2, 'Thứ Ba'], [3, 'Thứ Tư'], [4, 'Thứ Năm'],
  [5, 'Thứ Sáu'], [6, 'Thứ Bảy'], [7, 'Chủ nhật'],
];
export const weekOptions = [1, 2, 3, 4].map((week) => [week, `Tuần ${week}`]);

const blue = '#93C5FD';
export const workoutStatuses = {
  COMPLETED: { label: 'Hoàn thành', color: colors.success },
  IN_PROGRESS: { label: 'Đang tập', color: '#FDBA74' },
  UPCOMING: { label: 'Sắp tới', color: blue },
  PENDING: { label: 'Chờ tập', color: blue },
  MISSED: { label: 'Bỏ tập', color: colors.error },
  REST: { label: 'Nghỉ', color: colors.muted },
  RESCHEDULED: { label: 'Đã dời', color: '#C4B5FD' },
};

export function allowedDaysText(days) {
  return dayOptions.filter(([value]) => days.includes(value)).map(([, label]) => label).join(', ') || 'Không có ngày cho phép';
}
