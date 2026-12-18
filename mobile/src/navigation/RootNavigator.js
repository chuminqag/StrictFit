import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { AppTabs } from './AppTabs';
import { AccountScreen } from '../screens/AccountScreen';
import { LoginScreen, RegisterScreen } from '../screens/AuthScreens';
import { ConnectionScreen } from '../screens/ConnectionScreen';
import { DisciplineRulesScreen } from '../screens/DisciplineRulesScreen';
import { DisciplineDayScreen } from '../screens/DisciplineScheduleScreens';

import { WorkoutExecutionScreen } from '../screens/WorkoutExecutionScreen';
import { WorkoutHistoryScreen } from '../screens/WorkoutHistoryScreen';
import { ExerciseDetailScreen } from '../screens/ExerciseDetailScreen';
import { ExerciseLibraryScreen } from '../screens/ExerciseLibraryScreen';
import { ProfileFormScreen } from '../screens/ProfileFormScreen';
import { WeightHistoryScreen } from '../screens/ProgressScreens';
import { PlanDetailsScreen, PlanGeneratorScreen, PlanHistoryScreen } from '../screens/WorkoutPlanScreens';
import { SessionScreen } from '../screens/SessionScreen';
import { colors } from '../theme/colors';

const Stack = createNativeStackNavigator();
const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors, primary: colors.primary, background: colors.background,
    card: colors.background, text: colors.text, border: colors.border,
  },
};

export function RootNavigator() {
  const { session } = useAuth();
  if (session.status === 'loading' || session.status === 'unavailable') {
    return <SessionScreen />;
  }

  const signedIn = session.status === 'authenticated';
  const mode = signedIn ? (session.profile ? 'profile' : 'setup') : 'credentials';

  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator key={mode} screenOptions={{ headerTintColor: colors.primary }}>
        {mode === 'credentials' ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          </>
        ) : null}
        {mode === 'setup' ? (
          <Stack.Screen name="Setup" component={ProfileFormScreen} options={{ headerShown: false }} />
        ) : null}
        {mode === 'profile' ? (
          <>
            <Stack.Screen name="Main" component={AppTabs} options={{ headerShown: false }} />
            <Stack.Screen name="WeightHistory" component={WeightHistoryScreen} options={{ title: 'Cân nặng' }} />
            <Stack.Screen name="EditProfile" component={ProfileFormScreen} options={{ title: 'Chỉnh sửa hồ sơ' }} />
            <Stack.Screen name="Account" component={AccountScreen} options={{ title: 'Tài khoản' }} />
            <Stack.Screen name="ExerciseLibrary" component={ExerciseLibraryScreen} options={{ title: 'Thư viện bài tập' }} />
            <Stack.Screen name="ExerciseDetail" component={ExerciseDetailScreen} options={{ title: 'Chi tiết bài tập' }} />

            <Stack.Screen name="PlanGenerator" component={PlanGeneratorScreen} options={{ title: 'Tạo giáo án' }} />
            <Stack.Screen name="PlanDetails" component={PlanDetailsScreen} options={{ title: 'Chi tiết giáo án' }} />
            <Stack.Screen name="PlanHistory" component={PlanHistoryScreen} options={{ title: 'Lịch sử' }} />
            <Stack.Screen name="DisciplineRules" component={DisciplineRulesScreen} options={{ title: 'Quy tắc' }} />

            <Stack.Screen name="DisciplineDay" component={DisciplineDayScreen} options={{ title: 'Ngày tập' }} />
            <Stack.Screen name="WorkoutExecution" component={WorkoutExecutionScreen} options={{ title: 'Thực hiện buổi tập' }} />
            <Stack.Screen name="WorkoutHistory" component={WorkoutHistoryScreen} options={{ title: 'Nhật ký' }} />
          </>
        ) : null}
        <Stack.Screen name="Connection" component={ConnectionScreen} options={{ title: 'Kết nối' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
