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
  SafeAreaView,
  Platform,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { Customer, Transaction } from '@/types/khatabook';
import { CalculationService, CalculationResult } from '@/utils/calculationService';


interface AddTransactionModalProps {
  visible: boolean;
  onClose: () => void;
  onTransactionAdded: () => void;
  customer?: Customer | null;
  customers: Customer[];
  onAddCustomer: () => void;
  onAddTransaction: (
    customerId: string,
    amount: number,
    type: 'credit' | 'debit',
    description?: string,
    date?: string,
    quantity?: number
  ) => Promise<{ success: boolean; error?: string }>;
}

export default function AddTransactionModal({
  visible,
  onClose,
  onTransactionAdded,
  customer,
  customers,
  onAddCustomer,
  onAddTransaction,
}: AddTransactionModalProps) {
  const { isDarkMode } = useTheme();
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(customer || null);
  const [amount, setAmount] = useState('');
  const [quantity, setQuantity] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'credit' | 'debit'>('credit');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');

  
  // Customer picker animation
  const customerPickerAnimation = useState(new Animated.Value(0))[0];
  
  // Calculation states
  const [baseAmount, setBaseAmount] = useState('');
  const [calculatedResult, setCalculatedResult] = useState<CalculationResult | null>(null);

  // Safe input handlers
  const handleAmountChange = (text: string) => {
    try {
      // Allow only numbers and decimal point
      const cleanText = text.replace(/[^0-9.]/g, '');
      // Prevent multiple decimal points
      const parts = cleanText.split('.');
      if (parts.length > 2) {
        return;
      }
      setBaseAmount(cleanText);
    } catch (error) {
      console.error('Error in handleAmountChange:', error);
    }
  };

  const handleQuantityChange = (text: string) => {
    // Allow only numbers
    const cleanText = text.replace(/[^0-9]/g, '');
    setQuantity(cleanText);
  };
  
  // Animation values
  const calculationOpacity = useState(new Animated.Value(0))[0];
  const calculationScale = useState(new Animated.Value(0.9))[0];
  const slideAnimation = useState(new Animated.Value(0))[0];

  useEffect(() => {
    if (customer) {
      setSelectedCustomer(customer);
    }
  }, [customer]);

  // Reset form fields when customer changes
  useEffect(() => {
    setAmount('');
    setBaseAmount('');
    setQuantity('');
    setDescription('');
    setCalculatedResult(null);
  }, [selectedCustomer]);

  // Reset form fields when modal closes
  useEffect(() => {
    if (!visible) {
      setAmount('');
      setBaseAmount('');
      setQuantity('');
      setDescription('');
      setType('credit');
      setDate(new Date());
      setSelectedCustomer(customer || null);
      setCalculatedResult(null);
      setCustomerSearch('');
    }
  }, [visible, customer]);

  // Auto-calculate when base amount or quantity changes
  useEffect(() => {
    try {
      if (baseAmount && baseAmount.trim() && !isNaN(Number(baseAmount)) && Number(baseAmount) > 0) {
        const quantityValue = quantity.trim() ? Number(quantity) : 1;
        if (!isNaN(quantityValue) && quantityValue > 0) {
          const result = CalculationService.calculateTransaction(
            Number(baseAmount),
            quantityValue
          );
          setCalculatedResult(result);
          setAmount(result.finalAmount.toString());
          
          // Animate calculation display
          Animated.parallel([
            Animated.timing(calculationOpacity, {
              toValue: 1,
              duration: 300,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.spring(calculationScale, {
              toValue: 1,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
          ]).start();
        }
      } else {
        // Animate out
        Animated.parallel([
          Animated.timing(calculationOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(calculationScale, {
            toValue: 0.9,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setCalculatedResult(null);
          setAmount(baseAmount || '');
        });
      }
    } catch (error) {
      console.error('Error in calculation:', error);
      setCalculatedResult(null);
      setAmount(baseAmount || '');
    }
  }, [baseAmount, quantity]);

  // Filter customers based on search
  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
    customer.phone?.toLowerCase().includes(customerSearch.toLowerCase())
  );

  const handleCustomerPickerOpen = () => {
    setShowCustomerPicker(true);
    setCustomerSearch('');
    Animated.timing(customerPickerAnimation, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  const handleCustomerPickerClose = () => {
    Animated.timing(customerPickerAnimation, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setShowCustomerPicker(false);
      setCustomerSearch('');
    });
  };

  const handleAddTransaction = async () => {
    if (!selectedCustomer) {
      Alert.alert('Error', 'Please select a customer');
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
      // Debug logging for native crash investigation
      console.log('🔍 DEBUG: AddTransactionModal - date validation:', {
        originalDate: date,
        isDateValid: !isNaN(date.getTime()),
        dateType: typeof date,
        dateValue: date.toString()
      });
      
      // Safe date handling for native platforms
      const safeDate = !isNaN(date.getTime()) ? date.toISOString() : new Date().toISOString();
      
      const result = await onAddTransaction(
        selectedCustomer.id,
        Number(amount),
        type,
        description.trim(),
        safeDate,
        quantityValue
      );

      if (result.success) {
        let successMessage = 'Transaction added successfully';
        
        // Messaging options removed
        
        Alert.alert('Success', successMessage);
        
        // Reset form
        setAmount('');
        setBaseAmount('');
        setQuantity('');
        setDescription('');
        setType('credit');
        setDate(new Date());
        setSelectedCustomer(customer || null);
        setCalculatedResult(null);

        onTransactionAdded();
        onClose();
      } else {
        Alert.alert('Error', result.error || 'Failed to add transaction');
      }
    } catch (error) {
      console.error('Error adding transaction:', error);
      Alert.alert('Error', 'An unexpected error occurred');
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
      padding: 20,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
      minHeight: 300,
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
    customerSelector: {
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
    customerText: {
      fontSize: 16,
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      flex: 1,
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
    addButton: {
      backgroundColor: loading ? '#6B7280' : '#10B981',
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
      marginTop: 20,
    },
    addButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
    customerPickerModal: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'flex-end',
    },
    customerPickerContent: {
      backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      maxHeight: '60%',
    },
    customerPickerHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#374151' : '#E5E7EB',
    },
    customerPickerTitleContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    customerPickerTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    customerPickerCloseButton: {
      padding: 4,
      borderRadius: 8,
      backgroundColor: 'rgba(0, 0, 0, 0.05)',
    },
    customerSearchContainer: {
      paddingVertical: 16,
    },
    customerSearchInput: {
      height: 44,
      borderWidth: 1,
      borderColor: isDarkMode ? '#4B5563' : '#D1D5DB',
      borderRadius: 12,
      paddingHorizontal: 16,
      fontSize: 16,
      backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    customerItemIcon: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: isDarkMode ? '#374151' : '#F0FDF4',
      alignItems: 'center',
      justifyContent: 'center',
    },
    customerItemInfo: {
      flex: 1,
      marginLeft: 12,
    },
    customerItemPhone: {
      fontSize: 12,
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
      marginTop: 2,
    },
    noCustomersContainer: {
      alignItems: 'center',
      paddingVertical: 40,
    },
    noCustomersText: {
      fontSize: 16,
      fontWeight: '500',
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
      marginTop: 12,
    },
    noCustomersSubtext: {
       fontSize: 14,
       color: isDarkMode ? '#6B7280' : '#9CA3AF',
       marginTop: 4,
       textAlign: 'center',
     },
     customerPickerFooter: {
       padding: 16,
       borderTopWidth: 1,
       borderTopColor: isDarkMode ? '#374151' : '#E5E7EB',
       backgroundColor: isDarkMode ? '#1F2937' : '#F9FAFB',
     },
     addCustomerButton: {
       flexDirection: 'row',
       alignItems: 'center',
       justifyContent: 'center',
       backgroundColor: '#10B981',
       paddingVertical: 12,
       paddingHorizontal: 20,
       borderRadius: 12,
       gap: 8,
     },
     addCustomerButtonText: {
       color: '#FFFFFF',
       fontSize: 16,
       fontWeight: '600',
     },
    customerList: {
      padding: 20,
    },
    customerItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 16,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#374151' : '#E5E7EB',
      backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
    },
    customerItemText: {
      fontSize: 16,
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      marginLeft: 12,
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
    calculationCard: {
      backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
      borderRadius: 16,
      marginVertical: 12,
      borderWidth: 1,
      borderColor: isDarkMode ? '#374151' : '#E2E8F0',
      ...Platform.select({
        web: {
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
        },
        default: {
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 2,
          },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
        },
      }),
    },
    calculationHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#374151' : '#F1F5F9',
    },
    calculationIconContainer: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: '#10B981',
      alignItems: 'center',
      justifyContent: 'center',
    },
    calculationTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1E293B',
      flex: 1,
      marginLeft: 12,
    },
    calculationBadge: {
      backgroundColor: '#10B981',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
    },
    calculationBadgeText: {
      fontSize: 10,
      fontWeight: '700',
      color: '#FFFFFF',
      letterSpacing: 0.5,
    },
    calculationContent: {
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    calculationRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 6,
    },
    calculationLabel: {
      fontSize: 14,
      fontWeight: '500',
      color: isDarkMode ? '#D1D5DB' : '#64748B',
    },
    calculationValue: {
      fontSize: 14,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1E293B',
    },
    taxLabel: {
      color: '#F59E0B',
    },
    taxValue: {
      color: '#F59E0B',
    },
    discountLabel: {
      color: '#10B981',
    },
    discountValue: {
      color: '#10B981',
    },
    calculationTotal: {
      backgroundColor: isDarkMode ? '#374151' : '#F8FAFC',
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    finalAmountContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    calculationTotalLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1E293B',
    },
    calculationTotalValue: {
      fontSize: 18,
      fontWeight: '700',
      color: '#10B981',
    },
    messagingOptions: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 8,
    },
    messagingOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
      backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
    },
    messagingOptionActive: {
      backgroundColor: '#10B981',
      borderColor: '#10B981',
    },
    messagingOptionText: {
      fontSize: 14,
      fontWeight: '500',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      marginLeft: 8,
    },
    messagingOptionTextActive: {
      color: '#FFFFFF',
    },
  });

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
              <Text style={styles.modalTitle}>Add Transaction</Text>
              <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                <Ionicons name="close" size={24} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Customer Selection */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Customer</Text>
                <TouchableOpacity
                  style={styles.customerSelector}
                  onPress={handleCustomerPickerOpen}
                >
                  <Text style={styles.customerText}>
                    {selectedCustomer ? (selectedCustomer.name || 'Unknown Customer') : 'Select Customer'}
                  </Text>
                  <Ionicons name="person-outline" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                </TouchableOpacity>
              </View>

              {/* Base Amount */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Base Amount</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter base amount"
                  placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                  value={baseAmount}
                  onChangeText={handleAmountChange}
                  keyboardType="decimal-pad"
                  maxLength={10}
                />
              </View>

              {/* Calculation Display */}
              {calculatedResult && (
                <Animated.View 
                  style={[
                    styles.calculationCard,
                    {
                      opacity: calculationOpacity,
                      transform: [{ scale: calculationScale }],
                    }
                  ]}
                >
                  <View style={styles.calculationHeader}>
                    <View style={styles.calculationIconContainer}>
                      <Ionicons name="trending-up" size={18} color="#FFFFFF" />
                    </View>
                    <Text style={styles.calculationTitle}>Smart Calculation</Text>
                    <View style={styles.calculationBadge}>
                      <Text style={styles.calculationBadgeText}>AUTO</Text>
                    </View>
                  </View>
                  
                  <View style={styles.calculationContent}>
                    <View style={styles.calculationRow}>
                      <Text style={styles.calculationLabel}>Unit Amount</Text>
                      <Text style={styles.calculationValue}>₹{(calculatedResult?.unitAmount ?? 0).toFixed(2)}</Text>
                    </View>
                    
                    {(calculatedResult?.quantity ?? 0) > 1 && (
                      <View style={styles.calculationRow}>
                        <Text style={styles.calculationLabel}>Quantity</Text>
                        <Text style={styles.calculationValue}>×{calculatedResult?.quantity ?? 1}</Text>
                      </View>
                    )}
                    
                    {(calculatedResult?.quantity ?? 0) > 1 && (
                      <View style={styles.calculationRow}>
                        <Text style={styles.calculationLabel}>Subtotal</Text>
                        <Text style={styles.calculationValue}>₹{(calculatedResult?.totalAmount ?? 0).toFixed(2)}</Text>
                      </View>
                    )}
                    
                    {(calculatedResult?.tax ?? 0) > 0 && (
                      <View style={styles.calculationRow}>
                        <Text style={[styles.calculationLabel, styles.taxLabel]}>
                          Tax (18%)
                        </Text>
                        <Text style={[styles.calculationValue, styles.taxValue]}>+₹{(calculatedResult?.tax ?? 0).toFixed(2)}</Text>
                      </View>
                    )}
                    
                    {(calculatedResult?.discount ?? 0) > 0 && (
                      <View style={styles.calculationRow}>
                        <Text style={[styles.calculationLabel, styles.discountLabel]}>
                          Discount
                        </Text>
                        <Text style={[styles.calculationValue, styles.discountValue]}>-₹{(calculatedResult?.discount ?? 0).toFixed(2)}</Text>
                      </View>
                    )}
                  </View>
                  
                  <View style={styles.calculationTotal}>
                    <View style={styles.finalAmountContainer}>
                      <Text style={styles.calculationTotalLabel}>Final Amount</Text>
                      <Text style={styles.calculationTotalValue}>₹{(calculatedResult?.finalAmount ?? 0).toFixed(2)}</Text>
                    </View>
                  </View>
                </Animated.View>
              )}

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
                      type === 'debit' ? { backgroundColor: '#EF4444' } : styles.typeButtonInactive,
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
                                     <Ionicons name="calendar-outline" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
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
                style={styles.addButton}
                onPress={handleAddTransaction}
                disabled={loading}
              >
                <Text style={styles.addButtonText}>
                  {loading ? 'Adding...' : 'Add Transaction'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Customer Picker Modal */}
      <Modal
        visible={showCustomerPicker}
        animationType="none"
        transparent={true}
        onRequestClose={handleCustomerPickerClose}
      >
        <View style={styles.customerPickerModal}>
          <Animated.View 
            style={[
              styles.customerPickerContent,
              {
                opacity: customerPickerAnimation,
                transform: [
                  {
                    translateY: customerPickerAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [300, 0],
                    }),
                  },
                ],
              }
            ]}
          >
            <View style={styles.customerPickerHeader}>
              <View style={styles.customerPickerTitleContainer}>
                                 <Ionicons name="person-outline" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                <Text style={styles.customerPickerTitle}>Select Customer</Text>
              </View>
              <TouchableOpacity 
                style={styles.customerPickerCloseButton}
                onPress={handleCustomerPickerClose}
              >
                <Ionicons name="close" size={24} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>
            
            {/* Search Input */}
            <View style={styles.customerSearchContainer}>
              <TextInput
                style={styles.customerSearchInput}
                placeholder="Search customers..."
                placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                value={customerSearch}
                onChangeText={setCustomerSearch}
                autoFocus={true}
              />
            </View>
            
            <ScrollView style={styles.customerList} showsVerticalScrollIndicator={false}>
               {filteredCustomers.length > 0 ? (
                 filteredCustomers.map((customer) => (
                   <TouchableOpacity
                     key={customer.id}
                     style={styles.customerItem}
                     onPress={() => {
                       setSelectedCustomer(customer);
                       handleCustomerPickerClose();
                     }}
                   >
                     <View style={styles.customerItemIcon}>
                       <Ionicons name="person-outline" size={18} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                     </View>
                     <View style={styles.customerItemInfo}>
                       <Text style={styles.customerItemText}>
                         {customer.name || 'Unknown Customer'}
                       </Text>
                       {customer.phone && (
                         <Text style={styles.customerItemPhone}>
                           {customer.phone}
                         </Text>
                       )}
                     </View>
                   </TouchableOpacity>
                 ))
               ) : (
                 <View style={styles.noCustomersContainer}>
                   <Ionicons name="person-outline" size={48} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                   <Text style={styles.noCustomersText}>
                     {customerSearch ? 'No customers found' : 'No customers available'}
                   </Text>
                   <Text style={styles.noCustomersSubtext}>
                     {customerSearch ? 'Try a different search term' : 'Add customers to get started'}
                   </Text>
                 </View>
               )}
             </ScrollView>
             
             {/* Add Customer Button */}
             <View style={styles.customerPickerFooter}>
               <TouchableOpacity 
                 style={styles.addCustomerButton}
                 onPress={() => {
                   handleCustomerPickerClose();
                   onAddCustomer();
                 }}
               >
                 <Ionicons name="add" size={20} color="#FFFFFF" />
                 <Text style={styles.addCustomerButtonText}>Add New Customer</Text>
               </TouchableOpacity>
             </View>
          </Animated.View>
        </View>
      </Modal>

      {/* Date Picker Modal - Temporarily disabled for native crash testing */}
      {showDatePicker && (
        <Modal
          visible={showDatePicker}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={styles.datePickerModal}>
            <View style={styles.datePickerContent}>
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
                value={!isNaN(date.getTime()) ? date.toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}
                onChangeText={(text) => {
                  // Safe date parsing with validation
                  if (text && text.trim()) {
                    const newDate = new Date(text);
                    if (!isNaN(newDate.getTime())) {
                      setDate(newDate);
                    }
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
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}
