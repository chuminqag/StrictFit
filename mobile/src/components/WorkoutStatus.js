import { StyleSheet, Text } from 'react-native';
import { workoutStatuses } from '../constants/discipline';

export function WorkoutStatus({ status }) {
  const { label, color } = workoutStatuses[status];
  return <Text style={[styles.status, { color }]}>{label}</Text>;
}

const styles = StyleSheet.create({
  status: { fontSize: 14, fontWeight: '800' },
});
