import React from 'react';
import { Ionicons } from '@expo/vector-icons';

interface TabBarIconProps {
  name: string;
  color: string;
  size: number;
}

export function TabBarIcon({ name, color, size }: TabBarIconProps) {
  const getIconName = () => {
    switch (name) {
      case 'customers':
        return 'people';
      case 'transactions':
        return 'document-text';
      case 'reports':
        return 'bar-chart';
      case 'activity':
        return 'pulse';
      case 'profile':
        return 'person';
      default:
        return 'home';
    }
  };

  const iconName = getIconName();
  
  return (
    <Ionicons 
      name={iconName as any} 
      size={size} 
      color={color} 
    />
  );
}

