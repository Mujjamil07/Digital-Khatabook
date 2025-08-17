import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { Transaction } from '@/types/khatabook';

interface EditTransactionModalProps {
  visible: boolean;
  onClose: () => void;
  onTransactionUpdated: () => void;
  transaction: Transaction | null;
  onUpdateTransaction: (
    transactionId: string,
    updates: {
      amount?: number;
      quantity?: number;
      type?: 'credit' | 'debit';
      description?: string;
      date?: string;
    }
  ) => Promise<{ success: boolean; error?: string }>;
}

export default function EditTransactionModal({
  visible,
  onClose,
  onTransactionUpdated,
  transaction,
  onUpdateTransaction,
}: EditTransactionModalProps) {
  console.log('🔍 DEBUG: EditTransactionModal rendered with:', { visible, transaction: transaction?.id });
  const { isDarkMode } = useTheme();
  const [amount, setAmount] = useState('');
  const [quantity, setQuantity] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'credit' | 'debit'>('credit');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  // Safe input handlers
  const handleAmountChange = (text: string) => {
    // Allow only numbers and decimal point
    const cleanText = text.replace(/[^0-9.]/g, '');
    // Prevent multiple decimal points
    const parts = cleanText.split('.');
    if (parts.length > 2) {
      return;
    }
    setAmount(cleanText);
  };

  const handleQuantityChange = (text: string) => {
    // Allow only numbers
    const cleanText = text.replace(/[^0-9]/g, '');
    setQuantity(cleanText);
  };

  useEffect(() => {
    console.log('🔍 DEBUG: EditTransactionModal useEffect triggered with transaction:', transaction?.id);
    if (transaction) {
      setAmount(transaction.amount.toString());
      setQuantity(transaction.quantity ? transaction.quantity.toString() : '');
      setDescription(transaction.description || '');
      setType(transaction.type);
      // Use date field if available, otherwise use createdAt
      const transactionDate = transaction.date || transaction.createdAt;
      setDate(new Date(transactionDate));
      console.log('🔍 DEBUG: Transaction data initialized:', {
        amount: transaction.amount,
        type: transaction.type,
        description: transaction.description
      });
    }
  }, [transaction]);

  const handleUpdateTransaction = async () => {
    if (!transaction) {
      Alert.alert('Error', 'No transaction to update');
      return;
    }

    if (!amount.trim() || isNaN(Number(amount)) || Number(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    // Validate quantity if provided
    const quantityValue = quantity.trim() ? Number(quantity) : undefined;
    if (quantity.trim() && (isNaN(quantityValue!) || quantityValue! <= 0)) {
      Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }

    setLoading(true);
    try {
      console.log('🔍 DEBUG: EditTransactionModal - Starting update process');
      console.log('🔍 DEBUG: Transaction ID:', transaction.id);
      console.log('🔍 DEBUG: onUpdateTransaction function:', typeof onUpdateTransaction);
      
      const updateData: any = {
        amount: Number(amount),
        type,
        description: description.trim(),
        date: date.toISOString(),
      };

      // Only add quantity if it has a valid value
      if (quantityValue !== undefined && quantityValue !== null && quantityValue > 0) {
        updateData.quantity = quantityValue;
      }

      console.log('🔍 DEBUG: Update data:', updateData);

      const result = await onUpdateTransaction(transaction.id, updateData);

      console.log('🔍 DEBUG: Update result:', result);

      if (result.success) {
        Alert.alert('Success', 'Transaction updated successfully');
        onTransactionUpdated();
        onClose();
      } else {
        console.error('🔍 DEBUG: Update failed with error:', result.error);
        Alert.alert('Error', result.error || 'Failed to update transaction');
      }
    } catch (error: any) {
      console.error('🔍 DEBUG: EditTransactionModal error:', error);
      console.error('🔍 DEBUG: Error details:', {
        message: error.message,
        stack: error.stack
      });
      Alert.alert('Error', 'An unexpected error occurred: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleDateChange = (newDate: Date) => {
    setDate(newDate);
    setShowDatePicker(false);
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
      maxHeight: '80%',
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
      minHeight: 48,
      textAlignVertical: 'top',
    },
    typeSelector: {
      flexDirection: 'row',
      borderRadius: 8,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
    },
    typeButton: {
      flex: 1,
      paddingVertical: 12,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
    },
         typeButtonActive: {
       backgroundColor: '#10B981',
     },
     typeButtonActiveDebit: {
       backgroundColor: '#EF4444',
     },
    typeButtonInactive: {
      backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
    },
    typeButtonText: {
      fontSize: 14,
      fontWeight: '500',
      marginLeft: 4,
    },
    typeButtonTextActive: {
      color: '#FFFFFF',
    },
    typeButtonTextInactive: {
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    dateSelector: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 12,
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
    },
    dateText: {
      fontSize: 16,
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
                   datePickerModal: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 20,
      },
         datePickerContent: {
       backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
       borderRadius: 16,
       padding: 24,
       width: '90%',
       maxWidth: 350,
       marginBottom: 20,
       shadowColor: '#000',
       shadowOffset: {
         width: 0,
         height: -2,
       },
       shadowOpacity: 0.25,
       shadowRadius: 8,
       elevation: 8,
     },
    datePickerHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    datePickerTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    datePickerButtons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 20,
    },
    datePickerButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
      marginHorizontal: 8,
    },
    datePickerButtonCancel: {
      backgroundColor: isDarkMode ? '#374151' : '#F3F4F6',
    },
    datePickerButtonConfirm: {
      backgroundColor: '#10B981',
    },
    datePickerButtonText: {
      fontSize: 16,
      fontWeight: '600',
    },
    datePickerButtonTextCancel: {
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    datePickerButtonTextConfirm: {
      color: '#FFFFFF',
    },
  });

  if (!transaction) {
    return null;
  }

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Transaction</Text>
                          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={24} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
            </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Amount */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Amount</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter amount"
                  placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                  value={amount}
                  onChangeText={handleAmountChange}
                  keyboardType="decimal-pad"
                  maxLength={10}
                />
              </View>

              {/* Quantity */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Quantity (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter quantity"
                  placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                  value={quantity}
                  onChangeText={handleQuantityChange}
                  keyboardType="number-pad"
                  maxLength={5}
                />
              </View>

              {/* Transaction Type */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Type</Text>
                <View style={styles.typeSelector}>
                                     <TouchableOpacity
                     style={[
                       styles.typeButton,
                       type === 'credit' ? styles.typeButtonActive : styles.typeButtonInactive,
                     ]}
                     onPress={() => setType('credit')}
                   >
                     <Ionicons name="add" size={16} color={type === 'credit' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280')} />
                     <Text
                       style={[
                         styles.typeButtonText,
                         type === 'credit' ? styles.typeButtonTextActive : styles.typeButtonTextInactive,
                       ]}
                     >
                       Credit
                     </Text>
                   </TouchableOpacity>
                   <TouchableOpacity
                     style={[
                       styles.typeButton,
                       type === 'debit' ? styles.typeButtonActiveDebit : styles.typeButtonInactive,
                     ]}
                     onPress={() => setType('debit')}
                   >
                     <Ionicons name="remove" size={16} color={type === 'debit' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280')} />
                     <Text
                       style={[
                         styles.typeButtonText,
                         type === 'debit' ? styles.typeButtonTextActive : styles.typeButtonTextInactive,
                       ]}
                     >
                       Debit
                     </Text>
                   </TouchableOpacity>
                </View>
              </View>

              {/* Date */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Date</Text>
                <TouchableOpacity
                  style={styles.dateSelector}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={styles.dateText}>{formatDate(date)}</Text>
                  <Ionicons name="calendar" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                </TouchableOpacity>
              </View>

              {/* Description */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Description (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter description"
                  placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <TouchableOpacity
                style={styles.updateButton}
                onPress={handleUpdateTransaction}
                disabled={loading}
              >
                <Text style={styles.updateButtonText}>
                  {loading ? 'Updating...' : 'Update Transaction'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

             {/* Date Picker Modal */}
               <Modal
          visible={showDatePicker}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowDatePicker(false)}
        >
                 <View style={styles.datePickerModal}>
           <TouchableOpacity 
             style={styles.datePickerModal} 
             activeOpacity={1} 
             onPress={() => setShowDatePicker(false)}
           >
             <TouchableOpacity 
               style={styles.datePickerContent}
               activeOpacity={1}
               onPress={(e) => e.stopPropagation()}
             >
            <View style={styles.datePickerHeader}>
              <Text style={styles.datePickerTitle}>Select Date</Text>
              <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                <Ionicons name="close" size={24} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
              value={date.toISOString().split('T')[0]}
              onChangeText={(text) => {
                const newDate = new Date(text);
                if (!isNaN(newDate.getTime())) {
                  setDate(newDate);
                }
              }}
            />
            
            <View style={styles.datePickerButtons}>
              <TouchableOpacity
                style={[styles.datePickerButton, styles.datePickerButtonCancel]}
                onPress={() => setShowDatePicker(false)}
              >
                <Text style={styles.datePickerButtonTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.datePickerButton, styles.datePickerButtonConfirm]}
                onPress={() => setShowDatePicker(false)}
              >
                <Text style={styles.datePickerButtonTextConfirm}>Confirm</Text>
              </TouchableOpacity>
                         </View>
               </TouchableOpacity>
             </TouchableOpacity>
           </View>
         </Modal>
    </>
  );
}
