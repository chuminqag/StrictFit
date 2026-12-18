import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { describeApiError, isUnauthorized } from '../api/client.mjs';
import { planApi } from '../api/plans.mjs';
import { exerciseLabel, targetText } from '../constants/exercises';
import { weekOptions } from '../constants/discipline';
import { localPlanDate, planDate, planWeekday, splitLabels, workoutLabels } from '../constants/plans';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';
import { PlanExerciseDialog } from './PlanExerciseDialog';
import { Action, Choices, Heading, InlineError, Page, ui } from './ui';


export function PlanSummary({ plan }) {
  const { preferences, startDate, endDate } = plan;
  return (
    <View style={ui.card}>
      <Text style={ui.subtitle}>{splitLabels[plan.split]}</Text>
      <Text style={ui.muted}>{planDate(startDate)} – {planDate(endDate)}</Text>
      <Text style={ui.label}>{preferences.sessionsPerWeek} buổi mỗi tuần · tối đa {preferences.minutesPerSession} phút/buổi</Text>
    </View>
  );
}

function PlanDay({ day, exercises, canEdit, onExercise }) {
  return (
    <View style={ui.card}>
      <View style={styles.dayHeader}>
        <View style={styles.dayName}>
          <Text style={ui.muted}>{planWeekday(day.date)} · {planDate(day.date, false)}</Text>
          <Text style={ui.subtitle}>{day.name}</Text>
        </View>
        <Text style={[styles.dayType, day.workoutType === 'rest' && styles.rest]}>{workoutLabels[day.workoutType]}</Text>
      </View>
      {day.workoutType !== 'rest' ? (
        <Text style={ui.muted}>
          {day.durationMinutes} phút · {day.primaryMuscleGroups.map((group) => exerciseLabel('muscleGroup', group)).join(', ')}
        </Text>
      ) : null}
      {day.exercises.map((item, slot) => {
        const exercise = exercises.get(item.exerciseId);
        return (
          <Pressable
            key={item.exerciseId}
            accessibilityRole="button"
            onPress={() => onExercise(day, slot, canEdit)}
            style={({ pressed }) => [styles.exerciseRow, pressed && styles.pressed]}
          >
            <View style={styles.exerciseText}>
              <Text style={ui.label}>{exercise.nameVi}</Text>
              <Text style={ui.muted}>
                {item.sets} hiệp · {targetText(item)}
                {item.restSeconds > 0 ? ` · nghỉ ${item.restSeconds}s` : ''}
                {item.weightKg !== null ? ` · ${item.weightKg} kg` : ''}
              </Text>
            </View>
            <Ionicons name={canEdit ? 'create-outline' : 'chevron-forward-outline'} size={20} color={colors.primary} />
          </Pressable>
        );
      })}
    </View>
  );
}

export function PlanWorkspace({
  initialPlan, reference, editable, onSaved, onRegenerate, regenerating = false,
  replacesActive = false, generationMessage,
}) {
  const { session: { token }, retrySession } = useAuth();
  const [plan, setPlan] = useState(initialPlan);
  const [week, setWeek] = useState(1);
  const [changes, setChanges] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const draft = Boolean(reference.previewToken);
  const busy = saving || regenerating;
  const snapshots = useMemo(
    () => new Map(plan.exerciseSnapshots.map((exercise) => [exercise.exerciseId, exercise])),
    [plan.exerciseSnapshots],
  );
  const today = localPlanDate(plan.preferences.timeZone);
  const selectedDay = editing ? plan.sessions.find(({ date }) => date === editing.date) : null;
  const item = selectedDay?.exercises[editing?.slot];

  async function applyChange(change) {
    const next = changes.filter(({ date, slot }) => date !== editing.date || slot !== editing.slot);
    next.push({ date: editing.date, slot: editing.slot, ...change });
    const checked = await planApi.preview(token, { ...reference, changes: next });
    setPlan(checked);
    setChanges(next);
    setEditing(null);
    setMessage('');
  }

  async function save() {
    setSaving(true);
    setMessage('');
    try {
      const result = draft
        ? await planApi.confirm(token, { previewToken: reference.previewToken, changes })
        : await planApi.update(token, reference.planId, changes);
      onSaved(result);
    } catch (error) {
      if (isUnauthorized(error)) retrySession();
      else setMessage(describeApiError(error).message);
    } finally {
      setSaving(false);
    }
  }

  function askToSave() {
    const detail = draft
      ? (replacesActive
        ? 'Bản này sẽ được áp dụng. Giáo án hiện tại vẫn có trong lịch sử.'
        : 'Áp dụng chu kỳ 4 tuần này cho hồ sơ của bạn.')
      : 'Lưu thay đổi thành phiên bản mới của cùng chu kỳ.';
    Alert.alert(draft ? 'Xác nhận giáo án' : 'Lưu phiên bản mới', detail, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xác nhận', onPress: save },
    ]);
  }

  function regenerate() {
    if (!changes.length) {
      onRegenerate();
      return;
    }
    Alert.alert('Tạo lại bản xem trước', 'Bản xem trước mới sẽ thay cho các chỉnh sửa đang mở.', [
      { text: 'Giữ bản này', style: 'cancel' },
      { text: 'Tạo lại', onPress: onRegenerate },
    ]);
  }

  return (
    <Page safeTop={false}>
      <Heading
        title={draft ? 'Xem trước giáo án' : initialPlan.isActive ? 'Giáo án đang áp dụng' : `Bản lưu #${initialPlan.revision}`}
        detail={editable ? 'Chạm vào một bài để xem hướng dẫn hoặc chỉnh sửa buổi sắp tới.' : 'Chạm vào một bài để xem hướng dẫn trong bản lưu này.'}
      />
      <PlanSummary plan={plan} />

      {editable ? (
        <View style={ui.group}>
          {changes.length > 0 ? <Text style={ui.accent}>{changes.length} bài đã chỉnh · chờ lưu</Text> : null}
          <InlineError message={message || generationMessage} />
          {draft || changes.length ? (
            <Action
              title={draft ? 'Xác nhận giáo án' : 'Lưu thay đổi'} onPress={askToSave}
              busy={saving} disabled={regenerating} icon="checkmark-circle-outline"
            />
          ) : null}
          {onRegenerate ? (
            <Action secondary title="Tạo lại bản xem trước" onPress={regenerate} busy={regenerating} disabled={saving} icon="refresh-outline" />
          ) : null}
        </View>
      ) : null}

      <Choices label="Lịch theo tuần" items={weekOptions} isSelected={(value) => value === week} onSelect={setWeek} />
      {plan.sessions.filter((day) => day.week === week).map((day) => (
        <PlanDay
          key={day.date} day={day} exercises={snapshots} canEdit={editable && day.date >= today && !busy}
          onExercise={(session, slot, editAllowed) => !busy && setEditing({ date: session.date, slot, editAllowed })}
        />
      ))}

      {item ? (
        <PlanExerciseDialog
          exercise={snapshots.get(item.exerciseId)} assignment={item}
          assignedIds={selectedDay.exercises.map(({ exerciseId }) => exerciseId)}
          editable={editing.editAllowed} planId={reference.planId}
          onClose={() => setEditing(null)} onApply={applyChange}
        />
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  dayHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  dayName: { flex: 1, gap: 4 },
  dayType: {
    backgroundColor: colors.onPrimary, color: colors.primary,
    fontWeight: '800', fontSize: 12, borderRadius: 10,
    paddingHorizontal: 9, paddingVertical: 6, overflow: 'hidden',
  },
  rest: { backgroundColor: colors.background, color: colors.muted },
  exerciseRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10,
    minHeight: 55, padding: 11, borderRadius: 13, backgroundColor: colors.background,
  },
  exerciseText: { flex: 1, gap: 4 },
  pressed: { opacity: 0.65 },
});
