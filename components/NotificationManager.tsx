import React, { useEffect, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { useNotification } from '@/hooks/useNotification';
import NotificationBanner from './NotificationBanner';

export default function NotificationManager() {
  const { notifications, dismissNotification } = useNotification();
  
  const handleDismissFirst = useCallback(() => {
    if (notifications.length > 0) {
      dismissNotification(notifications[0].id);
    }
  }, [notifications, dismissNotification]);
  
  if (notifications.length === 0) return null;
  
  return (
    <View style={styles.container}>
      <NotificationBanner 
        notification={notifications[0]} 
        onDismiss={handleDismissFirst} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
  },
});