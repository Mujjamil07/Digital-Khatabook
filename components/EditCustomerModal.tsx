import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
// import { 
//   X,
// } from 'lucide-react-native';
import Icon from "react-native-vector-icons/MaterialIcons";

import { useTheme } from '@/hooks/useTheme';
import { Customer } from '@/types/khatabook';

interface EditCustomerModalProps {
  visible: boolean;
  onClose: () => void;
  onCustomerUpdated: () => void;
  customer: Customer | null;
  onUpdateCustomer: (
    customerId: string,
    updates: Partial<Customer>
  ) => Promise<{ success: boolean; error?: string }>;
}

export default function EditCustomerModal({
  visible,
  onClose,
  onCustomerUpdated,
  customer,
  onUpdateCustomer,
}: EditCustomerModalProps) {
  const { isDarkMode } = useTheme();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (customer) {
      setName(customer.name);
      setPhone(customer.phone || '');
    }
  }, [customer]);

  const handleUpdateCustomer = async () => {
    if (!customer) {
      Alert.alert('Error', 'No customer to update');
      return;
    }

    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a customer name');
      return;
    }

    setLoading(true);
    try {
      const result = await onUpdateCustomer(customer.id, {
        name: name.trim(),
        phone: phone.trim(),
      });

      if (result.success) {
        Alert.alert('Success', 'Customer updated successfully');
        onCustomerUpdated();
        onClose();
      } else {
        Alert.alert('Error', result.error || 'Failed to update customer');
      }
    } catch (error) {
      console.error('Error updating customer:', error);
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
      borderRadius: 12,
      padding: 24,
      width: '90%',
      maxWidth: 400,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    closeButton: {
      padding: 4,
    },
    formGroup: {
      marginBottom: 16,
    },
    label: {
      fontSize: 14,
      fontWeight: '500',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      marginBottom: 8,
    },
    input: {
      borderWidth: 1,
      borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 12,
      fontSize: 16,
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    updateButton: {
      backgroundColor: loading ? '#6B7280' : '#10B981',
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
      marginTop: 20,
    },
    updateButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
  });

  if (!customer) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Customer</Text>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <X size={24} />
            </TouchableOpacity>
          </View>

          {/* Name */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter customer name"
              placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
              value={name}
              onChangeText={setName}
            />
          </View>

          {/* Phone */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter phone number"
              placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>

          <TouchableOpacity
            style={styles.updateButton}
            onPress={handleUpdateCustomer}
            disabled={loading}
          >
            <Text style={styles.updateButtonText}>
              {loading ? 'Updating...' : 'Update Customer'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
