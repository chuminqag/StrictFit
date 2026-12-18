import { useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import { describeApiError } from '../api/client.mjs';
import { Action, Brand, Choices, Field, Heading, InlineError, Page, ui } from '../components/ui';
import { profileChoices, profileSteps } from '../constants/profile';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';

function makeDraft(profile) {
  return {
    sex: profile?.sex ?? '',
    age: String(profile?.age ?? ''),
    heightCm: String(profile?.heightCm ?? ''),
    currentWeightKg: String(profile?.currentWeightKg ?? ''),
    targetWeightKg: String(profile?.targetWeightKg ?? ''),
    goal: profile?.goal ?? '',
    level: profile?.level ?? '',
    sessionsPerWeek: String(profile?.sessionsPerWeek ?? 3),
    minutesPerSession: String(profile?.minutesPerSession ?? 45),
    location: profile?.location ?? 'home',
    equipment: profile?.equipment ?? [],
    timeZone: profile?.timeZone ?? 'Asia/Ho_Chi_Minh',
  };
}

function readNumber(input) {
  const value = input.trim().replace(',', '.');
  return /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : NaN;
}

function validateStep(step, draft) {
  const errors = {};
  for (const field of step.fields) {
    if (field.key === 'equipment') continue;
    const value = draft[field.key];
    if (field.min !== undefined) {
      const numerical = readNumber(value);
      if (!Number.isFinite(numerical) || numerical < field.min || numerical > field.max ||
          (field.integer && !Number.isInteger(numerical))) {
        errors[field.key] = `Nhập ${field.integer ? 'số nguyên' : 'số'} từ ${field.min} đến ${field.max}.`;
      }
    } else if (!value) {
      errors[field.key] = 'Chọn một phương án.';
    }
  }
  return errors;
}

function toPayload(draft) {
  const payload = { ...draft };
  for (const step of profileSteps) {
    for (const field of step.fields) {
      if (field.min !== undefined) payload[field.key] = readNumber(draft[field.key]);
    }
  }
  return payload;
}

export function ProfileFormScreen({ navigation, route }) {
  const { session, saveProfile, signOut } = useAuth();
  const editing = route.name === 'EditProfile';
  const [draft, setDraft] = useState(() => makeDraft(session.profile));
  const [stepIndex, setStepIndex] = useState(0);
  const [failure, setFailure] = useState({ fields: {} });
  const [busy, setBusy] = useState(false);

  const step = profileSteps[stepIndex];
  const isLastStep = stepIndex === profileSteps.length - 1;

  function setField(key, value) {
    setDraft((current) => ({ ...current, [key]: value }));
    if (failure.fields[key]) {
      setFailure((current) => ({ ...current, fields: { ...current.fields, [key]: undefined } }));
    }
  }

  function toggleEquipment(value) {
    const selected = draft.equipment.includes(value);
    setField('equipment', selected ? draft.equipment.filter((item) => item !== value) : [...draft.equipment, value]);
  }

  async function submit() {
    Keyboard.dismiss();
    const fields = validateStep(step, draft);
    if (Object.keys(fields).length) {
      setFailure({ fields });
      return;
    }
    setFailure({ fields: {} });

    if (!isLastStep) {
      setStepIndex((value) => value + 1);
      return;
    }

    setBusy(true);
    try {
      await saveProfile(toPayload(draft));
      if (editing) navigation.goBack();
    } catch (error) {
      const problem = describeApiError(error);
      setFailure(problem);
      const firstError = profileSteps.findIndex(({ fields: stepFields }) =>
        stepFields.some(({ key }) => problem.fields[key]));
      if (firstError >= 0) setStepIndex(firstError);
    } finally {
      setBusy(false);
    }
  }

  async function leaveSetup() {
    setBusy(true);
    try {
      await signOut();
    } catch {
      setFailure({ fields: {}, message: 'Thiết bị chưa xóa được phiên. Thử lại.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page key={stepIndex} safeTop={!editing}>
      {!editing ? <Brand /> : null}
      <View style={ui.group}>
        <Text style={ui.accent}>Bước {stepIndex + 1} / {profileSteps.length}</Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${((stepIndex + 1) / profileSteps.length) * 100}%` }]} />
        </View>
      </View>
      <Heading title={step.title} detail={step.detail} />
      <View style={ui.card}>
        {step.fields.map(({ key, label, min, integer }) => (
          min !== undefined ? (
            <Field
              key={key} label={label} value={draft[key]} editable={!busy}
              keyboardType={integer ? 'number-pad' : 'decimal-pad'}
              onChangeText={(value) => setField(key, value)} error={failure.fields[key]}
            />
          ) : (
            <Choices
              key={key} label={label} items={profileChoices[key]}
              isSelected={(value) => key === 'equipment' ? draft.equipment.includes(value) : draft[key] === value}
              disabled={busy}
              onSelect={(value) => {
                if (key === 'equipment') toggleEquipment(value);
                else setField(key, value);
              }}
              error={failure.fields[key]}
            />
          )
        ))}
      </View>
      <InlineError message={failure.message} />
      <View style={ui.group}>
        <Action title={isLastStep ? 'Lưu hồ sơ' : 'Tiếp tục'} onPress={submit} busy={busy} icon="arrow-forward" />
        {stepIndex > 0 ? (
          <Action
            secondary disabled={busy} title="Quay lại" onPress={() => {
              setFailure({ fields: {} });
              setStepIndex((value) => value - 1);
            }}
          />
        ) : null}
        {!editing && stepIndex === 0 ? (
          <Action secondary disabled={busy} title="Đăng xuất" onPress={leaveSetup} />
        ) : null}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  track: { height: 5, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary },
});
