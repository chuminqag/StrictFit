import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { Action, InlineError, ui } from './ui';

export function ResourceStatus({ resource, loadingText }) {
  if (resource.status === 'loading') {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
        <Text style={ui.muted}>{loadingText}</Text>
      </View>
    );
  }
  return (
    <View style={ui.group}>
      <InlineError message={resource.message} />
      <Action secondary title="Thử lại" onPress={resource.retry} />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flexDirection: 'row', gap: 11, alignItems: 'center' },
});
