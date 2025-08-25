import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  Dimensions,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Contacts from 'expo-contacts';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useFirestoreData } from '@/hooks/useFirestoreData';
import { useTheme } from '@/hooks/useTheme';
import { useUserNames } from '@/hooks/useUserNames';
import BusinessHeader from '@/components/BusinessHeader';
import BusinessSwitcher from '@/components/BusinessSwitcher';
import AddTransactionModal from '@/components/AddTransactionModal';
import EditCustomerModal from '@/components/EditCustomerModal';
import AutoCalculationSettingsModal from '@/components/AutoCalculationSettings';
import CustomerReportModal from '@/components/CustomerReportModal';
import PeriodicReportModal from '@/components/PeriodicReportModal';
import { Customer } from '@/types/khatabook';

export default function TabOneScreen() {
  const { user } = useAuth();
  const { business } = useBusiness(user);
  const { customers, transactions, addCustomer, addTransaction, updateCustomer, deleteCustomer, loading } = useFirestoreData(user, business?.id);
  const { isDarkMode } = useTheme();
  
  // Get screen dimensions for responsive design
  const { width: screenWidth } = Dimensions.get('window');
  const isSmallScreen = screenWidth < 400;
  
  // Get unique user IDs from customers for the useUserNames hook
  const customerCreatorIds = [...new Set(customers.map(customer => customer.createdBy).filter((id): id is string => Boolean(id)))];
  const { getUserName } = useUserNames(customerCreatorIds);
  
  const [showBusinessSwitcher, setShowBusinessSwitcher] = useState(false);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const [showEditCustomer, setShowEditCustomer] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showContactPicker, setShowContactPicker] = useState(false);
  const [deviceContacts, setDeviceContacts] = useState<Contacts.Contact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contactSearchQuery, setContactSearchQuery] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [filterType, setFilterType] = useState('all'); // 'all', 'positive', 'negative', 'zero'
  const [showCustomerReport, setShowCustomerReport] = useState(false);
  const [showPeriodicReport, setShowPeriodicReport] = useState(false);
  const [selectedCustomerForReport, setSelectedCustomerForReport] = useState<Customer | null>(null);
  const [presetTransactionType, setPresetTransactionType] = useState<'credit' | 'debit' | null>(null);

  // Calculate customer balance dynamically from transactions
  const calculateCustomerBalance = (customerId: string): number => {
    const customerTransactions = transactions.filter(t => t.customerId === customerId);
    return customerTransactions.reduce((balance, transaction) => {
      if (transaction.type === 'credit') {
        return balance + transaction.amount;
      } else {
        return balance - transaction.amount;
      }
    }, 0);
  };

  // Filter and sort customers based on search query and filter type
  const filteredCustomers = customers
    .filter(customer => {
      // First apply search filter
      const matchesSearch = customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (customer.phone && customer.phone.includes(searchQuery));
      
      if (!matchesSearch) return false;
      
      // Then apply balance filter
      const balance = calculateCustomerBalance(customer.id);
      switch (filterType) {
        case 'positive':
          return balance > 0;
        case 'negative':
          return balance < 0;
        case 'zero':
          return balance === 0;
        default:
          return true;
      }
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); // Sort by newest first

  const handleBusinessSwitch = () => {
    setShowBusinessSwitcher(true);
  };

  const handleBusinessSwitchComplete = () => {
    setShowBusinessSwitcher(false);
  };

  // Function to get balance color based on amount
  const getBalanceColor = (balance: number) => {
    if (balance > 0) {
      return '#10B981'; // Green for You Got (positive balance - customer owes you money)
    } else if (balance < 0) {
      return '#EF4444'; // Red for You Gave (negative balance - you owe customer money)
    } else {
      return isDarkMode ? '#9CA3AF' : '#6B7280'; // Gray for zero balance
    }
  };

  // Function to get balance icon based on amount
  const getBalanceIcon = (balance: number) => {
    if (balance > 0) {
      return 'trending-up';
    } else if (balance < 0) {
      return 'trending-down';
    } else {
      return 'remove';
    }
  };

  // Calculate summary statistics
  const totalCustomers = customers.length;
  const totalBalance = customers.reduce((sum, customer) => sum + calculateCustomerBalance(customer.id), 0);
  const positiveBalanceCustomers = customers.filter(c => calculateCustomerBalance(c.id) > 0).length;
  const negativeBalanceCustomers = customers.filter(c => calculateCustomerBalance(c.id) < 0).length;

  const handleCustomerPress = (customer: Customer) => {
    // Debug logging for native crash investigation
    console.log('🔍 DEBUG: handleCustomerPress called with customer:', {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      balance: calculateCustomerBalance(customer.id),
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt,
      createdBy: customer.createdBy,
      businessId: customer.businessId
    });
    
    // Open add transaction modal with customer pre-selected
    setSelectedCustomer(customer);
    setShowAddTransaction(true);
  };

  const handleEditCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowEditCustomer(true);
  };

  const handleDeleteCustomer = (customer: Customer) => {
    Alert.alert(
      'Delete Customer',
      `Are you sure you want to delete ${customer.name}? This will also delete all their transactions.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await deleteCustomer(customer.id);
              if (result.success) {
                Alert.alert('Success', 'Customer deleted successfully');
              } else {
                Alert.alert('Error', result.error || 'Failed to delete customer');
              }
            } catch (error) {
              Alert.alert('Error', 'An unexpected error occurred');
            }
          },
        },
      ]
    );
  };

  const handleAddCustomer = async () => {
    if (!customerName.trim()) {
      Alert.alert('Error', 'Please enter a customer name');
      return;
    }

    setAddingCustomer(true);
    try {
      const result = await addCustomer({
        businessId: business?.id || '',
        name: customerName.trim(),
        phone: customerPhone.trim(),
        balance: 0
      });
      if (result.success) {
        Alert.alert('Success', 'Customer added successfully');
        setCustomerName('');
        setCustomerPhone('');
        setShowAddCustomer(false);
      } else {
        Alert.alert('Error', result.error || 'Failed to add customer');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setAddingCustomer(false);
    }
  };

  const handleAddTransaction = async (
    customerId: string,
    amount: number,
    type: 'credit' | 'debit',
    description?: string,
    date?: string
  ) => {
    // Debug logging for native crash investigation
    console.log('🔍 DEBUG: handleAddTransaction called with:', {
      customerId,
      amount,
      type,
      description,
      date,
      businessId: business?.id,
      dateType: typeof date,
      dateValue: date,
      isDateValid: date ? !isNaN(new Date(date).getTime()) : 'no date provided'
    });
    
    try {
      const result = await addTransaction({
        businessId: business?.id || '',
        customerId,
        amount,
        type,
        description: description || '',
        date
      });
      
      if (result.success) {
        Alert.alert('Success', 'Transaction added successfully');
        

      } else {
        Alert.alert('Error', result.error || 'Failed to add transaction');
      }
      return result;
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
      return { success: false, error: 'An unexpected error occurred' };
    }
  };

  const handleUpdateCustomer = async (customerId: string, updates: Partial<Customer>) => {
    try {
      const result = await updateCustomer(customerId, updates);
      if (result.success) {
        Alert.alert('Success', 'Customer updated successfully');
      } else {
        Alert.alert('Error', result.error || 'Failed to update customer');
      }
      return result;
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
      return { success: false, error: 'An unexpected error occurred' };
    }
  };

  // New report handlers
  const handleCustomerReport = (customer: Customer) => {
    setSelectedCustomerForReport(customer);
    setShowCustomerReport(true);
  };

  const handlePeriodicReport = () => {
    setShowPeriodicReport(true);
  };

  const handleAddTransactionFromReport = (customerId: string, amount?: number, type?: 'credit' | 'debit', description?: string, date?: string, quantity?: number) => {
    const customer = customers.find(c => c.id === customerId);
    if (customer) {
      setSelectedCustomer(customer);
      setPresetTransactionType(type || null);
      setShowAddTransaction(true);
    }
  };

  const requestContactsPermission = async () => {
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status === 'granted') {
        return true;
      } else {
        Alert.alert(
          'Permission Required',
          'Please allow access to contacts to import from your phone.',
          [{ text: 'OK' }]
        );
        return false;
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to request contacts permission');
      return false;
    }
  };

  const loadContacts = async () => {
    if (loadingContacts) return; // Prevent multiple simultaneous calls
    
    try {
      setLoadingContacts(true);
      const hasPermission = await requestContactsPermission();
      if (!hasPermission) {
        setLoadingContacts(false);
        return;
      }

      // Load all contacts with optimized fields and sorting
      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers],
        sort: Contacts.SortTypes.FirstName,
      });

      // Filter and optimize contacts processing - show all valid contacts
      const validContacts = data
        .filter(contact => 
          contact.name && 
          contact.name.trim().length > 0 &&
          contact.phoneNumbers && 
          contact.phoneNumbers.length > 0 &&
          contact.phoneNumbers[0].number
        )
        .map(contact => ({
          ...contact,
          name: contact.name?.trim(),
          phoneNumbers: contact.phoneNumbers?.slice(0, 1) // Only keep first phone number
        }));

      setDeviceContacts(validContacts);
      setContactSearchQuery('');
      setShowContactPicker(true);
    } catch (error) {
      Alert.alert('Error', 'Failed to load contacts. Please try again.');
    } finally {
      setLoadingContacts(false);
    }
  };

  // Filter contacts based on search query
  const filteredContacts = deviceContacts.filter(contact =>
    contact.name?.toLowerCase().includes(contactSearchQuery.toLowerCase()) ||
    contact.phoneNumbers?.some(phone => 
      phone.number?.includes(contactSearchQuery)
    )
  );

  const selectContact = (contact: Contacts.Contact) => {
    if (contact.name) {
      setCustomerName(contact.name);
    }
    if (contact.phoneNumbers && contact.phoneNumbers.length > 0) {
      // Get the first phone number and clean it
      const phoneNumber = contact.phoneNumbers[0].number?.replace(/[^\d+]/g, '') || '';
      setCustomerPhone(phoneNumber);
    }
    setShowContactPicker(false);
    setContactSearchQuery('');
  };

  const addCustomerToContacts = async (customer: Customer) => {
    try {
      const hasPermission = await requestContactsPermission();
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to contacts to add customers to your phone contacts.');
        return;
      }

      const contact = {
        contactType: Contacts.ContactTypes.Person,
        name: customer.name,
        phoneNumbers: customer.phone ? [{ 
          number: customer.phone, 
          label: 'mobile'
        }] : [],
        company: business?.name || 'Digital Khatabook',
        jobTitle: 'Customer',
        notes: `Added from Digital Khatabook - Balance: ₹${calculateCustomerBalance(customer.id)}`
      };

      const contactId = await Contacts.addContactAsync(contact);
      
      if (contactId) {
        Alert.alert('Success', `${customer.name} has been added to your contacts!`);
      } else {
        Alert.alert('Error', 'Failed to add contact. Please try again.');
      }
    } catch (error) {
      console.error('Error adding contact:', error);
      Alert.alert('Error', 'Failed to add contact. Please try again.');
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterType('all');
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
    },
    content: {
      flex: 1,
      paddingHorizontal: Platform.OS === 'web' ? 20 : 16,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Platform.OS === 'web' ? 20 : 16,
      paddingHorizontal: Platform.OS === 'web' ? 4 : 2,
      marginBottom: Platform.OS === 'web' ? 16 : 12,
      flexWrap: 'wrap',
      gap: Platform.OS === 'web' ? 12 : 8,
    },
    headerTitle: {
      fontSize: Platform.OS === 'web' ? (isSmallScreen ? 20 : 28) : (isSmallScreen ? 18 : 22),
      fontWeight: '700',
      color: isDarkMode ? '#F1F5F9' : '#1E293B',
      letterSpacing: -0.5,
      flexShrink: 1,
    },
    headerLeft: {
      flex: 1,
    },
    headerSubtitle: {
      fontSize: 14,
      fontWeight: '500',
      marginTop: 4,
    },
    summaryContainer: {
      flexDirection: 'row',
      gap: Platform.OS === 'web' ? 8 : 6,
      marginBottom: Platform.OS === 'web' ? 20 : 16,
    },
    summaryCard: {
      flex: 1,
      padding: Platform.OS === 'web' ? 12 : 10,
      borderRadius: Platform.OS === 'web' ? 12 : 10,
      alignItems: 'center',
      ...Platform.select({
        web: {
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
        },
        default: {
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 4,
          },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 6,
        },
      }),
    },
    summaryIcon: {
      width: Platform.OS === 'web' ? 32 : 28,
      height: Platform.OS === 'web' ? 32 : 28,
      borderRadius: Platform.OS === 'web' ? 16 : 14,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Platform.OS === 'web' ? 6 : 4,
    },
    summaryNumber: {
      fontSize: Platform.OS === 'web' ? 18 : 16,
      fontWeight: '700',
      marginBottom: Platform.OS === 'web' ? 4 : 2,
    },
    summaryLabel: {
      fontSize: Platform.OS === 'web' ? 11 : 10,
      fontWeight: '500',
      textAlign: 'center',
    },
    headerButtons: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Platform.OS === 'web' ? 8 : 6,
      flexShrink: 1,
    },
    settingsButton: {
      padding: Platform.OS === 'web' ? 12 : 10,
      borderRadius: Platform.OS === 'web' ? 12 : 10,
      backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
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
    addButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#10B981',
      paddingHorizontal: Platform.OS === 'web' ? (isSmallScreen ? 12 : 16) : 10,
      paddingVertical: Platform.OS === 'web' ? 10 : 8,
      borderRadius: Platform.OS === 'web' ? 10 : 8,
      flexShrink: 1,
      minWidth: 0,
      ...Platform.select({
        web: {
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
        },
        default: {
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 2,
          },
          shadowOpacity: 0.15,
          shadowRadius: 8,
          elevation: 4,
        },
      }),
    },
    addButtonText: {
      color: '#FFFFFF',
      fontWeight: '600',
      marginLeft: Platform.OS === 'web' ? 6 : 4,
      fontSize: Platform.OS === 'web' ? (isSmallScreen ? 12 : 14) : 11,
      flexShrink: 1,
    },
    searchContainer: {
      marginTop: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Platform.OS === 'web' ? 8 : 6,
      flexWrap: 'wrap',
      marginBottom: Platform.OS === 'web' ? 16 : 12,
    },
    searchInput: {
      flex: 1,
      paddingHorizontal: 0,
      paddingVertical: Platform.OS === 'web' ? 12 : 10,
      borderRadius: 0,
      borderWidth: 0,
      fontSize: Platform.OS === 'web' ? 15 : 14,
      backgroundColor: 'transparent',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    searchWrapper: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: Platform.OS === 'web' ? 12 : 10,
      paddingHorizontal: Platform.OS === 'web' ? 12 : 10,
      ...Platform.select({
        web: {
          boxShadow: '0 1px 4px rgba(0, 0, 0, 0.1)',
        },
        default: {
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 1,
          },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 2,
        },
      }),
    },
    searchIcon: {
      marginRight: 8,
    },
    clearButton: {
      padding: 4,
    },
    filterButton: {
      padding: 10,
      borderRadius: 10,
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
      ...Platform.select({
        web: {
          boxShadow: '0 1px 4px rgba(0, 0, 0, 0.1)',
        },
        default: {
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 1,
          },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 2,
        },
      }),
    },
    filterButtonActive: {
      backgroundColor: '#10B981',
    },
    resetButton: {
      padding: 10,
      borderRadius: 10,
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
      ...Platform.select({
        web: {
          boxShadow: '0 1px 4px rgba(0, 0, 0, 0.1)',
        },
        default: {
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 1,
          },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 2,
        },
      }),
    },
    customerList: {
      flex: 1,
      marginTop: 0,
    },
    customerCard: {
      padding: Platform.OS === 'web' ? 12 : 10,
      borderRadius: Platform.OS === 'web' ? 10 : 8,
      marginBottom: Platform.OS === 'web' ? 6 : 4,
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
      ...Platform.select({
        web: {
          boxShadow: '0 1px 4px rgba(0, 0, 0, 0.08)',
        },
        default: {
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 1,
          },
          shadowOpacity: 0.08,
          shadowRadius: 4,
          elevation: 2,
        },
      }),
      borderWidth: 0,
    },
    customerHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    customerDetails: {
      flex: 1,
    },
    customerInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    customerName: {
      fontSize: Platform.OS === 'web' ? 15 : 14,
      fontWeight: '700',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      marginBottom: Platform.OS === 'web' ? 3 : 2,
      letterSpacing: -0.2,
    },
    customerPhone: {
      fontSize: Platform.OS === 'web' ? 13 : 12,
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
      fontWeight: '400',
      marginBottom: Platform.OS === 'web' ? 2 : 1,
    },
    customerCreator: {
      fontSize: Platform.OS === 'web' ? 11 : 10,
      marginTop: Platform.OS === 'web' ? 1 : 0,
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
      fontWeight: '400',
    },
    customerBalance: {
      alignItems: 'flex-end',
    },
    customerAvatar: {
      width: Platform.OS === 'web' ? 40 : 36,
      height: Platform.OS === 'web' ? 40 : 36,
      borderRadius: Platform.OS === 'web' ? 20 : 18,
      backgroundColor: isDarkMode ? '#334155' : '#F1F5F9',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: Platform.OS === 'web' ? 10 : 8,
    },
    avatarText: {
      fontSize: Platform.OS === 'web' ? 16 : 14,
      fontWeight: '700',
    },
    balanceContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 6,
      paddingVertical: 3,
      borderRadius: 6,
      gap: 3,
    },
    balanceText: {
      fontSize: 14,
      fontWeight: '700',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      letterSpacing: -0.3,
    },
    balanceType: {
      fontSize: 11,
      fontWeight: '600',
      textTransform: 'uppercase',
    },
    customerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: Platform.OS === 'web' ? 8 : 6,
    },
    actionButton: {
      padding: Platform.OS === 'web' ? 6 : 5,
      borderRadius: Platform.OS === 'web' ? 6 : 5,
      backgroundColor: isDarkMode ? '#4B5563' : '#F3F4F6',
      marginLeft: Platform.OS === 'web' ? 4 : 3,
    },
    deleteButton: {
      backgroundColor: '#EF4444',
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 80,
    },
    emptyText: {
      fontSize: 20,
      fontWeight: '600',
      color: isDarkMode ? '#94A3B8' : '#64748B',
      marginTop: 20,
      textAlign: 'center',
      letterSpacing: -0.3,
    },
    emptySubtext: {
      fontSize: 16,
      color: isDarkMode ? '#64748B' : '#94A3B8',
      marginTop: 12,
      textAlign: 'center',
      lineHeight: 24,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
      borderRadius: Platform.OS === 'web' ? 20 : 16,
      padding: Platform.OS === 'web' ? 28 : 20,
      width: '90%',
      maxWidth: Platform.OS === 'web' ? 420 : 350,
      ...Platform.select({
        web: {
          boxShadow: '0 6px 24px rgba(0, 0, 0, 0.2)',
        },
        default: {
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 6,
          },
          shadowOpacity: 0.2,
          shadowRadius: 24,
          elevation: 12,
        },
      }),
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 24,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: isDarkMode ? '#F1F5F9' : '#1E293B',
      letterSpacing: -0.3,
    },
    modalInput: {
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderRadius: 12,
      borderWidth: 0,
      fontSize: 16,
      marginBottom: 20,
      backgroundColor: isDarkMode ? '#334155' : '#F8FAFC',
      color: isDarkMode ? '#F1F5F9' : '#1E293B',
      ...Platform.select({
        web: {
          boxShadow: '0 1px 4px rgba(0, 0, 0, 0.08)',
        },
        default: {
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 1,
          },
          shadowOpacity: 0.08,
          shadowRadius: 4,
          elevation: 2,
        },
      }),
    },
    modalButton: {
      backgroundColor: '#10B981',
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
      ...Platform.select({
        web: {
          boxShadow: '0 3px 12px rgba(0, 0, 0, 0.15)',
        },
        default: {
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 3,
          },
          shadowOpacity: 0.15,
          shadowRadius: 12,
          elevation: 6,
        },
      }),
    },
    modalButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
    contactButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 8,
      borderWidth: 1,
      marginBottom: 16,
    },
    contactButtonText: {
      fontSize: 16,
      fontWeight: '500',
      marginHorizontal: 8,
    },
    contactPickerContent: {
      backgroundColor: '#FFFFFF',
      borderRadius: 12,
      padding: 24,
      width: '90%',
      maxWidth: 400,
      maxHeight: '80%',
    },
    contactList: {
      maxHeight: 400,
    },
    contactItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      borderRadius: 8,
      borderWidth: 1,
      marginBottom: 8,
    },
    contactInfo: {
      flex: 1,
    },
    contactName: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 4,
    },
    contactPhone: {
      fontSize: 14,
    },
    emptyContacts: {
      alignItems: 'center',
      paddingVertical: 40,
    },
    emptyContactsText: {
      fontSize: 16,
      fontWeight: '600',
      marginTop: 16,
      textAlign: 'center',
    },
    emptyContactsSubtext: {
      fontSize: 14,
      marginTop: 8,
      textAlign: 'center',
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    contactPickerTitleContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    contactPickerCloseButton: {
      padding: 4,
    },
    contactSearchContainer: {
      marginBottom: 16,
    },
    contactSearchInput: {
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 8,
      borderWidth: 1,
      fontSize: 16,
    },
    filterModal: {
      backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
      borderRadius: 16,
      padding: 24,
      width: '80%',
      maxWidth: 300,
    },
    filterOption: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 16,
      paddingHorizontal: 20,
      borderRadius: 12,
      marginBottom: 8,
      backgroundColor: isDarkMode ? '#334155' : '#F8FAFC',
    },
    filterOptionActive: {
      backgroundColor: '#10B981',
    },
    filterOptionText: {
      fontSize: 16,
      fontWeight: '500',
      color: isDarkMode ? '#F1F5F9' : '#1E293B',
    },
    filterOptionTextActive: {
      color: '#FFFFFF',
    },
  });

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }]} key={`main-${business?.id || 'no-business'}`}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={isDarkMode ? '#0F172A' : '#F8FAFC'} />
      {user && <BusinessHeader user={user} onBusinessSwitch={handleBusinessSwitch} />}
      
      <View style={styles.content}>
        {/* Modern Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[styles.headerTitle, { color: isDarkMode ? '#FFFFFF' : '#1E293B' }]}>
              Customers
            </Text>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity 
              style={[styles.settingsButton, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]} 
              onPress={() => setShowSettings(true)}
            >
              <Ionicons name="settings-outline" size={20} color={isDarkMode ? '#94A3B8' : '#64748B'} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.settingsButton, { backgroundColor: '#8B5CF6' }]} 
              onPress={handlePeriodicReport}
            >
              <Ionicons name="bar-chart-outline" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.addButton} onPress={() => setShowAddCustomer(true)}>
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.addButtonText}>Add Customer</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <TouchableOpacity 
            style={[styles.summaryCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}
            onPress={() => setShowAddTransaction(true)}
          >
            <View style={[styles.summaryIcon, { backgroundColor: isDarkMode ? '#0F766E' : '#CCFBF1' }]}>
              <Ionicons name="people" size={16} color={isDarkMode ? '#FFFFFF' : '#0F766E'} />
            </View>
            <Text style={[styles.summaryNumber, { color: isDarkMode ? '#FFFFFF' : '#1E293B' }]}>
              {totalCustomers}
            </Text>
            <Text style={[styles.summaryLabel, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
              Total Customers
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.summaryCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}
            onPress={() => setShowAddTransaction(true)}
          >
            <View style={[styles.summaryIcon, { backgroundColor: isDarkMode ? '#DC2626' : '#FEE2E2' }]}>
              <Ionicons name="trending-down" size={16} color={isDarkMode ? '#FFFFFF' : '#DC2626'} />
            </View>
            <Text style={[styles.summaryNumber, { color: isDarkMode ? '#FFFFFF' : '#1E293B' }]}>
              {negativeBalanceCustomers}
            </Text>
            <Text style={[styles.summaryLabel, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
              You Gave
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.summaryCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}
            onPress={() => setShowAddTransaction(true)}
          >
            <View style={[styles.summaryIcon, { backgroundColor: isDarkMode ? '#059669' : '#D1FAE5' }]}>
              <Ionicons name="trending-up" size={16} color={isDarkMode ? '#FFFFFF' : '#059669'} />
            </View>
            <Text style={[styles.summaryNumber, { color: isDarkMode ? '#FFFFFF' : '#1E293B' }]}>
              {positiveBalanceCustomers}
            </Text>
            <Text style={[styles.summaryLabel, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
              You Got
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search and Filter Bar */}
        <View style={styles.searchContainer}>
          <View style={[styles.searchWrapper, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}>
            <Ionicons name="search" size={20} color={isDarkMode ? '#94A3B8' : '#64748B'} style={styles.searchIcon} />
            <TextInput
              style={[styles.searchInput, { color: isDarkMode ? '#FFFFFF' : '#1E293B' }]}
              placeholder="Search customers..."
              placeholderTextColor={isDarkMode ? '#94A3B8' : '#64748B'}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
                <Ionicons name="close-circle" size={20} color={isDarkMode ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            )}
          </View>
          
          <TouchableOpacity 
            style={[styles.filterButton, 
              filterType !== 'all' && styles.filterButtonActive,
              { backgroundColor: filterType !== 'all' ? '#10B981' : (isDarkMode ? '#1E293B' : '#FFFFFF') }
            ]} 
            onPress={() => setShowFilter(true)}
          >
            <Ionicons name="filter" size={18} color={filterType !== 'all' ? '#FFFFFF' : (isDarkMode ? '#94A3B8' : '#64748B')} />
          </TouchableOpacity>
        </View>

        {/* Customer List */}
        <ScrollView 
          style={styles.customerList}
          key={`customers-${business?.id || 'no-business'}`}
          showsVerticalScrollIndicator={false}
        >
          {filteredCustomers.map((customer) => (
            <TouchableOpacity
              key={customer.id}
              style={[styles.customerCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}
              onPress={() => {
                setSelectedCustomer(customer);
                setShowAddTransaction(true);
              }}
              activeOpacity={0.7}
            >
              <View style={styles.customerHeader}>
                <View style={styles.customerInfo}>
                  <View style={styles.customerAvatar}>
                    <Text style={[styles.avatarText, { color: isDarkMode ? '#FFFFFF' : '#1E293B' }]}>
                      {customer.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.customerDetails}>
                    <Text style={[styles.customerName, { color: isDarkMode ? '#FFFFFF' : '#1E293B' }]}>
                      {customer.name}
                    </Text>
                    <Text style={[styles.customerPhone, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                      {customer.phone || 'No phone'}
                    </Text>
                    <Text style={[styles.customerCreator, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                      {customer.createdBy ? `Added by ${getUserName(customer.createdBy, user?.id)}` : null}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.customerBalance}>
                  <View style={[styles.balanceContainer, { backgroundColor: getBalanceColor(calculateCustomerBalance(customer.id)) + '20' }]}>
                    <Ionicons 
                      name={getBalanceIcon(calculateCustomerBalance(customer.id))} 
                      size={16} 
                      color={getBalanceColor(calculateCustomerBalance(customer.id))} 
                    />
                    <Text style={[styles.balanceText, { color: getBalanceColor(calculateCustomerBalance(customer.id)) }]}>
                      {calculateCustomerBalance(customer.id) > 0 ? '+' : calculateCustomerBalance(customer.id) < 0 ? '-' : null}₹{Math.abs(calculateCustomerBalance(customer.id)).toLocaleString()}
                    </Text>
                  </View>
                  <Text style={[styles.balanceType, { color: getBalanceColor(calculateCustomerBalance(customer.id)) }]}>
                    {calculateCustomerBalance(customer.id) > 0 ? 'YOU GOT' : calculateCustomerBalance(customer.id) < 0 ? 'YOU GAVE' : 'ZERO'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.customerActions} pointerEvents="auto">
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: '#3B82F6' }]}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleCustomerReport(customer);
                  }}
                >
                  <Ionicons name="document-text-outline" size={16} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleEditCustomer(customer);
                  }}
                >
                  <Ionicons name="create-outline" size={16} color={isDarkMode ? '#94A3B8' : '#64748B'} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]}
                  onPress={(e) => {
                    e.stopPropagation();
                    addCustomerToContacts(customer);
                  }}
                >
                  <Ionicons name="person-add-outline" size={16} color={isDarkMode ? '#94A3B8' : '#64748B'} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.deleteButton]}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleDeleteCustomer(customer);
                  }}
                >
                  <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
          
          {filteredCustomers.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={48} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
              <Text style={[styles.emptyText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                No customers yet
              </Text>
              <Text style={[styles.emptySubtext, { color: isDarkMode ? '#6B7280' : '#9CA3AF' }]}>
                Add your first customer to get started
              </Text>
            </View>
          )}
        </ScrollView>
      </View>

      {/* Add Customer Modal */}
      <Modal
        visible={showAddCustomer}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddCustomer(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                Add Customer
              </Text>
              <TouchableOpacity onPress={() => setShowAddCustomer(false)}>
                <Ionicons name="close" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={[styles.modalInput, { 
                backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
                color: isDarkMode ? '#FFFFFF' : '#1F2937',
                borderColor: isDarkMode ? '#4B5563' : '#E5E7EB'
              }]}
              placeholder="Customer Name"
              placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
              value={customerName}
              onChangeText={setCustomerName}
            />
            
            <TextInput
              style={[styles.modalInput, { 
                backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
                color: isDarkMode ? '#FFFFFF' : '#1F2937',
                borderColor: isDarkMode ? '#4B5563' : '#E5E7EB'
              }]}
              placeholder="Phone Number"
              placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
              value={customerPhone}
              onChangeText={setCustomerPhone}
              keyboardType="phone-pad"
            />

            {/* Contact Picker Button */}
            <TouchableOpacity
              style={[styles.contactButton, { 
                backgroundColor: loadingContacts 
                  ? (isDarkMode ? '#4B5563' : '#E5E7EB')
                  : (isDarkMode ? '#374151' : '#F3F4F6'),
                borderColor: isDarkMode ? '#4B5563' : '#D1D5DB',
                opacity: loadingContacts ? 0.7 : 1
              }]}
              onPress={loadContacts}
              disabled={loadingContacts}
            >
              {loadingContacts ? (
                <ActivityIndicator size="small" />
              ) : (
                <Ionicons name="call-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              )}
              <Text style={[styles.contactButtonText, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                {loadingContacts ? 'Loading Contacts...' : 'Import from Contacts'}
              </Text>
              {!loadingContacts && (
                <Ionicons name="person-add-outline" size={16} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              )}
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: addingCustomer ? '#6B7280' : '#10B981' }]}
              onPress={handleAddCustomer}
              disabled={addingCustomer}
            >
              <Text style={styles.modalButtonText}>
                {addingCustomer ? 'Adding...' : 'Add Customer'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Contact Picker Modal */}
      <Modal
        visible={showContactPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setShowContactPicker(false);
          setContactSearchQuery('');
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.contactPickerContent, { backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF' }]}>
            <View style={styles.modalHeader}>
              <View style={styles.contactPickerTitleContainer}>
                <Ionicons name="call-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                <Text style={[styles.modalTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  Select Contact ({filteredContacts.length})
                </Text>
              </View>
              <TouchableOpacity 
                onPress={() => {
                  setShowContactPicker(false);
                  setContactSearchQuery('');
                }}
                style={styles.contactPickerCloseButton}
              >
                <Ionicons name="close" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              </TouchableOpacity>
            </View>
            
            {/* Search Input */}
            <View style={styles.contactSearchContainer}>
              <TextInput
                style={[styles.contactSearchInput, {
                  backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
                  color: isDarkMode ? '#FFFFFF' : '#1F2937',
                  borderColor: isDarkMode ? '#4B5563' : '#D1D5DB'
                }]}
                placeholder="Search contacts..."
                placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                value={contactSearchQuery}
                onChangeText={setContactSearchQuery}
                autoFocus={true}
              />
            </View>
            
            <ScrollView style={styles.contactList} showsVerticalScrollIndicator={false}>
              {filteredContacts.length > 0 ? (
                <>
                  {filteredContacts.map((contact, index) => (
                    <TouchableOpacity
                      key={`${contact.id || index}`}
                      style={[styles.contactItem, { 
                        backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
                        borderColor: isDarkMode ? '#4B5563' : '#E5E7EB'
                      }]}
                      onPress={() => selectContact(contact)}
                    >
                      <View style={styles.contactInfo}>
                        <Text style={[styles.contactName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                          <Text>{contact.name}</Text>
                        </Text>
                        {contact.phoneNumbers && contact.phoneNumbers.length > 0 && (
                          <Text style={[styles.contactPhone, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                            <Text>{contact.phoneNumbers[0].number}</Text>
                          </Text>
                        )}
                      </View>
                      <Ionicons name="person-add-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                    </TouchableOpacity>
                  ))}
                </>
              ) : (
                <View style={styles.emptyContacts}>
                  <Ionicons name="call-outline" size={48} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                  <Text style={[styles.emptyContactsText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                    {contactSearchQuery ? 'No matching contacts' : 'No contacts found'}
                  </Text>
                  <Text style={[styles.emptyContactsSubtext, { color: isDarkMode ? '#6B7280' : '#9CA3AF' }]}>
                    {contactSearchQuery 
                      ? 'Try a different search term' 
                      : 'Make sure you have contacts saved on your device'
                    }
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Transaction Modal */}
      <AddTransactionModal
        visible={showAddTransaction}
        onClose={() => {
          setShowAddTransaction(false);
          setPresetTransactionType(null);
        }}
        onTransactionAdded={() => {
          setShowAddTransaction(false);
          setSelectedCustomer(null);
          setPresetTransactionType(null);
        }}
        customer={selectedCustomer}
        customers={customers}
        onAddCustomer={() => setShowAddCustomer(true)}
        presetType={presetTransactionType}
        onAddTransaction={handleAddTransaction}
      />

      {/* Edit Customer Modal */}
      <EditCustomerModal
        visible={showEditCustomer}
        onClose={() => setShowEditCustomer(false)}
        onCustomerUpdated={() => {
          setShowEditCustomer(false);
          setSelectedCustomer(null);
        }}
        customer={selectedCustomer}
        onUpdateCustomer={handleUpdateCustomer}
      />

      {/* Auto Calculation & SMS Settings Modal */}
      <AutoCalculationSettingsModal
        visible={showSettings}
        onClose={() => setShowSettings(false)}
        businessName={business?.name || 'My Business'}
        businessPhone={business?.phone || 'No phone'}
      />

      {/* Filter Modal */}
      <Modal
        visible={showFilter}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowFilter(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.filterModal, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                Filter Customers
              </Text>
              <TouchableOpacity onPress={() => setShowFilter(false)}>
                <Ionicons name="close" size={24} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity
              style={[styles.filterOption, filterType === 'all' && styles.filterOptionActive]}
              onPress={() => {
                setFilterType('all');
                setShowFilter(false);
              }}
            >
              <Text style={[styles.filterOptionText, filterType === 'all' && styles.filterOptionTextActive]}>
                All Customers
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.filterOption, filterType === 'positive' && styles.filterOptionActive]}
              onPress={() => {
                setFilterType('positive');
                setShowFilter(false);
              }}
            >
              <Text style={[styles.filterOptionText, filterType === 'positive' && styles.filterOptionTextActive]}>
                Positive Balance (₹+)
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.filterOption, filterType === 'negative' && styles.filterOptionActive]}
              onPress={() => {
                setFilterType('negative');
                setShowFilter(false);
              }}
            >
              <Text style={[styles.filterOptionText, filterType === 'negative' && styles.filterOptionTextActive]}>
                Negative Balance (₹-)
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.filterOption, filterType === 'zero' && styles.filterOptionActive]}
              onPress={() => {
                setFilterType('zero');
                setShowFilter(false);
              }}
            >
              <Text style={[styles.filterOptionText, filterType === 'zero' && styles.filterOptionTextActive]}>
                Zero Balance (₹0)
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {showBusinessSwitcher && (
        <BusinessSwitcher 
          user={user!} 
          onBusinessSwitch={handleBusinessSwitchComplete}
        />
      )}

      {/* Customer Report Modal */}
      <CustomerReportModal
        visible={showCustomerReport}
        onClose={() => setShowCustomerReport(false)}
        customer={selectedCustomerForReport}
        transactions={transactions}
        onAddTransaction={handleAddTransactionFromReport}
        businessName={business?.name || 'Business'}
      />

      {/* Periodic Report Modal */}
      <PeriodicReportModal
        visible={showPeriodicReport}
        onClose={() => setShowPeriodicReport(false)}
        customers={customers}
        transactions={transactions}
        businessName={business?.name || 'Business'}
      />
    </SafeAreaView>
  );
}