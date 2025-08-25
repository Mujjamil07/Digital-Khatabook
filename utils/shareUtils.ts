import { Share } from 'react-native';
import { Customer, Transaction } from '@/types/khatabook';

export const generateCustomerStatement = (
  customer: Customer,
  transactions: Transaction[],
  balance: number
): string => {
  const customerTransactions = transactions
    .filter(t => t.customerId === customer.id)
    .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime());

  let statement = `📊 ACCOUNT STATEMENT\n`;
  statement += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  statement += `👤 Customer: ${customer.name}\n`;
  if (customer.phone) {
    statement += `📱 Phone: ${customer.phone}\n`;
  }
  statement += `📅 Generated: ${new Date().toLocaleDateString('en-IN')}\n\n`;

  // Balance Summary
  statement += `💰 CURRENT BALANCE\n`;
  statement += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  if (balance > 0) {
    statement += `Amount to Give: ₹${(balance || 0).toFixed(0)}\n`;
    statement += `Status: Customer owes money\n\n`;
  } else if (balance < 0) {
    statement += `Amount to Receive: ₹${Math.abs(balance || 0).toFixed(0)}\n`;
    statement += `Status: Business owes money\n\n`;
  } else {
    statement += `Amount: ₹0\n`;
    statement += `Status: Account Settled ✅\n\n`;
  }

  // Transaction History
  statement += `📝 TRANSACTION HISTORY\n`;
  statement += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  
  if (customerTransactions.length === 0) {
    statement += `No transactions found.\n\n`;
  } else {
    customerTransactions.forEach((transaction, index) => {
      const date = new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN');
      const type = transaction.type === 'credit' ? 'RECEIVED' : 'GAVE';
      const symbol = transaction.type === 'credit' ? '📤' : '📥';
      
      statement += `${index + 1}. ${symbol} ${type} ₹${(transaction.amount || 0)}\n`;
      statement += `   📋 ${transaction.description}\n`;
      
      if (transaction.quantity) {
        const totalAmount = (transaction.amount || 0) * transaction.quantity;
        statement += `   📦 Quantity: ${transaction.quantity} | Total: ₹${totalAmount}\n`;
      }
      
      statement += `   📅 ${date}\n\n`;
    });
  }

  statement += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  statement += `📱 Generated from Digital Khatabook\n`;
  statement += `🔒 This is an automated statement\n`;

  return statement;
};

export const shareCustomerStatement = async (
  customer: Customer,
  transactions: Transaction[],
  balance: number
): Promise<boolean> => {
  try {
    const statement = generateCustomerStatement(customer, transactions, balance);
    
    const result = await Share.share({
      message: statement,
      title: `Account Statement - ${customer.name}`,
    });

    return result.action === Share.sharedAction;
  } catch (error) {
    console.error('Error sharing statement:', error);
    return false;
  }
};

export const generateBusinessSummary = (
  customers: Customer[],
  transactions: Transaction[]
): string => {
  const totalCredit = transactions
    .filter(t => t.type === 'credit')
    .reduce((sum, t) => sum + t.amount, 0);
    
  const totalDebit = transactions
    .filter(t => t.type === 'debit')
    .reduce((sum, t) => sum + t.amount, 0);
    
  const netBalance = totalCredit - totalDebit;

  let summary = `📊 BUSINESS SUMMARY\n`;
  summary += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  summary += `📅 Report Date: ${new Date().toLocaleDateString('en-IN')}\n\n`;
  
  summary += `💰 FINANCIAL OVERVIEW\n`;
  summary += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  summary += `Total Given: ₹${(totalCredit || 0).toFixed(0)}\n`;
  summary += `Total Collected: ₹${(totalDebit || 0).toFixed(0)}\n`;
  summary += `Net Balance: ₹${Math.abs(netBalance || 0).toFixed(0)}\n`;
  summary += `Status: ${netBalance >= 0 ? 'Will give in total' : 'Will receive in total'}\n\n`;
  
  summary += `📊 STATISTICS\n`;
  summary += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  summary += `Total Customers: ${customers.length}\n`;
  summary += `Total Transactions: ${transactions.length}\n\n`;
  
  // Recent Transactions
  summary += `📝 RECENT TRANSACTIONS\n`;
  summary += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  
  const recentTransactions = transactions
    .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
    .slice(0, 10);
    
  if (recentTransactions.length === 0) {
    summary += `No transactions found.\n\n`;
  } else {
    recentTransactions.forEach((transaction, index) => {
      const date = new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN');
      const type = transaction.type === 'credit' ? 'RECEIVED' : 'GAVE';
      const symbol = transaction.type === 'credit' ? '📤' : '📥';
      const customer = customers.find(c => c.id === transaction.customerId);
      const customerName = customer ? customer.name : 'Unknown Customer';
      
      summary += `${index + 1}. ${symbol} ${type} ₹${(transaction.amount || 0)}\n`;
      summary += `   👤 ${customerName}\n`;
      summary += `   📋 ${transaction.description}\n`;
      
      if (transaction.quantity) {
        const totalAmount = (transaction.amount || 0) * transaction.quantity;
        summary += `   📦 Quantity: ${transaction.quantity} | Total: ₹${totalAmount}\n`;
      }
      
      summary += `   📅 ${date}\n\n`;
    });
  }
  
  summary += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  summary += `📱 Generated from Digital Khatabook\n`;

  return summary;
};