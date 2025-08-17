import { Tabs } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import { TabBarIcon } from '@/components/TabBarIcon';

export default function TabLayout() {
  const { isDarkMode } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#10B981',
        tabBarInactiveTintColor: isDarkMode ? '#9CA3AF' : '#6B7280',
        tabBarStyle: {
          backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: isDarkMode ? '#4B5563' : '#E5E7EB',
          paddingBottom: 2,
          paddingTop: 2,
          height: 55,
        },
        tabBarLabelStyle: {
          fontSize: 8,
          fontWeight: '500',
          marginTop: -2,
        },
        tabBarIconStyle: {
          marginBottom: -2,
        },

      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Customers',
          tabBarIcon: ({ size, color }) => (
            <TabBarIcon name="customers" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Transactions',
          tabBarIcon: ({ size, color }) => (
            <TabBarIcon name="transactions" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Reports',
          tabBarIcon: ({ size, color }) => (
            <TabBarIcon name="reports" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: 'Activity',
          tabBarIcon: ({ size, color }) => (
            <TabBarIcon name="activity" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ size, color }) => (
            <TabBarIcon name="profile" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}