import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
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
          paddingBottom: Platform.OS === 'web' ? 4 : 6,
          paddingTop: Platform.OS === 'web' ? 4 : 6,
          height: Platform.OS === 'web' ? 60 : 65,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: -2,
          },
          shadowOpacity: 0.1,
          shadowRadius: 4,
        },
        tabBarLabelStyle: {
          fontSize: Platform.OS === 'web' ? 10 : 11,
          fontWeight: '600',
          marginTop: Platform.OS === 'web' ? 0 : 2,
          textAlign: 'center',
        },
        tabBarIconStyle: {
          marginBottom: Platform.OS === 'web' ? 0 : 2,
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