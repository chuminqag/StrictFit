import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiBaseUrl, describeHealthError, fetchHealth } from '../api/health.mjs';
import { colors } from '../theme/colors';

const states = {
  loading: { title: 'Đang kiểm tra…', detail: 'Đang gửi yêu cầu đến API StrictFit.', color: colors.primary },
  ready: { title: 'Hệ thống sẵn sàng', detail: 'API và MongoDB đều đang phản hồi.', icon: 'checkmark-circle-outline', color: colors.success },
  database: { title: 'MongoDB chưa sẵn sàng', icon: 'warning-outline', color: colors.error },
  error: { title: 'Không kết nối được', icon: 'alert-circle-outline', color: colors.error },
};

export function ConnectionScreen() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    setResult({ status: 'loading' });
    fetchHealth(controller.signal)
      .then(() => {
        if (!controller.signal.aborted) setResult({ status: 'ready' });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult(describeHealthError(error));
      });
    return () => controller.abort();
  }, [attempt]);

  const state = states[result.status];
  const loading = result.status === 'loading';

  return (
    <SafeAreaView style={styles.page} edges={['left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.brand}>
          <View style={styles.brandMark}>
            <Ionicons name="barbell-outline" size={24} color={colors.onPrimary} />
          </View>
          <Text style={styles.brandName}>STRICTFIT</Text>
        </View>

        <View style={styles.hero}>
          <View style={styles.accent} />
          <Text accessibilityRole="header" style={styles.heading}>Kết nối hệ thống</Text>
        </View>

        <View style={styles.card}>
          <View accessibilityLiveRegion="polite" style={styles.result}>
            <View style={styles.statusIcon}>
              {loading
                ? <ActivityIndicator color={state.color} />
                : <Ionicons name={state.icon} size={26} color={state.color} />}
            </View>
            <View style={styles.resultText}>
              <Text style={styles.statusTitle}>{state.title}</Text>
              <Text style={styles.body}>{result.message ?? state.detail}</Text>
            </View>
          </View>
          <View style={styles.endpoint}>
            <Text style={styles.label}>Địa chỉ API</Text>
            <Text selectable style={styles.url}>{apiBaseUrl || 'Chưa cấu hình'}</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: loading }}
          disabled={loading}
          onPress={() => setAttempt((value) => value + 1)}
          style={({ pressed }) => [styles.button, (pressed || loading) && styles.buttonMuted]}
        >
          <Ionicons name="refresh" size={19} color={colors.onPrimary} />
          <Text style={styles.buttonText}>Kiểm tra lại</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  container: { alignSelf: 'center', width: '100%', maxWidth: 520, paddingHorizontal: 24, paddingVertical: 24 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandMark: { padding: 9, borderRadius: 12, backgroundColor: colors.primary },
  brandName: { color: colors.text, fontSize: 17, fontWeight: '900', letterSpacing: 3.5 },
  hero: { marginTop: 64, marginBottom: 24 },
  accent: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.primary, marginBottom: 15 },
  heading: { color: colors.text, fontSize: 42, fontWeight: '800', letterSpacing: -1.5 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 23, padding: 18 },
  result: { flexDirection: 'row', alignItems: 'flex-start', gap: 13 },
  statusIcon: { width: 45, height: 45, borderRadius: 14, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  resultText: { flex: 1, gap: 4 },
  statusTitle: { color: colors.text, fontWeight: '700', fontSize: 16 },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  endpoint: { borderTopWidth: 1, borderColor: colors.border, marginTop: 17, paddingTop: 16, gap: 5 },
  label: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  url: { color: colors.text, fontSize: 14 },
  button: { minHeight: 52, marginTop: 17, paddingHorizontal: 16, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, backgroundColor: colors.primary },
  buttonMuted: { opacity: 0.65 },
  buttonText: { color: colors.onPrimary, fontWeight: '800', fontSize: 15 },
});
