import AsyncStorage from '@react-native-async-storage/async-storage';
import { Customer, Transaction } from '@/types/khatabook';

const CUSTOMERS_KEY = 'khatabook_customers';
const TRANSACTIONS_KEY = 'khatabook_transactions';

export const saveCustomers = async (customers: Customer[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
  } catch (error) {
    console.error('Error saving customers:', error);
  }
};

export const saveTransactions = async (transactions: Transaction[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  } catch (error) {
    console.error('Error saving transactions:', error);
  }
};

export const loadCustomers = async (): Promise<Customer[]> => {
  try {
    const stored = await AsyncStorage.getItem(CUSTOMERS_KEY);
    return stored ? JSON.parse(stored) : getSampleCustomers();
  } catch (error) {
    console.error('Error loading customers:', error);
    return getSampleCustomers();
  }
};

export const loadTransactions = async (): Promise<Transaction[]> => {
  try {
    const stored = await AsyncStorage.getItem(TRANSACTIONS_KEY);
    return stored ? JSON.parse(stored) : getSampleTransactions();
  } catch (error) {
    console.error('Error loading transactions:', error);
    return getSampleTransactions();
  }
};

export const loadData = async () => {
  const customers = await loadCustomers();
  const transactions = await loadTransactions();
  return { customers, transactions };
};

// Sample data for demonstration
const getSampleCustomers = (): Customer[] => [
  {
    id: '1',
    businessId: 'sample-business',
    name: 'Rajesh Kumar',
    phone: '+91 98765 43210',
    balance: 700, // 1500 credit - 800 debit = 700
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: 'sample-user',
  },
  {
    id: '2',
    businessId: 'sample-business',
    name: 'Priya Sharma',
    phone: '+91 87654 32109',
    balance: -500, // 0 credit - 500 debit = -500
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: 'sample-user',
  },
  {
    id: '3',
    businessId: 'sample-business',
    name: 'Amit Patel',
    phone: '+91 76543 21098',
    balance: 2000, // 2000 credit - 0 debit = 2000
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: 'sample-user',
  },
];

const getSampleTransactions = (): Transaction[] => [
  {
    id: '1',
    businessId: 'sample-business',
    customerId: '1',
    amount: 1500,
    type: 'credit',
    description: 'Grocery supplies for shop',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: 'sample-user',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '2',
    businessId: 'sample-business',
    customerId: '2',
    amount: 500,
    type: 'debit',
    description: 'Payment received for services',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: 'sample-user',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '3',
    businessId: 'sample-business',
    customerId: '1',
    amount: 800,
    type: 'debit',
    description: 'Partial payment received',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: 'sample-user',
    date: new Date().toISOString(),
  },
  {
    id: '4',
    businessId: 'sample-business',
    customerId: '3',
    amount: 2000,
    type: 'credit',
    description: 'Electronics purchase',
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    createdBy: 'sample-user',
    date: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
  },
];