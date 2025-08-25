import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  deleteDoc,
  orderBy,
  writeBatch,
  getDocs,
  setDoc
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { Customer, Transaction, User } from '@/types/khatabook';

export const useFirestoreData = (user: User | null, businessId?: string) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Test Firebase connection on mount
  useEffect(() => {
    console.log('🔍 DEBUG: useFirestoreData initialized');
    console.log('🔍 DEBUG: Firebase db object:', db ? 'Initialized' : 'Not initialized');
    console.log('🔍 DEBUG: User:', user?.id ? 'Authenticated' : 'Not authenticated');
    console.log('🔍 DEBUG: Business ID:', businessId || 'Not selected');
  }, []);

  useEffect(() => {
    if (!user?.id || !businessId) {
      setCustomers([]);
      setTransactions([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    // Load customers
    const customersRef = collection(db, 'customers');
    const customersQuery = query(
      customersRef,
      where('businessId', '==', businessId)
    );

    const unsubscribeCustomers = onSnapshot(customersQuery, (snapshot) => {
      try {
        const customersData = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id
        })) as Customer[];
        
        console.log('🔍 DEBUG: Customers snapshot received:', customersData.length, 'customers');
        setCustomers(customersData);
      } catch (error) {
        console.error('🔍 DEBUG: Error in customers snapshot:', error);
        // Silent error handling for customers loading
        setCustomers([]);
      }
    });

    // Load transactions
    const transactionsRef = collection(db, 'transactions');
    const transactionsQuery = query(
      transactionsRef,
      where('businessId', '==', businessId)
    );

    const unsubscribeTransactions = onSnapshot(transactionsQuery, (snapshot) => {
      try {
        const transactionsData = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id
        })) as Transaction[];
        
        console.log('🔍 DEBUG: Transactions snapshot received:', transactionsData.length, 'transactions');
        setTransactions(transactionsData);
        setLoading(false);
      } catch (error) {
        console.error('🔍 DEBUG: Error in transactions snapshot:', error);
        // Silent error handling for transactions loading
        setTransactions([]);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeCustomers();
      unsubscribeTransactions();
    };
  }, [user?.id, businessId]);

  // Calculate customer balance based on transactions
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

  // Update customer balance in Firebase
  const updateCustomerBalance = async (customerId: string, newBalance: number) => {
    try {
      if (!db) {
        console.error('🔍 DEBUG: Firestore db is not initialized for customer balance update');
        return;
      }
      
      const customerRef = doc(db, 'customers', customerId);
      if (!customerRef) {
        console.error('🔍 DEBUG: Failed to create customer reference');
        return;
      }
      
      await updateDoc(customerRef, { balance: newBalance });
      console.log('🔍 DEBUG: Customer balance updated successfully:', { customerId, newBalance });
    } catch (error: any) {
      console.error('🔍 DEBUG: Error updating customer balance:', error);
      // Silent error handling for customer balance update
    }
  };

  const addCustomer = async (customerData: Omit<Customer, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>) => {
    if (!user?.id || !businessId) {
      return { success: false, error: 'User not authenticated or no business selected' };
    }

    try {
      const customerId = `customer_${Date.now()}`;
      const now = new Date().toISOString();
      
      const newCustomer: Customer = {
        ...customerData,
        id: customerId,
        businessId,
        createdBy: user.id,
        createdAt: now,
        updatedAt: now,
      };

      await setDoc(doc(db, 'customers', customerId), newCustomer);
      
      return { success: true, customerId };
    } catch (error: any) {
      // Silent error handling for customer addition
      return { success: false, error: error.message };
    }
  };

  const addTransaction = async (transactionData: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>) => {
    if (!user?.id || !businessId) {
      return { success: false, error: 'User not authenticated or no business selected' };
    }

    try {
      const transactionId = `transaction_${Date.now()}`;
      const now = new Date().toISOString();
      
      const newTransaction: Transaction = {
        ...transactionData,
        id: transactionId,
        businessId,
        createdBy: user.id,
        createdAt: now,
        updatedAt: now,
      };

      // Add transaction
      await setDoc(doc(db, 'transactions', transactionId), newTransaction);

      // Update customer balance
      const customer = customers.find(c => c.id === transactionData.customerId);
      if (customer) {
        const balanceChange = transactionData.type === 'credit' ? transactionData.amount : -transactionData.amount;
        const newBalance = (customer.balance || 0) + balanceChange;
        await updateCustomerBalance(transactionData.customerId, newBalance);
      }

      return { success: true, transactionId };
    } catch (error: any) {
      // Silent error handling for transaction addition
      return { success: false, error: error.message };
    }
  };

  const updateTransaction = async (transactionId: string, updates: Partial<Transaction>) => {
    if (!user?.id || !businessId) {
      return { success: false, error: 'User not authenticated or no business selected' };
    }

    // Check if db is properly initialized
    if (!db) {
      console.error('🔍 DEBUG: Firestore db is not initialized');
      return { success: false, error: 'Database not initialized' };
    }

    try {
      console.log('🔍 DEBUG: updateTransaction called with:', { transactionId, updates, businessId });
      
      const originalTransaction = transactions.find(t => t.id === transactionId);
      if (!originalTransaction) {
        console.log('🔍 DEBUG: Transaction not found in local state');
        return { success: false, error: 'Transaction not found' };
      }

      console.log('🔍 DEBUG: Original transaction found:', originalTransaction);

      const now = new Date().toISOString();
      const updatedData: any = {
        updatedAt: now,
      };

      // Only add fields that have valid values (not undefined)
      if (updates.amount !== undefined) updatedData.amount = updates.amount;
      if (updates.type !== undefined) updatedData.type = updates.type;
      if (updates.description !== undefined) updatedData.description = updates.description;
      if (updates.date !== undefined) updatedData.date = updates.date;
      
      // Only add quantity if it has a valid value
      if (updates.quantity !== undefined && updates.quantity !== null && updates.quantity > 0) {
        updatedData.quantity = updates.quantity;
      }

      console.log('🔍 DEBUG: Updated data to save:', updatedData);

      // Update transaction
      const transactionRef = doc(db, 'transactions', transactionId);
      console.log('🔍 DEBUG: Transaction reference created:', transactionRef.path);
      
      // Add validation for the document reference
      if (!transactionRef) {
        console.error('🔍 DEBUG: Failed to create transaction reference');
        return { success: false, error: 'Failed to create document reference' };
      }
      
      await updateDoc(transactionRef, updatedData);
      console.log('🔍 DEBUG: Transaction updated successfully in Firestore');

      // If amount or type changed, update customer balance
      if (updates.amount !== undefined || updates.type !== undefined) {
        const customer = customers.find(c => c.id === originalTransaction.customerId);
        if (customer) {
          console.log('🔍 DEBUG: Updating customer balance for customer:', customer.id);
          
          // Reverse original transaction effect
          const originalBalanceChange = originalTransaction.type === 'credit' ? originalTransaction.amount : -originalTransaction.amount;
          
          // Apply new transaction effect
          const newAmount = updates.amount ?? originalTransaction.amount;
          const newType = updates.type ?? originalTransaction.type;
          const newBalanceChange = newType === 'credit' ? newAmount : -newAmount;
          
          const balanceDifference = newBalanceChange - originalBalanceChange;
          const newBalance = (customer.balance || 0) + balanceDifference;
          
          console.log('🔍 DEBUG: Balance calculation:', {
            originalBalance: customer.balance || 0,
            originalBalanceChange,
            newBalanceChange,
            balanceDifference,
            newBalance
          });
          
          await updateCustomerBalance(originalTransaction.customerId, newBalance);
          console.log('🔍 DEBUG: Customer balance updated successfully');
        }
      }

      return { success: true };
    } catch (error: any) {
      console.error('🔍 DEBUG: updateTransaction error:', error);
      console.error('🔍 DEBUG: Error details:', {
        message: error.message,
        code: error.code,
        stack: error.stack
      });
      
      // Provide more specific error messages
      if (error.code === 'permission-denied') {
        return { success: false, error: 'Permission denied. Please check your authentication.' };
      } else if (error.code === 'not-found') {
        return { success: false, error: 'Transaction not found in database.' };
      } else if (error.code === 'unavailable') {
        return { success: false, error: 'Database is currently unavailable. Please try again.' };
      }
      
      return { success: false, error: error.message || 'Unknown error occurred' };
    }
  };

  const deleteTransaction = async (transactionId: string) => {
    try {
      console.log('🔍 DEBUG: deleteTransaction called with ID:', transactionId);
      console.log('🔍 DEBUG: Current transactions count:', transactions.length);
      console.log('🔍 DEBUG: Firebase db object:', db ? 'Initialized' : 'Not initialized');
      
      const transaction = transactions.find(t => t.id === transactionId);
      if (!transaction) {
        console.log('🔍 DEBUG: Transaction not found');
        return { success: false, error: 'Transaction not found' };
      }

      console.log('🔍 DEBUG: Found transaction:', transaction);
      console.log('🔍 DEBUG: About to delete from Firestore...');

      // Delete transaction first
      await deleteDoc(doc(db, 'transactions', transactionId));
      console.log('🔍 DEBUG: Transaction deleted from database');

      return { success: true };
    } catch (error: any) {
      console.error('🔍 DEBUG: deleteTransaction error:', error);
      console.error('🔍 DEBUG: Error details:', {
        message: error.message,
        code: error.code,
        stack: error.stack
      });
      return { success: false, error: error.message };
    }
  };

  const updateCustomer = async (customerId: string, updates: Partial<Customer>) => {
    try {
      const customerRef = doc(db, 'customers', customerId);
      await updateDoc(customerRef, { ...updates, updatedAt: new Date().toISOString() });
      return { success: true };
    } catch (error: any) {
      // Silent error handling for customer update
      return { success: false, error: error.message };
    }
  };

  const deleteCustomer = async (customerId: string) => {
    try {
      console.log('🔍 DEBUG: deleteCustomer called with ID:', customerId);
      console.log('🔍 DEBUG: Current customers count:', customers.length);
      console.log('🔍 DEBUG: Current transactions count:', transactions.length);
      
      // Delete all transactions for this customer
      const customerTransactions = transactions.filter(t => t.customerId === customerId);
      console.log('🔍 DEBUG: Found customer transactions:', customerTransactions.length);
      
      const deletePromises = customerTransactions.map(transaction => 
        deleteDoc(doc(db, 'transactions', transaction.id))
      );
      
      // Delete customer
      deletePromises.push(deleteDoc(doc(db, 'customers', customerId)));
      
      console.log('🔍 DEBUG: About to delete from Firestore...');
      await Promise.all(deletePromises);
      console.log('🔍 DEBUG: Customer and transactions deleted from database');

      return { success: true };
    } catch (error: any) {
      console.error('🔍 DEBUG: deleteCustomer error:', error);
      console.error('🔍 DEBUG: Error details:', {
        message: error.message,
        code: error.code,
        stack: error.stack
      });
      return { success: false, error: error.message };
    }
  };

  return {
    customers,
    transactions,
    loading,
    addCustomer,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateCustomer,
    deleteCustomer,
    calculateCustomerBalance,
  };
};