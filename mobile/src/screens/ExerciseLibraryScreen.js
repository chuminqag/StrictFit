import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, FlatList, Keyboard, Modal, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { describeApiError } from '../api/client.mjs';
import { exerciseApi } from '../api/exercises.mjs';
import { ExerciseVisual } from '../components/ExerciseVisual';
import { Action, Choices, Heading, InlineError, Page, ui } from '../components/ui';
import { equipmentText, exerciseLabel, exerciseOptions } from '../constants/exercises';
import { colors } from '../theme/colors';

const filterFields = [
  ['muscleGroup', 'Nhóm cơ'],
  ['equipment', 'Thiết bị'],
  ['workoutType', 'Loại bài tập'],
  ['difficulty', 'Độ khó'],
];
const initialResult = { items: [], total: 0, status: 'loading' };

function FilterDialog({ filters, onApply, onClose }) {
  const [draft, setDraft] = useState(filters);

  function select(field, value) {
    setDraft((current) => {
      const next = { ...current };
      if (value) next[field] = value;
      else delete next[field];
      return next;
    });
  }

  return (
    <Modal animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <Page>
        <Heading title="Lọc bài tập" />
        <View style={ui.card}>
          {filterFields.map(([field, label]) => (
            <Choices
              key={field}
              label={label}
              items={[['', 'Tất cả'], ...exerciseOptions[field]]}
              isSelected={(value) => (draft[field] ?? '') === value}
              onSelect={(value) => select(field, value)}
            />
          ))}
        </View>
        <View style={ui.group}>
          <Action title="Áp dụng" onPress={() => onApply(draft)} />
          <Action title="Xóa bộ lọc" onPress={() => setDraft({})} secondary />
          <Action title="Đóng" onPress={onClose} secondary />
        </View>
      </Page>
    </Modal>
  );
}

function ExerciseRow({ exercise, onSelect }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onSelect(exercise.id)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <ExerciseVisual group={exercise.illustrationKey} />
      <View style={styles.rowText}>
        <Text style={styles.name}>{exercise.nameVi}</Text>
        <Text style={ui.muted}>{exercise.nameEn}</Text>
        <Text style={styles.group}>
          {exerciseLabel('muscleGroup', exercise.muscleGroup)} · {exerciseLabel('difficulty', exercise.difficulty)}
        </Text>
        <Text style={ui.muted} numberOfLines={2}>{equipmentText(exercise.equipment)}</Text>
      </View>
      <Ionicons name="chevron-forward-outline" size={18} color={colors.muted} />
    </Pressable>
  );
}

function ExerciseResults({ params, filtered, onClear, onSelect }) {
  const [result, setResult] = useState(initialResult);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setResult((current) => ({ ...current, status: 'loading' }));
    exerciseApi.list({ ...params, page }, controller.signal).then((response) => {
      if (controller.signal.aborted) return;
      setResult((current) => ({
        ...response,
        status: 'ready',
        items: page === 1 ? response.items : [...current.items, ...response.items],
      }));
    }).catch((error) => {
      if (controller.signal.aborted) return;
      setResult((current) => ({ ...current, status: 'error', message: describeApiError(error).message }));
    });
    return () => controller.abort();
  }, [params, page, attempt]);

  function retry() {
    setAttempt((value) => value + 1);
  }

  const busy = result.status === 'loading';
  const failed = result.status === 'error';

  if (result.items.length === 0) {
    return (
      <View style={styles.empty}>
        {busy ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
            <Text style={ui.muted}>Đang tải thư viện…</Text>
          </View>
        ) : null}
        {failed ? (
          <>
            <Text style={ui.subtitle}>Chưa tải được thư viện</Text>
            <InlineError message={result.message} />
            <Action title="Thử lại" onPress={retry} secondary />
          </>
        ) : null}
        {!busy && !failed ? (
          <>
            <Text style={ui.subtitle}>{filtered ? 'Không tìm thấy bài tập phù hợp' : 'Thư viện chưa có bài tập'}</Text>
            <Action title={filtered ? 'Xóa tìm kiếm và bộ lọc' : 'Tải lại'} onPress={filtered ? onClear : retry} secondary />
          </>
        ) : null}
      </View>
    );
  }

  return (
    <FlatList
      data={result.items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ExerciseRow exercise={item} onSelect={onSelect} />}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={<Text accessibilityLiveRegion="polite" style={styles.count}>{result.total} bài tập</Text>}
      ListFooterComponent={result.hasMore ? (
        <View style={styles.footer}>
          {failed ? <InlineError message={result.message} /> : null}
          <Action
            title={failed ? 'Thử tải lại' : 'Xem thêm'}
            busy={busy}
            secondary
            onPress={failed ? retry : () => setPage(result.page + 1)}
          />
        </View>
      ) : null}
    />
  );
}

export function ExerciseLibraryScreen({ navigation }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const params = useMemo(() => ({ q: query, ...filters }), [query, filters]);
  const filterCount = Object.keys(filters).length;

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  function clearSearch() {
    setSearch('');
    setQuery('');
  }

  function clearAll() {
    clearSearch();
    setFilters({});
  }

  function openDetails(id) {
    Keyboard.dismiss();
    navigation.navigate('ExerciseDetail', { id });
  }

  return (
    <SafeAreaView style={styles.page} edges={['left', 'right', 'bottom']}>
      <View style={styles.searchBar}>
        <View style={styles.searchField}>
          <Ionicons name="search-outline" size={19} color={colors.muted} />
          <TextInput
            accessibilityLabel="Tìm bài tập theo tên"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={80}
            onChangeText={setSearch}
            placeholder="Tìm theo tên Việt hoặc Anh"
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            selectionColor={colors.primary}
            style={styles.input}
            value={search}
          />
          {search ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Xóa từ khóa" onPress={clearSearch} hitSlop={8}>
              <Ionicons name="close-circle-outline" size={20} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={filterCount ? `Lọc bài tập, ${filterCount} bộ lọc đang bật` : 'Lọc bài tập'}
          onPress={() => {
            Keyboard.dismiss();
            setShowFilters(true);
          }}
          style={({ pressed }) => [styles.filter, filterCount > 0 && styles.filterActive, pressed && styles.pressed]}
        >
          <Ionicons name="options-outline" size={19} color={colors.primary} />
          <Text style={ui.accent}>{filterCount ? `Lọc · ${filterCount}` : 'Lọc'}</Text>
        </Pressable>
      </View>

      {filterCount ? (
        <View style={styles.activeFilters}>
          {filterFields.filter(([field]) => filters[field]).map(([field]) => (
            <Text key={field} style={styles.pill}>{exerciseLabel(field, filters[field])}</Text>
          ))}
        </View>
      ) : null}

      <ExerciseResults
        key={JSON.stringify(params)}
        params={params}
        filtered={Boolean(query || filterCount)}
        onClear={clearAll}
        onSelect={openDetails}
      />

      {showFilters ? (
        <FilterDialog
          filters={filters}
          onApply={(values) => {
            setFilters(values);
            setQuery(search.trim());
            setShowFilters(false);
          }}
          onClose={() => setShowFilters(false)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  searchBar: {
    flexDirection: 'row', gap: 9, alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8,
  },
  searchField: {
    flex: 1, flexDirection: 'row', minHeight: 50, gap: 9, alignItems: 'center',
    paddingHorizontal: 12, borderRadius: 13, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.surface,
  },
  input: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 9, minWidth: 0 },
  filter: {
    flexDirection: 'row', alignItems: 'center', minHeight: 50, gap: 5, paddingHorizontal: 10,
    borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.surface,
  },
  filterActive: { borderColor: colors.primary },
  activeFilters: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 6 },
  pill: {
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, overflow: 'hidden',
    backgroundColor: colors.onPrimary, color: colors.primary, fontSize: 13,
  },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 10 },
  count: { color: colors.muted, fontSize: 13, marginTop: 4 },
  row: {
    minHeight: 84, flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10,
    borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  rowText: { flex: 1, gap: 2 },
  pressed: { opacity: 0.68 },
  name: { color: colors.text, fontSize: 16, fontWeight: '800' },
  group: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  empty: { margin: 16, gap: 14, padding: 15, borderRadius: 18, backgroundColor: colors.surface },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  footer: { gap: 8, marginTop: 4 },
});
