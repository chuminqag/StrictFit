import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { describeApiError, isUnauthorized } from '../api/client.mjs';
import { workoutScheduleApi } from '../api/discipline.mjs';
import { ResourceStatus } from '../components/ResourceStatus';
import { Action, Field, Heading, InlineError, Page, ui } from '../components/ui';
import { WorkoutRestTimer } from '../components/WorkoutRestTimer';
import { WorkoutStatus } from '../components/WorkoutStatus';
import { targetText } from '../constants/exercises';
import { planDate, supportsPlanWeight } from '../constants/plans';
import { useAuth } from '../contexts/AuthContext';
import { useSessionResource } from '../hooks/useSessionResource';
import { colors } from '../theme/colors';

function checkedText(record, perSide) {
  const output = record.reps === null ? `${record.seconds} giây` : `${record.reps} lần`;
  return `${output}${perSide ? ' mỗi bên' : ''}${record.weightKg === null ? '' : ` · ${record.weightKg} kg`}`;
}

function SetEditor({ assignment, number, recorded, editable, pending, saving, onCheck }) {
  const [actual, setActual] = useState(String(recorded?.reps ?? recorded?.seconds ?? ''));
  const [weight, setWeight] = useState(String(recorded?.weightKg ?? ''));
  const [message, setMessage] = useState('');
  const timed = assignment.target.unit === 'seconds';
  const usesWeight = supportsPlanWeight(assignment.exercise);

  async function submit(checked) {
    setMessage('');
    let values = { checked };
    if (checked) {
      const raw = actual.trim();
      const value = /^\d+$/.test(raw) ? Number(raw) : NaN;
      const normalized = weight.trim().replace(',', '.');
      const weightKg = usesWeight && normalized
        ? (/^\d+(?:\.\d+)?$/.test(normalized) ? Number(normalized) : NaN) : null;

      if (!Number.isInteger(value) || value < 1 || value > (timed ? 3600 : 100) ||
          (weightKg !== null && (!Number.isFinite(weightKg) || weightKg > 500))) {
        setMessage('Nhập số lần hoặc thời gian thực tế và mức tạ hợp lệ.');
        return;
      }
      values = { checked, ...(timed ? { seconds: value } : { reps: value }), weightKg };
    }

    try {
      await onCheck(values);
    } catch (error) {
      setMessage(describeApiError(error).message);
    }
  }

  return (
    <View style={styles.set}>
      <Text style={ui.label}>Set {number}</Text>
      {recorded ? (
        <>
          <Text style={ui.accent}>Đã ghi · {checkedText(recorded, assignment.perSide)}</Text>
          {editable ? <Action secondary title="Bỏ check-in" onPress={() => submit(false)} busy={saving} disabled={pending} /> : null}
        </>
      ) : editable ? (
        <>
          <Field
            label={`${timed ? 'Thời gian thực tế (giây)' : 'Số lần thực tế'}${assignment.perSide ? ' mỗi bên' : ''}`}
            value={actual} onChangeText={setActual} keyboardType="number-pad" editable={!pending}
          />
          {usesWeight ? (
            <Field label="Mức tạ thực tế (kg)" placeholder="Có thể để trống" value={weight}
              onChangeText={setWeight} keyboardType="decimal-pad" editable={!pending} />
          ) : null}
          <Action secondary title="Check-in set" onPress={() => submit(true)} busy={saving} disabled={pending} />
        </>
      ) : <Text style={ui.muted}>Chưa ghi nhận</Text>}
      <InlineError message={message} />
    </View>
  );
}

export function WorkoutExecutionScreen({ navigation, route }) {
  const { workoutId } = route.params;
  const { session: { token }, retrySession } = useAuth();
  const load = useCallback((signal) => workoutScheduleApi.get(token, workoutId, signal), [token, workoutId]);
  const resource = useSessionResource(load);
  const [updated, setUpdated] = useState(null);
  const [pending, setPending] = useState('');
  const [message, setMessage] = useState('');
  const lock = useRef(false);

  useEffect(() => { setUpdated(null); }, [resource.value]);
  const day = updated ?? resource.value;
  const execution = day?.execution;

  async function mutate(key, operation) {
    if (lock.current) return;
    lock.current = true;
    setPending(key);
    try {
      setUpdated(await operation());
    } catch (error) {
      if (isUnauthorized(error)) retrySession();
      else throw error;
    } finally {
      lock.current = false;
      setPending('');
    }
  }

  async function control(action) {
    setMessage('');
    try {
      await mutate(action, () => workoutScheduleApi[action](token, workoutId));
    } catch (error) {
      setMessage(describeApiError(error).message);
    }
  }

  function finish() {
    Alert.alert('Hoàn thành buổi tập', 'Kết quả từng set sẽ được giữ trong lịch sử.', [
      { text: 'Tiếp tục xem', style: 'cancel' },
      { text: 'Hoàn thành', onPress: () => control('complete') },
    ]);
  }

  if (resource.status !== 'ready') {
    return <Page safeTop={false}><ResourceStatus resource={resource} loadingText="Đang khôi phục buổi tập…" /></Page>;
  }
  if (!execution) {
    return (
      <Page safeTop={false}>
        <Heading title={day.name} detail="Mở ngày tập để bắt đầu ghi nhận." />
        <Action title="Mở ngày tập" onPress={() => navigation.replace('DisciplineDay', { workoutId })} />
      </Page>
    );
  }

  const recorded = new Map(execution.sets.map((entry) => [`${entry.slot}:${entry.setNumber}`, entry]));
  const percent = Math.round((execution.completedSets / execution.totalSets) * 100);

  return (
    <Page safeTop={false}>
      <Heading title={day.name} detail={planDate(day.date)} />
      <View style={ui.card}>
        <WorkoutStatus status={day.status} />
        <Text style={ui.label}>{execution.completedSets} / {execution.totalSets} set đã ghi</Text>
        <View style={styles.track} accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: execution.totalSets, now: execution.completedSets }}>
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>
        {!day.checkIn.allowed ? <Text style={ui.muted}>{day.checkIn.message}</Text> : null}
      </View>
      <WorkoutRestTimer endsAt={execution.restEndsAt} />

      <InlineError message={message} />
      {execution.canPause ? <Action secondary title="Tạm dừng" icon="pause-outline"
        onPress={() => control('pause')} busy={pending === 'pause'} disabled={Boolean(pending)} /> : null}
      {execution.canResume ? <Action title="Tiếp tục buổi tập" icon="play-outline"
        onPress={() => control('resume')} busy={pending === 'resume'} disabled={Boolean(pending)} /> : null}

      {day.exercises.map((assignment, slot) => (
        <View style={ui.card} key={assignment.exerciseId}>
          <Text style={ui.subtitle}>{assignment.exercise.nameVi}</Text>
          <Text style={ui.muted}>
            {assignment.sets} hiệp · {targetText(assignment)}
            {assignment.weightKg === null ? '' : ` · Gợi ý ${assignment.weightKg} kg`}
          </Text>
          {assignment.restSeconds ? <Text style={ui.muted}>Nghỉ {assignment.restSeconds} giây giữa các set</Text> : null}
          {Array.from({ length: assignment.sets }, (_, index) => {
            const number = index + 1;
            const key = `${slot}:${number}`;
            return (
              <SetEditor key={key} assignment={assignment} number={number} recorded={recorded.get(key)}
                editable={execution.canEdit} pending={Boolean(pending)} saving={pending === key}
                onCheck={(values) => mutate(key, () => workoutScheduleApi.checkIn(token, workoutId, {
                  ...values, slot, setNumber: number,
                }))} />
            );
          })}
        </View>
      ))}

      {execution.canEdit ? (
        <>
          {pending === 'complete' || message ? <InlineError message={message} /> : null}
          <Action title="Hoàn thành buổi tập" onPress={finish} icon="checkmark-circle-outline"
            busy={pending === 'complete'} disabled={Boolean(pending) || !execution.canComplete} />
        </>
      ) : null}
      {day.status === 'COMPLETED' ? (
        <Action title="Xem lịch sử tập luyện" onPress={() => navigation.navigate('WorkoutHistory')} icon="time-outline" />
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  track: { height: 7, borderRadius: 6, backgroundColor: colors.background, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary },
  set: { gap: 9, padding: 11, borderRadius: 13, backgroundColor: colors.background },
});
