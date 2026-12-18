import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { describeApiError, isUnauthorized } from '../api/client.mjs';
import { progressApi } from '../api/progress.mjs';
import { TrainingChart, WeightChart } from '../components/ProgressCharts';
import { ResourceStatus } from '../components/ResourceStatus';
import { Action, Field, Heading, InlineError, Page, ui } from '../components/ui';
import { planDate } from '../constants/plans';
import { useAuth } from '../contexts/AuthContext';
import { useSessionResource } from '../hooks/useSessionResource';
import { colors } from '../theme/colors';

const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
const format = (value) => value == null ? '—' : numberFormat.format(value);

function Metric({ label, value }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={ui.muted}>{label}</Text>
    </View>
  );
}

export function ProgressScreen({ navigation }) {
  const { session: { token } } = useAuth();
  const load = useCallback(async (signal) => {
    const [overview, weights] = await Promise.all([
      progressApi.overview(token, signal), progressApi.weights(token, null, signal),
    ]);
    return { overview, weights };
  }, [token]);
  const resource = useSessionResource(load);
  const data = resource.value?.overview;

  return (
    <Page tab>
      <Heading title="Tiến độ" detail={data ? planDate(data.today) : undefined} />
      {resource.status !== 'ready' ? <ResourceStatus resource={resource} loadingText="Đang tải tiến độ…" /> : (
        <>
          <View style={[ui.card, styles.scoreCard]}>
            <Text style={ui.subtitle}>Điểm kỷ luật</Text>
            <Text style={styles.score}>{data.disciplineScore === null ? '—' : data.disciplineScore + '%'}</Text>
            <Text style={ui.muted}>
              {data.due ? data.completed + ' / ' + data.due + ' buổi đã đến hạn được hoàn thành.' : 'Điểm sẽ xuất hiện khi có buổi đã hoàn thành hoặc đã hết ngày tập.'}
            </Text>
            <View style={styles.grid}>
              <Metric label="Buổi hoàn thành" value={data.completed} />
              <Metric label="Buổi bỏ lỡ" value={data.missed} />
              <Metric label="Set đã ghi" value={data.completedSets} />
              <Metric label="Chuỗi buổi hoàn thành" value={data.streak} />
            </View>
          </View>
          <View style={ui.card}>
            <Text style={ui.subtitle}>Giáo án hiện tại</Text>
            {data.plan ? (
              <>
                <Text style={ui.label}>{data.plan.completed} / {data.plan.planned} buổi · {data.plan.percent ?? 0}%</Text>
                <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: data.plan.percent ?? 0 }} style={styles.planTrack}>
                  <View style={[styles.planFill, { width: (data.plan.percent ?? 0) + '%' }]} />
                </View>
              </>
            ) : <Text style={ui.muted}>Tạo giáo án để theo dõi số buổi đã hoàn thành.</Text>}
          </View>
          <View style={ui.card}>
            <Text style={ui.subtitle}>Tập luyện theo tuần</Text>
            <Text style={ui.muted}>Số buổi hoàn thành trong 6 tuần gần nhất</Text>
            <TrainingChart weeks={data.weeks} />
          </View>
          <View style={ui.card}>
            <Text style={ui.subtitle}>Cân nặng</Text>
            {data.profile ? (
              <View style={styles.grid}>
                <Metric label="Hiện tại" value={format(data.profile.currentWeightKg) + ' kg'} />
                <Metric label="Mục tiêu" value={format(data.profile.targetWeightKg) + ' kg'} />
                <Metric label="Ban đầu" value={format(data.profile.initialWeightKg) + ' kg'} />
                <Metric label="BMI" value={format(data.profile.metrics.bmi)} />
                <Metric label="BMR · kcal/ngày" value={format(data.profile.metrics.bmr)} />
              </View>
            ) : null}
            <WeightChart entries={resource.value.weights.items.slice(0, 12).reverse()} />
            <Action title="Nhật ký cân nặng" icon="add-circle-outline" onPress={() => navigation.navigate('WeightHistory')} />
          </View>
        </>
      )}
    </Page>
  );
}

export function WeightHistoryScreen({ navigation }) {
  const { session: { token }, retrySession, saveWeight } = useAuth();
  const load = useCallback((signal) => progressApi.weights(token, null, signal), [token]);
  const resource = useSessionResource(load);
  const [extra, setExtra] = useState(null);
  const [weight, setWeight] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const page = extra ?? resource.value;

  useEffect(() => { setExtra(null); }, [resource.value]);

  async function submit() {
    const input = weight.trim();
    setMessage('');
    if (!/^\d+(?:[.,]\d{1,2})?$/.test(input)) {
      setMessage('Nhập cân nặng theo kg, ví dụ 65,5.');
      return;
    }
    setBusy(true);
    try {
      await saveWeight({ weightKg: Number(input.replace(',', '.')) });
      navigation.goBack();
    } catch (error) {
      const detail = describeApiError(error);
      setMessage(detail.fields.weightKg ?? detail.message);
    } finally {
      setBusy(false);
    }
  }

  async function more() {
    setBusy(true);
    setMessage('');
    try {
      const next = await progressApi.weights(token, page.nextBefore);
      setExtra({ items: [...page.items, ...next.items], nextBefore: next.nextBefore });
    } catch (error) {
      if (isUnauthorized(error)) retrySession();
      else setMessage(describeApiError(error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page safeTop={false}>
      <Heading title="Nhật ký cân nặng" />
      <View style={ui.card}>
        <Field label="Cân nặng hôm nay (kg)" placeholder="65,5" value={weight}
          onChangeText={setWeight} keyboardType="decimal-pad" editable={!busy} />
        <Text style={ui.muted}>Mỗi ngày giữ một số đo. Bạn có thể cập nhật lại trong ngày.</Text>
        <InlineError message={message} />
        <Action title="Lưu cân nặng" icon="checkmark-outline" onPress={submit} busy={busy} />
      </View>
      {resource.status !== 'ready' ? <ResourceStatus resource={resource} loadingText="Đang tải cân nặng…" /> : (
        <View style={ui.card}>
          <Text style={ui.subtitle}>Các lần đã ghi</Text>
          {!page.items.length ? <Text style={ui.muted}>Chưa có số đo trong nhật ký.</Text> : null}
          {page.items.map((entry) => (
            <View key={entry.date} style={styles.journalRow}>
              <Text style={ui.muted}>{planDate(entry.date)}</Text>
              <Text style={ui.label}>{format(entry.weightKg)} kg</Text>
            </View>
          ))}
          {page.nextBefore ? <Action secondary title="Xem thêm" onPress={more} disabled={busy} /> : null}
        </View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  scoreCard: { borderColor: '#61702B' },
  score: { color: colors.primary, fontSize: 50, fontWeight: '900', letterSpacing: -2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, justifyContent: 'space-between' },
  metric: { width: '48%', backgroundColor: colors.background, borderRadius: 12, padding: 10, gap: 4 },
  metricValue: { color: colors.text, fontSize: 18, fontWeight: '800' },
  planTrack: { height: 8, backgroundColor: colors.background, borderRadius: 4, overflow: 'hidden' },
  planFill: { height: '100%', backgroundColor: colors.primary },
  journalRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingVertical: 5 },
});
