import { useState } from 'react';
import { Text, View } from 'react-native';
import { describeApiError } from '../api/client.mjs';
import { Action, Field, Heading, InlineError, Page, ui } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';

export function AccountScreen() {
  const { session: { user }, saveAccount } = useAuth();
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [failure, setFailure] = useState({ fields: {} });
  const emailChanged = email.trim().toLowerCase() !== user.email;

  async function submit() {
    setBusy(true);
    setSaved(false);
    setFailure({ fields: {} });
    try {
      const account = await saveAccount({ fullName, email, currentPassword: emailChanged ? currentPassword : undefined });
      setFullName(account.fullName);
      setEmail(account.email);
      setCurrentPassword('');
      setSaved(true);
    } catch (error) {
      setFailure(describeApiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page safeTop={false}>
      <Heading title="Thông tin tài khoản" detail="Email là địa chỉ bạn dùng để đăng nhập StrictFit." />
      <View style={ui.card}>
        <Field
          label="Họ và tên" value={fullName} onChangeText={(value) => { setFullName(value); setSaved(false); }}
          autoComplete="name" error={failure.fields.fullName} editable={!busy}
        />
        <Field
          label="Email" value={email} onChangeText={(value) => { setEmail(value); setSaved(false); }}
          autoComplete="email" autoCapitalize="none" keyboardType="email-address"
          error={failure.fields.email} editable={!busy}
        />
        {emailChanged ? (
          <Field
            label="Mật khẩu hiện tại" value={currentPassword} onChangeText={setCurrentPassword}
            secureTextEntry autoComplete="current-password" error={failure.fields.currentPassword} editable={!busy}
          />
        ) : null}
        <InlineError message={failure.message} />
        {saved ? <Text accessibilityLiveRegion="polite" style={ui.accent}>Đã lưu thông tin tài khoản.</Text> : null}
        <Action title="Lưu thông tin" busy={busy} onPress={submit} />
      </View>
    </Page>
  );
}
