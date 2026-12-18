import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action, Brand, Heading, InlineError, ui } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';

export function SessionScreen() {
  const { session, retrySession, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function removeSession() {
    setBusy(true);
    try {
      await signOut();
    } catch {
      setMessage('Thiết bị chưa xóa được phiên. Thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.content}>
        <Brand />
        {session.status === 'loading' ? (
          <View accessibilityLiveRegion="polite" style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
            <Text style={ui.muted}>Đang kiểm tra phiên đăng nhập…</Text>
          </View>
        ) : (
          <>
            <Heading title="Chưa khôi phục được phiên" detail={session.message} />
            <InlineError message={message} />
            <Action title="Thử lại" onPress={retrySession} disabled={busy} icon="refresh-outline" />
            <Action title="Về đăng nhập" onPress={removeSession} busy={busy} secondary />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background, justifyContent: 'center' },
  content: { alignSelf: 'center', width: '100%', maxWidth: 480, padding: 24, gap: 21 },
  loading: { flexDirection: 'row', gap: 10, alignItems: 'center' },
});
