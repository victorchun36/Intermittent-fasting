import React from 'react';
import { Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import TimerScreen from '../screens/TimerScreen';
import HistoryScreen from '../screens/HistoryScreen';
import StatsScreen from '../screens/StatsScreen';
import { COLORS } from '../constants/colors';

const Tab = createBottomTabNavigator();

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<string, { filled: IoniconsName; outline: IoniconsName; label: string }> = {
  Timer:   { filled: 'timer',       outline: 'timer-outline',       label: '计时' },
  History: { filled: 'list',        outline: 'list-outline',        label: '记录' },
  Stats:   { filled: 'stats-chart', outline: 'stats-chart-outline', label: '统计' },
};

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        const icons = TAB_ICONS[route.name];
        return {
          headerShown: false,
          tabBarStyle: {
            backgroundColor: COLORS.surface,
            borderTopColor: COLORS.border,
            borderTopWidth: 0.5,
            height: Platform.OS === 'ios' ? 84 : 64,
            paddingTop: 8,
            paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          },
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.textTertiary,
          tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
          tabBarLabel: icons?.label,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? icons.filled : icons.outline}
              size={24}
              color={color}
            />
          ),
        };
      }}
    >
      <Tab.Screen name="Timer" component={TimerScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Stats" component={StatsScreen} />
    </Tab.Navigator>
  );
}
