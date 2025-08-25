import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  Platform,
  Modal,
  TextInput,
  FlatList,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Customer, Transaction } from '@/types/khatabook';
import { useTheme } from '@/hooks/useTheme';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import * as XLSX from 'xlsx';

interface CustomerReportModalProps {
  visible: boolean;
  onClose: () => void;
  customer: Customer | null;
  transactions: Transaction[];
  onAddTransaction: (customerId: string, amount?: number, type?: 'credit' | 'debit', description?: string, date?: string, quantity?: number) => void;
  businessName?: string;
}

export default function CustomerReportModal({
  visible,
  onClose,
  customer,
  transactions,
  onAddTransaction,
  businessName = 'Business',
}: CustomerReportModalProps) {
  const { isDarkMode } = useTheme();
  const [selectedFilter, setSelectedFilter] = useState<'all' | '1month' | '1year'>('all');
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isExportingCSV, setIsExportingCSV] = useState(false);
  const [visibleTransactionsCount, setVisibleTransactionsCount] = useState(10);
  const [isLoading, setIsLoading] = useState(false);

  const styles = getStyles(isDarkMode);

  // Reset visible transactions count when filter changes
  useEffect(() => {
    setVisibleTransactionsCount(10);
  }, [selectedFilter]);

  // Debug effect to log when modal opens and force refresh
  useEffect(() => {
    if (visible && customer) {
      console.log('🔍 CustomerReportModal opened:', {
        customerId: customer.id,
        customerName: customer.name,
        transactionsCount: transactions.length,
        selectedFilter
      });
      
      // Force refresh transactions when modal opens
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
      }, 100);
    }
  }, [visible, customer, transactions.length, selectedFilter]);

  // Function to load more transactions
  const loadMoreTransactions = () => {
    setVisibleTransactionsCount(prev => Math.min(prev + 10, filteredTransactions.length));
  };

  // Filter transactions based on selected filter
  const getFilteredTransactions = () => {
    if (!customer) return [];
    
    const customerTransactions = transactions.filter(t => t.customerId === customer.id);
    
    // Debug logging
    console.log('🔍 CustomerReportModal Debug:', {
      customerId: customer.id,
      totalTransactions: transactions.length,
      customerTransactions: customerTransactions.length,
      selectedFilter,
      transactions: customerTransactions.slice(0, 3) // First 3 transactions for debugging
    });
    
    let filteredTransactions;
    if (selectedFilter === 'all') {
      filteredTransactions = customerTransactions;
    } else {
      const now = new Date();
      const filterDate = new Date();
      
      if (selectedFilter === '1month') {
        // Get transactions from last 30 days
        filterDate.setDate(now.getDate() - 30);
      } else if (selectedFilter === '1year') {
        // Get transactions from last 365 days
        filterDate.setDate(now.getDate() - 365);
      }
      
      filteredTransactions = customerTransactions.filter(t => {
        const transactionDate = new Date(t.date || t.createdAt);
        return transactionDate >= filterDate;
      });
    }
    
    // Sort by date and time, latest first
    const sortedTransactions = filteredTransactions.sort((a, b) => {
      const dateA = new Date(a.date || a.createdAt);
      const dateB = new Date(b.date || b.createdAt);
      
      // First compare by date
      const dateComparison = dateB.getTime() - dateA.getTime();
      
      // If dates are same, compare by time (createdAt for more precise ordering)
      if (dateComparison === 0) {
        const timeA = new Date(a.createdAt).getTime();
        const timeB = new Date(b.createdAt).getTime();
        return timeB - timeA; // Latest time first
      }
      
      return dateComparison; // Latest date first
    });
    
    // Debug logging for sorting
    console.log('🔍 Transaction Sorting Debug:', {
      totalTransactions: sortedTransactions.length,
      firstTransaction: sortedTransactions[0] ? {
        date: sortedTransactions[0].date || sortedTransactions[0].createdAt,
        amount: sortedTransactions[0].amount,
        type: sortedTransactions[0].type
      } : null,
      lastTransaction: sortedTransactions[sortedTransactions.length - 1] ? {
        date: sortedTransactions[sortedTransactions.length - 1].date || sortedTransactions[sortedTransactions.length - 1].createdAt,
        amount: sortedTransactions[sortedTransactions.length - 1].amount,
        type: sortedTransactions[sortedTransactions.length - 1].type
      } : null
    });
    
    return sortedTransactions;
  };

  const filteredTransactions = getFilteredTransactions();

  // Calculate customer balance
  const calculateCustomerBalance = () => {
    if (!customer) return 0;
    
    const customerTransactions = transactions.filter(t => t.customerId === customer.id);
    return customerTransactions.reduce((balance, transaction) => {
      return transaction.type === 'credit' 
        ? balance + transaction.amount 
        : balance - transaction.amount;
    }, 0);
  };

  // Calculate running balance for each transaction
  const calculateRunningBalance = () => {
    if (!customer) return [];
    
    // Keep original order (already sorted latest first in getFilteredTransactions)
    // But we need to calculate balance from oldest to newest
    const transactionsForBalance = [...filteredTransactions].sort((a, b) => {
      const dateA = new Date(a.date || a.createdAt);
      const dateB = new Date(b.date || b.createdAt);
      
      // First compare by date
      const dateComparison = dateA.getTime() - dateB.getTime();
      
      // If dates are same, compare by time (createdAt for more precise ordering)
      if (dateComparison === 0) {
        const timeA = new Date(a.createdAt).getTime();
        const timeB = new Date(b.createdAt).getTime();
        return timeA - timeB; // Oldest time first for balance calculation
      }
      
      return dateComparison; // Oldest date first for balance calculation
    });
    
    // Calculate running balance for each transaction
    let runningBalance = 0;
    const balanceMap = new Map();
    
    transactionsForBalance.forEach(transaction => {
      if (transaction.type === 'credit') {
        runningBalance += transaction.amount;
      } else {
        runningBalance -= transaction.amount;
      }
      balanceMap.set(transaction.id, runningBalance);
    });
    
    // Apply balance to original order (latest first)
    return filteredTransactions.map(transaction => ({
      ...transaction,
      runningBalance: balanceMap.get(transaction.id) || 0
    }));
  };

  const transactionsWithBalance = calculateRunningBalance();

  const customerBalance = calculateCustomerBalance();

  // Format date for display
  const formatDateForDisplay = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  // Calculate summary statistics for filtered transactions
  const calculateSummary = () => {
    const totalCredit = filteredTransactions
      .filter(t => t.type === 'credit')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalDebit = filteredTransactions
      .filter(t => t.type === 'debit')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const netBalance = totalCredit - totalDebit;
    const totalQuantity = filteredTransactions.reduce((sum, t) => sum + (t.quantity || 1), 0);
    
    return {
      totalCredit,
      totalDebit,
      netBalance,
      totalQuantity,
      transactionCount: filteredTransactions.length,
    };
  };

  const summary = calculateSummary();

  // Generate PDF for individual customer
  const generateCustomerPDF = async () => {
    if (!customer) return;

    try {
      setIsGeneratingPDF(true);
      
      const htmlContent = `
        <html>
          <head>
            <style>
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
            <h1>📊 ${businessName} - Customer Report</h1>
            <h2 style="text-align: center; color: #666; font-size: 14px; margin-top: 5px;">Customer: ${customer.name}</h2>
            
            <div class="summary-box">
              <h2>💰 Business Summary</h2>
              <div class="summary-item">
                <span class="summary-label">Customer Name:</span>
                <span class="summary-value">${customer.name}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Phone:</span>
                <span class="summary-value">${customer.phone || 'N/A'}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Current Balance:</span>
                                  <span class="summary-value ${customerBalance >= 0 ? 'positive' : 'negative'}">₹${Math.abs(customerBalance).toFixed(0)} ${customerBalance >= 0 ? '(Got)' : '(Give)'}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Total Transactions:</span>
                <span class="summary-value">${filteredTransactions.length}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Filter Period:</span>
                <span class="summary-value">${selectedFilter === 'all' ? 'All Time' : selectedFilter === '1month' ? 'Last 1 Month' : 'Last 1 Year'}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Total Give:</span>
                <span class="summary-value negative">₹${summary.totalDebit.toFixed(0)}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Total Got:</span>
                <span class="summary-value positive">₹${summary.totalCredit.toFixed(0)}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Net Balance:</span>
                <span class="summary-value ${summary.netBalance >= 0 ? 'positive' : 'negative'}">₹${Math.abs(summary.netBalance).toFixed(0)}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Total Quantity:</span>
                <span class="summary-value">${summary.totalQuantity}</span>
              </div>
            </div>

            <h2>📝 Transaction History</h2>
            <table>
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Quantity</th>
                  <th>Total</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                ${filteredTransactions
                  .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
                  .map((transaction, index) => {
                    const date = new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN');
                    const type = transaction.type === 'credit' ? 'YOU GOT' : 'YOU GAVE';
                    const quantity = transaction.quantity || 1;
                    const totalAmount = transaction.amount * quantity;
                    
                    const typeColor = transaction.type === 'credit' ? '#10B981' : '#EF4444';
                    
                    return `<tr>
                      <td>${index + 1}</td>
                      <td>${date}</td>
                      <td style="color: ${typeColor}; font-weight: bold;">${type}</td>
                      <td>₹${transaction.amount}</td>
                      <td>${quantity}</td>
                      <td style="color: ${typeColor}; font-weight: bold;">₹${totalAmount.toFixed(0)}</td>
                      <td>${transaction.description || '-'}</td>
                    </tr>`;
                  }).join('')}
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
        link.download = `customer_report_${customer.name}_${new Date().toISOString().split('T')[0]}.html`;
        link.click();
        URL.revokeObjectURL(url);
        Alert.alert('Success', 'Customer report downloaded as HTML. Open in browser and use Ctrl+P to save as PDF.');
      } else {
        // Mobile - Generate PDF
        try {
          const { uri } = await Print.printToFileAsync({ 
            html: htmlContent,
            base64: false
          });
          
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(uri, {
              mimeType: 'application/pdf',
              dialogTitle: 'Share Customer Report PDF'
            });
            Alert.alert('Success', 'Customer report PDF shared successfully!');
          } else {
            Alert.alert('PDF Created', `Customer report PDF saved at: ${uri}`);
          }
        } catch (error) {
          console.error('PDF generation failed:', error);
          // Fallback to text sharing
          const fallbackText = `${businessName} - Customer Report\n` +
            `Customer: ${customer.name}\n\n` +
            `Phone: ${customer.phone || 'N/A'}\n` +
            `Current Balance: ₹${Math.abs(customerBalance).toFixed(0)} ${customerBalance >= 0 ? '(Got)' : '(Give)'}\n` +
            `Total Transactions: ${filteredTransactions.length}\n\n` +
            `Generated on: ${new Date().toLocaleDateString('en-IN')}`;
          
          const result = await Share.share({
            message: fallbackText,
            title: 'Customer Report'
          });
          
          if (result.action === Share.sharedAction) {
            Alert.alert('Success', 'Customer report shared as text!');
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

  // Export CSV for individual customer
  const exportCustomerCSV = async () => {
    if (!customer) return;

    try {
      setIsExportingCSV(true);
      
      let csvContent = `${businessName} - Customer Report\n`;
      csvContent += `Customer: ${customer.name}\n`;
      csvContent += `Generated on: ${new Date().toLocaleDateString('en-IN')}\n`;
      csvContent += `Powered by Digital Khatabook\n\n`;
      
      csvContent += 'BUSINESS SUMMARY\n';
      csvContent += 'Field,Value\n';
      csvContent += `Name,${customer.name}\n`;
      csvContent += `Phone,${customer.phone || 'N/A'}\n`;
      csvContent += `Current Balance,${Math.abs(customerBalance).toFixed(0)}\n`;
      csvContent += `Balance Status,${customerBalance >= 0 ? 'Got' : 'Give'}\n`;
      csvContent += `Total Transactions,${filteredTransactions.length}\n`;
      csvContent += `Filter Period,${selectedFilter === 'all' ? 'All Time' : selectedFilter === '1month' ? 'Last 1 Month' : 'Last 1 Year'}\n`;
      csvContent += `Total Give,${summary.totalDebit.toFixed(0)}\n`;
      csvContent += `Total Got,${summary.totalCredit.toFixed(0)}\n`;
      csvContent += `Net Balance,${Math.abs(summary.netBalance).toFixed(0)}\n`;
      csvContent += `Total Quantity,${summary.totalQuantity}\n\n`;
      
      csvContent += 'TRANSACTION HISTORY\n';
      csvContent += 'S.No,Date,Type,Amount,Quantity,Total Amount,Description\n';
      
      filteredTransactions
        .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
        .forEach((transaction, index) => {
          const date = new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN');
                              const type = transaction.type === 'credit' ? 'YOU GOT' : 'YOU GAVE';
          const quantity = transaction.quantity || 1;
          const totalAmount = transaction.amount * quantity;
          csvContent += `${index + 1},"${date}","${type}","${transaction.amount}","${quantity}","${totalAmount.toFixed(0)}","${transaction.description || '-'}"\n`;
        });
      
      const fileName = `customer_report_${customer.name}_${new Date().toISOString().split('T')[0]}.csv`;
      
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
        // Mobile - Share CSV
        try {
          const fileUri = `${FileSystem.documentDirectory}${fileName}`;
          await FileSystem.writeAsStringAsync(fileUri, csvContent, {
            encoding: FileSystem.EncodingType.UTF8
          });
          
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(fileUri, {
              mimeType: 'text/csv',
              dialogTitle: 'Share Customer Report CSV'
            });
            Alert.alert('Success', 'Customer report CSV shared successfully!');
          } else {
            Alert.alert('CSV Created', `Customer report CSV saved at: ${fileUri}`);
          }
        } catch (error) {
          console.error('CSV sharing failed:', error);
          // Fallback to text sharing
          const fallbackText = `${businessName} - Customer Report\n` +
            `Customer: ${customer.name}\n\n` +
            `Phone: ${customer.phone || 'N/A'}\n` +
            `Current Balance: ₹${Math.abs(customerBalance).toFixed(0)} ${customerBalance >= 0 ? '(Got)' : '(Give)'}\n` +
            `Total Transactions: ${filteredTransactions.length}\n\n` +
            `Generated on: ${new Date().toLocaleDateString('en-IN')}`;
          
          const result = await Share.share({
            message: fallbackText,
            title: 'Customer Report'
          });
          
          if (result.action === Share.sharedAction) {
            Alert.alert('Success', 'Customer report shared as text!');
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

  if (!customer) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF' }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            Customer Report
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView 
          style={styles.content} 
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Customer Info Card */}
          <View style={[styles.customerCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
            <View style={styles.customerHeader}>
              <View style={[styles.avatar, { backgroundColor: '#3B82F6' }]}>
                <Text style={styles.avatarText}>
                  {customer.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.customerInfo}>
                <Text style={[styles.customerName, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {customer.name}
                </Text>
                <Text style={[styles.customerPhone, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                  {customer.phone || 'No phone number'}
                </Text>
              </View>
              <View style={styles.customerActions}>
                <TouchableOpacity style={styles.actionIcon}>
                  <Ionicons name="ellipsis-vertical" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
                </TouchableOpacity>
              </View>
            </View>
            
            {/* Current Balance */}
            <View style={[styles.balanceCard, { backgroundColor: isDarkMode ? '#4B5563' : '#F3F4F6' }]}>
              <View style={styles.balanceRow}>
                <Text style={[styles.balanceLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                  {customerBalance >= 0 ? 'You Will Get' : 'You Will Give'}
                </Text>
                <Text style={[
                  styles.balanceAmount,
                  { color: customerBalance >= 0 ? '#10B981' : '#EF4444' }
                ]}>
                  ₹{Math.abs(customerBalance).toFixed(0)}
                </Text>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#3B82F6' }]}
              onPress={generateCustomerPDF}
              disabled={isGeneratingPDF}
            >
              <Ionicons name="document-outline" size={18} color="#FFFFFF" />
              <Text style={styles.actionButtonText} numberOfLines={1} ellipsizeMode="tail">
                {isGeneratingPDF ? 'Generating...' : 'Report'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#8B5CF6' }]}
              onPress={exportCustomerCSV}
              disabled={isExportingCSV}
            >
              <Ionicons name="download-outline" size={18} color="#FFFFFF" />
              <Text style={styles.actionButtonText} numberOfLines={1} ellipsizeMode="tail">
                {isExportingCSV ? 'Exporting...' : 'Export CSV'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Filter Buttons */}
          <View style={styles.filterContainer}>
            <Text style={[styles.filterTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
              Filter Transactions
            </Text>
            <View style={styles.filterButtons}>
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  selectedFilter === 'all' && { backgroundColor: '#3B82F6' }
                ]}
                onPress={() => setSelectedFilter('all')}
              >
                <Text style={[
                  styles.filterButtonText,
                  selectedFilter === 'all' && { color: '#FFFFFF' }
                ]}>
                  All Time
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  selectedFilter === '1month' && { backgroundColor: '#3B82F6' }
                ]}
                onPress={() => setSelectedFilter('1month')}
              >
                <Text style={[
                  styles.filterButtonText,
                  selectedFilter === '1month' && { color: '#FFFFFF' }
                ]}>
                  Last 30 Days
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  selectedFilter === '1year' && { backgroundColor: '#3B82F6' }
                ]}
                onPress={() => setSelectedFilter('1year')}
              >
                <Text style={[
                  styles.filterButtonText,
                  selectedFilter === '1year' && { color: '#FFFFFF' }
                ]}>
                  Last 1 Year
                </Text>
              </TouchableOpacity>
            </View>
            
            {/* Quick Date Info */}
            <View style={styles.dateInfoContainer}>
              <Text style={[styles.dateInfoText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                Showing {filteredTransactions.length} transactions
                {selectedFilter !== 'all' && (
                  <Text> from last {selectedFilter === '1month' ? '30 days' : '365 days'}</Text>
                )}
              </Text>
            </View>
          </View>

          {/* Business Report Style Summary */}
          <View style={[styles.businessSummaryCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
            <View style={styles.businessSummaryHeader}>
              <Ionicons name="bar-chart-outline" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              <Text style={[styles.businessSummaryTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                Customer Business Report - {customer.name}
              </Text>
            </View>
            
            <View style={styles.businessSummaryContent}>
              <View style={styles.businessSummaryRow}>
                <Text style={[styles.businessSummaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Customer Name:</Text>
                <Text style={[styles.businessSummaryValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {customer.name}
                </Text>
              </View>
              
              <View style={styles.businessSummaryRow}>
                <Text style={[styles.businessSummaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Phone:</Text>
                <Text style={[styles.businessSummaryValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {customer.phone || 'N/A'}
                </Text>
              </View>
              
              <View style={styles.businessSummaryRow}>
                <Text style={[styles.businessSummaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Current Balance:</Text>
                <Text style={[
                  styles.businessSummaryValue, 
                  { color: customerBalance >= 0 ? '#10B981' : '#EF4444' }
                ]}>
                  ₹{Math.abs(customerBalance).toFixed(0)}
                </Text>
              </View>
              
              <View style={styles.businessSummaryRow}>
                <Text style={[styles.businessSummaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Filter Period:</Text>
                <Text style={[styles.businessSummaryValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {selectedFilter === 'all' ? 'All Time' : selectedFilter === '1month' ? 'Last 1 Month' : 'Last 1 Year'}
                </Text>
              </View>
              
              <View style={styles.businessSummaryRow}>
                <Text style={[styles.businessSummaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Total Give:</Text>
                <Text style={[styles.businessSummaryValue, { color: '#EF4444' }]}>
                  ₹{summary.totalDebit.toFixed(0)}
                </Text>
              </View>
              
              <View style={styles.businessSummaryRow}>
                <Text style={[styles.businessSummaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Total Got:</Text>
                <Text style={[styles.businessSummaryValue, { color: '#10B981' }]}>
                  ₹{summary.totalCredit.toFixed(0)}
                </Text>
              </View>
              
              <View style={styles.businessSummaryRow}>
                <Text style={[styles.businessSummaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Net Balance:</Text>
                <Text style={[
                  styles.businessSummaryValue, 
                  { color: summary.netBalance >= 0 ? '#10B981' : '#EF4444' }
                ]}>
                  ₹{Math.abs(summary.netBalance).toFixed(0)}
                </Text>
              </View>
              
              <View style={styles.businessSummaryRow}>
                <Text style={[styles.businessSummaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Total Transactions:</Text>
                <Text style={[styles.businessSummaryValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {summary.transactionCount}
                </Text>
              </View>
              
              <View style={styles.businessSummaryRow}>
                <Text style={[styles.businessSummaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Total Quantity:</Text>
                <Text style={[styles.businessSummaryValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {summary.totalQuantity}
                </Text>
              </View>
            </View>
          </View>

          {/* Transaction List */}
          <View style={[styles.transactionsCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
            <View style={styles.transactionsHeader}>
              <View style={styles.transactionsHeaderRow}>
                <View style={styles.headerLeft}>
                  <Text style={[styles.transactionsTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                    ENTRIES
                  </Text>
                </View>
                <View style={styles.headerCenter}>
                  <Text style={[styles.transactionsTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937', textAlign: 'center' }]}>
                    YOU GAVE
                  </Text>
                </View>
                <View style={styles.headerRight}>
                  <Text style={[styles.transactionsTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937', textAlign: 'center' }]}>
                    YOU GOT
                  </Text>
                </View>
              </View>
            </View>
            
            {isLoading ? (
              <View style={styles.emptyState}>
                <Ionicons name="refresh-outline" size={48} color={isDarkMode ? '#6B7280' : '#9CA3AF'} />
                <Text style={[styles.emptyText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                  Loading transactions...
                </Text>
              </View>
            ) : filteredTransactions.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-outline" size={48} color={isDarkMode ? '#6B7280' : '#9CA3AF'} />
                <Text style={[styles.emptyText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                  No transactions found for this period
                </Text>
              </View>
            ) : (
              <FlatList
                data={transactionsWithBalance.slice(0, visibleTransactionsCount)}
                keyExtractor={(item, index) => `${item.id}-${index}`}
                scrollEnabled={false}
                renderItem={({ item, index }) => {
                  const transactionDate = new Date(item.date || item.createdAt);
                  const date = transactionDate.toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: '2-digit'
                  });
                  const time = transactionDate.toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit'
                  });
                  const quantity = item.quantity || 1;
                  const totalAmount = item.amount * quantity;
                  
                  return (
                    <View style={styles.transactionItem}>
                      {/* ENTRIES Column - Date, Time and Balance */}
                      <View style={styles.transactionLeft}>
                        <Text style={[styles.transactionDate, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                          {date} • {time}
                        </Text>
                        <Text style={[styles.totalBalance, { 
                          color: item.runningBalance >= 0 ? '#10B981' : '#EF4444',
                          fontWeight: '600',
                          marginTop: 4
                        }]}>
                          Bal. ₹{Math.abs(item.runningBalance).toFixed(0)}
                        </Text>
                      </View>
                      
                      {/* YOU GAVE Column */}
                      <View style={styles.transactionCenter}>
                        <Text style={[
                          styles.transactionAmount,
                          { 
                            color: item.type === 'debit' ? '#EF4444' : 'transparent',
                            fontWeight: item.type === 'debit' ? '600' : 'normal',
                            textAlign: 'center'
                          }
                        ]}>
                          {item.type === 'debit' ? `₹${item.amount.toFixed(0)}` : ''}
                        </Text>
                      </View>
                      
                      {/* YOU GOT Column */}
                      <View style={styles.transactionRight}>
                        <Text style={[
                          styles.transactionAmount,
                          { 
                            color: item.type === 'credit' ? '#10B981' : 'transparent',
                            fontWeight: item.type === 'credit' ? '600' : 'normal',
                            textAlign: 'right'
                          }
                        ]}>
                          {item.type === 'credit' ? `₹${item.amount.toFixed(0)}` : ''}
                        </Text>
                      </View>
                    </View>
                  );
                }}
              />
            )}
            
            {filteredTransactions.length > visibleTransactionsCount && (
              <TouchableOpacity 
                onPress={loadMoreTransactions} 
                style={styles.moreTransactions}
                activeOpacity={0.7}
              >
                <Text style={[styles.moreText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                  +{filteredTransactions.length - visibleTransactionsCount} more transactions
                </Text>
              </TouchableOpacity>
            )}
          </View>

        </ScrollView>

        {/* Fixed Bottom Action Buttons */}
        <View style={styles.fixedBottomActionButtons}>
          <TouchableOpacity
            style={[styles.bottomActionButton, { backgroundColor: '#EF4444' }]}
            onPress={() => {
              onClose();
              // Pass customer and preset type as 'debit' (YOU GAVE)
              onAddTransaction(customer.id, undefined, 'debit');
            }}
          >
            <Text style={styles.bottomActionButtonText}>
              YOU GAVE ₹
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.bottomActionButton, { backgroundColor: '#10B981' }]}
            onPress={() => {
              onClose();
              // Pass customer and preset type as 'credit' (YOU GOT)
              onAddTransaction(customer.id, undefined, 'credit');
            }}
          >
            <Text style={styles.bottomActionButtonText}>
              YOU GOT ₹
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const getStyles = (isDarkMode: boolean) => StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: isDarkMode ? '#374151' : '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 32,
  },
  content: {
    flex: 1,
    paddingHorizontal: Platform.OS === 'web' ? 20 : 16,
    paddingTop: Platform.OS === 'web' ? 20 : 16,
  },
  contentContainer: {
    paddingBottom: 120, // Reduced padding to minimize gap between transactions and fixed buttons
  },
  customerCard: {
    borderRadius: Platform.OS === 'web' ? 16 : 12,
    padding: Platform.OS === 'web' ? 20 : 16,
    marginBottom: Platform.OS === 'web' ? 20 : 16,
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
  customerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  customerInfo: {
    flex: 1,
  },
  customerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionIcon: {
    padding: 4,
  },
  balanceCard: {
    marginTop: 16,
    padding: 16,
    borderRadius: 8,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  customerName: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  customerPhone: {
    fontSize: 16,
    fontWeight: '500',
  },
  balanceSection: {
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: isDarkMode ? '#4B5563' : '#E5E7EB',
  },
  balanceLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 4,
  },
  balanceStatus: {
    fontSize: 14,
    fontWeight: '500',
  },
  filterContainer: {
    marginBottom: 20,
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  filterButtons: {
    flexDirection: 'row',
    gap: Platform.OS === 'web' ? 8 : 6,
  },
  filterButton: {
    flex: 1,
    paddingVertical: Platform.OS === 'web' ? 10 : 8,
    paddingHorizontal: Platform.OS === 'web' ? 16 : 8,
    borderRadius: Platform.OS === 'web' ? 8 : 6,
    backgroundColor: isDarkMode ? '#4B5563' : '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonText: {
    fontSize: Platform.OS === 'web' ? 14 : 12,
    fontWeight: '500',
    color: isDarkMode ? '#FFFFFF' : '#1F2937',
    textAlign: 'center',
    flexShrink: 1,
  },
  dateInfoContainer: {
    marginTop: 12,
    alignItems: 'center',
  },
  dateInfoText: {
    fontSize: 12,
    fontWeight: '500',
  },
  transactionsCard: {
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
  transactionsHeader: {
    marginBottom: 16,
  },
  transactionsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 2.5,
    paddingRight: 12,
  },
  headerCenter: {
    flex: 1.2,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  headerRight: {
    flex: 1.2,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  transactionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 12,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: isDarkMode ? '#4B5563' : '#E5E7EB',
  },
  transactionLeft: {
    flex: 2.5,
    paddingRight: 12,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  transactionCenter: {
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  transactionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionType: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 4,
    lineHeight: 18,
  },
  transactionTime: {
    fontSize: 12,
    fontWeight: '400',
    marginBottom: 4,
  },
  totalBalance: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  transactionDescription: {
    fontSize: 14,
    fontWeight: '400',
  },
  transactionRight: {
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  transactionAmount: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 22,
  },
  transactionQuantity: {
    fontSize: 12,
    fontWeight: '500',
  },
  runningBalance: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: Platform.OS === 'web' ? 8 : 6,
    marginBottom: Platform.OS === 'web' ? 20 : 16,
    paddingHorizontal: Platform.OS === 'web' ? 4 : 2,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Platform.OS === 'web' ? 12 : 14,
    paddingHorizontal: Platform.OS === 'web' ? 8 : 6,
    borderRadius: Platform.OS === 'web' ? 12 : 10,
    gap: Platform.OS === 'web' ? 6 : 4,
    minHeight: Platform.OS === 'web' ? 48 : 44,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: Platform.OS === 'web' ? 12 : 11,
    fontWeight: '600',
    flexShrink: 1,
    minWidth: 0,
    textAlign: 'center',
  },
  moreTransactions: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: isDarkMode ? '#4B5563' : '#F3F4F6',
    borderRadius: 8,
    marginTop: 10,
  },
  moreText: {
    fontSize: 14,
    fontWeight: '500',
  },
  bottomActionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  fixedBottomActionButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: isDarkMode ? '#374151' : '#E5E7EB',
    ...Platform.select({
      web: {
        boxShadow: '0 -2px 8px rgba(0, 0, 0, 0.1)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: {
          width: 0,
          height: -2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 8,
      },
    }),
  },
  bottomActionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  bottomActionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  businessSummaryCard: {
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
  businessSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  businessSummaryTitle: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  businessSummaryContent: {
    gap: 8,
  },
  businessSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  businessSummaryLabel: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  businessSummaryValue: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
});
