import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { describeApiError } from '../api/client.mjs';
import { exerciseApi } from '../api/exercises.mjs';
import { ExerciseVisual } from '../components/ExerciseVisual';
import { Action, Choices, Heading, InlineError, Page, ui } from '../components/ui';
import { equipmentText, exerciseLabel, rangeText, targetText } from '../constants/exercises';
import { colors } from '../theme/colors';

const languages = [['vi', 'Tiếng Việt'], ['en', 'English']];

export function ExerciseDetailScreen({ route }) {
  const { id } = route.params;
  const [language, setLanguage] = useState('vi');
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    setResult({ status: 'loading' });
    exerciseApi.get(id, controller.signal).then((exercise) => {
      if (!controller.signal.aborted) setResult({ status: 'ready', exercise });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ status: 'error', message: describeApiError(error).message });
    });
    return () => controller.abort();
  }, [id, attempt]);

  if (result.status === 'loading') {
    return (
      <Page safeTop={false}>
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={ui.muted}>Đang tải chi tiết bài tập…</Text>
        </View>
      </Page>
    );
  }

  if (result.status === 'error') {
    return (
      <Page safeTop={false}>
        <Heading title="Chưa tải được bài tập" />
        <InlineError message={result.message} />
        <Action title="Thử lại" onPress={() => setAttempt((value) => value + 1)} />
      </Page>
    );
  }

  const { exercise } = result;
  const { prescription } = exercise;
  const details = [
    ['Số hiệp', rangeText(prescription.sets)],
    ['Mục tiêu mỗi hiệp', targetText(prescription)],
    ['Nghỉ giữa hiệp', prescription.restSeconds ? `${prescription.restSeconds} giây` : 'Tập liên tục'],
    ['Thời lượng dự kiến', `${exercise.estimatedDurationMinutes} phút`],
  ];

  return (
    <Page safeTop={false}>
      <ExerciseVisual group={exercise.illustrationKey} large />
      <Heading title={exercise.nameVi} detail={exercise.nameEn} />
      <View style={ui.card}>
        <Text style={ui.accent}>{exerciseLabel('muscleGroup', exercise.muscleGroup)}</Text>
        <Text style={ui.label}>
          {exerciseLabel('workoutType', exercise.workoutType)} · {exerciseLabel('difficulty', exercise.difficulty)}
        </Text>
        <Text style={ui.muted}>Thiết bị · {equipmentText(exercise.equipment)}</Text>
      </View>
      <View style={ui.card}>
        <Text style={ui.subtitle}>Thông số tham khảo</Text>
        <View style={styles.grid}>
          {details.map(([label, value]) => (
            <View style={styles.stat} key={label}>
              <Text style={ui.muted}>{label}</Text>
              <Text style={ui.label}>{value}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={ui.card}>
        <Text style={ui.subtitle}>Cách thực hiện</Text>
        <Choices label="Ngôn ngữ hướng dẫn" items={languages} isSelected={(item) => item === language} onSelect={setLanguage} />
        {exercise.instructions.map((step, index) => (
          <View style={styles.step} key={step.vi}>
            <Text style={styles.stepNumber}>{index + 1}</Text>
            <Text style={styles.stepText}>{step[language]}</Text>
          </View>
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  stat: {
    flexBasis: '47%', flexGrow: 1, padding: 10, borderRadius: 11,
    backgroundColor: colors.background, gap: 4,
  },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepNumber: {
    backgroundColor: colors.onPrimary, color: colors.primary, borderRadius: 8,
    minWidth: 28, textAlign: 'center', padding: 5, fontWeight: '800',
  },
  stepText: { flex: 1, paddingTop: 3, color: colors.text, fontSize: 15, lineHeight: 22 },
});
