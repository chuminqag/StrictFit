import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '../theme/colors';

const groupIcons = {
  chest: 'body-outline',
  back: 'expand-outline',
  shoulders: 'barbell-outline',
  biceps: 'fitness-outline',
  triceps: 'fitness-outline',
  quadriceps: 'walk-outline',
  hamstrings: 'walk-outline',
  glutes: 'body-outline',
  calves: 'footsteps-outline',
  core: 'shield-outline',
  cardio: 'pulse-outline',
};

export function ExerciseVisual({ group, large = false }) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, large ? styles.large : styles.small]}
    >
      <Ionicons name={groupIcons[group] ?? 'barbell-outline'} size={large ? 66 : 24} color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center', justifyContent: 'center', borderRadius: 14,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.onPrimary,
  },
  small: { width: 48, height: 48 },
  large: { height: 135, borderRadius: 22 },
});
