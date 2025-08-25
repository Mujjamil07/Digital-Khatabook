import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  StatusBar,
  Dimensions,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useFirestoreData } from '@/hooks/useFirestoreData';
import { useTheme } from '@/hooks/useTheme';
import { useUserNames } from '@/hooks/useUserNames';
import BusinessHeader from '@/components/BusinessHeader';
import BusinessSwitcher from '@/components/BusinessSwitcher';
import EditTransactionModal from '@/components/EditTransactionModal';

import { Transaction, Customer } from '@/types/khatabook';

export default function TransactionsScreen() {
  const { user } = useAuth();
  const { business } = useBusiness(user);
  const { transactions, customers, updateTransaction, deleteTransaction, loading } = useFirestoreData(user, business?.id);
  const { isDarkMode } = useTheme();

  // Get screen dimensions for responsive design
  const { width: screenWidth } = Dimensions.get('window');
  const isSmallScreen = screenWidth < 400;

  // Get unique user IDs from transactions for the useUserNames hook
  const transactionCreatorIds = [...new Set(transactions.map(transaction => transaction.createdBy).filter((id): id is string => Boolean(id)))];
  const { getUserName } = useUserNames(transactionCreatorIds);

  const [showBusinessSwitcher, setShowBusinessSwitcher] = useState(false);
  const [showEditTransaction, setShowEditTransaction] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  const handleBusinessSwitch = () => {
    setShowBusinessSwitcher(true);
  };

  const handleBusinessSwitchComplete = () => {
    setShowBusinessSwitcher(false);
  };

  const handleEditTransaction = (transaction: Transaction) => {
    console.log('🔍 DEBUG: handleEditTransaction called with:', transaction);
    setSelectedTransaction(transaction);
    setShowEditTransaction(true);
    console.log('🔍 DEBUG: Modal state set to true');
  };

  const handleDeleteTransaction = (transaction: Transaction) => {
    console.log('🔍 DEBUG: handleDeleteTransaction called with transaction:', transaction.id);
    
    const customer = customers.find(c => c.id === transaction.customerId);
    const customerName = customer ? customer.name : 'Unknown Customer';
    
    Alert.alert(
      'Delete Transaction',
      `Are you sure you want to delete this ${transaction.type} transaction of ₹${transaction.amount} for ${customerName}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            console.log('🔍 DEBUG: Delete confirmed, calling deleteTransaction');
            try {
              const result = await deleteTransaction(transaction.id);
              console.log('🔍 DEBUG: deleteTransaction result:', result);
              if (result.success) {
                Alert.alert('Success', 'Transaction deleted successfully');
              } else {
                Alert.alert('Error', result.error || 'Failed to delete transaction');
              }
            } catch (error) {
              console.error('🔍 DEBUG: handleDeleteTransaction error:', error);
              Alert.alert('Error', 'An unexpected error occurred');
            }
          },
        },
      ]
    );
  };

  const handleUpdateTransaction = async (
    transactionId: string,
    updates: {
      amount?: number;
      quantity?: number;
      type?: 'credit' | 'debit';
      description?: string;
      date?: string;
    }
  ) => {
    try {
      console.log('🔍 DEBUG: handleUpdateTransaction called with:', {
        transactionId,
        updates,
        businessId: business?.id,
      });

      const result = await updateTransaction(transactionId, updates);
      if (result.success) {
        Alert.alert('Success', 'Transaction updated successfully');
        setShowEditTransaction(false);
      } else {
        Alert.alert('Error', result.error || 'Failed to update transaction');
      }
      return result;
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
      return { success: false, error: 'An unexpected error occurred' };
    }
  };

  // Calculate summary statistics
  const totalTransactions = transactions.length;
  const totalCredits = transactions
    .filter(t => t.type === 'credit')
    .reduce((sum, t) => sum + t.amount * (t.quantity || 1), 0);
  const totalDebits = transactions
    .filter(t => t.type === 'debit')
    .reduce((sum, t) => sum + t.amount * (t.quantity || 1), 0);
  const netBalance = totalCredits - totalDebits;

  // Function to get transaction type color
  const getTransactionTypeColor = (type: 'credit' | 'debit') => {
    return type === 'credit' ? '#10B981' : '#EF4444';
  };

  // Function to get transaction type icon
  const getTransactionTypeIcon = (type: 'credit' | 'debit') => {
    return type === 'credit' ? 'trending-up' : 'trending-down';
  };

  // Function to format amount
  const formatAmount = (amount: number) => {
    return amount.toLocaleString();
  };

  // Function to format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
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
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Platform.OS === 'web' ? 20 : 16,
      paddingHorizontal: Platform.OS === 'web' ? 4 : 2,
      marginBottom: Platform.OS === 'web' ? 16 : 12,
    },
    headerLeft: {
      flex: 1,
    },
    headerTitle: {
      fontSize: Platform.OS === 'web' ? (isSmallScreen ? 20 : 28) : (isSmallScreen ? 18 : 22),
      fontWeight: '700',
      color: isDarkMode ? '#F1F5F9' : '#1E293B',
      letterSpacing: -0.5,
    },

    summaryContainer: {
      flexDirection: 'row',
      gap: Platform.OS === 'web' ? 12 : 8,
      marginBottom: Platform.OS === 'web' ? 20 : 16,
    },
    summaryCard: {
      flex: 1,
      padding: Platform.OS === 'web' ? 16 : 12,
      borderRadius: Platform.OS === 'web' ? 16 : 12,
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
      width: Platform.OS === 'web' ? 40 : 32,
      height: Platform.OS === 'web' ? 40 : 32,
      borderRadius: Platform.OS === 'web' ? 20 : 16,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Platform.OS === 'web' ? 8 : 6,
    },
    summaryNumber: {
      fontSize: Platform.OS === 'web' ? 16 : 14,
      fontWeight: '700',
      marginBottom: Platform.OS === 'web' ? 4 : 2,
    },
    summaryLabel: {
      fontSize: Platform.OS === 'web' ? 12 : 11,
      fontWeight: '500',
      textAlign: 'center',
      minHeight: Platform.OS === 'web' ? 16 : 14,
      lineHeight: Platform.OS === 'web' ? 16 : 14,
    },
    transactionList: {
      flex: 1,
    },
    transactionCard: {
      padding: Platform.OS === 'web' ? 12 : 10,
      borderRadius: Platform.OS === 'web' ? 10 : 8,
      marginBottom: Platform.OS === 'web' ? 6 : 4,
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
    transactionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    transactionInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    customerAvatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: isDarkMode ? '#334155' : '#F1F5F9',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },
    avatarText: {
      fontSize: 14,
      fontWeight: '700',
    },
    transactionDetails: {
      flex: 1,
    },
    customerName: {
      fontSize: 15,
      fontWeight: '600',
      marginBottom: 3,
    },
    transactionDate: {
      fontSize: 13,
      fontWeight: '400',
      marginBottom: 3,
    },
    transactionDescription: {
      fontSize: 13,
      fontWeight: '400',
      lineHeight: 18,
    },
    transactionAmount: {
      alignItems: 'flex-end',
    },
    amountContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 6,
      paddingVertical: 3,
      borderRadius: 6,
      gap: 3,
      marginBottom: 3,
    },
    amountText: {
      fontSize: 14,
      fontWeight: '700',
    },
    transactionType: {
      fontSize: 11,
      fontWeight: '600',
      textTransform: 'uppercase',
    },
    transactionActions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 8,
    },
    actionButton: {
      padding: 6,
      borderRadius: 6,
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
      marginTop: 16,
      marginBottom: 8,
    },
    emptySubtext: {
      fontSize: 16,
      textAlign: 'center',
      paddingHorizontal: 40,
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
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={isDarkMode ? '#0F172A' : '#F8FAFC'} />
      {user && <BusinessHeader user={user} onBusinessSwitch={handleBusinessSwitch} />}
      

      
      <View style={styles.content}>
        {/* Modern Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[styles.headerTitle, { color: isDarkMode ? '#FFFFFF' : '#1E293B' }]}>
              Transactions
            </Text>
          </View>
        </View>

        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
                     <View style={[styles.summaryCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}>
             <View style={[styles.summaryIcon, { backgroundColor: isDarkMode ? '#DC2626' : '#FEE2E2' }]}>
               <Ionicons name="trending-down" size={20} color={isDarkMode ? '#FFFFFF' : '#DC2626'} />
             </View>
             <Text style={[styles.summaryNumber, { color: isDarkMode ? '#FFFFFF' : '#1F293B' }]}>
               ₹{formatAmount(totalDebits)}
             </Text>
             <Text style={[styles.summaryLabel, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
               Total Give
             </Text>
           </View>
           
           <View style={[styles.summaryCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}>
             <View style={[styles.summaryIcon, { backgroundColor: isDarkMode ? '#059669' : '#D1FAE5' }]}>
               <Ionicons name="trending-up" size={20} color={isDarkMode ? '#FFFFFF' : '#059669'} />
             </View>
             <Text style={[styles.summaryNumber, { color: isDarkMode ? '#FFFFFF' : '#1F293B' }]}>
               ₹{formatAmount(totalCredits)}
             </Text>
             <Text style={[styles.summaryLabel, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
               Total Got
             </Text>
           </View>
          
          <View style={[styles.summaryCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}>
            <View style={[styles.summaryIcon, { backgroundColor: isDarkMode ? '#0F766E' : '#CCFBF1' }]}>
              <Ionicons name="wallet" size={20} color={isDarkMode ? '#FFFFFF' : '#0F766E'} />
            </View>
            <Text style={[styles.summaryNumber, { color: isDarkMode ? '#FFFFFF' : '#1E293B' }]}>
              ₹{formatAmount(Math.abs(netBalance))}
            </Text>
            <Text style={[styles.summaryLabel, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
              Net Balance
            </Text>
          </View>
        </View>

        {/* Transaction List */}
        <ScrollView 
          style={styles.transactionList}
          showsVerticalScrollIndicator={false}
        >
          {transactions
            .sort((a, b) => {
              const dateA = new Date(a.date || a.createdAt).getTime();
              const dateB = new Date(b.date || b.createdAt).getTime();
              return dateB - dateA; // Latest first
            })
            .map((transaction) => {
            const customer = customers.find(c => c.id === transaction.customerId);
            const customerName = customer ? customer.name : 'Unknown Customer';
            
            return (
              <View
                key={transaction.id}
                style={[styles.transactionCard, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}
              >
                <View style={styles.transactionHeader}>
                  <View style={styles.transactionInfo}>
                    <View style={styles.customerAvatar}>
                      <Text style={[styles.avatarText, { color: isDarkMode ? '#FFFFFF' : '#1E293B' }]}>
                        {customerName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.transactionDetails}>
                      <Text style={[styles.customerName, { color: isDarkMode ? '#FFFFFF' : '#1E293B' }]}>
                        {customerName}
                      </Text>
                      <Text style={[styles.transactionDate, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                        {formatDate(transaction.date || transaction.createdAt)}
                      </Text>
                      {transaction.description && (
                        <Text style={[styles.transactionDescription, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                          {transaction.description}
                        </Text>
                      )}
                    </View>
                  </View>
                  
                  <View style={styles.transactionAmount}>
                    <View style={[styles.amountContainer, { backgroundColor: getTransactionTypeColor(transaction.type) + '20' }]}>
                      <Ionicons 
                        name={getTransactionTypeIcon(transaction.type)} 
                        size={14} 
                        color={getTransactionTypeColor(transaction.type)} 
                      />
                      <Text style={[styles.amountText, { color: getTransactionTypeColor(transaction.type) }]}>
                        {transaction.type === 'credit' ? '+' : '-'}₹{formatAmount(transaction.amount)}
                        {transaction.quantity && ` x ${transaction.quantity} = ₹${formatAmount(transaction.amount * transaction.quantity)}`}
                      </Text>
                    </View>
                    <Text style={[styles.transactionType, { color: getTransactionTypeColor(transaction.type) }]}>
                      {transaction.type === 'credit' ? 'YOU GOT' : 'YOU GAVE'}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.transactionActions} pointerEvents="auto">
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: isDarkMode ? '#334155' : '#F1F5F9' }]}
                    onPress={() => handleEditTransaction(transaction)}
                  >
                    <Ionicons name="create-outline" size={14} color={isDarkMode ? '#94A3B8' : '#64748B'} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={() => {
                      console.log('🔍 DEBUG: Delete button pressed for transaction:', transaction.id);
                      handleDeleteTransaction(transaction);
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="trash-outline" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
          
          {transactions.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="document-text-outline" size={48} color={isDarkMode ? '#94A3B8' : '#64748B'} />
              <Text style={[styles.emptyText, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                No transactions yet
              </Text>
              <Text style={[styles.emptySubtext, { color: isDarkMode ? '#64748B' : '#94A3B8' }]}>
                Add transactions to see them here
              </Text>
            </View>
          )}
        </ScrollView>
      </View>

      {/* Business Switcher Modal */}
      {showBusinessSwitcher && (
        <BusinessSwitcher
          user={user!}
          onBusinessSwitch={handleBusinessSwitchComplete}
        />
      )}

      {/* Edit Transaction Modal */}
      <EditTransactionModal
        visible={showEditTransaction}
        transaction={selectedTransaction}
        onClose={() => setShowEditTransaction(false)}
        onUpdateTransaction={handleUpdateTransaction}
        onTransactionUpdated={() => {
          setShowEditTransaction(false);
          setSelectedTransaction(null);
        }}
      />
    </SafeAreaView>
  );
}