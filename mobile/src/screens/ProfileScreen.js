import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Action, Brand, Heading, InlineError, Page, ui } from '../components/ui';
import { choiceLabel } from '../constants/profile';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';

const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

function Metric({ label, value, unit }) {
  return (
    <View style={styles.metric}>
      <Text style={ui.muted}>{label}</Text>
      <Text style={styles.metricValue}>{value === null ? '—' : numberFormat.format(value)}</Text>
      {value !== null && unit ? <Text style={ui.muted}>{unit}</Text> : null}
    </View>
  );
}

function SummaryLine({ label, children }) {
  return (
    <View style={styles.line}>
      <Text style={[ui.muted, styles.half]}>{label}</Text>
      <Text style={[ui.label, styles.lineValue]}>{children}</Text>
    </View>
  );
}

export function ProfileScreen({ navigation }) {
  const { session: { user, profile }, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const { metrics } = profile;
  const { weightTimeline: range } = metrics;

  async function leaveSession() {
    setBusy(true);
    setMessage('');
    try {
      await signOut();
    } catch {
      setMessage('Thiết bị chưa xóa được phiên. Thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page tab>
      <Brand />
      <Heading title={user.fullName} detail={user.email} />
      <Action
        secondary title="Thư viện bài tập" icon="barbell-outline"
        onPress={() => navigation.navigate('ExerciseLibrary')} disabled={busy}
      />
      <View style={ui.card}>
        <Text style={ui.subtitle}>Thể trạng</Text>
        <Text style={styles.weight}>
          {numberFormat.format(profile.currentWeightKg)} <Text style={ui.muted}>kg hiện tại</Text>
        </Text>
        <SummaryLine label="Cân nặng ban đầu">{numberFormat.format(profile.initialWeightKg)} kg</SummaryLine>
        <SummaryLine label="Mục tiêu">{numberFormat.format(profile.targetWeightKg)} kg</SummaryLine>
        <Text style={ui.label}>
          {range.maxWeeks === 0
            ? 'Cân nặng hiện tại bằng mục tiêu'
            : `Khoảng ${range.minWeeks}–${range.maxWeeks} tuần theo kịch bản tham khảo`}
        </Text>
        {range.maxWeeks > 0 ? (
          <Text style={ui.muted}>
            Giả định cân nặng thay đổi {numberFormat.format(range.rateMinKgPerWeek)}–{numberFormat.format(range.rateMaxKgPerWeek)} kg mỗi tuần. Mức thay đổi lượng mỡ có thể khác.
          </Text>
        ) : null}
      </View>

      <View style={ui.card}>
        <Text style={ui.subtitle}>Chỉ số tham khảo</Text>
        <View style={styles.metricRow}>
          <Metric label="BMI" value={metrics.bmi} />
          <Metric label="BMR" value={metrics.bmr} unit="kcal/ngày" />
          <Metric label="TDEE" value={metrics.tdee} unit="kcal/ngày" />
        </View>
        <Text style={ui.muted}>
          {metrics.bmr === null
            ? 'Bạn có thể cung cấp giới tính để ước tính BMR và TDEE.'
            : 'BMR ước tính năng lượng lúc nghỉ. TDEE dựa trên tần suất tập dự kiến.'}
          {' '}Các số liệu dùng để tham khảo.
        </Text>
      </View>

      <View style={ui.card}>
        <Text style={ui.subtitle}>Điều kiện tập luyện</Text>
        <SummaryLine label="Mục tiêu">{choiceLabel('goal', profile.goal)}</SummaryLine>
        <SummaryLine label="Trình độ">{choiceLabel('level', profile.level)}</SummaryLine>
        <SummaryLine label="Thời gian">{profile.sessionsPerWeek} buổi/tuần · {profile.minutesPerSession} phút</SummaryLine>
        <SummaryLine label="Nơi tập">{choiceLabel('location', profile.location)}</SummaryLine>
        <SummaryLine label="Thiết bị">
          {profile.equipment.map((item) => choiceLabel('equipment', item)).join(', ') || 'Trọng lượng cơ thể'}
        </SummaryLine>
      </View>

      <View style={ui.group}>
        <Action title="Chỉnh sửa hồ sơ" icon="create-outline" onPress={() => navigation.navigate('EditProfile')} disabled={busy} />
        <Action secondary title="Thông tin tài khoản" onPress={() => navigation.navigate('Account')} disabled={busy} />
        <Action secondary title="Kiểm tra kết nối" onPress={() => navigation.navigate('Connection')} disabled={busy} />
        <Action secondary title="Đăng xuất" onPress={leaveSession} busy={busy} />
        <InlineError message={message} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  weight: { color: colors.primary, fontSize: 39, fontWeight: '900', letterSpacing: -0.8 },
  line: { flexDirection: 'row', gap: 10, justifyContent: 'space-between' },
  half: { flex: 1 },
  lineValue: { flex: 1.5, textAlign: 'right' },
  metricRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  metric: { minWidth: 70, flex: 1, backgroundColor: colors.background, borderRadius: 12, padding: 8, gap: 4 },
  metricValue: { color: colors.text, fontSize: 20, fontWeight: '800' },
});
