import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { ui } from './ui';

function secondsUntil(endsAt) {
  return endsAt ? Math.max(0, Math.ceil((Date.parse(endsAt) - Date.now()) / 1000)) : 0;
}

export function WorkoutRestTimer({ endsAt }) {
  const [seconds, setSeconds] = useState(() => secondsUntil(endsAt));

  useEffect(() => {
    const update = () => setSeconds(secondsUntil(endsAt));
    update();
    if (!endsAt) return undefined;
    const interval = setInterval(update, 500);
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearInterval(interval);
      foreground.remove();
    };
  }, [endsAt]);

  if (!endsAt) return null;
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remainder = String(seconds % 60).padStart(2, '0');
  return (
    <View style={[ui.card, styles.row]}>
      <Text style={ui.label}>{seconds > 0 ? 'Nghỉ giữa các set' : 'Đã hết giờ nghỉ'}</Text>
      <Text accessibilityLabel={`Còn ${seconds} giây nghỉ`} style={styles.timer}>{minutes}:{remainder}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timer: { color: colors.primary, fontSize: 28, fontWeight: '900', fontVariant: ['tabular-nums'] },
});
