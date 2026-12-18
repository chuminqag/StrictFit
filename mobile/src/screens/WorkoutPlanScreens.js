import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ResourceStatus } from '../components/ResourceStatus';
import { useSessionResource } from '../hooks/useSessionResource';
import Ionicons from '@expo/vector-icons/Ionicons';
import { describeApiError, isUnauthorized } from '../api/client.mjs';
import { planApi } from '../api/plans.mjs';
import { Action, Heading, InlineError, Page, ui } from '../components/ui';
import { PlanSummary, PlanWorkspace } from '../components/PlanWorkspace';
import { equipmentText } from '../constants/exercises';
import { choiceLabel } from '../constants/profile';
import { planDate, splitLabels } from '../constants/plans';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';

export function WorkoutPlansScreen({ navigation }) {
  const { session: { token } } = useAuth();
  const load = useCallback((signal) => planApi.active(token, signal), [token]);
  const resource = useSessionResource(load);
  const plan = resource.value;

  return (
    <Page tab>
      <Heading title="Giáo án" detail="Lịch tập 4 tuần dựa trên mục tiêu, thiết bị và số buổi đã chọn." />
      {resource.status !== 'ready' ? (
        <ResourceStatus resource={resource} loadingText="Đang tải giáo án…" />
      ) : (
        <>
          {plan ? (
            <>
              <Text style={ui.accent}>Đang áp dụng · Phiên bản {plan.revision}</Text>
              <PlanSummary plan={plan} />
              <Action title="Mở giáo án" icon="calendar-outline" onPress={() => navigation.navigate('PlanDetails', { planId: plan.id })} />
            </>
          ) : (
            <View style={ui.card}>
              <Text style={ui.subtitle}>Bạn chưa có giáo án</Text>
              <Text style={ui.muted}>Tạo bản xem trước để kiểm tra lịch và bài tập trước khi xác nhận.</Text>
            </View>
          )}
          <Action secondary={Boolean(plan)} title={plan ? 'Tạo giáo án mới' : 'Tạo giáo án'} icon="add-outline" onPress={() => navigation.navigate('PlanGenerator')} />
        </>
      )}
      <Action secondary title="Điều chỉnh lịch" icon="calendar-outline" onPress={() => navigation.navigate('DisciplineSchedule')} />
      <Action secondary title="Quy tắc kỷ luật" icon="options-outline" onPress={() => navigation.navigate('DisciplineRules')} />
      <Action secondary title="Lịch sử giáo án" icon="time-outline" onPress={() => navigation.navigate('PlanHistory')} />
    </Page>
  );
}

export function PlanGeneratorScreen({ navigation }) {
  const { session: { profile, token }, retrySession } = useAuth();
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function generate() {
    setBusy(true);
    setMessage('');
    try {
      setDraft(await planApi.generate(token));
    } catch (error) {
      if (isUnauthorized(error)) retrySession();
      else setMessage(describeApiError(error).message);
    } finally {
      setBusy(false);
    }
  }

  if (draft) {
    return (
      <PlanWorkspace
        key={draft.previewToken} initialPlan={draft.plan} reference={{ previewToken: draft.previewToken }}
        editable onRegenerate={generate} regenerating={busy} generationMessage={message}
        replacesActive={Boolean(draft.activePlanId)}
        onSaved={(plan) => navigation.replace('PlanDetails', { planId: plan.id })}
      />
    );
  }

  return (
    <Page safeTop={false}>
      <Heading title="Tạo giáo án" detail="Chu kỳ bốn tuần bắt đầu vào thứ Hai sắp tới theo múi giờ hồ sơ. Nếu hôm nay là thứ Hai, chu kỳ bắt đầu hôm nay." />
      <View style={ui.card}>
        <Text style={ui.subtitle}>Theo hồ sơ của bạn</Text>
        <Text style={ui.label}>{choiceLabel('goal', profile.goal)} · {choiceLabel('level', profile.level)}</Text>
        <Text style={ui.muted}>{profile.sessionsPerWeek} buổi/tuần · {profile.minutesPerSession} phút/buổi</Text>
        <Text style={ui.muted}>{choiceLabel('location', profile.location)} · {equipmentText(profile.equipment)}</Text>
      </View>
      <InlineError message={message} />
      <Action title="Tạo bản xem trước" onPress={generate} busy={busy} icon="calendar-outline" />
    </Page>
  );
}

export function PlanDetailsScreen({ navigation, route }) {
  const { planId } = route.params;
  const { session: { token } } = useAuth();
  const load = useCallback((signal) => planApi.get(token, planId, signal), [token, planId]);
  const resource = useSessionResource(load);

  if (resource.status !== 'ready') {
    return (
      <Page safeTop={false}>
        <ResourceStatus resource={resource} loadingText="Đang tải chi tiết giáo án…" />
      </Page>
    );
  }

  const plan = resource.value;
  return (
    <PlanWorkspace
      key={plan.id} initialPlan={plan} reference={{ planId: plan.id }} editable={plan.isActive}
      onSaved={(saved) => {
        if (saved.id !== plan.id) navigation.replace('PlanDetails', { planId: saved.id });
        else resource.retry();
      }}
    />
  );
}

const historySources = { edited: 'Đã chỉnh bài tập', recovery: 'Đã đánh dấu nghỉ', rescheduled: 'Đã dời lịch', generated: 'Bản tạo trước' };

export function PlanHistoryScreen({ navigation }) {
  const { session: { token }, retrySession } = useAuth();
  const load = useCallback((signal) => planApi.list(token, null, signal), [token]);
  const resource = useSessionResource(load);
  const [extra, setExtra] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setExtra(null);
    setMessage('');
  }, [resource.value]);

  const history = extra ?? resource.value;

  async function more() {
    setBusy(true);
    setMessage('');
    try {
      const next = await planApi.list(token, history.nextBeforeRevision);
      setExtra({ items: [...history.items, ...next.items], nextBeforeRevision: next.nextBeforeRevision });
    } catch (error) {
      if (isUnauthorized(error)) retrySession();
      else setMessage(describeApiError(error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page safeTop={false}>
      <Heading title="Lịch sử giáo án" />
      {resource.status !== 'ready' ? (
        <ResourceStatus resource={resource} loadingText="Đang tải lịch sử…" />
      ) : (
        <>
          {history.items.length === 0 ? <Text style={ui.muted}>Lịch sử xuất hiện sau khi bạn xác nhận giáo án đầu tiên.</Text> : null}
          {history.items.map((plan) => (
            <Pressable
              key={plan.id} accessibilityRole="button"
              onPress={() => navigation.navigate('PlanDetails', { planId: plan.id })}
              style={({ pressed }) => [ui.card, styles.historyRow, pressed && styles.pressed]}
            >
              <View style={[ui.group, styles.historyText]}>
                <Text style={ui.label}>Phiên bản {plan.revision} · {splitLabels[plan.split]}</Text>
                <Text style={ui.muted}>{planDate(plan.startDate)} – {planDate(plan.endDate)}</Text>
                <Text style={plan.isActive ? ui.accent : ui.muted}>
                  {plan.isActive ? 'Đang áp dụng' : historySources[plan.source]}
                </Text>
              </View>
              <Ionicons name="chevron-forward-outline" size={20} color={colors.muted} />
            </Pressable>
          ))}
          <InlineError message={message} />
          {history.nextBeforeRevision ? <Action secondary title="Xem thêm" onPress={more} busy={busy} /> : null}
        </>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  historyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  historyText: { flex: 1 },
  pressed: { opacity: 0.68 },
});
