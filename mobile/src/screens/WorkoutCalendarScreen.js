import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { workoutScheduleApi } from '../api/discipline.mjs';
import { ResourceStatus } from '../components/ResourceStatus';
import { Action, Choices, Heading, Page, ui } from '../components/ui';
import { WorkoutStatus } from '../components/WorkoutStatus';
import { workoutStatuses } from '../constants/discipline';
import { localPlanDate, planDate, planWeekday } from '../constants/plans';
import { useAuth } from '../contexts/AuthContext';
import { useSessionResource } from '../hooks/useSessionResource';
import { colors } from '../theme/colors';
import { calendarPeriod, shiftCalendar } from '../utils/calendarDates.mjs';

const modes = [['week', 'Tuần'], ['month', 'Tháng']];
const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function PeriodNav({ label, onShift }) {
  return (
    <View style={styles.nav}>
      <Pressable accessibilityRole="button" accessibilityLabel="Khoảng lịch trước" onPress={() => onShift(-1)} style={styles.arrow}>
        <Ionicons name="chevron-back-outline" color={colors.primary} size={23} />
      </Pressable>
      <Text style={styles.period}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Khoảng lịch sau" onPress={() => onShift(1)} style={styles.arrow}>
        <Ionicons name="chevron-forward-outline" color={colors.primary} size={23} />
      </Pressable>
    </View>
  );
}

function CalendarGrid({ dates, byDate, anchor, mode, selected, today, onSelect }) {
  const rows = Array.from({ length: dates.length / 7 }, (_, index) => dates.slice(index * 7, index * 7 + 7));

  return (
    <View style={styles.grid}>
      <View style={styles.row}>
        {weekdays.map((day) => <Text style={styles.weekday} key={day}>{day}</Text>)}
      </View>
      {rows.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((date) => {
            const state = workoutStatuses[byDate.get(date)?.status];
            const isSelected = date === selected;
            const dim = mode === 'month' && date.slice(0, 7) !== anchor.slice(0, 7);
            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${planWeekday(date)} ${planDate(date)}${state ? `, ${state.label}` : ''}`}
                onPress={() => onSelect(date)}
                style={[styles.cell, date === today && styles.today, isSelected && styles.selected]}
              >
                <Text style={[styles.date, dim && styles.dim, isSelected && styles.selectedText]}>{Number(date.slice(8))}</Text>
                <View style={[styles.dot, state && { backgroundColor: state.color }]} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function WorkoutCalendarScreen({ navigation }) {
  const { session: { token, profile } } = useAuth();
  const [anchor, setAnchor] = useState(() => localPlanDate(profile.timeZone));
  const [selection, setSelection] = useState(anchor);
  const [mode, setMode] = useState('week');
  const { start, end, days } = useMemo(() => calendarPeriod(anchor, mode), [anchor, mode]);
  const load = useCallback((signal) => workoutScheduleApi.calendar(token, { start, end }, signal), [token, start, end]);
  const resource = useSessionResource(load);
  const data = resource.value;
  const byDate = useMemo(() => new Map((data?.days ?? []).map((day) => [day.date, day])), [data]);
  const selected = days.includes(selection) ? selection : anchor;
  const current = byDate.get(selected);
  const today = data?.today ?? localPlanDate(profile.timeZone);
  const label = mode === 'month'
    ? `Tháng ${Number(anchor.slice(5, 7))} / ${anchor.slice(0, 4)}`
    : `${planDate(start, false)} – ${planDate(end)}`;

  function shift(count) {
    const next = shiftCalendar(anchor, mode, count);
    setAnchor(next);
    setSelection(next);
  }

  function showToday() {
    setAnchor(today);
    setSelection(today);
  }

  return (
    <Page tab>
      <Heading title="Lịch tập" />
      <Choices label="Chế độ xem" items={modes} isSelected={(value) => value === mode} onSelect={setMode} />
      <View style={ui.card}>
        <PeriodNav label={label} onShift={shift} />
        <CalendarGrid dates={days} byDate={byDate} mode={mode} anchor={anchor} selected={selected} today={today} onSelect={setSelection} />
        <Action secondary title="Về hôm nay" onPress={showToday} />
      </View>

      {resource.status !== 'ready' ? <ResourceStatus resource={resource} loadingText="Đang tải lịch tập…" /> : (
        <>
          <View style={ui.card}>
            <Text style={ui.muted}>{planWeekday(selected)} · {planDate(selected)}</Text>
            {current ? (
              <>
                <Text style={ui.subtitle}>{current.name}</Text>
                <WorkoutStatus status={current.status} />
                {current.durationMinutes > 0 ? <Text style={ui.muted}>{current.durationMinutes} phút</Text> : null}
                <Action title="Xem ngày tập" onPress={() => navigation.navigate('DisciplineDay', { workoutId: current.id })} />
              </>
            ) : (
              <>
                <Text style={ui.label}>Ngày này chưa có lịch tập.</Text>
                {!data.planId ? <Action title="Mở giáo án" onPress={() => navigation.navigate('WorkoutPlans')} /> : null}
                {data.planStartDate && data.planStartDate > selected ? (
                  <Action secondary title="Đến ngày bắt đầu giáo án" onPress={() => {
                    setAnchor(data.planStartDate);
                    setSelection(data.planStartDate);
                  }} />
                ) : null}
              </>
            )}
          </View>
          <View style={styles.legend}>
            {['COMPLETED', 'MISSED', 'IN_PROGRESS', 'UPCOMING', 'REST', 'RESCHEDULED'].map((value) => (
              <View key={value} style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: workoutStatuses[value].color }]} />
                <Text style={ui.muted}>{workoutStatuses[value].label}</Text>
              </View>
            ))}
          </View>
        </>
      )}
      <Action secondary title="Lịch sử tập luyện" icon="time-outline" onPress={() => navigation.navigate('WorkoutHistory')} />
      <Action secondary title="Quy tắc kỷ luật" icon="options-outline" onPress={() => navigation.navigate('DisciplineRules')} />
    </Page>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7 },
  period: { flex: 1, textAlign: 'center', color: colors.text, fontSize: 15, fontWeight: '800' },
  arrow: {
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.background, borderRadius: 13,
  },
  grid: { gap: 4 },
  row: { flexDirection: 'row', gap: 3 },
  weekday: { flex: 1, color: colors.muted, fontSize: 12, textAlign: 'center', marginBottom: 5 },
  cell: {
    flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 3,
    borderRadius: 9, borderWidth: 1, borderColor: 'transparent',
  },
  today: { borderColor: colors.primary },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  date: { color: colors.text, fontSize: 14, fontWeight: '700' },
  dim: { color: colors.muted },
  selectedText: { color: colors.onPrimary },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'transparent' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
