import { useCallback, useState } from 'react';
import { Alert, Modal, Text, View } from 'react-native';
import { describeApiError, isUnauthorized } from '../api/client.mjs';
import { ruleApi } from '../api/discipline.mjs';
import { ResourceStatus } from '../components/ResourceStatus';
import { Action, Choices, Field, Heading, InlineError, Page, ui } from '../components/ui';
import { dayOptions, allowedDaysText } from '../constants/discipline';
import { workoutLabels } from '../constants/plans';
import { useAuth } from '../contexts/AuthContext';
import { useSessionResource } from '../hooks/useSessionResource';

const workouts = [['strength', 'Sức mạnh'], ['cardio', 'Cardio']];
const activation = [[true, 'Đang bật'], [false, 'Đang tắt']];

function ruleDraft(rule, effective) {
  const type = rule?.workoutType ?? 'strength';
  const current = rule ?? effective.find(({ workoutType }) => workoutType === type);
  return {
    name: rule?.name ?? '', workoutType: type, allowedDays: [...current.allowedDays],
    min: String(current.minSessionsPerWeek), max: String(current.maxSessionsPerWeek),
    isActive: rule?.isActive ?? true,
  };
}

function RulesForm({ editing, effective, onClose, onSave, onRemove }) {
  const { retrySession } = useAuth();
  const [draft, setDraft] = useState(() => ruleDraft(editing, effective));
  const [failure, setFailure] = useState({ fields: {} });
  const [busy, setBusy] = useState(false);

  function set(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function selectType(type) {
    if (type === draft.workoutType) return;
    const current = effective.find(({ workoutType }) => workoutType === type);
    setDraft((previous) => ({
      ...previous, workoutType: type, allowedDays: [...current.allowedDays],
      min: String(current.minSessionsPerWeek), max: String(current.maxSessionsPerWeek),
    }));
  }

  function toggleDay(day) {
    setDraft((current) => ({
      ...current,
      allowedDays: current.allowedDays.includes(day)
        ? current.allowedDays.filter((value) => value !== day)
        : [...current.allowedDays, day],
    }));
  }

  async function run(action) {
    setBusy(true);
    setFailure({ fields: {} });
    try {
      await action();
    } catch (error) {
      if (isUnauthorized(error)) retrySession();
      else setFailure(describeApiError(error));
    } finally {
      setBusy(false);
    }
  }

  function save() {
    const min = draft.min.trim();
    const max = draft.max.trim();
    if (!/^[0-7]$/.test(min) || !/^[0-7]$/.test(max)) {
      setFailure({ message: 'Nhập số buổi tối thiểu và tối đa từ 0 đến 7.', fields: {} });
      return;
    }
    run(() => onSave({
      name: draft.name, workoutType: draft.workoutType, allowedDays: draft.allowedDays,
      minSessionsPerWeek: Number(min), maxSessionsPerWeek: Number(max), isActive: draft.isActive,
    }));
  }

  function remove() {
    Alert.alert('Xóa quy tắc', `Xóa quy tắc “${editing.name}” khỏi cấu hình của bạn?`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => run(onRemove) },
    ]);
  }

  return (
    <Modal animationType="slide" presentationStyle="fullScreen" onRequestClose={() => { if (!busy) onClose(); }}>
      <Page>
        <Heading title={editing ? 'Chỉnh quy tắc' : 'Thêm quy tắc'} />
        <View style={ui.card}>
          <Field
            label="Tên quy tắc" value={draft.name} onChangeText={(value) => set('name', value)}
            maxLength={80} editable={!busy} error={failure.fields.name}
          />
          <Choices
            label="Loại buổi" items={workouts} isSelected={(type) => type === draft.workoutType}
            onSelect={selectType} disabled={busy} error={failure.fields.workoutType}
          />
          <Choices
            label="Ngày được phép" items={dayOptions} isSelected={(day) => draft.allowedDays.includes(day)}
            onSelect={toggleDay} disabled={busy} error={failure.fields.allowedDays}
          />
          <Field
            label="Số buổi tối thiểu / tuần" value={draft.min} onChangeText={(value) => set('min', value)}
            keyboardType="number-pad" editable={!busy} error={failure.fields.minSessionsPerWeek}
          />
          <Field
            label="Số buổi tối đa / tuần" value={draft.max} onChangeText={(value) => set('max', value)}
            keyboardType="number-pad" editable={!busy} error={failure.fields.maxSessionsPerWeek}
          />
          <Choices
            label="Áp dụng" items={activation} isSelected={(status) => status === draft.isActive}
            onSelect={(value) => set('isActive', value)} disabled={busy}
          />
        </View>
        <InlineError message={failure.message} />
        <Action title="Lưu quy tắc" busy={busy} onPress={save} />
        {editing ? <Action secondary title="Xóa quy tắc" disabled={busy} onPress={remove} /> : null}
        <Action secondary title="Đóng" disabled={busy} onPress={onClose} />
      </Page>
    </Modal>
  );
}

export function DisciplineRulesScreen({ navigation }) {
  const { session: { token } } = useAuth();
  const load = useCallback((signal) => ruleApi.list(token, signal), [token]);
  const resource = useSessionResource(load);
  const [form, setForm] = useState(null);
  const data = resource.value;

  async function save(values) {
    if (form.rule) await ruleApi.update(token, form.rule.id, values);
    else await ruleApi.create(token, values);
    setForm(null);
    resource.retry();
  }

  async function remove() {
    await ruleApi.remove(token, form.rule.id);
    setForm(null);
    resource.retry();
  }

  return (
    <Page safeTop={false}>
      <Heading title="Quy tắc kỷ luật" detail="Quy tắc đang bật quyết định các ngày và số buổi có thể xếp lịch." />
      {resource.status !== 'ready' ? <ResourceStatus resource={resource} loadingText="Đang tải quy tắc…" /> : (
        <>
          <View style={ui.card}>
            <Text style={ui.subtitle}>Đang áp dụng</Text>
            {data.effective.map((rule) => (
              <View style={ui.group} key={rule.workoutType}>
                <Text style={ui.label}>{workoutLabels[rule.workoutType]} · {rule.usesDefaults ? 'Mặc định' : 'Cá nhân'}</Text>
                <Text style={ui.muted}>{allowedDaysText(rule.allowedDays)}</Text>
                <Text style={ui.muted}>{rule.minSessionsPerWeek}–{rule.maxSessionsPerWeek} buổi mỗi tuần</Text>
              </View>
            ))}
            <Text style={ui.accent}>Ít nhất {data.minRestDays} ngày nghỉ mỗi tuần</Text>
          </View>
          {data.profileIssue ? (
            <View style={ui.card}>
              <Text style={ui.label}>Hồ sơ và quy tắc chưa khớp</Text>
              <InlineError message={data.profileIssue} />
              <Action secondary title="Chỉnh hồ sơ" onPress={() => navigation.navigate('EditProfile')} />
            </View>
          ) : null}
          <Action title="Thêm quy tắc" icon="add-outline" onPress={() => setForm({ rule: null })} />

          <Text style={ui.subtitle}>Quy tắc của bạn</Text>
          {data.items.length === 0 ? <Text style={ui.muted}>Bạn đang dùng các quy tắc mặc định.</Text> : null}
          {data.items.map((rule) => (
            <View style={ui.card} key={rule.id}>
              <Text style={ui.label}>{rule.name}</Text>
              <Text style={rule.isActive ? ui.accent : ui.muted}>{workoutLabels[rule.workoutType]} · {rule.isActive ? 'Đang bật' : 'Đang tắt'}</Text>
              <Text style={ui.muted}>{allowedDaysText(rule.allowedDays)}</Text>
              <Text style={ui.muted}>{rule.minSessionsPerWeek}–{rule.maxSessionsPerWeek} buổi mỗi tuần</Text>
              <Action secondary title="Chỉnh quy tắc" onPress={() => setForm({ rule })} />
            </View>
          ))}
          {form ? <RulesForm editing={form.rule} effective={data.effective} onClose={() => setForm(null)} onSave={save} onRemove={remove} /> : null}
        </>
      )}
    </Page>
  );
}
