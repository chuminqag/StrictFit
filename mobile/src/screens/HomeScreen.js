import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { describeApiError, isUnauthorized } from '../api/client.mjs';
import { workoutScheduleApi } from '../api/discipline.mjs';
import { ResourceStatus } from '../components/ResourceStatus';
import { Action, Brand, Heading, InlineError, Page, ui } from '../components/ui';
import { WorkoutStatus } from '../components/WorkoutStatus';
import { dayOptions, workoutStatuses } from '../constants/discipline';
import { planDate, planWeekday, workoutLabels } from '../constants/plans';
import { useAuth } from '../contexts/AuthContext';
import { useSessionResource } from '../hooks/useSessionResource';
import { loadHome } from '../services/home.mjs';
import { colors } from '../theme/colors';

const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function WeekPreview({ week, workouts, today, openWorkout }) {
  const byDate = new Map(workouts.map((workout) => [workout.date, workout]));
  return (
    <View style={ui.card}>
      <View style={styles.row}>
        <Text style={ui.subtitle}>Tuần này</Text>
        <Text style={ui.muted}>{planDate(week.start, false)} – {planDate(week.end, false)}</Text>
      </View>
      <View style={styles.week}>
        {week.days.map((date, index) => {
          const workout = byDate.get(date);
          const status = workoutStatuses[workout?.status];
          return (
            <Pressable key={date} disabled={!workout} accessibilityRole="button"
              accessibilityState={{ selected: date === today, disabled: !workout }}
              accessibilityLabel={[dayOptions[index][1], planDate(date), status?.label ?? 'Chưa có lịch'].join(', ')}
              style={[styles.day, date === today && styles.today]}
              onPress={() => openWorkout(workout.id)}>
              <Text style={styles.shortDay}>{weekdays[index]}</Text>
              <Text style={ui.label}>{Number(date.slice(8))}</Text>
              <View style={[styles.dot, status && { backgroundColor: status.color }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function TodayCard({ workout, hasPlan, navigation, openWorkout, start, busy, error }) {
  const ongoing = workout?.status === 'IN_PROGRESS';
  const complete = workout?.status === 'COMPLETED';
  const icon = workout?.workoutType === 'cardio' ? 'pulse-outline' :
    workout?.workoutType === 'strength' ? 'barbell-outline' : 'calendar-outline';
  return (
    <View style={[ui.card, styles.todayCard]}>
      <View style={styles.row}>
        <Text style={ui.accent}>Buổi tập hôm nay</Text>
        <View style={styles.workoutIcon}>
          <Ionicons name={icon} color={colors.primary} size={28} />
        </View>
      </View>
      {workout ? (
        <>
          <Text style={styles.workoutName}>{workout.name}</Text>
          <View style={[styles.row, styles.workoutDetails]}>
            <WorkoutStatus status={workout.status} />
            {workout.durationMinutes > 0 ? (
              <Text style={ui.muted}>{workoutLabels[workout.workoutType]} · {workout.durationMinutes} phút</Text>
            ) : null}
          </View>
          {ongoing && workout.execution ? (
            <Text style={ui.muted}>{workout.execution.completedSets} / {workout.execution.totalSets} set đã ghi</Text>
          ) : null}
          {workout.canStart ? (
            <Action title="Bắt đầu buổi tập" icon="play-outline" onPress={start} busy={busy} />
          ) : ongoing || complete ? (
            <Action title={ongoing ? 'Mở buổi đang tập' : 'Xem kết quả'} icon="chevron-forward-outline"
              onPress={() => navigation.navigate('WorkoutExecution', { workoutId: workout.id })} />
          ) : (
            <>
              <Text style={ui.muted}>{workout.checkIn.message}</Text>
              <Action secondary title="Xem ngày tập" onPress={() => openWorkout(workout.id)} />
            </>
          )}
        </>
      ) : (
        <>
          <Text style={styles.workoutName}>{hasPlan ? 'Hôm nay chưa có buổi tập' : 'Bạn chưa có giáo án'}</Text>
          <Action title={hasPlan ? 'Mở lịch tập' : 'Tạo giáo án'} icon="chevron-forward-outline"
            onPress={() => navigation.navigate(hasPlan ? 'DisciplineSchedule' : 'PlanGenerator')} />
        </>
      )}
      <InlineError message={error} />
    </View>
  );
}

function ProgressPreview({ data, openProgress }) {
  const planPercent = data.plan?.percent;
  return (
    <View style={ui.card}>
      <View style={styles.row}>
        <Text style={ui.subtitle}>Tiến độ</Text>
        <Pressable accessibilityRole="button" onPress={openProgress} style={styles.link}>
          <Text style={ui.accent}>Xem chi tiết</Text>
          <Ionicons name="chevron-forward-outline" color={colors.primary} size={16} />
        </Pressable>
      </View>
      <View style={styles.metrics}>
        <View style={styles.metric}>
          <Text style={styles.score}>{data.disciplineScore == null ? '—' : data.disciplineScore + '%'}</Text>
          <Text style={ui.muted}>Điểm kỷ luật</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.score}>{planPercent == null ? '—' : planPercent + '%'}</Text>
          <Text style={ui.muted}>Tỷ lệ giáo án</Text>
        </View>
      </View>
      <Text style={ui.label}>{data.completed} buổi hoàn thành · {data.completedSets} set đã ghi</Text>
    </View>
  );
}

export function HomeScreen({ navigation }) {
  const { session: { token, user }, retrySession } = useAuth();
  const load = useCallback((signal) => loadHome(token, signal), [token]);
  const resource = useSessionResource(load);
  const data = resource.value;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const openWorkout = (workoutId) => navigation.navigate('DisciplineDay', { workoutId });

  async function startWorkout() {
    const workout = data?.workout;
    if (!workout?.canStart || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await workoutScheduleApi.start(token, workout.id, workout.planId);
      navigation.navigate('WorkoutExecution', { workoutId: workout.id });
    } catch (fault) {
      if (isUnauthorized(fault)) retrySession();
      else setError(describeApiError(fault).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <Page tab>
      <Brand />
      <Heading title={'Chào, ' + user.fullName}
        detail={data ? planWeekday(data.today) + ' · ' + planDate(data.today) : undefined} />
      {resource.status !== 'ready' ? <ResourceStatus resource={resource} loadingText="Đang tải trang chủ…" /> : (
        <>
          <TodayCard workout={data.workout} hasPlan={Boolean(data.progress.plan)} navigation={navigation}
            openWorkout={openWorkout} start={startWorkout} busy={busy} error={error} />
          <WeekPreview week={data.week} workouts={data.workouts} today={data.today} openWorkout={openWorkout} />
          <ProgressPreview data={data.progress} openProgress={() => navigation.navigate('Progress')} />
        </>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  todayCard: { backgroundColor: colors.surface, borderColor: '#58683E', borderTopColor: colors.primary },
  workoutName: { color: colors.text, fontSize: 30, fontWeight: '900', letterSpacing: -0.7 },
  workoutDetails: { justifyContent: 'flex-start', flexWrap: 'wrap', columnGap: 16 },
  workoutIcon: { backgroundColor: colors.onPrimary, borderRadius: 13, padding: 9 },
  week: { flexDirection: 'row', gap: 3 },
  day: {
    flex: 1, minHeight: 52, borderWidth: 1, borderColor: 'transparent', borderRadius: 9,
    alignItems: 'center', justifyContent: 'center', gap: 3,
  },
  today: { backgroundColor: colors.background, borderColor: colors.primary },
  shortDay: { color: colors.muted, fontSize: 11 },
  dot: { height: 5, width: 5, borderRadius: 3, backgroundColor: colors.border },
  link: { minHeight: 44, flexDirection: 'row', gap: 4, alignItems: 'center' },
  metrics: { flexDirection: 'row', gap: 8 },
  metric: { flex: 1, gap: 5, backgroundColor: colors.background, borderRadius: 14, padding: 12 },
  score: { color: colors.primary, fontSize: 27, fontWeight: '900' },
});
