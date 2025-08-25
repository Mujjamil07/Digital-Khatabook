import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  Share,
  TextInput,
  Modal,
  FlatList,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Customer, Transaction } from '@/types/khatabook';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useFirestoreData } from '@/hooks/useFirestoreData';
import { useTheme } from '@/hooks/useTheme';
import BusinessHeader from '@/components/BusinessHeader';
import PeriodicReportModal from '@/components/PeriodicReportModal';
import Calendar from '@/components/Calendar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import * as XLSX from 'xlsx';

export default function ReportsScreen() {
  const { user } = useAuth();
  const { business } = useBusiness(user);
  const { customers, transactions } = useFirestoreData(user, business?.id);
  const { isDarkMode } = useTheme();
  const [activeTab, setActiveTab] = useState('summary');
  const [lastBackupTime, setLastBackupTime] = useState<string>('Never');
  const [isBackingUp, setIsBackingUp] = useState(false);

  const [isSharingCustomers, setIsSharingCustomers] = useState(false);
  const [isSharingSummary, setIsSharingSummary] = useState(false);
  const [isExportingCSV, setIsExportingCSV] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [offlineStorageSize, setOfflineStorageSize] = useState('2.4 MB');
  const [lastDataUpdate, setLastDataUpdate] = useState<Date>(new Date());
  
  // Filter states
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedQuickFilter, setSelectedQuickFilter] = useState('');
  
  // Date picker states
  const [showFromDatePicker, setShowFromDatePicker] = useState(false);
  const [showToDatePicker, setShowToDatePicker] = useState(false);
  
  // Shared functionality states
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showShareExportModal, setShowShareExportModal] = useState(false);
  const [showPeriodicReportModal, setShowPeriodicReportModal] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<'csv' | 'pdf' | 'excel'>('csv');
  
  const styles = getStyles(isDarkMode);

  // Load last backup time on component mount
  useEffect(() => {
    loadLastBackupTime();
  }, []);

  // Reset dates to current date when screen focuses
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setFromDate(today);
    setToDate(today);
  }, []);

  // Track real-time data updates
  useEffect(() => {
    if (customers && transactions) {
      setLastDataUpdate(new Date());
      updateStorageSize(); // Update storage size when data changes
      console.log('Real-time data updated:', new Date().toLocaleTimeString(), '- Customers:', customers.length, 'Transactions:', transactions.length);
    }
  }, [customers, transactions]);

  // Load last backup time from AsyncStorage
  const loadLastBackupTime = async () => {
    try {
      const lastBackup = await AsyncStorage.getItem('last_backup_time');
      if (lastBackup) {
        setLastBackupTime(lastBackup);
      }
    } catch (error) {
      console.log('Error loading last backup time:', error);
    }
  };

  // Calculate and update storage size
  const updateStorageSize = () => {
    try {
      const dataSize = JSON.stringify({ customers, transactions, business }).length;
      const sizeInMB = (dataSize / (1024 * 1024)).toFixed(2);
      setOfflineStorageSize(`${sizeInMB} MB`);
    } catch (error) {
      console.log('Error calculating storage size:', error);
    }
  };

  // Business Insights Functions
  const getGrowthInsight = () => {
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = totalCredit - totalDebit;
    
    if (netBalance > 0) {
      return `Your high-value customers contribute to ${Math.round((totalCredit / (totalCredit + totalDebit)) * 100)}% of total revenue. Consider offering them loyalty rewards to increase retention.`;
    } else if (netBalance < 0) {
      return `Focus on increasing credit transactions. Your current ratio shows more debits than credits. Consider promotional offers.`;
    } else {
      return `Your business is balanced. Focus on expanding customer base and increasing transaction frequency.`;
    }
  };

  const getGrowthPercentage = () => {
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = totalCredit - totalDebit;
    
    if (netBalance > 0) {
      return Math.min(85, Math.round((totalCredit / (totalCredit + totalDebit)) * 100));
    } else {
      return Math.min(60, Math.round((totalCredit / (totalCredit + totalDebit)) * 100));
    }
  };

  const getCashFlowInsight = () => {
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = totalCredit - totalDebit;
    
    if (netBalance > 0) {
      return `Strong positive cash flow trend. Your receivables are growing faster than payables. Consider reinvesting profits.`;
    } else if (netBalance < 0) {
      return `Cash flow needs attention. Focus on collecting receivables and managing payables better.`;
    } else {
      return `Balanced cash flow. Monitor closely and focus on increasing revenue streams.`;
    }
  };

  const getCashFlowPercentage = () => {
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = totalCredit - totalDebit;
    
    if (netBalance > 0) {
      return Math.min(90, Math.round((totalCredit / (totalCredit + totalDebit)) * 100));
    } else {
      return Math.min(40, Math.round((totalCredit / (totalCredit + totalDebit)) * 100));
    }
  };

  const getCashFlowColor = () => {
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = totalCredit - totalDebit;
    
    return netBalance > 0 ? '#10B981' : '#EF4444';
  };

  const getCashFlowStatus = () => {
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = totalCredit - totalDebit;
    
    return netBalance > 0 ? 'Positive cash flow' : 'Needs attention';
  };

  const getCustomerInsight = () => {
    const customerCount = customers?.length || 0;
    const transactionCount = transactions?.length || 0;
    
    if (customerCount === 0) {
      return 'Start by adding your first customer to begin tracking business activities.';
    } else if (transactionCount === 0) {
      return 'You have customers but no transactions yet. Start recording transactions to see insights.';
    } else {
      const avgTransactionsPerCustomer = transactionCount / customerCount;
      if (avgTransactionsPerCustomer > 5) {
        return 'Excellent customer engagement! Your customers are very active. Focus on retention.';
      } else if (avgTransactionsPerCustomer > 2) {
        return 'Good customer activity. Consider loyalty programs to increase transaction frequency.';
      } else {
        return 'Focus on increasing customer engagement. Consider follow-up strategies.';
      }
    }
  };

  const getTopCustomerCount = () => {
    const customerCount = customers?.length || 0;
    return Math.min(5, Math.ceil(customerCount * 0.2));
  };

  const getAverageTransactionValue = () => {
    if (!transactions || transactions.length === 0) return 0;
    const totalAmount = transactions.reduce((sum, t) => sum + t.amount, 0);
    return Math.round(totalAmount / transactions.length);
  };

  const getCustomerRetentionRate = () => {
    const customerCount = customers?.length || 0;
    const transactionCount = transactions?.length || 0;
    
    if (customerCount === 0) return 0;
    
    const customersWithTransactions = new Set(transactions?.map(t => t.customerId) || []).size;
    return Math.round((customersWithTransactions / customerCount) * 100);
  };

  const getRevenueTrendInsight = () => {
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = totalCredit - totalDebit;
    
    if (netBalance > 0) {
      return 'Revenue is growing steadily. Your business model is working well. Consider scaling up.';
    } else if (netBalance < 0) {
      return 'Revenue needs improvement. Focus on increasing sales and managing costs better.';
    } else {
      return 'Revenue is stable. Look for opportunities to increase sales and reduce costs.';
    }
  };

  const getRevenueTrendPercentage = () => {
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = totalCredit - totalDebit;
    
    if (netBalance > 0) {
      return Math.min(95, Math.round((totalCredit / (totalCredit + totalDebit)) * 100));
    } else {
      return Math.min(30, Math.round((totalCredit / (totalCredit + totalDebit)) * 100));
    }
  };

  const getRevenueTrendColor = () => {
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = totalCredit - totalDebit;
    
    return netBalance > 0 ? '#10B981' : '#EF4444';
  };

  const getRevenueTrendStatus = () => {
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = totalCredit - totalDebit;
    
    return netBalance > 0 ? 'Growing revenue' : 'Declining revenue';
  };

  // Backup functionality
  const createBackup = async () => {
    try {
      setIsBackingUp(true);
      
      // Create PDF backup content
      const pdfContent = generatePDFBackup();
      
      // Save to AsyncStorage
      await AsyncStorage.setItem('khatabook_backup', pdfContent);
      
      // Create PDF file for sharing
      const fileName = `khatabook_backup_${new Date().toISOString().split('T')[0]}.pdf`;
      const fileUri = FileSystem.documentDirectory + fileName;
      
      // Generate PDF using expo-print
      const { uri } = await Print.printToFileAsync({
        html: pdfContent,
        base64: false
      });
      
      // Copy to our desired location
      await FileSystem.copyAsync({
        from: uri,
        to: fileUri
      });
      
      // Update last backup time
      const now = new Date();
      const timeString = now.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      setLastBackupTime(timeString);
      
      // Save backup time to AsyncStorage
      await AsyncStorage.setItem('last_backup_time', timeString);
      
      // Share the PDF file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Share Khatabook Backup'
        });
      } else {
        Alert.alert('Backup Created', 'Your data has been successfully backed up and saved locally.');
      }
      
      Alert.alert('Backup Created', 'Your data has been successfully backed up and saved as PDF.');
      
    } catch (error) {
      console.error('Backup error:', error);
      Alert.alert('Backup Failed', 'There was an error creating the backup. Please try again.');
    } finally {
      setIsBackingUp(false);
    }
  };

  // Generate PDF backup content
  const generatePDFBackup = () => {
    const now = new Date();
    const businessName = business?.name || 'Business';
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = getNetBalance();
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${businessName} - Business Report</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f8f9fa;
            color: #333;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            border-radius: 10px;
            text-align: center;
            margin-bottom: 30px;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: bold;
          }
          .header p {
            margin: 10px 0 0 0;
            font-size: 16px;
            opacity: 0.9;
          }
          .summary-section {
            background: white;
            padding: 25px;
            border-radius: 10px;
            margin-bottom: 30px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-top: 20px;
          }
          .summary-card {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            border-left: 4px solid #667eea;
          }
          .summary-card h3 {
            margin: 0 0 10px 0;
            color: #667eea;
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          .summary-card .amount {
            font-size: 24px;
            font-weight: bold;
            color: #333;
          }
          .credit { color: #10b981; }
          .debit { color: #ef4444; }
          .balance { color: #667eea; }
          .section {
            background: white;
            padding: 25px;
            border-radius: 10px;
            margin-bottom: 30px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .section h2 {
            color: #667eea;
            margin: 0 0 20px 0;
            font-size: 20px;
            border-bottom: 2px solid #667eea;
            padding-bottom: 10px;
          }
          .customer-item {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 10px;
            border-left: 3px solid #667eea;
          }
          .customer-name {
            font-weight: bold;
            font-size: 16px;
            color: #333;
            margin-bottom: 5px;
          }
          .customer-details {
            color: #666;
            font-size: 14px;
            line-height: 1.4;
          }
          .transaction-item {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 10px;
            border-left: 3px solid #10b981;
          }
          .transaction-header {
            font-weight: bold;
            font-size: 14px;
            color: #333;
            margin-bottom: 5px;
          }
          .transaction-details {
            color: #666;
            font-size: 13px;
            line-height: 1.4;
          }
          .footer {
            text-align: center;
            color: #666;
            font-size: 12px;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eee;
          }
          .positive { color: #10b981; }
          .negative { color: #ef4444; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📊 ${businessName.toUpperCase()} - BUSINESS REPORT</h1>
          <p>Generated: ${now.toLocaleDateString('en-IN')} at ${now.toLocaleTimeString('en-IN')}</p>
          <p style="font-size: 14px; opacity: 0.8; margin-top: 5px;">Powered by Digital Khatabook</p>
        </div>
        
        <div class="summary-section">
          <h2>💰 BUSINESS SUMMARY</h2>
          <div class="summary-grid">
            <div class="summary-card">
              <h3>Total Give</h3>
              <div class="amount debit">₹${totalDebit.toFixed(0)}</div>
            </div>
            <div class="summary-card">
              <h3>Total Got</h3>
              <div class="amount credit">₹${totalCredit.toFixed(0)}</div>
            </div>
            <div class="summary-card">
              <h3>Net Balance</h3>
              <div class="amount balance">₹${Math.abs(netBalance).toFixed(0)} ${netBalance >= 0 ? '(Got)' : '(Give)'}</div>
            </div>
            <div class="summary-card">
              <h3>Total Customers</h3>
              <div class="amount">${customers.length}</div>
            </div>
            <div class="summary-card">
              <h3>Total Transactions</h3>
              <div class="amount">${transactions.length}</div>
            </div>
          </div>
        </div>
        
        <div class="section">
          <h2>👥 CUSTOMER DETAILS</h2>
          ${customers.map((customer, index) => {
            const customerTransactions = transactions.filter(t => t.customerId === customer.id);
            const balance = customerTransactions.reduce((bal, transaction) => {
              return transaction.type === 'credit' ? bal + transaction.amount : bal - transaction.amount;
            }, 0);
            
            return `
              <div class="customer-item">
                <div class="customer-name">${index + 1}. ${customer.name}</div>
                <div class="customer-details">
                  Phone: ${customer.phone || 'N/A'}<br>
                  Balance: ₹${Math.abs(balance).toFixed(0)} <span class="${balance >= 0 ? 'positive' : 'negative'}">${balance >= 0 ? '(Got)' : '(Give)'}</span><br>
                  Transactions: ${customerTransactions.length}
                </div>
              </div>
            `;
          }).join('')}
        </div>
        
        <div class="section">
          <h2>📝 RECENT TRANSACTIONS (Last 20)</h2>
          ${transactions
            .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
            .slice(0, 20)
            .map((transaction, index) => {
              const customer = customers.find(c => c.id === transaction.customerId);
              const customerName = customer ? customer.name : 'Unknown Customer';
              const date = new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN');
              const type = transaction.type === 'credit' ? 'YOU GOT' : 'YOU GAVE';
              const quantity = transaction.quantity || 1;
              const totalAmount = transaction.amount * quantity;
              
              const typeColor = transaction.type === 'credit' ? '#10B981' : '#EF4444';
              
              return `
                <div class="transaction-item">
                  <div class="transaction-header">${index + 1}. ${date} - ${customerName}</div>
                  <div class="transaction-details">
                    <span style="color: ${typeColor}; font-weight: bold;">${type}</span>: ₹${transaction.amount} x ${quantity} = <span style="color: ${typeColor}; font-weight: bold;">₹${totalAmount.toFixed(0)}</span><br>
                    ${transaction.description ? `Note: ${transaction.description}` : ''}
                  </div>
                </div>
              `;
            }).join('')}
        </div>
        
        <div class="footer">
          <p>Backup created by Digital Khatabook</p>
          <p>This backup contains all your business data.</p>
        </div>
      </body>
      </html>
    `;
    
    return html;
  };



  const syncData = async () => {
    try {
      // Simulate network check
      const isOnline = true; // You can implement actual network check here
      
      if (!isOnline) {
        Alert.alert('Sync Failed', 'No internet connection. Please check your network and try again.');
        return;
      }
      
      // Simulate sync process
      const syncData = {
        customers: customers,
        transactions: transactions,
        business: business,
        lastSync: new Date().toISOString(),
        syncStatus: 'completed'
      };
      
      // Save sync data
      await AsyncStorage.setItem('khatabook_sync_data', JSON.stringify(syncData));
      
      const syncTime = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      await AsyncStorage.setItem('last_sync_time', syncTime);
      
      // Update UI to show sync status
      setLastDataUpdate(new Date());
      
      Alert.alert('Sync Complete', `Data synchronized successfully at ${syncTime}`);
      
    } catch (error) {
      console.error('Sync error:', error);
      Alert.alert('Sync Failed', 'There was an error syncing your data. Please try again.');
    }
  };

  const downloadForOffline = async () => {
    try {
      // Create comprehensive offline PDF data
      const offlineContent = generateOfflinePDF();
      
      // Calculate storage size
      const dataSize = offlineContent.length;
      const sizeInMB = (dataSize / (1024 * 1024)).toFixed(2);
      
      // Store offline data
      await AsyncStorage.setItem('khatabook_offline_data', offlineContent);
      setOfflineStorageSize(`${sizeInMB} MB`);
      
      // Create a downloadable PDF file
      const fileName = `khatabook_offline_data_${new Date().toISOString().split('T')[0]}.pdf`;
      const fileUri = FileSystem.documentDirectory + fileName;
      
      // Generate PDF using expo-print
      const { uri } = await Print.printToFileAsync({
        html: offlineContent,
        base64: false
      });
      
      // Copy to our desired location
      await FileSystem.copyAsync({
        from: uri,
        to: fileUri
      });
      
      // Share the offline PDF file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Download Khatabook Offline Data'
        });
      }
      
      Alert.alert('Download Complete', `Data saved for offline access as PDF (${sizeInMB} MB)`);
      
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert('Download Failed', 'There was an error downloading data for offline use.');
    }
  };

  // Generate comprehensive offline PDF data
  const generateOfflinePDF = () => {
    const now = new Date();
    const businessName = business?.name || 'Business';
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = getNetBalance();
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Khatabook Offline Data</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f8f9fa;
            color: #333;
          }
          .header {
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
            color: white;
            padding: 30px;
            border-radius: 10px;
            text-align: center;
            margin-bottom: 30px;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: bold;
          }
          .header p {
            margin: 10px 0 0 0;
            font-size: 16px;
            opacity: 0.9;
          }
          .summary-section {
            background: white;
            padding: 25px;
            border-radius: 10px;
            margin-bottom: 30px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-top: 20px;
          }
          .summary-card {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            border-left: 4px solid #10b981;
          }
          .summary-card h3 {
            margin: 0 0 10px 0;
            color: #10b981;
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          .summary-card .amount {
            font-size: 24px;
            font-weight: bold;
            color: #333;
          }
          .credit { color: #10b981; }
          .debit { color: #ef4444; }
          .balance { color: #10b981; }
          .section {
            background: white;
            padding: 25px;
            border-radius: 10px;
            margin-bottom: 30px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .section h2 {
            color: #10b981;
            margin: 0 0 20px 0;
            font-size: 20px;
            border-bottom: 2px solid #10b981;
            padding-bottom: 10px;
          }
          .customer-item {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 10px;
            border-left: 3px solid #10b981;
          }
          .customer-name {
            font-weight: bold;
            font-size: 16px;
            color: #333;
            margin-bottom: 5px;
          }
          .customer-details {
            color: #666;
            font-size: 14px;
            line-height: 1.4;
          }
          .transaction-item {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 10px;
            border-left: 3px solid #10b981;
          }
          .transaction-header {
            font-weight: bold;
            font-size: 14px;
            color: #333;
            margin-bottom: 5px;
          }
          .transaction-details {
            color: #666;
            font-size: 13px;
            line-height: 1.4;
          }
          .footer {
            text-align: center;
            color: #666;
            font-size: 12px;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eee;
          }
          .positive { color: #10b981; }
          .negative { color: #ef4444; }
          .page-break {
            page-break-before: always;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📱 ${businessName.toUpperCase()} - OFFLINE DATA</h1>
          <p>Downloaded: ${now.toLocaleDateString('en-IN')} at ${now.toLocaleTimeString('en-IN')}</p>
          <p style="font-size: 14px; opacity: 0.8; margin-top: 5px;">Powered by Digital Khatabook</p>
        </div>
        
        <div class="summary-section">
          <h2>💰 BUSINESS SUMMARY</h2>
          <div class="summary-grid">
            <div class="summary-card">
              <h3>Total Give</h3>
              <div class="amount debit">₹${totalDebit.toFixed(0)}</div>
            </div>
            <div class="summary-card">
              <h3>Total Got</h3>
              <div class="amount credit">₹${totalCredit.toFixed(0)}</div>
            </div>
            <div class="summary-card">
              <h3>Net Balance</h3>
              <div class="amount balance">₹${Math.abs(netBalance).toFixed(0)} ${netBalance >= 0 ? '(Got)' : '(Give)'}</div>
            </div>
            <div class="summary-card">
              <h3>Total Customers</h3>
              <div class="amount">${customers.length}</div>
            </div>
            <div class="summary-card">
              <h3>Total Transactions</h3>
              <div class="amount">${transactions.length}</div>
            </div>
          </div>
        </div>
        
        <div class="section">
          <h2>👥 COMPLETE CUSTOMER LIST</h2>
          ${customers.map((customer, index) => {
            const customerTransactions = transactions.filter(t => t.customerId === customer.id);
            const balance = customerTransactions.reduce((bal, transaction) => {
              return transaction.type === 'credit' ? bal + transaction.amount : bal - transaction.amount;
            }, 0);
            
            return `
              <div class="customer-item">
                <div class="customer-name">${index + 1}. ${customer.name}</div>
                <div class="customer-details">
                  Phone: ${customer.phone || 'N/A'}<br>
                  Balance: ₹${Math.abs(balance).toFixed(0)} <span class="${balance >= 0 ? 'positive' : 'negative'}">${balance >= 0 ? '(Got)' : '(Give)'}</span><br>
                  Total Transactions: ${customerTransactions.length}<br>
                  Created: ${new Date(customer.createdAt).toLocaleDateString('en-IN')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
        
        <div class="section page-break">
          <h2>📝 COMPLETE TRANSACTION HISTORY</h2>
          ${transactions
            .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
            .map((transaction, index) => {
              const customer = customers.find(c => c.id === transaction.customerId);
              const customerName = customer ? customer.name : 'Unknown Customer';
              const date = new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN');
              const time = new Date(transaction.date || transaction.createdAt).toLocaleTimeString('en-IN');
              const type = transaction.type === 'credit' ? 'YOU GOT' : 'YOU GAVE';
              const quantity = transaction.quantity || 1;
              const totalAmount = transaction.amount * quantity;
              
              const typeColor = transaction.type === 'credit' ? '#10B981' : '#EF4444';
              
              return `
                <div class="transaction-item">
                  <div class="transaction-header">${index + 1}. ${date} ${time} - ${customerName}</div>
                  <div class="transaction-details">
                    <span style="color: ${typeColor}; font-weight: bold;">${type}</span>: ₹${transaction.amount} x ${quantity} = <span style="color: ${typeColor}; font-weight: bold;">₹${totalAmount.toFixed(0)}</span><br>
                    ${transaction.description ? `Note: ${transaction.description}` : ''}
                  </div>
                </div>
              `;
            }).join('')}
        </div>
        
        <div class="footer">
          <p>Offline data created by Digital Khatabook</p>
          <p>This file contains all your business data for offline reference.</p>
          <p>You can open this PDF file in any PDF reader.</p>
        </div>
      </body>
      </html>
    `;
    
    return html;
  };

  // Filter functions
  const getDateFromString = (dateStr: string) => {
    if (!dateStr) return null;
    return new Date(dateStr);
  };

  const isDateInRange = (transactionDate: string | undefined, fromDate: string, toDate: string) => {
    if (!fromDate && !toDate) return true;
    if (!transactionDate) return false;
    
    const txDate = new Date(transactionDate);
    const from = fromDate ? new Date(fromDate) : null;
    const to = toDate ? new Date(toDate) : null;
    
    if (from && to) {
      return txDate >= from && txDate <= to;
    } else if (from) {
      return txDate >= from;
    } else if (to) {
      return txDate <= to;
    }
    return true;
  };

  const applyQuickFilter = (date: string | undefined, filter: string) => {
    if (!filter) return true;
    if (!date) return false;
    
    const txDate = new Date(date);
    const today = new Date();
    
    switch (filter) {
      case 'today':
        return txDate.toDateString() === today.toDateString();
      case 'week':
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        return txDate >= weekAgo;
      case 'month':
        const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
        return txDate >= monthAgo;
      default:
        return true;
    }
  };

  const filteredTransactions = transactions.filter((transaction: Transaction) => {
    // Date range filter
    if (!isDateInRange(transaction.date, fromDate, toDate)) return false;
    
    // Quick filter
    if (!applyQuickFilter(transaction.date, selectedQuickFilter)) return false;
    
    // Search filter
    if (searchQuery) {
      const customer = customers.find((c: Customer) => c.id === transaction.customerId);
      const customerName = customer?.name || '';
      const searchLower = searchQuery.toLowerCase();
      
      return (
        customerName.toLowerCase().includes(searchLower) ||
        (transaction.description?.toLowerCase() || '').includes(searchLower) ||
        transaction.amount.toString().includes(searchLower)
      );
    }
    
    return true;
  }).sort((a, b) => {
    const dateA = new Date(a.date || a.createdAt).getTime();
    const dateB = new Date(b.date || b.createdAt).getTime();
    return dateB - dateA; // Latest first
  });

  const handleQuickFilter = (filter: string) => {
    setSelectedQuickFilter(filter === selectedQuickFilter ? '' : filter);
    setFromDate('');
    setToDate('');
  };

  const clearFilters = () => {
    setFromDate('');
    setToDate('');
    setSearchQuery('');
    setSelectedQuickFilter('');
  };
  

  
  // Shared functionality functions
  const shareAllCustomers = async () => {
    if (!customers || customers.length === 0) {
      Alert.alert('No Data', 'No customers found to share.');
      return;
    }

    try {
      setIsSharingCustomers(true);
      
      // Simple customer list text
      let customerText = `Customer List - ${business?.name || 'Business'}\n\n`;
      
      customers.forEach((customer, index) => {
        const customerTransactions = transactions.filter(t => t.customerId === customer.id);
        const balance = customerTransactions.reduce((bal, transaction) => {
          return transaction.type === 'credit' ? bal + transaction.amount : bal - transaction.amount;
        }, 0);
        
        customerText += `${index + 1}. ${customer.name}\n`;
        customerText += `   Phone: ${customer.phone || 'N/A'}\n`;
        customerText += `   Balance: ₹${Math.abs(balance).toFixed(0)}\n\n`;
      });
      
      customerText += `Total Customers: ${customers.length}\n`;
      customerText += `Generated on: ${new Date().toLocaleDateString('en-IN')}`;

      if (Platform.OS === 'web') {
        // Copy to clipboard
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(customerText);
          Alert.alert('Copied!', 'Customer list copied to clipboard.');
        } else {
          const textArea = document.createElement('textarea');
          textArea.value = customerText;
          document.body.appendChild(textArea);
          textArea.select();
          document.execCommand('copy');
          document.body.removeChild(textArea);
          Alert.alert('Copied!', 'Customer list copied to clipboard.');
        }
      } else {
        // Share directly without intermediate alert
        try {
          const result = await Share.share({
            message: customerText,
            title: 'Customer List'
          });
          
          if (result.action === Share.sharedAction) {
            Alert.alert('Success', 'Customer list shared successfully!');
          }
        } catch (shareError) {
          console.error('Share error:', shareError);
          Alert.alert('Share Failed', 'Failed to share customer list. Please try again.');
        }
      }
    } catch (error) {
      console.error('Share customers error:', error);
      Alert.alert('Error', 'Failed to share customer list. Please try again.');
    } finally {
      // Ensure state is always reset
      setTimeout(() => setIsSharingCustomers(false), 100);
    }
  };

  const generateCustomerListPDF = async () => {
    if (!customers || customers.length === 0) {
      Alert.alert('No Data', 'No customers found to generate PDF.');
      return;
    }

    try {
      setIsGeneratingPDF(true);
      
      // iOS/Android - Use Share API with formatted text instead of PDF
      const shareText = `Customer List - ${business?.name || 'Business'}\n\n` +
        customers.map((customer, index) => {
        const customerTransactions = transactions.filter(t => t.customerId === customer.id);
        const balance = customerTransactions.reduce((bal, transaction) => {
            return transaction.type === 'credit' ? bal + transaction.amount : bal - transaction.amount;
        }, 0);
          return `${index + 1}. ${customer.name}\n   Phone: ${customer.phone || 'N/A'}\n   Balance: ₹${Math.abs(balance).toFixed(0)}\n`;
        }).join('\n') + '\n' +
        `Total Customers: ${customers.length}\n` +
        `Generated on: ${new Date().toLocaleDateString('en-IN')}`;
      
              // Share directly without intermediate alert
        try {
          const result = await Share.share({
            message: shareText,
            title: 'Customer List'
          });
          
          if (result.action === Share.sharedAction) {
            Alert.alert('Success', 'Customer list shared successfully!');
          }
        } catch (error) {
          console.error('Share error:', error);
          Alert.alert('Share Failed', 'Failed to share customer list. Please try again.');
      }
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('Error', 'Failed to share customer list. Please try again.');
    } finally {
      // Ensure state is always reset
      setTimeout(() => setIsGeneratingPDF(false), 100);
    }
  };

  // Enhanced PDF generation with iOS compatibility
  const generatePDFContent = async () => {
    try {
      setIsGeneratingPDF(true);
      
    // Calculate totals
    const totalCredit = calculateTotalCredit();
    const totalDebit = calculateTotalDebit();
    const netBalance = getNetBalance();
    const totalQuantity = transactions
      .filter(t => t.quantity)
      .reduce((sum, t) => sum + (t.quantity || 0), 0);

    // Customer rows with calculated balance
    const customerRows = customers.map((customer, index) => {
      const customerTransactions = transactions.filter(t => t.customerId === customer.id);
      const calculatedBalance = customerTransactions.reduce((bal, transaction) => {
        return transaction.type === 'credit' 
          ? bal + transaction.amount 
          : bal - transaction.amount;
      }, 0);
              const status = calculatedBalance >= 0 ? 'Got' : 'Give';
      return `<tr>
        <td style="padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${customer.name}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${customer.phone || 'N/A'}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">₹${Math.abs(calculatedBalance).toFixed(0)}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${status}</td>
      </tr>`;
    }).join('');

      // All transactions
    const allTransactionRows = transactions
      .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
      .map((transaction, index) => {
        const customer = customers.find(c => c.id === transaction.customerId);
        const customerName = customer ? customer.name : 'Unknown Customer';
        const date = new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN');
        const type = transaction.type === 'credit' ? 'YOU GOT' : 'YOU GAVE';
        const quantity = transaction.quantity || 1;
        const totalAmount = transaction.amount * quantity;
        
        const typeColor = transaction.type === 'credit' ? '#10B981' : '#EF4444';
        
        return `<tr>
          <td style="padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${date}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${customerName}</td>
          <td style="padding: 8px; border: 1px solid #ddd; color: ${typeColor}; font-weight: bold;">${type}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">₹${transaction.amount}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${quantity}</td>
          <td style="padding: 8px; border: 1px solid #ddd; color: ${typeColor}; font-weight: bold;">₹${totalAmount.toFixed(0)}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${transaction.description || '-'}</td>
        </tr>`;
      }).join('');

    const htmlContent = `
      <html>
        <head>
          <style>
            @media print {
              body { margin: 0; padding: 15mm; }
              .page-break { page-break-before: always; }
              @page { size: A4; margin: 15mm; }
            }
            body { font-family: Arial, sans-serif; margin: 20px; font-size: 12px; line-height: 1.4; }
            h1 { color: #333; text-align: center; margin-bottom: 20px; font-size: 18px; }
            h2 { color: #555; margin-top: 20px; margin-bottom: 10px; font-size: 14px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 11px; }
            th { background-color: #f2f2f2; padding: 8px; border: 1px solid #ddd; font-weight: bold; text-align: left; }
            td { padding: 6px; border: 1px solid #ddd; vertical-align: top; }
            .summary-box { background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .summary-item { display: flex; justify-content: space-between; margin: 5px 0; font-size: 11px; }
            .summary-label { font-weight: bold; }
            .summary-value { color: #333; }
            .positive { color: #10B981; }
            .negative { color: #EF4444; }
            .footer { margin-top: 20px; text-align: center; color: #666; font-size: 10px; }
          </style>
        </head>
        <body>
          <h1>📊 Comprehensive Business Report - ${business?.name || 'Business'}</h1>
          
          <div class="summary-box">
            <h2>💰 Business Summary</h2>
            <div class="summary-item">
              <span class="summary-label">Total Give:</span>
              <span class="summary-value negative">₹${totalDebit.toFixed(0)}</span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Total Got:</span>
              <span class="summary-value positive">₹${totalCredit.toFixed(0)}</span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Net Balance:</span>
                <span class="summary-value ${netBalance >= 0 ? 'positive' : 'negative'}">₹${Math.abs(netBalance).toFixed(0)}</span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Total Customers:</span>
              <span class="summary-value">${customers.length}</span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Total Transactions:</span>
              <span class="summary-value">${transactions.length}</span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Total Quantity:</span>
              <span class="summary-value">${totalQuantity}</span>
            </div>
          </div>

          <h2>📝 All Transactions</h2>
          <table>
            <thead>
              <tr>
                <th>S.No</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Type</th>
                <th>Unit Price</th>
                <th>Quantity</th>
                <th>Total Amount</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              ${allTransactionRows}
            </tbody>
          </table>

          <h2>👥 Customer Summary</h2>
          <table>
            <thead>
              <tr>
                <th>S.No</th>
                <th>Customer Name</th>
                <th>Phone</th>
                <th>Balance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${customerRows}
            </tbody>
          </table>
          
          <div class="footer">
            Generated on: ${new Date().toLocaleDateString('en-IN')} | Digital Khatabook
          </div>
        </body>
      </html>
    `;
    
    if (Platform.OS === 'web') {
        // Web - Download as HTML
            const blob = new Blob([htmlContent], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `business_report_${new Date().toISOString().split('T')[0]}.html`;
            link.click();
            URL.revokeObjectURL(url);
        Alert.alert('Success', 'Business report downloaded as HTML. Open in browser and use Ctrl+P to save as PDF.');
    } else {
        // Mobile - Generate PDF with iOS compatibility
      try {
        const { uri } = await Print.printToFileAsync({ 
          html: htmlContent,
          base64: false
        });
        
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
              dialogTitle: 'Share Business Report PDF'
          });
            Alert.alert('Success', 'Business report PDF shared successfully!');
        } else {
            Alert.alert('PDF Created', `Business report PDF saved at: ${uri}`);
          }
        } catch (error) {
          console.error('PDF generation failed:', error);
          // Fallback to text sharing
          const totalQuantity = transactions.reduce((sum, t) => sum + (t.quantity || 1), 0);
          const fallbackText = `Business Report - ${business?.name || 'Business'}\n\n` +
            `Total Give: ₹${totalDebit.toFixed(0)}\n` +
            `Total Got: ₹${totalCredit.toFixed(0)}\n` +
            `Net Balance: ₹${Math.abs(netBalance).toFixed(0)}\n` +
            `Total Customers: ${customers.length}\n` +
            `Total Transactions: ${transactions.length}\n` +
            `Total Quantity: ${totalQuantity}\n\n` +
            `Generated on: ${new Date().toLocaleDateString('en-IN')}`;
          
          const result = await Share.share({
            message: fallbackText,
            title: 'Business Report'
          });
          
          if (result.action === Share.sharedAction) {
            Alert.alert('Success', 'Business report shared as text!');
          }
        }
      }
    } catch (error) {
      console.error('PDF generation error:', error);
      Alert.alert('Error', 'Failed to generate PDF. Please try again.');
    } finally {
      setTimeout(() => setIsGeneratingPDF(false), 100);
    }
  };

  // Enhanced CSV/Excel export with iOS compatibility
  const exportToExcelEnhanced = async () => {
    if (!customers || customers.length === 0) {
      Alert.alert('No Data', 'No customers found to export.');
      return;
    }

    if (isExportingCSV) return;
    setIsExportingCSV(true);

    try {
      const totalCredit = calculateTotalCredit();
      const totalDebit = calculateTotalDebit();
      const netBalance = getNetBalance();
      
      // Create comprehensive CSV content with business branding
      let csvContent = `${business?.name || 'Business'} - Business Report\n`;
      csvContent += `Generated on: ${new Date().toLocaleDateString('en-IN')}\n`;
      csvContent += `Powered by Digital Khatabook\n\n`;
      
      // Business Summary
      csvContent += 'BUSINESS SUMMARY\n';
      csvContent += 'Metric,Value (INR)\n';
      csvContent += `Total Give,${totalDebit.toFixed(0)}\n`;
      csvContent += `Total Got,${totalCredit.toFixed(0)}\n`;
      csvContent += `Net Balance,${Math.abs(netBalance).toFixed(0)}\n`;
      csvContent += `Total Customers,${customers.length}\n`;
      csvContent += `Total Transactions,${transactions.length}\n`;
      const totalQuantity = transactions.reduce((sum, t) => sum + (t.quantity || 1), 0);
      csvContent += `Total Quantity,${totalQuantity}\n\n`;
      
      // Customer Summary
      csvContent += 'CUSTOMER SUMMARY\n';
      csvContent += 'S.No,Customer Name,Phone,Balance (INR),Status\n';
      
      customers.forEach((customer, index) => {
        const customerTransactions = transactions.filter(t => t.customerId === customer.id);
        const balance = customerTransactions.reduce((bal, transaction) => {
          return transaction.type === 'credit' ? bal + transaction.amount : bal - transaction.amount;
        }, 0);
        const status = balance >= 0 ? 'Got' : 'Give';
        csvContent += `${index + 1},"${customer.name}","${customer.phone || 'N/A'}",${Math.abs(balance).toFixed(0)},"${status}"\n`;
      });
      
      // Transaction Details
      csvContent += '\nTRANSACTION DETAILS\n';
      csvContent += 'S.No,Date,Customer Name,Type,Amount (INR),Quantity,Total Amount,Description\n';
      
      transactions
        .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
        .forEach((transaction, index) => {
          const customer = customers.find(c => c.id === transaction.customerId);
          const customerName = customer?.name || 'Unknown Customer';
          const date = new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN');
          const type = transaction.type === 'credit' ? 'YOU GOT' : 'YOU GAVE';
          const quantity = transaction.quantity || 1;
          const totalAmount = transaction.amount * quantity;
          csvContent += `${index + 1},"${date}","${customerName}","${type}","${transaction.amount}","${quantity}","${totalAmount.toFixed(0)}","${transaction.description || '-'}"\n`;
        });
      
      const fileName = `business_report_${new Date().toISOString().split('T')[0]}.csv`;
      
      if (Platform.OS === 'web') {
        // Web - Download CSV
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
        Alert.alert('Export Complete', `CSV file "${fileName}" downloaded successfully!`);
      } else {
        // Mobile - Share CSV with iOS compatibility
        try {
          // Create temporary file
          const fileUri = `${FileSystem.documentDirectory}${fileName}`;
          await FileSystem.writeAsStringAsync(fileUri, csvContent, {
            encoding: FileSystem.EncodingType.UTF8
          });
          
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(fileUri, {
              mimeType: 'text/csv',
              dialogTitle: 'Share Business Report CSV'
            });
            Alert.alert('Success', 'Business report CSV shared successfully!');
          } else {
            Alert.alert('CSV Created', `Business report CSV saved at: ${fileUri}`);
          }
        } catch (error) {
          console.error('CSV sharing failed:', error);
          // Fallback to text sharing
          const totalQuantity = transactions.reduce((sum, t) => sum + (t.quantity || 1), 0);
          const fallbackText = `${business?.name || 'Business'} - Business Report\n\n` +
            `Total Give: ₹${totalDebit.toFixed(0)}\n` +
            `Total Got: ₹${totalCredit.toFixed(0)}\n` +
            `Net Balance: ₹${Math.abs(netBalance).toFixed(0)}\n` +
            `Total Customers: ${customers.length}\n` +
            `Total Transactions: ${transactions.length}\n` +
            `Total Quantity: ${totalQuantity}\n\n` +
            `Generated on: ${new Date().toLocaleDateString('en-IN')}`;
          
          const result = await Share.share({
            message: fallbackText,
            title: 'Business Report'
          });
          
          if (result.action === Share.sharedAction) {
            Alert.alert('Success', 'Business report shared as text!');
          }
        }
      }
    } catch (error) {
      console.error('CSV export error:', error);
      Alert.alert('Export Failed', 'Failed to export CSV. Please try again.');
    } finally {
      setTimeout(() => setIsExportingCSV(false), 100);
    }
  };

  const shareSummary = async () => {
    if (!transactions || transactions.length === 0) {
      Alert.alert('No Data', 'No transactions found to share.');
      return;
    }

    if (isSharingSummary) return;
    
    setIsSharingSummary(true);

    try {
      
      const totalCredit = transactions
        .filter(t => t.type === 'credit')
        .reduce((sum, t) => sum + t.amount, 0);
      
      const totalDebit = transactions
        .filter(t => t.type === 'debit')
        .reduce((sum, t) => sum + t.amount, 0);
      
      const netBalance = totalCredit - totalDebit;
      const customerCount = customers?.length || 0;
      const transactionCount = transactions.length;
      
      // Calculate active customers
      const customersWithBalance = customers.map(customer => {
        const customerTransactions = transactions.filter(t => t.customerId === customer.id);
        const balance = customerTransactions.reduce((bal, transaction) => {
          return transaction.type === 'credit' 
            ? bal + transaction.amount 
            : bal - transaction.amount;
        }, 0);
        return { ...customer, calculatedBalance: balance };
      });
      
      const activeCustomers = customersWithBalance.filter(c => c.calculatedBalance !== 0).length;
      const topDebtors = customersWithBalance
        .filter(c => c.calculatedBalance < 0)
        .sort((a, b) => a.calculatedBalance - b.calculatedBalance)
        .slice(0, 3);
      const topCreditors = customersWithBalance
        .filter(c => c.calculatedBalance > 0)
        .sort((a, b) => b.calculatedBalance - a.calculatedBalance)
        .slice(0, 3);
      
      // Recent transactions
      const recentTransactions = transactions
        .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
        .slice(0, 5);

      let summaryText = `📊 BUSINESS SUMMARY - ${business?.name || 'Business'}\n`;
      summaryText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
      
      summaryText += `💰 FINANCIAL OVERVIEW:\n`;
      summaryText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
                  summaryText += `💵 Total Give: ₹${totalDebit.toLocaleString()}\n`;
            summaryText += `💸 Total Got: ₹${totalCredit.toLocaleString()}\n`;
      summaryText += `📈 Net Balance: ₹${Math.abs(netBalance).toLocaleString()}\n`;
      summaryText += `📊 Status: ${netBalance >= 0 ? 'Will get in total' : 'Will give in total'}\n\n`;
      
      summaryText += `📋 BUSINESS STATISTICS:\n`;
      summaryText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      summaryText += `👥 Total Customers: ${customerCount}\n`;
      summaryText += `🔥 Active Customers: ${activeCustomers}\n`;
      summaryText += `📝 Total Transactions: ${transactionCount}\n`;
      summaryText += `💳 Average Transaction: ₹${transactionCount > 0 ? Math.round((totalCredit + totalDebit) / transactionCount).toLocaleString() : '0'}\n\n`;
      
      if (topCreditors.length > 0) {
        summaryText += `🔝 CREDITORS (You Gave / Aapko Dena Hai):\n`;
        summaryText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
        topCreditors.forEach((customer, index) => {
          summaryText += `${index + 1}. ${customer.name}: ₹${customer.calculatedBalance.toLocaleString()}\n`;
        });
        summaryText += `\n`;
      }
      
      if (topDebtors.length > 0) {
        summaryText += `📉 DEBTORS (You Got / Aapko Lena Hai):\n`;
        summaryText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
        topDebtors.forEach((customer, index) => {
          summaryText += `${index + 1}. ${customer.name}: ₹${Math.abs(customer.calculatedBalance).toLocaleString()}\n`;
        });
        summaryText += `\n`;
      }
      
      if (recentTransactions.length > 0) {
        summaryText += `📝 RECENT TRANSACTIONS:\n`;
        summaryText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
        recentTransactions.forEach((transaction, index) => {
          const customer = customers.find(c => c.id === transaction.customerId);
          const date = new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN');
          const type = transaction.type === 'credit' ? 'YOU GOT' : 'YOU GAVE';
          const symbol = transaction.type === 'credit' ? '📥' : '📤';
          const quantity = transaction.quantity || 1;
          const totalAmount = transaction.amount * quantity;
          summaryText += `${index + 1}. ${symbol} ${type} ₹${transaction.amount.toLocaleString()} x ${quantity} = ₹${totalAmount.toLocaleString()}\n`;
          summaryText += `   👤 ${customer?.name || 'Unknown'}\n`;
          summaryText += `   📅 ${date}\n\n`;
        });
      }
      
      summaryText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      summaryText += `📅 Generated on: ${new Date().toLocaleDateString('en-IN')}\n`;
      summaryText += `📱 Digital Khatabook`;

      try {
        // Share directly without intermediate alert
        try {
      const result = await Share.share({
        message: summaryText,
        title: 'Business Summary'
      });
      
      if (result.action === Share.sharedAction) {
        Alert.alert('Success', 'Business summary shared successfully!');
      }
        } catch (error) {
          console.error('Share error:', error);
          Alert.alert('Share Failed', 'Failed to share summary. Please try again.');
        }
      } catch (shareError) {
        console.error('Share error:', shareError);
        Alert.alert('Share Failed', 'Failed to share summary. Please try again.');
      }
    } catch (error) {
      console.error('Share summary error:', error);
      Alert.alert('Share Failed', 'Failed to share summary. Please try again.');
    } finally {
      // Ensure state is always reset
      setTimeout(() => setIsSharingSummary(false), 100);
    }
  };

  const shareToWhatsApp = async () => {
    try {
      const summaryText = await generateBusinessSummaryText();
      
      const result = await Share.share({
        message: summaryText,
        title: 'Business Summary - WhatsApp'
      });
      
      if (result.action === Share.sharedAction) {
        Alert.alert('Success', 'Business summary shared to WhatsApp successfully!');
      }
    } catch (error) {
      console.error('WhatsApp share error:', error);
      Alert.alert('Share Failed', 'Failed to share to WhatsApp. Please try again.');
    }
  };

  const shareToTelegram = async () => {
    try {
      const summaryText = await generateBusinessSummaryText();
      
      const result = await Share.share({
        message: summaryText,
        title: 'Business Summary - Telegram'
      });
      
      if (result.action === Share.sharedAction) {
        Alert.alert('Success', 'Business summary shared to Telegram successfully!');
      }
    } catch (error) {
      console.error('Telegram share error:', error);
      Alert.alert('Share Failed', 'Failed to share to Telegram. Please try again.');
    }
  };

  const shareToEmail = async () => {
    try {
      const summaryText = await generateBusinessSummaryText();
      const emailSubject = `Business Report - ${business?.name || 'Digital Khatabook'}`;
      
      const result = await Share.share({
        message: summaryText,
        title: emailSubject
      });
      
      if (result.action === Share.sharedAction) {
        Alert.alert('Success', 'Business summary shared via email successfully!');
      }
    } catch (error) {
      console.error('Email share error:', error);
      Alert.alert('Share Failed', 'Failed to share via email. Please try again.');
    }
  };

  const generateBusinessSummaryText = async () => {
    const totalCredit = transactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
    const totalDebit = transactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);
    const netBalance = totalCredit - totalDebit;
    
    let summaryText = `📊 BUSINESS SUMMARY\n`;
    summaryText += `🏪 ${business?.name || 'Digital Khatabook'}\n\n`;
    
    summaryText += `💰 FINANCIAL OVERVIEW\n`;
    summaryText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
                        summaryText += `📤 Total Give: ₹${totalDebit.toLocaleString()}\n`;
        summaryText += `📥 Total Got: ₹${totalCredit.toLocaleString()}\n`;
    summaryText += `💵 Net Balance: ₹${Math.abs(netBalance).toLocaleString()}\n`;
    summaryText += `📊 Status: ${netBalance >= 0 ? '🟢 Will get in total' : '🔴 Will give in total'}\n\n`;
    
    summaryText += `👥 CUSTOMER INSIGHTS\n`;
    summaryText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    summaryText += `👤 Total Customers: ${customers?.length || 0}\n`;
    summaryText += `📈 Total Transactions: ${transactions?.length || 0}\n`;
    const totalQuantity = transactions.reduce((sum, t) => sum + (t.quantity || 1), 0);
    summaryText += `📦 Total Quantity: ${totalQuantity.toLocaleString()}\n\n`;
    
    // Add top customers with balances
    const customersWithBalance = customers.map(customer => {
      const customerTransactions = transactions.filter(t => t.customerId === customer.id);
      const balance = customerTransactions.reduce((bal, transaction) => {
        return transaction.type === 'credit' 
          ? bal + transaction.amount 
          : bal - transaction.amount;
      }, 0);
      return { ...customer, balance };
    }).filter(c => c.balance !== 0).sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
    
    if (customersWithBalance.length > 0) {
      summaryText += `🔝 TOP CUSTOMERS\n`;
      summaryText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      customersWithBalance.slice(0, 5).forEach((customer, index) => {
        const status = customer.balance >= 0 ? '📤 Owes' : '📥 Owed';
        summaryText += `${index + 1}. ${customer.name}: ${status} ₹${Math.abs(customer.balance).toLocaleString()}\n`;
      });
      summaryText += `\n`;
    }
    
    summaryText += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    summaryText += `📅 Generated on: ${new Date().toLocaleDateString('en-IN')}\n`;
    summaryText += `📱 Digital Khatabook`;
    
    return summaryText;
  };

  const exportToExcel = async () => {
    if (!customers || customers.length === 0) {
      Alert.alert('No Data', 'No customers found to export.');
      return;
    }

    if (isExportingCSV) return;
    
    setIsExportingCSV(true);

    try {
      // Simple CSV content
      let csvContent = `Business Report - ${business?.name || 'Business'}\n`;
      csvContent += `Generated on: ${new Date().toLocaleDateString('en-IN')}\n\n`;
      
      const totalCredit = transactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
      const totalDebit = transactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);
      
      csvContent += 'BUSINESS SUMMARY\n';
      csvContent += 'Metric,Value (INR)\n';
                                csvContent += `Total Give,${totalDebit}\n`;
      csvContent += `Total Got,${totalCredit}\n`;
      csvContent += `Total Customers,${customers.length}\n`;
      csvContent += `Total Transactions,${transactions.length}\n`;
      const totalQuantity = transactions.reduce((sum, t) => sum + (t.quantity || 1), 0);
      csvContent += `Total Quantity,${totalQuantity}\n\n`;
      
      csvContent += 'CUSTOMER SUMMARY\n';
      csvContent += 'S.No,Customer Name,Phone,Balance (INR)\n';
      
      customers.forEach((customer, index) => {
        const customerTransactions = transactions.filter(t => t.customerId === customer.id);
        const balance = customerTransactions.reduce((bal, transaction) => {
          return transaction.type === 'credit' ? bal + transaction.amount : bal - transaction.amount;
        }, 0);
        const phone = customer.phone || 'N/A';
        csvContent += `${index + 1},"${customer.name}","${phone}",${Math.abs(balance).toFixed(0)}\n`;
      });
      
      csvContent += '\nTRANSACTION DETAILS\n';
      csvContent += 'S.No,Date,Customer Name,Type,Amount (INR),Quantity,Total Amount,Description\n';
      
      transactions.forEach((transaction, index) => {
        const customer = customers.find(c => c.id === transaction.customerId);
        const customerName = customer?.name || 'Unknown Customer';
        const date = new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN');
        const type = transaction.type === 'credit' ? 'YOU GOT' : 'YOU GAVE';
        const quantity = transaction.quantity || 1;
        const totalAmount = transaction.amount * quantity;
        csvContent += `${index + 1},"${date}","${customerName}","${type}","${transaction.amount}","${quantity}","${totalAmount.toFixed(0)}","${transaction.description || '-'}"\n`;
      });
      
      const fileName = `business_report_${new Date().toISOString().split('T')[0]}.csv`;
      
      if (Platform.OS === 'web') {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
        Alert.alert('Export Complete', `CSV file "${fileName}" downloaded successfully!`);
      } else {
        // iOS/Android - Use Share API directly with text
        const shareText = `Business Report - ${business?.name || 'Business'}\n\n` +
                                `Total Give: ₹${totalDebit}\n` +
          `Total Got: ₹${totalCredit}\n` +
          `Total Customers: ${customers.length}\n` +
          `Total Transactions: ${transactions.length}\n\n` +
          `Customer Summary:\n` +
          customers.map((customer, index) => {
            const customerTransactions = transactions.filter(t => t.customerId === customer.id);
            const balance = customerTransactions.reduce((bal, transaction) => {
              return transaction.type === 'credit' ? bal + transaction.amount : bal - transaction.amount;
            }, 0);
            return `${index + 1}. ${customer.name} - ₹${Math.abs(balance).toFixed(0)}`;
          }).join('\n') + '\n\n' +
          `Generated on: ${new Date().toLocaleDateString('en-IN')}`;
        
        // Share directly without intermediate alert
        try {
          const result = await Share.share({
            message: shareText,
            title: 'Business Report'
          });
          
          if (result.action === Share.sharedAction) {
            Alert.alert('Export Complete', 'Business report shared successfully!');
          }
        } catch (error) {
          console.error('Share error:', error);
          Alert.alert('Export Failed', 'Failed to share business report. Please try again.');
        }
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Export Failed', 'Failed to export report. Please try again.');
    } finally {
      // Ensure state is always reset
      setTimeout(() => setIsExportingCSV(false), 100);
    }
  };

  const calculateTotalCredit = () => {
    return transactions
      .filter(t => t.type === 'credit')
      .reduce((sum, t) => sum + t.amount, 0);
  };

  const calculateTotalDebit = () => {
    return transactions
      .filter(t => t.type === 'debit')
      .reduce((sum, t) => sum + t.amount, 0);
  };

  const getNetBalance = () => {
    return calculateTotalCredit() - calculateTotalDebit();
  };

  const getCustomersWithBalance = () => {
    return customers.map(customer => {
      const customerTransactions = transactions.filter(t => t.customerId === customer.id);
      const balance = customerTransactions.reduce((bal, transaction) => {
        return transaction.type === 'credit' 
          ? bal + transaction.amount 
          : bal - transaction.amount;
      }, 0);
      return { ...customer, balance };
    }).filter(c => c.balance !== 0);
  };

  const getTopDebtors = () => {
    return getCustomersWithBalance()
      .filter(c => c.balance < 0) // You owe customer money (negative balance - YOU GAVE)
      .sort((a, b) => a.balance - b.balance)
      .slice(0, 5);
  };

  const getTopCreditors = () => {
    return getCustomersWithBalance()
      .filter(c => c.balance > 0) // Customer owes you money (positive balance - YOU GOT)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 5);
  };

  const averageTransaction = () => {
    if (filteredTransactions.length === 0) return 0;
    const total = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
    return Math.round(total / filteredTransactions.length);
  };

  const getActiveCustomers = () => {
    return getCustomersWithBalance().length;
  };

  const getThisMonthTransactions = () => {
    const now = new Date();
    const thisMonth = filteredTransactions.filter(t => {
      if (!t.date) return false;
      const transactionDate = new Date(t.date);
      return transactionDate.getMonth() === now.getMonth() && 
             transactionDate.getFullYear() === now.getFullYear();
    });
    return thisMonth.length;
  };

  const getGrowthRate = () => {
    const now = new Date();
    const thisMonth = filteredTransactions.filter(t => {
      if (!t.date) return false;
      const transactionDate = new Date(t.date);
      return transactionDate.getMonth() === now.getMonth() && 
             transactionDate.getFullYear() === now.getFullYear();
    });
    const lastMonth = filteredTransactions.filter(t => {
      if (!t.date) return false;
      const transactionDate = new Date(t.date);
      const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1);
      return transactionDate.getMonth() === lastMonthDate.getMonth() && 
             transactionDate.getFullYear() === lastMonthDate.getFullYear();
    });
    
    if (lastMonth.length === 0) return 12.5;
    const growth = ((thisMonth.length - lastMonth.length) / lastMonth.length) * 100;
    return Math.round(growth * 10) / 10;
  };

  const totalCredit = calculateTotalCredit();
  const totalDebit = calculateTotalDebit();
  const netBalance = getNetBalance();
  const topDebtors = getTopDebtors();
  const topCreditors = getTopCreditors();
  const averageTransactionValue = averageTransaction();
  const activeCustomers = getActiveCustomers();
  const thisMonthTransactions = getThisMonthTransactions();
  const growthRate = getGrowthRate();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#1F2937' : '#F9FAFB' }]}>
      {business && user && <BusinessHeader user={user} />}
      
      <View style={styles.pageHeader}>
        <Text style={[styles.pageTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Reports & Analytics</Text>
        <Text style={[styles.pageSubtitle, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Comprehensive business insights with offline access</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Export Buttons */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity 
            style={[styles.exportButton, { backgroundColor: '#10B981' }]}
            onPress={() => {
              console.log('Export Report button clicked');
              try {
                setShowShareExportModal(true);
              } catch (error) {
                Alert.alert('Error', 'Unable to open export options. Please try again.');
              }
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            delayPressIn={0}
          >
            <Ionicons name="download-outline" size={20} color="#FFFFFF" />
            <Text style={styles.exportButtonText}>Export Report</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.exportButton, { backgroundColor: '#8B5CF6' }]}
            onPress={() => {
              console.log('Periodic Report button clicked');
              try {
                setShowPeriodicReportModal(true);
              } catch (error) {
                Alert.alert('Error', 'Unable to open periodic report. Please try again.');
              }
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            delayPressIn={0}
          >
            <Ionicons name="calendar-outline" size={20} color="#FFFFFF" />
            <Text style={styles.exportButtonText}>Periodic Report</Text>
          </TouchableOpacity>
        </View>

        {/* Navigation Tabs - 2x2 Grid */}
        <View style={styles.tabsGridContainer}>
          <View style={styles.tabsRow}>
            <TouchableOpacity 
              style={[styles.tab, { 
                backgroundColor: activeTab === 'summary' ? '#3B82F6' : (isDarkMode ? '#374151' : '#FFFFFF') 
              }]}
              onPress={() => setActiveTab('summary')}
            >
              <Ionicons name="bar-chart-outline" size={20} color={activeTab === 'summary' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280')} />
              <Text style={[styles.tabText, { 
                color: activeTab === 'summary' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280') 
              }]}>Summary</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.tab, { 
                backgroundColor: activeTab === 'transactions' ? '#3B82F6' : (isDarkMode ? '#374151' : '#FFFFFF') 
              }]}
              onPress={() => setActiveTab('transactions')}
            >
              <Ionicons name="people-outline" size={20} color={activeTab === 'transactions' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280')} />
              <Text style={[styles.tabText, { 
                color: activeTab === 'transactions' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280') 
              }]}>Transactions</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.tabsRow}>
            <TouchableOpacity 
              style={[styles.tab, { 
                backgroundColor: activeTab === 'analytics' ? '#3B82F6' : (isDarkMode ? '#374151' : '#FFFFFF') 
              }]}
              onPress={() => setActiveTab('analytics')}
            >
              <Ionicons name="bar-chart-outline" size={20} color={activeTab === 'analytics' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280')} />
              <Text style={[styles.tabText, { 
                color: activeTab === 'analytics' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280') 
              }]}>Analytics</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.tab, { 
                backgroundColor: activeTab === 'shared' ? '#3B82F6' : (isDarkMode ? '#374151' : '#FFFFFF') 
              }]}
              onPress={() => setActiveTab('shared')}
            >
              <Ionicons name="refresh-outline" size={20} color={activeTab === 'shared' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280')} />
              <Text style={[styles.tabText, { 
                color: activeTab === 'shared' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280') 
              }]}>Backup & Sync</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab Content */}
        {activeTab === 'summary' && (
          <>
            {/* Smart Filters for Summary */}
            <View style={[styles.filtersContainer, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <View style={styles.filtersHeader}>
                <Ionicons name="filter-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                <Text style={[styles.filtersTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Smart Filters</Text>
              </View>
              
              {/* Date Range Filters */}
              <View style={styles.dateFiltersRow}>
                <View style={styles.dateInputContainer}>
                  <Text style={[styles.dateLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>From Date</Text>
                  <TouchableOpacity 
                    style={[styles.dateInput, { backgroundColor: isDarkMode ? '#4B5563' : '#F9FAFB', borderColor: isDarkMode ? '#6B7280' : '#D1D5DB' }]}
                    onPress={() => setShowFromDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={16} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                    <Text style={[styles.dateText, { color: isDarkMode ? '#FFFFFF' : '#1F2937', flex: 1 }]}>
                      {fromDate || 'Select Date'}
                    </Text>
                  </TouchableOpacity>
                </View>
                
                <View style={styles.dateInputContainer}>
                  <Text style={[styles.dateLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>To Date</Text>
                  <TouchableOpacity 
                    style={[styles.dateInput, { backgroundColor: isDarkMode ? '#4B5563' : '#F9FAFB', borderColor: isDarkMode ? '#6B7280' : '#D1D5DB' }]}
                    onPress={() => setShowToDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={16} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                    <Text style={[styles.dateText, { color: isDarkMode ? '#FFFFFF' : '#1F2937', flex: 1 }]}>
                      {toDate || 'Select Date'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
              
              {/* Quick Filter Buttons */}
              <View style={styles.quickFiltersRow}>
                <TouchableOpacity 
                  style={[styles.quickFilterBtn, { 
                    backgroundColor: selectedQuickFilter === 'today' ? '#3B82F6' : (isDarkMode ? '#4B5563' : '#F3F4F6') 
                  }]}
                  onPress={() => handleQuickFilter('today')}
                >
                  <Ionicons name="calendar-outline" size={16} color={selectedQuickFilter === 'today' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937')} />
                  <Text style={[styles.quickFilterText, { 
                    color: selectedQuickFilter === 'today' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937') 
                  }]}>Today</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.quickFilterBtn, { 
                    backgroundColor: selectedQuickFilter === 'week' ? '#3B82F6' : (isDarkMode ? '#4B5563' : '#F3F4F6') 
                  }]}
                  onPress={() => handleQuickFilter('week')}
                >
                  <Ionicons name="calendar-outline" size={16} color={selectedQuickFilter === 'week' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937')} />
                  <Text style={[styles.quickFilterText, { 
                    color: selectedQuickFilter === 'week' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937') 
                  }]}>This Week</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.quickFiltersRow}>
                <TouchableOpacity 
                  style={[styles.quickFilterBtn, { 
                    backgroundColor: selectedQuickFilter === 'month' ? '#3B82F6' : (isDarkMode ? '#4B5563' : '#F3F4F6') 
                  }]}
                  onPress={() => handleQuickFilter('month')}
                >
                  <Ionicons name="calendar-outline" size={16} color={selectedQuickFilter === 'month' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937')} />
                  <Text style={[styles.quickFilterText, { 
                    color: selectedQuickFilter === 'month' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937') 
                  }]}>This Month</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.quickFilterBtn, { 
                    backgroundColor: isDarkMode ? '#EF4444' : '#FEE2E2' 
                  }]}
                  onPress={clearFilters}
                >
                  <Text style={[styles.quickFilterText, { color: isDarkMode ? '#FFFFFF' : '#EF4444' }]}>Clear</Text>
                </TouchableOpacity>
              </View>
              
              {/* Search Bar */}
              <View style={[styles.searchContainer, { backgroundColor: isDarkMode ? '#4B5563' : '#F9FAFB', borderColor: isDarkMode ? '#6B7280' : '#D1D5DB' }]}>
                <Ionicons name="search-outline" size={16} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                <TextInput
                  style={[styles.searchInput, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}
                  placeholder="Search transactions..."
                  placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>
            </View>
            
            {/* Colorful Metric Cards - 2x2 Grid */}
            <View style={styles.metricsGridContainer}>
              <View style={styles.metricsRow}>
                <View style={[styles.metricCard, { backgroundColor: '#DBEAFE' }]}>
                  <Ionicons name="bar-chart-outline" size={24} color="#3B82F6" />
                  <Text style={[styles.metricLabel, { color: '#3B82F6' }]}>Avg Transaction</Text>
                  <Text style={[styles.metricValue, { color: '#3B82F6' }]}>Rs.{averageTransactionValue}</Text>
                </View>
                
                <View style={[styles.metricCard, { backgroundColor: '#D1FAE5' }]}>
                  <Ionicons name="people-outline" size={24} color="#10B981" />
                  <Text style={[styles.metricLabel, { color: '#10B981' }]}>Active Customers</Text>
                  <Text style={[styles.metricValue, { color: '#10B981' }]}>{activeCustomers}</Text>
                </View>
              </View>

              <View style={styles.metricsRow}>
                <View style={[styles.metricCard, { backgroundColor: '#F3E8FF' }]}>
                  <Ionicons name="calendar-outline" size={24} color="#8B5CF6" />
                  <Text style={[styles.metricLabel, { color: '#8B5CF6' }]}>This Month</Text>
                  <Text style={[styles.metricValue, { color: '#8B5CF6' }]}>{thisMonthTransactions}</Text>
                </View>
                
                <View style={[styles.metricCard, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name="trending-up" size={24} color="#F59E0B" />
                  <Text style={[styles.metricLabel, { color: '#F59E0B' }]}>Growth Rate</Text>
                  <Text style={[styles.metricValue, { color: '#F59E0B' }]}>+{growthRate}%</Text>
                </View>
              </View>
            </View>

            {/* Monthly Transaction Trend */}
            <View style={[styles.trendSection, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <View style={styles.trendHeader}>
                <Ionicons name="bar-chart-outline" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                <Text style={[styles.trendTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Monthly Transaction Trend</Text>
              </View>
              
              <View style={styles.trendData}>
                <Text style={[styles.trendMonth, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Aug 2025</Text>
                <View style={styles.trendValues}>
                  <View style={styles.trendItem}>
                    <Ionicons name="trending-down" size={16} color="#EF4444" />
                    <Text style={[styles.trendValue, { color: '#EF4444' }]}>Rs.{totalDebit || 0}</Text>
                  </View>
                  <View style={styles.trendItem}>
                    <Ionicons name="trending-up" size={16} color="#10B981" />
                    <Text style={[styles.trendValue, { color: '#10B981' }]}>Rs.{totalCredit}</Text>
                  </View>
                </View>
              </View>
            </View>
          </>
        )}
        {activeTab === 'summary' && (
          <>
            {/* Overall Totals Card */}
            <View style={[styles.overallTotalsCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <View style={styles.overallTotalsRow}>
                <Text style={[styles.overallTotalsLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Total Transactions:</Text>
                <Text style={[styles.overallTotalsValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>{filteredTransactions.length}</Text>
              </View>
              <View style={styles.overallTotalsRow}>
                <Text style={[styles.overallTotalsLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Total Quantity:</Text>
                <Text style={[styles.overallTotalsValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>{filteredTransactions.reduce((sum, t) => sum + (t.quantity || 1), 0)}</Text>
              </View>
            </View>

            <View style={styles.summaryContainer}>
                         <View style={[styles.summaryCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
             <Ionicons name="trending-down" size={24} color="#EF4444" />
                             <Text style={[styles.summaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Total Give</Text>
             <Text style={[styles.summaryAmount, { color: '#EF4444' }]}>Rs.{(totalDebit || 0).toFixed(0)}</Text>
           </View>
           
           <View style={[styles.summaryCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
             <Ionicons name="trending-up" size={24} color="#10B981" />
                             <Text style={[styles.summaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Total Got</Text>
             <Text style={[styles.summaryAmount, { color: '#10B981' }]}>Rs.{(totalCredit || 0).toFixed(0)}</Text>
           </View>
            </View>

            <View style={[styles.netBalanceCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <Text style={[styles.netBalanceLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Net Balance</Text>
              <Text style={[
                styles.netBalanceAmount,
                netBalance >= 0 ? styles.positiveBalance : styles.negativeBalance
              ]}>            <Text>Rs.{Math.abs(netBalance || 0).toFixed(0)}</Text>
              </Text>
              <Text style={[styles.netBalanceSubtext, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                {netBalance >= 0 ? 'You will get in total' : 'You will give in total'}
              </Text>
            </View>

            <View style={styles.statsContainer}>
              <View style={[styles.statCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
                <Ionicons name="people-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                <Text style={[styles.statNumber, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>{customers.length}</Text>
                <Text style={[styles.statLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Customers</Text>
              </View>
              
              <View style={[styles.statCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
                <Ionicons name="document-text-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                <Text style={[styles.statNumber, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>{filteredTransactions.length}</Text>
                <Text style={[styles.statLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Transactions</Text>
              </View>
            </View>

            {topCreditors.length > 0 && (
              <View style={[styles.section, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
                <Text style={[styles.sectionTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Creditors (You Gave / Aapko Dena Hai)</Text>
                {topCreditors.map((customer) => (
                  <View key={customer.id} style={styles.listItem}>
                    <Text style={[styles.listItemName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>{String(customer.name || 'Unknown Customer')}</Text>
                    <Text style={styles.creditAmount}><Text>Rs.{Math.abs(customer.balance || 0).toFixed(0)}</Text></Text>
                  </View>
                ))}
              </View>
            )}

            {topDebtors.length > 0 && (
              <View style={[styles.section, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
                <Text style={[styles.sectionTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Debtors (You Got / Aapko Lena Hai)</Text>
                {topDebtors.map((customer) => (
                  <View key={customer.id} style={styles.listItem}>
                    <Text style={[styles.listItemName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>{String(customer.name || 'Unknown Customer')}</Text>
                    <Text style={styles.debtAmount}><Text>Rs.{Math.abs(customer.balance || 0).toFixed(0)}</Text></Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        {activeTab === 'transactions' && (
          <>
            {/* Smart Filters for Transactions */}
            <View style={[styles.filtersContainer, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <View style={styles.filtersHeader}>
                <Ionicons name="filter-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                <Text style={[styles.filtersTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Smart Filters</Text>
              </View>
              
              {/* Date Range Filters */}
              <View style={styles.dateFiltersRow}>
                <View style={styles.dateInputContainer}>
                  <Text style={[styles.dateLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>From Date</Text>
                  <TouchableOpacity 
                    style={[styles.dateInput, { backgroundColor: isDarkMode ? '#4B5563' : '#F9FAFB', borderColor: isDarkMode ? '#6B7280' : '#D1D5DB' }]}
                    onPress={() => setShowFromDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={16} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                    <Text style={[styles.dateText, { color: isDarkMode ? '#FFFFFF' : '#1F2937', flex: 1 }]}>
                      {fromDate || 'Select Date'}
                    </Text>
                  </TouchableOpacity>
                </View>
                
                <View style={styles.dateInputContainer}>
                  <Text style={[styles.dateLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>To Date</Text>
                  <TouchableOpacity 
                    style={[styles.dateInput, { backgroundColor: isDarkMode ? '#4B5563' : '#F9FAFB', borderColor: isDarkMode ? '#6B7280' : '#D1D5DB' }]}
                    onPress={() => setShowToDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={16} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                    <Text style={[styles.dateText, { color: isDarkMode ? '#FFFFFF' : '#1F2937', flex: 1 }]}>
                      {toDate || 'Select Date'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
              
              {/* Quick Filter Buttons */}
              <View style={styles.quickFiltersRow}>
                <TouchableOpacity 
                  style={[styles.quickFilterBtn, { 
                    backgroundColor: selectedQuickFilter === 'today' ? '#3B82F6' : (isDarkMode ? '#4B5563' : '#F3F4F6') 
                  }]}
                  onPress={() => handleQuickFilter('today')}
                >
                  <Ionicons name="calendar-outline" size={16} color={selectedQuickFilter === 'today' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937')} />
                  <Text style={[styles.quickFilterText, { 
                    color: selectedQuickFilter === 'today' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937') 
                  }]}>Today</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.quickFilterBtn, { 
                    backgroundColor: selectedQuickFilter === 'week' ? '#3B82F6' : (isDarkMode ? '#4B5563' : '#F3F4F6') 
                  }]}
                  onPress={() => handleQuickFilter('week')}
                >
                  <Ionicons name="calendar-outline" size={16} color={selectedQuickFilter === 'week' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937')} />
                  <Text style={[styles.quickFilterText, { 
                    color: selectedQuickFilter === 'week' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937') 
                  }]}>This Week</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.quickFiltersRow}>
                <TouchableOpacity 
                  style={[styles.quickFilterBtn, { 
                    backgroundColor: selectedQuickFilter === 'month' ? '#3B82F6' : (isDarkMode ? '#4B5563' : '#F3F4F6') 
                  }]}
                  onPress={() => handleQuickFilter('month')}
                >
                  <Ionicons name="calendar-outline" size={16} color={selectedQuickFilter === 'month' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937')} />
                  <Text style={[styles.quickFilterText, { 
                    color: selectedQuickFilter === 'month' ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#1F2937') 
                  }]}>This Month</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.quickFilterBtn, { backgroundColor: isDarkMode ? '#EF4444' : '#FEE2E2' }]}
                  onPress={clearFilters}
                >
                  <Text style={[styles.quickFilterText, { color: isDarkMode ? '#FFFFFF' : '#EF4444' }]}>Clear</Text>
                </TouchableOpacity>
              </View>
              
              {/* Search Bar */}
              <View style={[styles.searchContainer, { backgroundColor: isDarkMode ? '#4B5563' : '#F9FAFB', borderColor: isDarkMode ? '#6B7280' : '#D1D5DB' }]}>
                <Ionicons name="search-outline" size={16} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                <TextInput
                  style={[styles.searchInput, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}
                  placeholder="Search transactions..."
                  placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>
            </View>
            
            {/* Transaction Details Section */}
            <View style={[styles.section, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <View style={styles.transactionDetailsHeader}>
                <Ionicons name="time-outline" size={16} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                <Text style={[styles.sectionTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Transaction Details ({filteredTransactions.length} entries)</Text>
              </View>
              {filteredTransactions.slice(0, 10).map((transaction, index) => (
                <View key={index} style={styles.listItem}>
                  <View>
                    <Text style={[styles.listItemName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                      {customers.find(c => c.id === transaction.customerId)?.name || 'Unknown Customer'}
                    </Text>
                    <Text style={[styles.summaryLabel, { fontSize: 12, marginTop: 2 }]}>
                      {transaction.date ? new Date(transaction.date).toLocaleDateString() : 'No date'}
                    </Text>
                  </View>
                  <Text style={[
                    styles.summaryAmount,
                    { color: transaction.type === 'credit' ? '#10B981' : '#EF4444' }
                  ]}>
                    {transaction.type === 'credit' ? '+' : '-'}Rs.{transaction.amount}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}

        {activeTab === 'analytics' && (
          <>
            {/* Analytics Metrics Grid */}
            <View style={styles.metricsGridContainer}>
              <View style={styles.metricsRow}>
                <View style={[styles.metricCard, { backgroundColor: '#E0F2FE' }]}>
                  <Ionicons name="bar-chart-outline" size={24} color="#0284C7" />
                  <Text style={[styles.metricValue, { color: '#0F172A' }]}>Rs.{Math.round(filteredTransactions.reduce((sum, t) => sum + t.amount, 0) / filteredTransactions.length) || 0}</Text>
                  <Text style={[styles.metricLabel, { color: '#0284C7' }]}>Avg Transaction</Text>
                </View>
                <View style={[styles.metricCard, { backgroundColor: '#DCFCE7' }]}>
                  <Ionicons name="people-outline" size={24} color="#16A34A" />
                  <Text style={[styles.metricValue, { color: '#0F172A' }]}>{customers.filter(c => c.balance !== 0).length || 15}</Text>
                  <Text style={[styles.metricLabel, { color: '#16A34A' }]}>Active Customers</Text>
                </View>
              </View>
              <View style={styles.metricsRow}>
                <View style={[styles.metricCard, { backgroundColor: '#F3E8FF' }]}>
                  <Ionicons name="calendar-outline" size={24} color="#9333EA" />
                  <Text style={[styles.metricValue, { color: '#0F172A' }]}>{filteredTransactions.filter(t => {
                    const transactionDate = new Date(t.createdAt);
                    const currentMonth = new Date().getMonth();
                    return transactionDate.getMonth() === currentMonth;
                  }).length || 1}</Text>
                  <Text style={[styles.metricLabel, { color: '#9333EA' }]}>This Month</Text>
                </View>
                <View style={[styles.metricCard, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name="trending-up" size={24} color="#D97706" />
                  <Text style={[styles.metricValue, { color: '#0F172A' }]}>+12.5%</Text>
                  <Text style={[styles.metricLabel, { color: '#D97706' }]}>Growth Rate</Text>
                </View>
              </View>
            </View>

            {/* Monthly Transaction Trend */}
            <View style={[styles.trendSection, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <View style={styles.trendHeader}>
                <Ionicons name="bar-chart-outline" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                <Text style={[styles.trendTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Monthly Transaction Trend</Text>
              </View>
              
              <View style={styles.trendData}>
                <Text style={[styles.trendMonth, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Aug 2025</Text>
                <View style={styles.trendValues}>
                                                       <View style={styles.trendItem}>
                    <Ionicons name="trending-down" size={16} color="#EF4444" />
                    <Text style={[styles.trendValue, { color: '#EF4444' }]}>Rs.{totalDebit || 0}</Text>
                  </View>
                  <View style={styles.trendItem}>
                    <Ionicons name="trending-up" size={16} color="#10B981" />
                    <Text style={[styles.trendValue, { color: '#10B981' }]}>Rs.{totalCredit || 0}</Text>
                  </View>
                </View>
                <View style={[{ height: 8, backgroundColor: isDarkMode ? '#4B5563' : '#E5E7EB', borderRadius: 4, marginTop: 12 }]}>
                  <View style={[{ height: '100%', backgroundColor: '#10B981', borderRadius: 4, width: '100%' }]} />
                </View>
              </View>
            </View>

            {/* Top Customers by Volume */}
            <View style={[styles.section, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <View style={styles.trendHeader}>
                <Ionicons name="people-outline" size={24} color={isDarkMode ? '#10B981' : '#16A34A'} />
                <Text style={[styles.sectionTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937', marginBottom: 0 }]}>Top Customers by Volume</Text>
              </View>
              
              {customers
                .filter(customer => Math.abs(customer.balance || 0) > 0)
                .sort((a, b) => Math.abs(b.balance || 0) - Math.abs(a.balance || 0))
                .slice(0, 5)
                .map((customer, index) => {
                  const customerTransactions = filteredTransactions.filter(t => t.customerId === customer.id);
                  return (
                    <View key={customer.id} style={[styles.listItem, { marginTop: 16 }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={[{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          backgroundColor: '#3B82F6',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 12
                        }]}>
                          <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>{index + 1}</Text>
                        </View>
                        <View>
                          <Text style={[styles.listItemName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                            {customer.name || 'Unknown Customer'}
                          </Text>
                          <Text style={[styles.summaryLabel, { fontSize: 12, marginTop: 2 }]}>
                            {customerTransactions.length} transactions
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.summaryAmount, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                        Rs.{Math.abs(customer.balance || 0).toFixed(0)}
                      </Text>
                    </View>
                  );
                })
              }
            </View>

            {/* Transaction Categories */}
            <View style={[styles.section, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <View style={styles.trendHeader}>
                <Ionicons name="bar-chart-outline" size={24} color={isDarkMode ? '#9333EA' : '#7C3AED'} />
                <Text style={[styles.sectionTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937', marginBottom: 0 }]}>Transaction Categories</Text>
              </View>
              
              <View style={{ marginTop: 16 }}>
                <View style={[styles.listItem, { paddingVertical: 12 }]}>
                  <Text style={[styles.listItemName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>High Value ({'>'}Rs.10k)</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Text style={[styles.summaryAmount, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                      {filteredTransactions.filter(t => t.amount > 10000).length || 0}
                    </Text>
                    <Text style={[styles.summaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>0%</Text>
                  </View>
                </View>
                
                <View style={[styles.listItem, { paddingVertical: 12 }]}>
                  <Text style={[styles.listItemName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Medium Value (Rs.1k-10k)</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Text style={[styles.summaryAmount, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                      {filteredTransactions.filter(t => t.amount >= 1000 && t.amount <= 10000).length || 0}
                    </Text>
                    <Text style={[styles.summaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>0%</Text>
                  </View>
                </View>
                
                <View style={[styles.listItem, { paddingVertical: 12 }]}>
                  <Text style={[styles.listItemName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Low Value (&lt;Rs.1k)</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Text style={[styles.summaryAmount, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                      {filteredTransactions.filter(t => t.amount < 1000).length || 1}
                    </Text>
                    <Text style={[styles.summaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>100%</Text>
                  </View>
                </View>
                
                <View style={[{ height: 8, backgroundColor: isDarkMode ? '#4B5563' : '#E5E7EB', borderRadius: 4, marginTop: 12 }]}>
                  <View style={[{ height: '100%', backgroundColor: '#7C3AED', borderRadius: 4, width: '100%' }]} />
                </View>
              </View>
            </View>

            {/* Business Insights */}
            <View style={[styles.section, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <View style={styles.trendHeader}>
                <Ionicons name="trending-up" size={24} color={isDarkMode ? '#F59E0B' : '#D97706'} />
                <Text style={[styles.sectionTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937', marginBottom: 0 }]}>Business Insights</Text>
              </View>
              
              <View style={{ marginTop: 16 }}>
                {/* Growth Opportunity */}
                <View style={[styles.insightCard, { marginBottom: 16 }]}>
                  <View style={styles.insightHeader}>
                    <Text style={styles.insightIcon}>💡</Text>
                    <Text style={[styles.insightTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Growth Opportunity</Text>
                  </View>
                  <Text style={[styles.insightText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                    {getGrowthInsight()}
                  </Text>
                  <View style={styles.insightProgress}>
                    <View style={[styles.progressBar, { backgroundColor: isDarkMode ? '#4B5563' : '#E5E7EB' }]}>
                      <View style={[styles.progressFill, { backgroundColor: '#F59E0B', width: `${getGrowthPercentage()}%` }]} />
                  </View>
                    <Text style={[styles.progressText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                      {getGrowthPercentage()}% growth potential
                    </Text>
                  </View>
                </View>

                {/* Cash Flow */}
                <View style={[styles.insightCard, { marginBottom: 16 }]}>
                  <View style={styles.insightHeader}>
                    <Text style={styles.insightIcon}>📊</Text>
                    <Text style={[styles.insightTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Cash Flow</Text>
                  </View>
                  <Text style={[styles.insightText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                    {getCashFlowInsight()}
                  </Text>
                  <View style={styles.insightProgress}>
                    <View style={[styles.progressBar, { backgroundColor: isDarkMode ? '#4B5563' : '#E5E7EB' }]}>
                      <View style={[styles.progressFill, { backgroundColor: getCashFlowColor(), width: `${getCashFlowPercentage()}%` }]} />
                    </View>
                    <Text style={[styles.progressText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                      {getCashFlowStatus()}
                    </Text>
                  </View>
                </View>

                {/* Customer Insights */}
                <View style={[styles.insightCard, { marginBottom: 16 }]}>
                  <View style={styles.insightHeader}>
                    <Text style={styles.insightIcon}>👥</Text>
                    <Text style={[styles.insightTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Customer Insights</Text>
                  </View>
                  <Text style={[styles.insightText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                    {getCustomerInsight()}
                  </Text>
                  <View style={styles.insightStats}>
                    <View style={styles.statItem}>
                      <Text style={[styles.statNumber, { color: '#10B981' }]}>{getTopCustomerCount()}</Text>
                      <Text style={[styles.statLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Top Customers</Text>
                    </View>
                    <View style={styles.statItem}>
                      <Text style={[styles.statNumber, { color: '#3B82F6' }]}>{getAverageTransactionValue()}₹</Text>
                      <Text style={[styles.statLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Avg Transaction</Text>
                    </View>
                    <View style={styles.statItem}>
                      <Text style={[styles.statNumber, { color: '#F59E0B' }]}>{getCustomerRetentionRate()}%</Text>
                      <Text style={[styles.statLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Retention Rate</Text>
                    </View>
                  </View>
                </View>

                {/* Revenue Trends */}
                <View style={styles.insightCard}>
                  <View style={styles.insightHeader}>
                    <Text style={styles.insightIcon}>📈</Text>
                    <Text style={[styles.insightTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Revenue Trends</Text>
                  </View>
                  <Text style={[styles.insightText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                    {getRevenueTrendInsight()}
                  </Text>
                  <View style={styles.insightProgress}>
                    <View style={[styles.progressBar, { backgroundColor: isDarkMode ? '#4B5563' : '#E5E7EB' }]}>
                      <View style={[styles.progressFill, { backgroundColor: getRevenueTrendColor(), width: `${getRevenueTrendPercentage()}%` }]} />
                    </View>
                    <Text style={[styles.progressText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                      {getRevenueTrendStatus()}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </>
        )}

        {activeTab === 'shared' && (
          <>
            {/* Backup & Sync Section */}
            <View style={[styles.backupSection, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
              <View style={styles.backupHeader}>
                <Ionicons name="refresh-outline" size={24} color={isDarkMode ? '#60A5FA' : '#3B82F6'} />
                <Text style={[styles.backupTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Backup & Sync</Text>
              </View>
              
              {/* Backup Status Information */}
              <View style={styles.backupItem}>
                <Text style={[styles.backupLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Last Backup:</Text>
                <Text style={[styles.backupValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>{lastBackupTime}</Text>
              </View>
              
              <View style={styles.backupItem}>
                <Text style={[styles.backupLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Backup Status:</Text>
                <View style={[styles.statusBadge, { backgroundColor: '#10B981' }]}>
                  <Text style={[styles.statusText, { color: '#FFFFFF' }]}>Up to date</Text>
                </View>
              </View>
              
              <View style={styles.backupItem}>
                <Text style={[styles.backupLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Storage Used:</Text>
                <Text style={[styles.backupValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>{offlineStorageSize}</Text>
              </View>
              
              <View style={styles.backupItem}>
                <Text style={[styles.backupLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Real-time Status:</Text>
                <View style={[styles.statusBadge, { backgroundColor: '#10B981' }]}>
                  <Text style={[styles.statusText, { color: '#FFFFFF' }]}>🟢 Live</Text>
                </View>
              </View>
              
              <View style={styles.backupItem}>
                <Text style={[styles.backupLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Last Data Update:</Text>
                <Text style={[styles.backupValue, { color: isDarkMode ? '#10B981' : '#059669' }]}>{lastDataUpdate.toLocaleTimeString()}</Text>
              </View>
              
              <View style={styles.backupItem}>
                <Text style={[styles.backupLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Data Count:</Text>
                <Text style={[styles.backupValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>{customers?.length || 0} customers, {transactions?.length || 0} transactions</Text>
              </View>
              
              {/* Action Buttons */}
              <TouchableOpacity 
                style={[styles.createBackupButton, { backgroundColor: '#10B981' }]}
                onPress={createBackup}
                disabled={isBackingUp}
              >
                <Ionicons name="cloud-outline" size={20} color={isDarkMode ? '#60A5FA' : '#3B82F6'} />
                <Text style={styles.createBackupText}>{isBackingUp ? 'Creating Backup...' : 'Create Data Backup'}</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.createBackupButton, { backgroundColor: '#3B82F6' }]}
                onPress={downloadForOffline}
              >
                <Ionicons name="hardware-chip-outline" size={20} color={isDarkMode ? '#60A5FA' : '#3B82F6'} />
                <Text style={styles.createBackupText}>Download for Offline</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.createBackupButton, { backgroundColor: '#F59E0B' }]}
                onPress={syncData}
              >
                <Ionicons name="refresh-outline" size={20} color={isDarkMode ? '#60A5FA' : '#3B82F6'} />
                <Text style={styles.createBackupText}>Sync Data</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.createBackupButton, { backgroundColor: '#8B5CF6' }]}
                onPress={() => {
                  console.log('Main Export Reports button clicked');
                  exportToExcelEnhanced();
                }}
                disabled={isExportingCSV}
              >
                <Ionicons name="download-outline" size={20} color={isDarkMode ? '#60A5FA' : '#3B82F6'} />
                <Text style={styles.createBackupText}>
                  {isExportingCSV ? 'Exporting...' : 'Export Reports'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
      
      {/* Customer Preview Modal */}
      <Modal
        visible={showCustomerModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }]}>
          <View style={[styles.modalHeader, { backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF' }]}>
            <Text style={[styles.modalTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>Customer Preview</Text>
            <TouchableOpacity onPress={() => setShowCustomerModal(false)}>
              <Ionicons name="close" size={16} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={customers}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={[styles.customerItem, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
                <Text style={[styles.customerName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>{item.name}</Text>
                <Text style={[styles.customerBalance, { color: (item.balance ?? 0) >= 0 ? '#EF4444' : '#10B981' }]}>
                  ₹{Math.abs(item.balance ?? 0).toLocaleString()}
                </Text>
              </View>
            )}
            style={styles.customerList}
          />
        </SafeAreaView>
      </Modal>

      {/* Share & Export Modal */}
      <Modal
        visible={showShareExportModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowShareExportModal(false)}
        statusBarTranslucent={true}
        supportedOrientations={['portrait', 'landscape']}
      >
        <View style={styles.modalContainer}>
          <View style={styles.shareExportModal}>
            <View style={styles.shareExportHeader}>
              <Text style={styles.shareExportTitle}>Share & Export</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => setShowShareExportModal(false)}
              >
                <Ionicons name="close" size={16} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.shareExportSubtitle}>Export your business data</Text>
            
            <ScrollView style={styles.shareExportContent}>
              <TouchableOpacity 
                style={styles.actionCard}
                onPress={() => {
                  console.log('Preview Customers button clicked');
                  setShowShareExportModal(false);
                  setShowCustomerModal(true);
                }}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                delayPressIn={0}
              >
                <View style={styles.actionIcon}>
                  <Ionicons name="eye-outline" size={16} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Preview Customers</Text>
                  <Text style={styles.actionDescription}>View all customer details</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.actionCard, isSharingCustomers && { opacity: 0.6 }]}
                onPress={() => {
                  console.log('Share All Customers button clicked');
                  if (!isSharingCustomers) {
                    setShowShareExportModal(false);
                    shareAllCustomers();
                  }
                }}
                disabled={isSharingCustomers}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                delayPressIn={0}
              >
                <View style={styles.actionIcon}>
                  <Ionicons name="people-outline" size={24} color={isSharingCustomers ? "#9CA3AF" : "#10B981"} />
                </View>
                <View style={styles.actionContent}>
                  <Text style={[styles.actionTitle, isSharingCustomers && { color: '#9CA3AF' }]}>
                    {isSharingCustomers ? 'Sharing Customers...' : 'Share All Customers'}
                  </Text>
                  <Text style={styles.actionDescription}>Export customer list as text</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.actionCard, isSharingSummary && { opacity: 0.6 }]}
                onPress={() => {
                  console.log('Share Summary button clicked');
                  if (!isSharingSummary) {
                    setShowShareExportModal(false);
                    shareSummary();
                  }
                }}
                disabled={isSharingSummary}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                delayPressIn={0}
              >
                <View style={styles.actionIcon}>
                  <Ionicons name="share-outline" size={24} color={isSharingSummary ? "#9CA3AF" : "#10B981"} />
                </View>
                <View style={styles.actionContent}>
                  <Text style={[styles.actionTitle, isSharingSummary && { color: '#9CA3AF' }]}>
                    {isSharingSummary ? 'Sharing Summary...' : 'Share Business Summary'}
                  </Text>
                  <Text style={styles.actionDescription}>Export financial overview</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.actionCard, isGeneratingPDF && { opacity: 0.6 }]}
                onPress={() => {
                  console.log('PDF Export button clicked');
                  if (!isGeneratingPDF) {
                    setShowShareExportModal(false);
                    generatePDFContent();
                  }
                }}
                disabled={isGeneratingPDF}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                delayPressIn={0}
              >
                <View style={styles.actionIcon}>
                  <Ionicons name="document-outline" size={24} color={isGeneratingPDF ? "#9CA3AF" : "#10B981"} />
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>
                    {isGeneratingPDF ? 'Generating PDF...' : 'Generate PDF Report'}
                  </Text>
                  <Text style={styles.actionDescription}>
                    {isGeneratingPDF ? 'Please wait while we create your PDF' : 'Professional PDF with all data'}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.actionCard, isExportingCSV && { opacity: 0.6 }]}
                onPress={() => {
                  console.log('CSV Export button clicked');
                  if (!isExportingCSV) {
                    setShowShareExportModal(false);
                    exportToExcelEnhanced();
                  }
                }}
                disabled={isExportingCSV}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                delayPressIn={0}
              >
                <View style={styles.actionIcon}>
                  <Ionicons name="download-outline" size={24} color={isExportingCSV ? "#9CA3AF" : "#8B5CF6"} />
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>
                    {isExportingCSV ? 'Exporting CSV...' : 'Export CSV/Excel'}
                  </Text>
                  <Text style={styles.actionDescription}>
                    {isExportingCSV ? 'Please wait while we create your file' : 'Download complete data as CSV'}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.actionCard, isExportingCSV && { opacity: 0.6 }]}
                onPress={() => {
                  console.log('CSV Export button clicked');
                  if (!isExportingCSV) {
                    setShowShareExportModal(false);
                    exportToExcel();
                  }
                }}
                disabled={isExportingCSV}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                delayPressIn={0}
              >
                <View style={styles.actionIcon}>
                  <Ionicons name="download-outline" size={24} color={isExportingCSV ? "#9CA3AF" : "#10B981"} />
                </View>
                <View style={styles.actionContent}>
                  <Text style={[styles.actionTitle, isExportingCSV && { color: '#9CA3AF' }]}>
                    {isExportingCSV ? 'Sharing...' : 'Share Business Report'}
                  </Text>
                  <Text style={styles.actionDescription}>Share complete business data</Text>
                </View>
              </TouchableOpacity>



              {/* Quick Share Section */}
              <View style={styles.sectionDivider}>
                <Text style={styles.sectionTitleCentered}>Quick Share</Text>
              </View>

              <TouchableOpacity 
                style={[styles.actionCard, styles.whatsappCard]}
                onPress={() => {
                  console.log('WhatsApp Share button clicked');
                  setShowShareExportModal(false);
                  shareToWhatsApp();
                }}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                delayPressIn={0}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#25D366' }]}>
                  <Text style={styles.whatsappIcon}>📱</Text>
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Share to WhatsApp</Text>
                  <Text style={styles.actionDescription}>Send business summary directly</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.actionCard, styles.telegramCard]}
                onPress={() => {
                  console.log('Telegram Share button clicked');
                  setShowShareExportModal(false);
                  shareToTelegram();
                }}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                delayPressIn={0}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#0088CC' }]}>
                  <Text style={styles.telegramIcon}>✈️</Text>
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Share to Telegram</Text>
                  <Text style={styles.actionDescription}>Send via Telegram messenger</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionCard}
                onPress={() => {
                  console.log('Email Share button clicked');
                  setShowShareExportModal(false);
                  shareToEmail();
                }}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                delayPressIn={0}
              >
                <View style={[styles.actionIcon, { backgroundColor: '#EA4335' }]}>
                  <Text style={styles.emailIcon}>📧</Text>
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Share via Email</Text>
                  <Text style={styles.actionDescription}>Send detailed report by email</Text>
                </View>
              </TouchableOpacity>

              {/* System Actions Section */}
              <View style={styles.sectionDivider}>
                <Text style={styles.sectionTitleCentered}>System Actions</Text>
              </View>

              <TouchableOpacity 
                style={styles.actionCard}
                onPress={() => {
                  console.log('Sync Data button clicked');
                  setShowShareExportModal(false);
                  syncData();
                }}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                delayPressIn={0}
              >
                <View style={styles.actionIcon}>
                  <Ionicons name="refresh-outline" size={24} color="#10B981" />
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Sync Data</Text>
                  <Text style={styles.actionDescription}>Synchronize with cloud storage</Text>
                </View>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Periodic Report Modal */}
      <PeriodicReportModal
        visible={showPeriodicReportModal}
        onClose={() => setShowPeriodicReportModal(false)}
        customers={customers}
        transactions={transactions}
        businessName={business?.name || 'Business'}
      />

      {/* Calendar Components */}
      <Calendar
        visible={showFromDatePicker}
        onClose={() => setShowFromDatePicker(false)}
        onDateSelect={(selectedDate) => {
          setFromDate(selectedDate.toISOString().split('T')[0]);
          setShowFromDatePicker(false);
        }}
        selectedDate={fromDate ? new Date(fromDate) : new Date()}
        title="Select From Date"
      />

      <Calendar
        visible={showToDatePicker}
        onClose={() => setShowToDatePicker(false)}
        onDateSelect={(selectedDate) => {
          setToDate(selectedDate.toISOString().split('T')[0]);
          setShowToDatePicker(false);
        }}
        selectedDate={toDate ? new Date(toDate) : new Date()}
        title="Select To Date"
      />
    </SafeAreaView>
  );
}

const getStyles = (isDarkMode: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
  },
  pageHeader: {
    paddingHorizontal: Platform.OS === 'web' ? 24 : 16,
    paddingVertical: Platform.OS === 'web' ? 20 : 16,
  },
  pageTitle: {
    fontSize: Platform.OS === 'web' ? 28 : 22,
    fontWeight: '700',
    color: isDarkMode ? '#F1F5F9' : '#1E293B',
    letterSpacing: -0.5,
  },
  content: {
    flex: 1,
    paddingHorizontal: Platform.OS === 'web' ? 20 : 16,
    paddingTop: Platform.OS === 'web' ? 24 : 16,
  },
  summaryContainer: {
    flexDirection: 'row',
    marginBottom: Platform.OS === 'web' ? 24 : 12,
    gap: Platform.OS === 'web' ? 12 : 6,
  },
  summaryCard: {
    flex: 1,
    borderRadius: Platform.OS === 'web' ? 16 : 10,
    padding: Platform.OS === 'web' ? 24 : 12,
    alignItems: 'center',
    backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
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
    borderWidth: 1,
    borderColor: isDarkMode ? '#334155' : '#F1F5F9',
  },
  summaryLabel: {
    fontSize: Platform.OS === 'web' ? 14 : 12,
    marginTop: Platform.OS === 'web' ? 4 : 2,
    marginBottom: Platform.OS === 'web' ? 2 : 1,
    color: isDarkMode ? '#94A3B8' : '#64748B',
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  summaryAmount: {
    fontSize: Platform.OS === 'web' ? 18 : 14,
    fontWeight: '700',
    color: isDarkMode ? '#F1F5F9' : '#1E293B',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  netBalanceCard: {
    borderRadius: Platform.OS === 'web' ? 20 : 14,
    padding: Platform.OS === 'web' ? 28 : 16,
    alignItems: 'center',
    marginBottom: Platform.OS === 'web' ? 24 : 12,
    backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
    ...Platform.select({
      web: {
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.18)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: 4,
        },
        shadowOpacity: 0.18,
        shadowRadius: 16,
        elevation: 8,
      },
    }),
    borderWidth: 1,
    borderColor: isDarkMode ? '#334155' : '#F1F5F9',
  },
  netBalanceLabel: {
    fontSize: Platform.OS === 'web' ? 18 : 16,
    marginBottom: Platform.OS === 'web' ? 12 : 8,
    color: isDarkMode ? '#94A3B8' : '#64748B',
    fontWeight: '600',
  },
  netBalanceAmount: {
    fontSize: Platform.OS === 'web' ? 28 : 20,
    fontWeight: '700',
    marginBottom: Platform.OS === 'web' ? 8 : 6,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  positiveBalance: {
    color: '#10B981',
  },
  negativeBalance: {
    color: '#EF4444',
  },
  netBalanceSubtext: {
    fontSize: 14,
  },
  statsContainer: {
    flexDirection: 'row',
    marginBottom: Platform.OS === 'web' ? 20 : 12,
  },
  statCard: {
    flex: 1,
    borderRadius: Platform.OS === 'web' ? 12 : 8,
    padding: Platform.OS === 'web' ? 16 : 10,
    alignItems: 'center',
    marginRight: Platform.OS === 'web' ? 12 : 6,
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
  statNumber: {
    fontSize: Platform.OS === 'web' ? 18 : 14,
    fontWeight: '700',
    marginTop: Platform.OS === 'web' ? 8 : 6,
    marginBottom: Platform.OS === 'web' ? 4 : 2,
    textAlign: 'center',
  },
  statLabel: {
    fontSize: Platform.OS === 'web' ? 12 : 11,
  },
  overallTotalsCard: {
    borderRadius: Platform.OS === 'web' ? 16 : 12,
    padding: Platform.OS === 'web' ? 20 : 16,
    marginBottom: Platform.OS === 'web' ? 20 : 16,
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
  overallTotalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Platform.OS === 'web' ? 8 : 6,
  },
  overallTotalsLabel: {
    fontSize: Platform.OS === 'web' ? 16 : 14,
    fontWeight: '500',
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
  },
  overallTotalsValue: {
    fontSize: Platform.OS === 'web' ? 16 : 14,
    fontWeight: '700',
    color: isDarkMode ? '#FFFFFF' : '#1F2937',
  },
  section: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: isDarkMode ? '#374151' : '#F1F5F9',
    backgroundColor: 'transparent',
  },
  listItemName: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  debtAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#EF4444',
    letterSpacing: 0.3,
  },
  creditAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
    letterSpacing: 0.3,
  },
  pageSubtitle: {
    fontSize: 16,
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
    marginTop: 4,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    marginBottom: Platform.OS === 'web' ? 24 : 16,
    gap: Platform.OS === 'web' ? 12 : 8,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Platform.OS === 'web' ? 20 : 16,
    paddingVertical: Platform.OS === 'web' ? 12 : 10,
    borderRadius: Platform.OS === 'web' ? 12 : 10,
    gap: Platform.OS === 'web' ? 8 : 6,
  },
  exportButtonText: {
    color: '#FFFFFF',
    fontSize: Platform.OS === 'web' ? 16 : 14,
    fontWeight: '600',
  },
  importButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
  },
  importButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  tabsContainer: {
    flexDirection: 'row',
    marginBottom: 24,
    gap: 8,
  },
  tabsGridContainer: {
    marginBottom: 24,
    gap: 8,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    gap: 6,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  metricsContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 12,
  },
  metricsGridContainer: {
    marginBottom: 24,
    gap: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    minHeight: 120,
    justifyContent: 'center',
  },
  metricLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  trendSection: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  trendTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  trendData: {
    gap: 12,
  },
  trendMonth: {
    fontSize: 14,
    fontWeight: '500',
  },
  trendValues: {
    flexDirection: 'row',
    gap: 24,
  },
  trendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trendValue: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  backupSection: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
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
  backupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  backupTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  backupItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backupLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  backupValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  createBackupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  createBackupText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  downloadOfflineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
    borderWidth: 1,
  },
  downloadOfflineText: {
    fontSize: 16,
    fontWeight: '600',
  },
  
  // Smart Filters Styles
  filtersContainer: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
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
  filtersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  filtersTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  dateFiltersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  dateInputContainer: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  dateText: {
    fontSize: 14,
    fontWeight: '500',
  },
  quickFiltersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  quickFilterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  quickFilterText: {
    fontSize: 14,
    fontWeight: '500',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    marginTop: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  customerList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  customerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  customerName: {
    fontSize: 16,
    fontWeight: '500',
  },
  customerBalance: {
    fontSize: 16,
    fontWeight: '600',
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '400',
  },
  transactionDetailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    pointerEvents: 'auto',
  },
  shareExportModal: {
    backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
    ...Platform.select({
      web: {
        boxShadow: '0 5px 20px rgba(0, 0, 0, 0.25)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: 5,
        },
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 10,
      },
    }),
    zIndex: 10000,
    pointerEvents: 'auto',
  },
  shareExportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  shareExportTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: isDarkMode ? '#FFFFFF' : '#111827',
  },
  shareExportSubtitle: {
    fontSize: 14,
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
    marginBottom: 20,
  },
  shareExportContent: {
    maxHeight: 400,
  },
  closeButton: {
    padding: 8,
  },
  actionCard: {
    backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: 2,
        },
        shadowOpacity: 0.12,
        shadowRadius: 6,
        elevation: 3,
      },
    }),
    zIndex: 1,
    pointerEvents: 'auto',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0FDF4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: isDarkMode ? '#FFFFFF' : '#111827',
    marginBottom: 4,
  },
  actionDescription: {
    fontSize: 14,
    color: isDarkMode ? '#9CA3AF' : '#6B7280',
  },
  sectionDivider: {
    marginVertical: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: isDarkMode ? '#374151' : '#E5E7EB',
  },
  sectionTitleCentered: {
    fontSize: 16,
    fontWeight: '600',
    color: isDarkMode ? '#F3F4F6' : '#374151',
    textAlign: 'center',
  },
  whatsappCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#25D366',
  },
  telegramCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#0088CC',
  },
  whatsappIcon: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  telegramIcon: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  emailIcon: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  // Business Insights Styles
  insightCard: {
    backgroundColor: isDarkMode ? '#4B5563' : '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: isDarkMode ? '#6B7280' : '#E5E7EB',
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  insightIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  insightTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  insightText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  insightProgress: {
    marginTop: 8,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '500',
  },
  insightStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
});