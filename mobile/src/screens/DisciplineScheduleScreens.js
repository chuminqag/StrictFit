import { useCallback, useState } from 'react';
import { Modal, Text, View } from 'react-native';

import { describeApiError, isUnauthorized } from '../api/client.mjs';
import { workoutScheduleApi } from '../api/discipline.mjs';
import { ResourceStatus } from '../components/ResourceStatus';
import { Action, Choices, Field, Heading, InlineError, Page, ui } from '../components/ui';
import { WorkoutStatus } from '../components/WorkoutStatus';
import { targetText } from '../constants/exercises';
import { planDate, planWeekday, workoutLabels } from '../constants/plans';
import { useAuth } from '../contexts/AuthContext';
import { useSessionResource } from '../hooks/useSessionResource';


function dayText(date) {
  return `${planWeekday(date)} · ${planDate(date, false)}`;
}

function DayChangeDialog({ mode, day, onClose, onSaved }) {
  const { session: { token }, retrySession } = useAuth();
  const [targetDate, setTargetDate] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const moving = mode === 'reschedule';

  async function save() {
    setMessage('');
    setBusy(true);
    try {
      const input = { planId: day.planId, reason };
      if (moving) await workoutScheduleApi.reschedule(token, day.id, { ...input, targetDate });
      else await workoutScheduleApi.rest(token, day.id, input);
      onSaved();
    } catch (error) {
      if (isUnauthorized(error)) retrySession();
      else setMessage(describeApiError(error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal animationType="slide" presentationStyle="fullScreen" onRequestClose={() => { if (!busy) onClose(); }}>
      <Page>
        <Heading title={moving ? 'Dời buổi tập' : 'Đánh dấu nghỉ phục hồi'} detail={dayText(day.date)} />
        <View style={ui.card}>
          {moving ? (
            <Choices
              label="Ngày còn trống và hợp lệ"
              items={day.rescheduleDates.map((date) => [date, dayText(date)])}
              isSelected={(date) => targetDate === date} onSelect={setTargetDate} disabled={busy}
            />
          ) : (
            <Text style={ui.muted}>Buổi tập sẽ chuyển thành ngày nghỉ phục hồi. Phiên bản trước vẫn có trong lịch sử.</Text>
          )}
          <Field label="Lý do (tùy chọn)" value={reason} onChangeText={setReason} maxLength={240} editable={!busy} multiline />
          <InlineError message={message} />
        </View>
        <Action title={moving ? 'Xác nhận ngày mới' : 'Xác nhận nghỉ phục hồi'} busy={busy} disabled={moving && !targetDate} onPress={save} />
        <Action title="Quay lại" secondary disabled={busy} onPress={onClose} />
      </Page>
    </Modal>
  );
}

export function DisciplineDayScreen({ navigation, route }) {
  const { workoutId } = route.params;
  const { session: { token }, retrySession } = useAuth();
  const load = useCallback((signal) => workoutScheduleApi.get(token, workoutId, signal), [token, workoutId]);
  const resource = useSessionResource(load);
  const [mode, setMode] = useState(null);
  const [starting, setStarting] = useState(false);
  const [message, setMessage] = useState('');
  const day = resource.value;

  if (resource.status !== 'ready') {
    return (
      <Page safeTop={false}>
        <ResourceStatus resource={resource} loadingText="Đang tải ngày tập…" />
      </Page>
    );
  }

  const change = day.scheduleChange;
  const movedFrom = change?.kind === 'rescheduled_from';

  async function start() {
    setStarting(true);
    setMessage('');
    try {
      await workoutScheduleApi.start(token, day.id, day.planId);
      navigation.navigate('WorkoutExecution', { workoutId });
    } catch (error) {
      if (isUnauthorized(error)) retrySession();
      else setMessage(describeApiError(error).message);
    } finally {
      setStarting(false);
    }
  }

  function openRelated() {
    const [cycleId] = workoutId.split('.');
    navigation.push('DisciplineDay', { workoutId: `${cycleId}.${change.relatedDate}` });
  }

  return (
    <Page safeTop={false}>
      <Heading title={day.name} detail={dayText(day.date)} />
      <View style={ui.card}>
        <WorkoutStatus status={day.status} />
        {day.workoutType !== 'rest' ? (
          <Text style={ui.muted}>{workoutLabels[day.workoutType]} · {day.durationMinutes} phút</Text>
        ) : null}
        <Text style={day.checkIn.allowed ? ui.accent : ui.muted}>{day.checkIn.message}</Text>
        {day.execution ? <Text style={ui.muted}>{day.execution.completedSets} / {day.execution.totalSets} set đã ghi</Text> : null}
        {change?.relatedDate ? (
          <Text style={ui.label}>{movedFrom ? 'Đã chuyển sang' : 'Đã dời từ'} {planDate(change.relatedDate)}</Text>
        ) : null}
        {change?.reason ? <Text style={ui.muted}>Lý do · {change.reason}</Text> : null}
      </View>

      {day.exercises.length ? (
        <View style={ui.card}>
          <Text style={ui.subtitle}>Bài tập của ngày</Text>
          {day.exercises.map((entry) => (
            <View key={entry.exerciseId}>
              <Text style={ui.label}>{entry.exercise.nameVi}</Text>
              <Text style={ui.muted}>{entry.sets} hiệp · {targetText(entry)}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <InlineError message={message} />
      {day.canStart ? <Action title="Bắt đầu buổi tập" icon="play-outline" busy={starting} onPress={start} /> : null}
      {day.execution ? (
        <Action
          title={day.status === 'IN_PROGRESS' ? 'Mở buổi đang tập' : 'Xem kết quả'}
          onPress={() => navigation.navigate('WorkoutExecution', { workoutId })}
        />
      ) : null}
      {day.canReschedule ? <Action title="Dời lịch" secondary icon="calendar-outline" disabled={starting} onPress={() => setMode('reschedule')} /> : null}
      {day.canRest ? <Action title="Nghỉ phục hồi" secondary disabled={starting} onPress={() => setMode('rest')} /> : null}
      {change?.relatedDate ? <Action secondary title={movedFrom ? 'Mở ngày tập mới' : 'Xem ngày trước khi dời'} onPress={openRelated} /> : null}
      <Action secondary title="Làm mới" icon="refresh-outline" onPress={resource.retry} disabled={starting} />

      {mode ? (
        <DayChangeDialog
          day={day} mode={mode} onClose={() => setMode(null)}
          onSaved={() => { setMode(null); resource.retry(); }}
        />
      ) : null}
    </Page>
  );
}
