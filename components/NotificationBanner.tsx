import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Notification } from '@/types/khatabook';

interface NotificationBannerProps {
  notification: Notification;
  onDismiss: () => void;
}

export default function NotificationBanner({ notification, onDismiss }: NotificationBannerProps) {
  const [slideAnim] = useState(new Animated.Value(-100));

  const handleDismiss = useCallback(() => {
    Animated.timing(slideAnim, {
      toValue: -100,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      onDismiss();
    });
  }, [slideAnim, onDismiss]);

  // Start animation when component mounts
  useEffect(() => {
    // Start the animation
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
    
    // Auto dismiss after 5 seconds
    const timer = setTimeout(handleDismiss, 5000);
    return () => clearTimeout(timer);
  }, [slideAnim, handleDismiss]);

  const getIcon = () => {
    switch (notification.type) {
      case 'customer_added':
      case 'customer_updated':
        return <Ionicons name="person" size={16} />;
      case 'transaction_added':
        return <Ionicons name="card" size={16} />;
      case 'success':
        return <Ionicons name="checkmark-circle" size={16} />;
      case 'error':
        return <Ionicons name="alert-circle" size={16} />;
      default:
        return <Ionicons name="notifications" size={16} />;
    }
  };

  // Set background color based on notification type
  const getBackgroundColor = () => {
    switch (notification.type) {
      case 'success':
        return '#10B981'; // Green
      case 'error':
        return '#EF4444'; // Red
      default:
        return '#1F2937'; // Dark gray
    }
  };

  return (
    <Animated.View 
      style={[
        styles.container,
        { transform: [{ translateY: slideAnim }], backgroundColor: getBackgroundColor() }
      ]}
    >
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          {getIcon()}
        </View>
        <Text style={styles.message} numberOfLines={2}>
          {notification.message}
        </Text>
        <TouchableOpacity
          style={styles.dismissButton}
          onPress={handleDismiss}
        >
                      <Ionicons name="close" size={16} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    zIndex: 1000,
    borderRadius: 12,
    ...Platform.select({
      web: {
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.18)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: 4,
        },
        shadowOpacity: 0.18,
        shadowRadius: 16,
        elevation: 8,
      },
    }),
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  message: {
    flex: 1,
    fontSize: 14,
    color: '#FFFFFF',
    lineHeight: 18,
  },
  dismissButton: {
    padding: 4,
  },
});