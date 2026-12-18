import { useState } from 'react';
import { Text, View } from 'react-native';
import { describeApiError } from '../api/client.mjs';
import { Action, Brand, Field, Heading, InlineError, Page, ui } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';

function CredentialsScreen({ navigation, register }) {
  const { signIn, signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState({ fields: {} });

  async function submit() {
    if (register && password !== confirmPassword) {
      setFailure({ fields: { confirmPassword: 'Hai mật khẩu chưa khớp.' } });
      return;
    }

    setFailure({ fields: {} });
    setBusy(true);
    try {
      if (register) await signUp({ fullName, email, password });
      else await signIn({ email, password });
    } catch (error) {
      setFailure(describeApiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page>
      <Brand />
      <Heading
        title={register ? 'Tạo tài khoản' : 'Đăng nhập'}
        detail={register
          ? 'Tạo tài khoản để thiết lập mục tiêu và lưu hồ sơ tập luyện.'
          : 'Dùng tài khoản StrictFit để tiếp tục hồ sơ tập luyện.'}
      />
      <View style={ui.card}>
        {register ? (
          <Field
            label="Họ và tên" value={fullName} onChangeText={setFullName}
            autoComplete="name" error={failure.fields.fullName} editable={!busy}
          />
        ) : null}
        <Field
          label="Email" value={email} onChangeText={setEmail}
          autoComplete="email" autoCapitalize="none" keyboardType="email-address"
          error={failure.fields.email} editable={!busy}
        />
        <Field
          label="Mật khẩu" value={password} onChangeText={setPassword} secureTextEntry
          autoComplete={register ? 'new-password' : 'current-password'}
          error={failure.fields.password} editable={!busy}
        />
        {register ? (
          <Field
            label="Nhập lại mật khẩu" value={confirmPassword} onChangeText={setConfirmPassword}
            autoComplete="new-password" secureTextEntry
            error={failure.fields.confirmPassword} editable={!busy}
          />
        ) : null}
        {register ? <Text style={ui.muted}>Dùng mật khẩu ít nhất 8 ký tự.</Text> : null}
        <InlineError message={failure.message} />
        <Action title={register ? 'Đăng ký' : 'Đăng nhập'} busy={busy} onPress={submit} icon="arrow-forward" />
      </View>
      <View style={ui.group}>
        <Action
          secondary disabled={busy}
          title={register ? 'Về đăng nhập' : 'Tạo tài khoản mới'}
          onPress={() => register ? navigation.goBack() : navigation.navigate('Register')}
        />
        <Action
          secondary disabled={busy} title="Kiểm tra kết nối" icon="wifi-outline"
          onPress={() => navigation.navigate('Connection')}
        />
      </View>
    </Page>
  );
}

export function LoginScreen({ navigation }) {
  return <CredentialsScreen navigation={navigation} register={false} />;
}

export function RegisterScreen({ navigation }) {
  return <CredentialsScreen navigation={navigation} register />;
}
