import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Customer, Transaction } from '@/types/khatabook';

const OFFLINE_CUSTOMERS_KEY = 'offline_customers';
const OFFLINE_TRANSACTIONS_KEY = 'offline_transactions';
const PENDING_CHANGES_KEY = 'pending_changes';

interface PendingChange {
  id: string;
  type: 'customer_add' | 'customer_update' | 'customer_delete' | 'transaction_add';
  data: any;
  timestamp: string;
}

export const useOfflineSync = () => {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingChanges, setPendingChanges] = useState<PendingChange[]>([]);

  useEffect(() => {
    loadPendingChanges();
  }, []);

  const loadPendingChanges = async () => {
    try {
      const stored = await AsyncStorage.getItem(PENDING_CHANGES_KEY);
      if (stored) {
        setPendingChanges(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Error loading pending changes:', error);
    }
  };

  const savePendingChanges = async (changes: PendingChange[]) => {
    try {
      await AsyncStorage.setItem(PENDING_CHANGES_KEY, JSON.stringify(changes));
      setPendingChanges(changes);
    } catch (error) {
      console.error('Error saving pending changes:', error);
    }
  };

  const addPendingChange = async (change: Omit<PendingChange, 'id' | 'timestamp'>) => {
    const newChange: PendingChange = {
      ...change,
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
    };
    
    const updatedChanges = [...pendingChanges, newChange];
    await savePendingChanges(updatedChanges);
  };

  const clearPendingChanges = async () => {
    await savePendingChanges([]);
  };

  const saveOfflineData = async (customers: Customer[], transactions: Transaction[]) => {
    try {
      await AsyncStorage.setItem(OFFLINE_CUSTOMERS_KEY, JSON.stringify(customers));
      await AsyncStorage.setItem(OFFLINE_TRANSACTIONS_KEY, JSON.stringify(transactions));
    } catch (error) {
      console.error('Error saving offline data:', error);
    }
  };

  const loadOfflineData = async () => {
    try {
      const customersData = await AsyncStorage.getItem(OFFLINE_CUSTOMERS_KEY);
      const transactionsData = await AsyncStorage.getItem(OFFLINE_TRANSACTIONS_KEY);
      
      return {
        customers: customersData ? JSON.parse(customersData) : [],
        transactions: transactionsData ? JSON.parse(transactionsData) : [],
      };
    } catch (error) {
      console.error('Error loading offline data:', error);
      return { customers: [], transactions: [] };
    }
  };

  return {
    isOnline,
    pendingChanges,
    addPendingChange,
    clearPendingChanges,
    saveOfflineData,
    loadOfflineData,
  };
};