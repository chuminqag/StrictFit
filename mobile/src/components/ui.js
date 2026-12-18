import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

export function Page({ children, safeTop = true, tab = false }) {
  const edges = tab ? ['top', 'left', 'right'] : safeTop ? undefined : ['left', 'right', 'bottom'];
  return (
    <SafeAreaView style={styles.page} edges={edges}>
      <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Brand() {
  return (
    <View style={styles.brand}>
      <View style={styles.mark}>
        <Ionicons name="barbell-outline" size={24} color={colors.onPrimary} />
      </View>
      <Text style={styles.brandText}>STRICTFIT</Text>
    </View>
  );
}

export function Heading({ title, detail }) {
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={ui.title}>{title}</Text>
      {detail ? <Text style={ui.muted}>{detail}</Text> : null}
    </View>
  );
}

export function Action({ title, onPress, busy = false, disabled = false, secondary = false, icon }) {
  const inactive = busy || disabled;
  const tint = secondary ? colors.text : colors.onPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        secondary && styles.secondary,
        (pressed || inactive) && styles.dim,
      ]}
    >
      {busy ? <ActivityIndicator size="small" color={tint} /> : null}
      {icon && !busy ? <Ionicons name={icon} size={19} color={tint} /> : null}
      <Text style={[styles.actionText, { color: tint }]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, error, ...props }) {
  return (
    <View style={styles.field}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        selectionColor={colors.primary}
        style={[styles.input, error && styles.invalid]}
        {...props}
      />
      <InlineError message={error} />
    </View>
  );
}

export function InlineError({ message }) {
  if (!message) return null;
  return <Text accessibilityLiveRegion="polite" style={styles.error}>{message}</Text>;
}

export function Choices({ label, items, onSelect, isSelected, error, disabled = false }) {
  return (
    <View style={styles.field}>
      <Text style={ui.label}>{label}</Text>
      <View style={styles.choices}>
        {items.map(([value, title]) => {
          const selected = isSelected(value);
          return (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onSelect(value)}
              style={[styles.choice, selected && styles.choiceActive]}
            >
              <Text style={[styles.choiceText, selected && styles.choiceTextActive]}>{title}</Text>
            </Pressable>
          );
        })}
      </View>
      <InlineError message={error} />
    </View>
  );
}

export const ui = StyleSheet.create({
  title: { color: colors.text, fontSize: 37, fontWeight: '900', letterSpacing: -1.2 },
  subtitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  label: { color: colors.text, fontSize: 14, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  card: {
    backgroundColor: colors.surface, borderRadius: 20, borderColor: colors.border,
    borderWidth: 1, padding: 17, gap: 14,
  },
  group: { gap: 12 },
  accent: { color: colors.primary, fontWeight: '800' },
});

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: {
    alignSelf: 'center', width: '100%', maxWidth: 540,
    paddingHorizontal: 24, paddingVertical: 25, gap: 21,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'flex-start' },
  mark: { padding: 9, borderRadius: 12, backgroundColor: colors.primary },
  brandText: { color: colors.text, fontSize: 17, fontWeight: '900', letterSpacing: 3.5 },
  heading: { gap: 7 },
  field: { gap: 7 },
  input: {
    minHeight: 52, borderRadius: 12, padding: 13, fontSize: 16, color: colors.text,
    backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border,
  },
  invalid: { borderColor: colors.error },
  error: { color: colors.error, fontSize: 13, lineHeight: 18 },
  action: {
    minHeight: 51, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: colors.primary, borderWidth: 1, borderColor: colors.primary,
  },
  actionText: { fontSize: 15, fontWeight: '800', flexShrink: 1, textAlign: 'center' },
  secondary: { backgroundColor: colors.surface, borderColor: colors.border },
  dim: { opacity: 0.65 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  choice: {
    minHeight: 46, justifyContent: 'center', borderRadius: 11, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 11, paddingVertical: 8,
  },
  choiceActive: { borderColor: colors.primary, backgroundColor: colors.onPrimary },
  choiceText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  choiceTextActive: { color: colors.primary },
});
