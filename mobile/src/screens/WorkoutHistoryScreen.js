import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { describeApiError, isUnauthorized } from '../api/client.mjs';
import { workoutScheduleApi } from '../api/discipline.mjs';
import { ResourceStatus } from '../components/ResourceStatus';
import { Action, Heading, InlineError, Page, ui } from '../components/ui';
import { WorkoutStatus } from '../components/WorkoutStatus';
import { planDate } from '../constants/plans';
import { useAuth } from '../contexts/AuthContext';
import { useSessionResource } from '../hooks/useSessionResource';
import { colors } from '../theme/colors';

export function WorkoutHistoryScreen({ navigation }) {
  const { session: { token }, retrySession } = useAuth();
  const load = useCallback((signal) => workoutScheduleApi.history(token, null, signal), [token]);
  const resource = useSessionResource(load);
  const [extra, setExtra] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const page = extra ?? resource.value;

  useEffect(() => {
    setExtra(null);
    setMessage('');
  }, [resource.value]);

  async function more() {
    setBusy(true);
    setMessage('');
    try {
      const next = await workoutScheduleApi.history(token, page.nextBefore);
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
      <Heading title="Lịch sử tập luyện" />
      {resource.status !== 'ready' ? <ResourceStatus resource={resource} loadingText="Đang tải lịch sử…" /> : (
        <>
          {!page.items.length ? (
            <View style={ui.card}>
              <Text style={ui.muted}>Lịch sử xuất hiện sau khi bạn bắt đầu buổi tập đầu tiên.</Text>
              <Action title="Mở lịch tập" onPress={() => navigation.popTo('Main', { screen: 'DisciplineSchedule' })} />
            </View>
          ) : null}
          {page.items.map((item) => (
            <Pressable key={item.id} accessibilityRole="button"
              onPress={() => navigation.navigate('WorkoutExecution', { workoutId: item.id })}
              style={({ pressed }) => [ui.card, styles.row, pressed && styles.pressed]}>
              <View style={styles.main}>
                <Text style={ui.muted}>{planDate(item.date)}</Text>
                <Text style={ui.label}>{item.name}</Text>
                <WorkoutStatus status={item.status} />
                <Text style={ui.muted}>{item.completedSets} / {item.totalSets} set</Text>
              </View>
              <Ionicons name="chevron-forward-outline" size={20} color={colors.muted} />
            </Pressable>
          ))}
          <InlineError message={message} />
          {page.nextBefore ? <Action secondary title="Xem thêm" busy={busy} onPress={more} /> : null}
        </>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, gap: 5 },
  pressed: { opacity: 0.68 },
});
