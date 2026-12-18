import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { planDate } from '../constants/plans';
import { colors } from '../theme/colors';
import { ui } from './ui';

const plotHeight = 116;
const inset = 6;
const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

export function WeightChart({ entries }) {
  const [width, setWidth] = useState(0);
  if (!entries.length) return <Text style={ui.muted}>Ghi cân nặng để bắt đầu theo dõi thay đổi.</Text>;

  const first = entries[0];
  const last = entries.at(-1);
  const values = entries.map((item) => item.weightKg);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = Math.max(1, high - low);
  const bottom = low - (span - (high - low)) / 2;
  const start = Date.parse(first.date);
  const end = Date.parse(last.date);
  const points = width > 2 * inset ? entries.map(({ date, weightKg }) => ({
    date,
    x: end === start ? width / 2 : inset + (width - 2 * inset) * (Date.parse(date) - start) / (end - start),
    y: plotHeight - (weightKg - bottom) * plotHeight / span + inset,
  })) : [];

  return (
    <View style={styles.chart}>
      <Text style={ui.label}>Gần nhất · {numberFormat.format(last.weightKg)} kg</Text>
      <View accessible accessibilityRole="image"
        accessibilityLabel={'Biểu đồ cân nặng, từ ' + numberFormat.format(first.weightKg) + ' đến ' + numberFormat.format(last.weightKg) + ' kilôgam.'}
        style={styles.weightRow}>
        <View style={styles.axis}>
          <Text style={styles.axisText}>{numberFormat.format(bottom + span)}</Text>
          <Text style={styles.axisText}>{numberFormat.format(bottom)}</Text>
        </View>
        <View style={styles.plot} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {points.slice(1).map((point, index) => {
            const previous = points[index];
            const dx = point.x - previous.x;
            const dy = point.y - previous.y;
            const length = Math.hypot(dx, dy);
            return <View key={'line-' + point.date} style={[styles.segment, {
              width: length, left: (point.x + previous.x - length) / 2, top: (point.y + previous.y) / 2 - 1,
              transform: [{ rotate: Math.atan2(dy, dx) + 'rad' }],
            }]} />;
          })}
          {points.map((point) => <View key={point.date} style={[styles.dot, { left: point.x - 4, top: point.y - 4 }]} />)}
        </View>
      </View>
      <View style={styles.labels}>
        <Text style={styles.axisText}>{planDate(first.date, false)}</Text>
        {end !== start ? <Text style={styles.axisText}>{planDate(last.date, false)}</Text> : null}
      </View>
    </View>
  );
}

export function TrainingChart({ weeks }) {
  const peak = Math.max(1, ...weeks.map((week) => week.completed));
  return (
    <View style={styles.columns}>
      {weeks.map((week) => (
        <View key={week.start} accessible accessibilityLabel={
          'Tuần bắt đầu ' + planDate(week.start) + ', ' + week.completed + ' buổi hoàn thành.'
        } style={styles.column}>
          <Text style={ui.label}>{week.completed}</Text>
          <View style={styles.barTrack}>
            <View style={[styles.bar, { height: (100 * week.completed / peak) + '%' }]} />
          </View>
          <Text style={styles.axisText}>{planDate(week.start, false)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: 8 },
  weightRow: { flexDirection: 'row', gap: 8 },
  axis: { justifyContent: 'space-between', alignItems: 'flex-end', paddingVertical: 2 },
  axisText: { color: colors.muted, fontSize: 11, fontVariant: ['tabular-nums'] },
  plot: {
    flex: 1, height: plotHeight + 2 * inset, borderLeftWidth: 1, borderBottomWidth: 1,
    borderColor: colors.border, backgroundColor: colors.background,
  },
  segment: { position: 'absolute', height: 2, backgroundColor: colors.primary },
  dot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  labels: { flexDirection: 'row', justifyContent: 'space-between' },
  columns: { flexDirection: 'row', gap: 6, alignItems: 'flex-end' },
  column: { flex: 1, alignItems: 'center', gap: 5 },
  barTrack: {
    height: 78, width: '70%', borderRadius: 5, backgroundColor: colors.background,
    justifyContent: 'flex-end', overflow: 'hidden',
  },
  bar: { width: '100%', borderRadius: 5, backgroundColor: colors.primary },
});
