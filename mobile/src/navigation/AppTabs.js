import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';
import { HomeScreen } from '../screens/HomeScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { ProgressScreen } from '../screens/ProgressScreens';
import { WorkoutCalendarScreen } from '../screens/WorkoutCalendarScreen';
import { WorkoutPlansScreen } from '../screens/WorkoutPlanScreens';
import { colors } from '../theme/colors';

const Tabs = createBottomTabNavigator();

const destinations = [
  { name: 'Home', title: 'Trang chủ', icon: 'home', screen: HomeScreen },
  { name: 'DisciplineSchedule', title: 'Lịch tập', icon: 'calendar', screen: WorkoutCalendarScreen },
  { name: 'WorkoutPlans', title: 'Giáo án', icon: 'clipboard', screen: WorkoutPlansScreen },
  { name: 'Progress', title: 'Tiến độ', icon: 'stats-chart', screen: ProgressScreen },
  { name: 'Profile', title: 'Cá nhân', icon: 'person-circle', screen: ProfileScreen },
];

export function AppTabs() {
  return (
    <Tabs.Navigator backBehavior="history" screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.muted,
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      tabBarHideOnKeyboard: true,
    }}>
      {destinations.map(({ name, title, icon, screen }) => (
        <Tabs.Screen key={name} name={name} component={screen} options={{
          title,
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? icon : icon + '-outline'} color={color} size={size} />
          ),
        }} />
      ))}
    </Tabs.Navigator>
  );
}
