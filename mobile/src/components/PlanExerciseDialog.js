import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { describeApiError, isUnauthorized } from '../api/client.mjs';
import { planApi } from '../api/plans.mjs';
import { Action, Choices, Field, Heading, InlineError, Page, ui } from './ui';
import { equipmentText, targetText } from '../constants/exercises';
import { supportsPlanWeight } from '../constants/plans';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';

function integer(input) {
  return /^\d+$/.test(input.trim()) ? Number(input.trim()) : NaN;
}

export function PlanExerciseDialog({
  exercise, assignment, assignedIds, editable, planId, onClose, onApply,
}) {
  const { session: { token }, retrySession } = useAuth();
  const [replacement, setReplacement] = useState(exercise.exerciseId);
  const [options, setOptions] = useState({ status: 'loading', items: [] });
  const [attempt, setAttempt] = useState(0);
  const [sets, setSets] = useState(String(assignment.sets));
  const [min, setMin] = useState(String(assignment.target.min));
  const [max, setMax] = useState(String(assignment.target.max));
  const [weight, setWeight] = useState(String(assignment.weightKg ?? ''));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const isReplacement = replacement !== exercise.exerciseId;
  const canSetWeight = supportsPlanWeight(exercise);
  const unit = assignment.target.unit === 'reps' ? 'lần' : 'giây';

  useEffect(() => {
    if (!editable) return undefined;
    const controller = new AbortController();
    setOptions({ status: 'loading', items: [] });
    planApi.replacements(token, exercise.exerciseId, planId, controller.signal).then((items) => {
      if (!controller.signal.aborted) setOptions({ status: 'ready', items });
    }).catch((error) => {
      if (!controller.signal.aborted) setOptions({ status: 'error', items: [], message: describeApiError(error).message });
    });
    return () => controller.abort();
  }, [attempt, editable, exercise.exerciseId, planId, token]);

  async function submit() {
    setMessage('');
    const change = { exerciseId: replacement };
    if (!isReplacement) {
      const nextSets = integer(sets);
      const targetMin = integer(min);
      const targetMax = integer(max);
      const weightText = weight.trim().replace(',', '.');
      const weightKg = !weightText ? null : /^\d+(?:\.\d+)?$/.test(weightText) ? Number(weightText) : NaN;
      const targetLimit = assignment.target.unit === 'reps' ? 100 : 3600;
      if (!Number.isInteger(nextSets) || nextSets < 1 || nextSets > 10 ||
          !Number.isInteger(targetMin) || !Number.isInteger(targetMax) ||
          targetMin < 1 || targetMax < targetMin || targetMax > targetLimit ||
          (canSetWeight && weightKg !== null && (!Number.isFinite(weightKg) || weightKg > 500))) {
        setMessage('Nhập số hiệp, khoảng mục tiêu và mức tạ hợp lệ.');
        return;
      }

      Object.assign(change, { sets: nextSets, targetMin, targetMax });
      if (canSetWeight) change.weightKg = weightKg;
    }

    setBusy(true);
    try {
      await onApply(change);
    } catch (error) {
      if (isUnauthorized(error)) retrySession();
      else setMessage(describeApiError(error).message);
    } finally {
      setBusy(false);
    }
  }

  const alternatives = options.items.filter((item) => !assignedIds.includes(item.id));
  return (
    <Modal animationType="slide" presentationStyle="fullScreen" onRequestClose={() => { if (!busy) onClose(); }}>
      <Page>
        <Heading title={exercise.nameVi} detail={exercise.nameEn} />
        <View style={ui.card}>
          <Text style={ui.label}>{assignment.sets} hiệp · {targetText(assignment)}</Text>
          <Text style={ui.muted}>Thiết bị · {equipmentText(exercise.equipment)}</Text>
          {assignment.restSeconds > 0 ? <Text style={ui.muted}>Nghỉ {assignment.restSeconds} giây giữa các hiệp</Text> : null}
          {assignment.weightKg !== null ? <Text style={ui.muted}>Mức tạ · {assignment.weightKg} kg</Text> : null}
        </View>

        {editable ? (
          <>
            <View style={ui.card}>
              <Text style={ui.subtitle}>Chỉnh bài tập</Text>
              {options.status === 'loading' ? <ActivityIndicator color={colors.primary} /> : null}
              {options.status === 'error' ? (
                <>
                  <InlineError message={options.message} />
                  <Action secondary title="Tải lại bài thay thế" onPress={() => setAttempt((value) => value + 1)} disabled={busy} />
                </>
              ) : null}
              {options.status === 'ready' && alternatives.length === 0 ? (
                <Text style={ui.muted}>Chưa có bài tương đương cho hồ sơ và buổi tập này.</Text>
              ) : null}
              {alternatives.length ? (
                <Choices
                  label="Bài thay thế" items={[[exercise.exerciseId, 'Giữ bài hiện tại'], ...alternatives.map(({ id, nameVi }) => [id, nameVi])]}
                  isSelected={(id) => id === replacement} onSelect={setReplacement} disabled={busy}
                />
              ) : null}

              {isReplacement ? (
                <Text style={ui.muted}>StrictFit sẽ tính số hiệp và mục tiêu cho bài thay thế khi áp dụng.</Text>
              ) : (
                <>
                  {exercise.workoutType === 'strength' ? (
                    <Field label="Số hiệp" value={sets} onChangeText={setSets} keyboardType="number-pad" editable={!busy} />
                  ) : null}
                  <Field label={`Mục tiêu tối thiểu (${unit})`} value={min} onChangeText={setMin} keyboardType="number-pad" editable={!busy} />
                  <Field label={`Mục tiêu tối đa (${unit})`} value={max} onChangeText={setMax} keyboardType="number-pad" editable={!busy} />
                  {canSetWeight ? (
                    <Field label="Mức tạ (kg, có thể để trống)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" editable={!busy} />
                  ) : null}
                </>
              )}
              <InlineError message={message} />
              <Action title="Áp dụng vào bản xem trước" onPress={submit} busy={busy} />
            </View>
          </>
        ) : null}

        <View style={ui.card}>
          <Text style={ui.subtitle}>Cách thực hiện</Text>
          {exercise.instructions.map(({ vi }, index) => (
            <Text key={vi} style={styles.step}>{index + 1}. {vi}</Text>
          ))}
        </View>
        <Action secondary title="Đóng" onPress={onClose} disabled={busy} />
      </Page>
    </Modal>
  );
}

const styles = StyleSheet.create({
  step: { color: colors.text, lineHeight: 22, fontSize: 15 },
});
