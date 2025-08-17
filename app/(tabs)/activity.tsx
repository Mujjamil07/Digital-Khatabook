import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useFirestoreData } from '@/hooks/useFirestoreData';
import { useTheme } from '@/hooks/useTheme';
import { useUserNames } from '@/hooks/useUserNames';
import BusinessHeader from '@/components/BusinessHeader';

interface ActivityItem {
  id: string;
  type: 'transaction_added' | 'customer_added' | 'customer_updated' | 'transaction_updated';
  title: string;
  description: string;
  amount?: number;
  transactionType?: 'credit' | 'debit'; // Add transaction type for color coding
  customerName?: string;
  user: string;
  timestamp: Date;
  icon: string;
  iconColor: string;
  tagColor: string;
}

export default function ActivityScreen() {
  const { user } = useAuth();
  const { business } = useBusiness(user);
  const { customers, transactions } = useFirestoreData(user, business?.id);
  const { isDarkMode } = useTheme();
  
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'transactions' | 'customers'>('all');

  // Get unique user IDs for the useUserNames hook
  const userIds = [...new Set([
    ...customers.map(c => c.createdBy).filter((id): id is string => Boolean(id)),
    ...transactions.map(t => t.createdBy).filter((id): id is string => Boolean(id))
  ])];
  const { getUserName } = useUserNames(userIds);

  useEffect(() => {
    generateActivities();
  }, [customers, transactions, business]);

  const generateActivities = () => {
    const newActivities: ActivityItem[] = [];

    // Add transaction activities
    transactions.forEach(transaction => {
      const customer = customers.find(c => c.id === transaction.customerId);
      const customerName = customer?.name || 'Unknown Customer';
      const type = transaction.type === 'credit' ? 'GAVE' : 'RECEIVED';
      
      newActivities.push({
        id: `transaction-${transaction.id}`,
        type: 'transaction_added',
        title: `Added ${transaction.type} entry of ₹${transaction.amount} for ${customerName}`,
        description: `${getUserName(transaction.createdBy || '', user?.id)} • ${new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN')} at ${new Date(transaction.date || transaction.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`,
        amount: transaction.amount,
        transactionType: transaction.type, // Add transaction type for color coding
        customerName: customerName,
        user: transaction.createdBy || '',
        timestamp: new Date(transaction.date || transaction.createdAt),
        icon: '💳',
        iconColor: '#3B82F6',
        tagColor: '#10B981'
      });
    });

    // Add customer activities
    customers.forEach(customer => {
      newActivities.push({
        id: `customer-${customer.id}`,
        type: 'customer_added',
        title: `Added new customer: ${customer.name}`,
        description: `${getUserName(customer.createdBy || '', user?.id)} • ${new Date(customer.createdAt).toLocaleDateString('en-IN')} at ${new Date(customer.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`,
        customerName: customer.name,
        user: customer.createdBy || '',
        timestamp: new Date(customer.createdAt),
        icon: '👤',
        iconColor: '#6B7280',
        tagColor: '#3B82F6'
      });
    });

    // Sort by timestamp (newest first)
    newActivities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    setActivities(newActivities);
  };

  const onRefresh = () => {
    setRefreshing(true);
    generateActivities();
    setTimeout(() => setRefreshing(false), 1000);
  };

  const filteredActivities = activities.filter(activity => {
    if (filterType === 'all') return true;
    if (filterType === 'transactions') return activity.type.includes('transaction');
    if (filterType === 'customers') return activity.type.includes('customer');
    return true;
  });

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'transaction_added':
        return '💳';
      case 'customer_added':
        return '👤';
      case 'customer_updated':
        return '✏️';
      default:
        return '📝';
    }
  };

  const getActivityTag = (type: string) => {
    switch (type) {
      case 'transaction_added':
        return 'transaction added';
      case 'customer_added':
        return 'customer added';
      case 'customer_updated':
        return 'customer updated';
      default:
        return 'activity';
    }
  };

  // Function to get balance color based on transaction type
  const getBalanceColor = (transactionType?: 'credit' | 'debit') => {
    if (transactionType === 'credit') {
      return '#10B981'; // Green for credit
    } else if (transactionType === 'debit') {
      return '#EF4444'; // Red for debit
    } else {
      return isDarkMode ? '#9CA3AF' : '#6B7280'; // Gray for other cases
    }
  };

  const styles = getStyles(isDarkMode);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#111827' : '#F9FAFB' }]}>
      {business && user && (
        <BusinessHeader 
          user={user}
        />
      )}
      
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Ionicons name="pulse" size={24} color="#8B5CF6" />
            <Text style={[styles.pageTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
              Team Activity
            </Text>
          </View>
                     <TouchableOpacity 
             style={[styles.viewAllButton, filterType === 'all' && styles.viewAllButtonActive]}
             onPress={() => setFilterType('all')}
           >
             <Text style={[styles.viewAllText, filterType === 'all' && styles.viewAllTextActive]}>
               View All
             </Text>
             <Ionicons 
               name="chevron-forward" 
               size={16} 
               color={filterType === 'all' ? '#8B5CF6' : (isDarkMode ? '#9CA3AF' : '#6B7280')} 
             />
           </TouchableOpacity>
        </View>

        {/* Filter Buttons */}
        <View style={styles.filterContainer}>
          <TouchableOpacity 
            style={[styles.filterButton, filterType === 'all' && styles.filterButtonActive]}
            onPress={() => setFilterType('all')}
          >
            <Text style={[styles.filterText, filterType === 'all' && styles.filterTextActive]}>
              All Activities
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.filterButton, filterType === 'transactions' && styles.filterButtonActive]}
            onPress={() => setFilterType('transactions')}
          >
            <Text style={[styles.filterText, filterType === 'transactions' && styles.filterTextActive]}>
              Transactions
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.filterButton, filterType === 'customers' && styles.filterButtonActive]}
            onPress={() => setFilterType('customers')}
          >
            <Text style={[styles.filterText, filterType === 'customers' && styles.filterTextActive]}>
              Customers
            </Text>
          </TouchableOpacity>
        </View>

        {/* Activity List */}
        <ScrollView 
          style={styles.activityList}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
            />
          }
        >
          {filteredActivities.map((activity, index) => (
            <View key={activity.id} style={[styles.activityCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <View style={styles.activityIcon}>
                <Text style={styles.activityIconText}>{activity.icon}</Text>
              </View>
              
              <View style={styles.activityContent}>
                <Text style={[styles.activityTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {activity.title}
                </Text>
                <Text style={[styles.activityDescription, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                  {activity.description}
                </Text>
                
                {activity.amount && (
                  <View style={styles.amountTag}>
                    <Text style={[styles.amountText, { color: getBalanceColor(activity.transactionType) }]}>
                      ₹{activity.amount}
                    </Text>
                  </View>
                )}
                
                {activity.customerName && (
                  <View style={styles.customerTag}>
                    <Text style={styles.customerText}>{activity.customerName}</Text>
                  </View>
                )}
              </View>
              
              <View style={[styles.activityTag, { backgroundColor: activity.tagColor }]}>
                <Text style={styles.activityTagText}>
                  {getActivityTag(activity.type)}
                </Text>
              </View>
            </View>
          ))}
          
          {filteredActivities.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="pulse-outline" size={48} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
              <Text style={[styles.emptyText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                No activities yet
              </Text>
              <Text style={[styles.emptySubtext, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                Start adding customers and transactions to see activity feed
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const getStyles = (isDarkMode: boolean) => StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 24,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '500',
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
  },
  viewAllTextActive: {
    color: '#8B5CF6',
  },
  viewAllButtonActive: {
    backgroundColor: isDarkMode ? '#374151' : '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: isDarkMode ? '#374151' : '#F3F4F6',
  },
  filterButtonActive: {
    backgroundColor: '#8B5CF6',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  activityList: {
    flex: 1,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: isDarkMode ? '#4B5563' : '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  activityIconText: {
    fontSize: 14,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 3,
    lineHeight: 18,
  },
  activityDescription: {
    fontSize: 12,
    marginBottom: 6,
    lineHeight: 16,
  },
  amountTag: {
    backgroundColor: isDarkMode ? '#4B5563' : '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 3,
  },
  amountText: {
    fontSize: 11,
    fontWeight: '500',
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
  },
  customerTag: {
    backgroundColor: isDarkMode ? '#4B5563' : '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  customerText: {
    fontSize: 11,
    fontWeight: '500',
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
  },
  activityTag: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    marginLeft: 6,
  },
  activityTagText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});
