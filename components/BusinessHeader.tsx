import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useUserBusinesses } from '@/hooks/useUserBusinesses';
import { User } from '@/types/khatabook';

interface BusinessHeaderProps {
  user: User;
  onBusinessSwitch?: () => void;
}

export default function BusinessHeader({ user, onBusinessSwitch }: BusinessHeaderProps) {
  const { getCurrentBusiness } = useUserBusinesses(user);
  const { isDarkMode } = useTheme();

  const currentBusiness = getCurrentBusiness();

  const styles = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 12,
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#4B5563' : '#E5E7EB',
    },
    businessInfo: {
      flex: 1,
      marginLeft: 12,
    },
    businessName: {
      fontSize: 16,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      marginBottom: 2,
    },
    businessRole: {
      fontSize: 12,
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
    },
    switchButton: {
      padding: 4,
    },
  });

  if (!currentBusiness) {
    return null;
  }

  return (
    <TouchableOpacity style={styles.container} onPress={onBusinessSwitch}>
      <Ionicons name="business-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
      <View style={styles.businessInfo}>
        <Text style={styles.businessName} numberOfLines={1}>
          <Text>{currentBusiness.businessName}</Text>
        </Text>
        <Text style={styles.businessRole}>
          <Text>{currentBusiness.role === 'owner' ? 'Owner' : 'Partner'}</Text>
        </Text>
      </View>
      <TouchableOpacity style={styles.switchButton}>
        <Ionicons name="chevron-down" size={16} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}