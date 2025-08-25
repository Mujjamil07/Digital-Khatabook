import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  RefreshControl,
  Platform,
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
  customerName?: string;
  timestamp: Date;
  createdBy: string;
}

type FilterType = 'all' | 'transactions' | 'customers';

export default function ActivityScreen() {
  const { user } = useAuth();
  const { business } = useBusiness(user);
  const { customers, transactions, loading } = useFirestoreData(user, business?.id);
  const { isDarkMode } = useTheme();
  
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all');
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [showAllActivities, setShowAllActivities] = useState(false);

  // Get unique user IDs for the useUserNames hook
  const userIds = [...new Set([
    ...customers.map(c => c.createdBy),
    ...transactions.map(t => t.createdBy)
  ].filter((id): id is string => Boolean(id)))];
  const { getUserName } = useUserNames(userIds);

  // Generate activity items from transactions and customers
  useEffect(() => {
    if (!customers || !transactions) return;

    const activityItems: ActivityItem[] = [];

    // Add transaction activities
    transactions.forEach((transaction) => {
      const customer = customers.find(c => c.id === transaction.customerId);
      const customerName = customer?.name || 'Unknown Customer';
      
      activityItems.push({
        id: `transaction_${transaction.id}`,
        type: 'transaction_added',
        title: `Added ${transaction.type === 'credit' ? 'You Got' : 'You Gave'} entry of ₹${transaction.amount} for ${customerName}`,
        description: `Added ${transaction.type === 'credit' ? 'You Got' : 'You Gave'} entry of ₹${transaction.amount} for ${customerName}`,
        amount: transaction.amount,
        customerName,
        timestamp: new Date(transaction.date || transaction.createdAt),
        createdBy: transaction.createdBy || '',
      });
    });

    // Add customer activities
    customers.forEach((customer) => {
      activityItems.push({
        id: `customer_${customer.id}`,
        type: 'customer_added',
        title: `Added new customer: ${customer.name}`,
        description: `Added new customer: ${customer.name}`,
        customerName: customer.name,
        timestamp: new Date(customer.createdAt),
        createdBy: customer.createdBy || '',
      });
    });

    // Sort by timestamp (newest first)
    activityItems.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    // Apply filter
    let filteredActivities = activityItems;
    if (selectedFilter === 'transactions') {
      filteredActivities = activityItems.filter(item => item.type === 'transaction_added');
    } else if (selectedFilter === 'customers') {
      filteredActivities = activityItems.filter(item => item.type === 'customer_added');
    }

    // Show limited activities by default, all when "View All" is clicked
    const activitiesToShow = showAllActivities ? filteredActivities : filteredActivities.slice(0, 10);
    setActivities(activitiesToShow);
  }, [customers, transactions, selectedFilter, showAllActivities]);

  const onRefresh = async () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }) + ' at ' + date.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'transaction_added':
        return 'card';
      case 'customer_added':
        return 'person';
      default:
        return 'card';
    }
  };

  const getStatusText = (type: string) => {
    switch (type) {
      case 'transaction_added':
        return 'TRANSACTION ADDED';
      case 'customer_added':
        return 'CUSTOMER ADDED';
      default:
        return 'ACTIVITY';
    }
  };

  const getStatusColor = (type: string) => {
    switch (type) {
      case 'transaction_added':
        return '#10B981';
      case 'customer_added':
        return '#3B82F6';
      default:
        return '#6B7280';
    }
  };

  const getAmountColor = (type: string, transactionType?: string) => {
    if (type === 'transaction_added') {
      return transactionType === 'credit' ? '#10B981' : '#EF4444';
    }
    return '#6B7280';
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
            Loading activities...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF' }]}>
        <View style={styles.headerTop}>
          <View style={styles.ownerInfo}>
            <Ionicons name="person-circle" size={16} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
            <Text style={[styles.ownerText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
              Owner
            </Text>
          </View>
        </View>
        
        <View style={styles.headerMain}>
          <View style={styles.titleContainer}>
            <Ionicons name="pulse" size={24} color="#8B5CF6" />
            <Text style={[styles.headerTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
              Team Activity
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.viewAllButton}
            onPress={() => setShowAllActivities(!showAllActivities)}
          >
            <Text style={styles.viewAllText}>
              {showAllActivities ? 'Show Less' : 'View All >'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Buttons */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedFilter === 'all' && styles.filterButtonActive
          ]}
          onPress={() => setSelectedFilter('all')}
        >
          <Text style={[
            styles.filterButtonText,
            selectedFilter === 'all' && styles.filterButtonTextActive
          ]}>
            All Activities
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedFilter === 'transactions' && styles.filterButtonActive
          ]}
          onPress={() => setSelectedFilter('transactions')}
        >
          <Text style={[
            styles.filterButtonText,
            selectedFilter === 'transactions' && styles.filterButtonTextActive
          ]}>
            Transactions
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedFilter === 'customers' && styles.filterButtonActive
          ]}
          onPress={() => setSelectedFilter('customers')}
        >
          <Text style={[
            styles.filterButtonText,
            selectedFilter === 'customers' && styles.filterButtonTextActive
          ]}>
            Customers
          </Text>
        </TouchableOpacity>
      </View>

      {/* Activity List */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
          />
        }
      >
        {activities.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="time-outline" size={48} color={isDarkMode ? '#6B7280' : '#9CA3AF'} />
            <Text style={[styles.emptyText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
              No activities found
            </Text>
          </View>
        ) : (
          activities.map((activity) => {
            const transaction = transactions.find(t => t.id === activity.id.replace('transaction_', ''));
            const transactionType = transaction?.type;
            
            return (
              <View key={activity.id} style={[styles.activityCard, { backgroundColor: isDarkMode ? '#374151' : '#F9FAFB' }]}>
                <View style={styles.activityHeader}>
                  <View style={styles.activityIconContainer}>
                    <Ionicons 
                      name={getActivityIcon(activity.type) as any} 
                      size={20} 
                      color="#F59E0B" 
                    />
                  </View>
                  
                  <View style={styles.activityContent}>
                    <Text 
                      style={[styles.activityTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}
                    >
                      {activity.title}
                    </Text>
                    
                    <View style={styles.activityMeta}>
                      <Text style={[styles.activityUser, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                        You • {formatDate(activity.timestamp)}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(activity.type) }]}>
                    <Text style={styles.statusText}>
                      {getStatusText(activity.type)}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.activityTags}>
                  {activity.amount && (
                    <View style={[styles.tag, { backgroundColor: isDarkMode ? '#4B5563' : '#E5E7EB' }]}>
                      <Text style={[styles.tagText, { color: getAmountColor(activity.type, transactionType) }]}>
                        ₹{activity.amount}
                      </Text>
                    </View>
                  )}
                  
                  {activity.customerName && (
                    <View style={[styles.tag, { backgroundColor: isDarkMode ? '#4B5563' : '#E5E7EB' }]}>
                      <Text style={[styles.tagText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                        {activity.customerName}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTop: {
    marginBottom: 8,
  },
  ownerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ownerText: {
    fontSize: 12,
    fontWeight: '500',
  },
  headerMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  viewAllButton: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  viewAllText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: Platform.OS === 'web' ? 20 : 16,
    paddingVertical: Platform.OS === 'web' ? 16 : 12,
    gap: Platform.OS === 'web' ? 8 : 6,
  },
  filterButton: {
    flex: 1,
    paddingVertical: Platform.OS === 'web' ? 10 : 8,
    paddingHorizontal: Platform.OS === 'web' ? 16 : 8,
    borderRadius: Platform.OS === 'web' ? 20 : 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#8B5CF6',
  },
  filterButtonText: {
    fontSize: Platform.OS === 'web' ? 14 : 12,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
    flexShrink: 1,
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
  },
  activityCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  activityHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  activityIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  activityContent: {
    flex: 1,
    justifyContent: 'flex-start',
    alignSelf: 'flex-start',
    minWidth: 0,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
    lineHeight: 20,
    textAlign: 'left',
    flexShrink: 1,
  },
  activityMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activityUser: {
    fontSize: 12,
    fontWeight: '400',
    textAlign: 'left',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  activityTags: {
    flexDirection: 'row',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
