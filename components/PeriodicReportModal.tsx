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
  FlatList,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Customer, Transaction } from '@/types/khatabook';
import { useTheme } from '@/hooks/useTheme';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';

interface PeriodicReportModalProps {
  visible: boolean;
  onClose: () => void;
  customers: Customer[];
  transactions: Transaction[];
  businessName?: string;
}

type ReportPeriod = 'daily' | 'weekly' | 'monthly';

export default function PeriodicReportModal({
  visible,
  onClose,
  customers,
  transactions,
  businessName = 'Business',
}: PeriodicReportModalProps) {
  const { isDarkMode } = useTheme();
  const [selectedPeriod, setSelectedPeriod] = useState<ReportPeriod>('daily');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isExportingCSV, setIsExportingCSV] = useState(false);
  const [visibleTransactionsCount, setVisibleTransactionsCount] = useState(10);

  const styles = getStyles(isDarkMode);

  // Reset visible transactions count when filter changes
  useEffect(() => {
    setVisibleTransactionsCount(10);
  }, [selectedPeriod, selectedDate]);

  // Reset date to current date when modal opens
  useEffect(() => {
    if (visible) {
      setSelectedDate(new Date());
    }
  }, [visible]);

  // Function to load more transactions
  const loadMoreTransactions = () => {
    setVisibleTransactionsCount(prev => Math.min(prev + 10, filteredTransactions.length));
  };

  // Get filtered transactions based on selected period and date
  const getFilteredTransactions = () => {
    const startDate = new Date(selectedDate);
    const endDate = new Date(selectedDate);
    
    switch (selectedPeriod) {
      case 'daily':
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
        break;
      case 'weekly':
        const dayOfWeek = startDate.getDay();
        const diff = startDate.getDate() - dayOfWeek;
        startDate.setDate(diff);
        startDate.setHours(0, 0, 0, 0);
        endDate.setDate(startDate.getDate() + 6);
        endDate.setHours(23, 59, 59, 999);
        break;
      case 'monthly':
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        endDate.setMonth(endDate.getMonth() + 1);
        endDate.setDate(0);
        endDate.setHours(23, 59, 59, 999);
        break;
    }
    
    const filteredTransactions = transactions.filter(t => {
      const transactionDate = new Date(t.date || t.createdAt);
      return transactionDate >= startDate && transactionDate <= endDate;
    });
    
    // Sort by date, latest first
    return filteredTransactions.sort((a, b) => {
      const dateA = new Date(a.date || a.createdAt).getTime();
      const dateB = new Date(b.date || b.createdAt).getTime();
      return dateB - dateA; // Latest first
    });
  };

  const filteredTransactions = getFilteredTransactions();

  // Calculate summary statistics
  const calculateSummary = () => {
    const totalCredit = filteredTransactions
      .filter(t => t.type === 'credit')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalDebit = filteredTransactions
      .filter(t => t.type === 'debit')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const netBalance = totalCredit - totalDebit;
    const uniqueCustomers = new Set(filteredTransactions.map(t => t.customerId)).size;
    
    return {
      totalCredit,
      totalDebit,
      netBalance,
      uniqueCustomers,
      transactionCount: filteredTransactions.length,
    };
  };

  const summary = calculateSummary();

  // Get period display text
  const getPeriodDisplayText = () => {
    switch (selectedPeriod) {
      case 'daily':
        return selectedDate.toLocaleDateString('en-IN', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      case 'weekly':
        const startOfWeek = new Date(selectedDate);
        const dayOfWeek = startOfWeek.getDay();
        const diff = startOfWeek.getDate() - dayOfWeek;
        startOfWeek.setDate(diff);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        
        return `${startOfWeek.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} - ${endOfWeek.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}`;
      case 'monthly':
        return selectedDate.toLocaleDateString('en-IN', {
          year: 'numeric',
          month: 'long'
        });
    }
  };

  // Generate PDF for periodic report
  const generatePeriodicPDF = async () => {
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
            <h1>📊 ${businessName} - ${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Report</h1>
            <h2 style="text-align: center; color: #666; font-size: 14px; margin-top: 5px;">Period: ${getPeriodDisplayText()}</h2>
            
            <div class="summary-box">
              <h2>💰 Business Summary</h2>
              <div class="summary-item">
                <span class="summary-label">Period:</span>
                <span class="summary-value">${getPeriodDisplayText()}</span>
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
                                  <span class="summary-value ${summary.netBalance >= 0 ? 'positive' : 'negative'}">₹${Math.abs(summary.netBalance).toFixed(0)} ${summary.netBalance >= 0 ? '(Got)' : '(Give)'}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Active Customers:</span>
                <span class="summary-value">${summary.uniqueCustomers}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Total Transactions:</span>
                <span class="summary-value">${summary.transactionCount}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Total Quantity:</span>
                <span class="summary-value">${filteredTransactions.reduce((sum, t) => sum + (t.quantity || 1), 0)}</span>
              </div>
            </div>

            <h2>📝 Transaction Details</h2>
            <table>
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Date</th>
                  <th>Customer</th>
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
                    const customer = customers.find(c => c.id === transaction.customerId);
                    const customerName = customer ? customer.name : 'Unknown Customer';
                    const date = new Date(transaction.date || transaction.createdAt).toLocaleDateString('en-IN');
                    const type = transaction.type === 'credit' ? 'YOU GOT' : 'YOU GAVE';
                    const quantity = transaction.quantity || 1;
                    const totalAmount = transaction.amount * quantity;
                    const typeColor = transaction.type === 'credit' ? '#10B981' : '#EF4444';
                    
                    return `<tr>
                      <td>${index + 1}</td>
                      <td>${date}</td>
                      <td>${customerName}</td>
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
        link.download = `${selectedPeriod}_report_${new Date().toISOString().split('T')[0]}.html`;
        link.click();
        URL.revokeObjectURL(url);
        Alert.alert('Success', `${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} report downloaded as HTML. Open in browser and use Ctrl+P to save as PDF.`);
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
              dialogTitle: `Share ${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Report PDF`
            });
            Alert.alert('Success', `${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} report PDF shared successfully!`);
          } else {
            Alert.alert('PDF Created', `${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} report PDF saved at: ${uri}`);
          }
        } catch (error) {
          console.error('PDF generation failed:', error);
          // Fallback to text sharing
          const fallbackText = `${businessName} - ${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Report\n\n` +
            `Period: ${getPeriodDisplayText()}\n` +
            `Total Give: ₹${summary.totalDebit.toFixed(0)}\n` +
            `Total Got: ₹${summary.totalCredit.toFixed(0)}\n` +
            `Net Balance: ₹${Math.abs(summary.netBalance).toFixed(0)} ${summary.netBalance >= 0 ? '(Got)' : '(Give)'}\n` +
            `Active Customers: ${summary.uniqueCustomers}\n` +
            `Total Transactions: ${summary.transactionCount}\n\n` +
            `Generated on: ${new Date().toLocaleDateString('en-IN')}`;
          
          const result = await Share.share({
            message: fallbackText,
            title: `${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Report`
          });
          
          if (result.action === Share.sharedAction) {
            Alert.alert('Success', `${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} report shared as text!`);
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

  // Export CSV for periodic report
  const exportPeriodicCSV = async () => {
    try {
      setIsExportingCSV(true);
      
      let csvContent = `${businessName} - ${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Report\n`;
      csvContent += `Period: ${getPeriodDisplayText()}\n`;
      csvContent += `Generated on: ${new Date().toLocaleDateString('en-IN')}\n`;
      csvContent += `Powered by Digital Khatabook\n\n`;
      
      csvContent += 'BUSINESS SUMMARY\n';
      csvContent += 'Field,Value\n';
      csvContent += `Period,${getPeriodDisplayText()}\n`;
      csvContent += `Total Give,${summary.totalDebit.toFixed(0)}\n`;
      csvContent += `Total Got,${summary.totalCredit.toFixed(0)}\n`;
      csvContent += `Net Balance,${Math.abs(summary.netBalance).toFixed(0)}\n`;
      csvContent += `Balance Status,${summary.netBalance >= 0 ? 'Got' : 'Give'}\n`;
      csvContent += `Active Customers,${summary.uniqueCustomers}\n`;
      csvContent += `Total Transactions,${summary.transactionCount}\n`;
      csvContent += `Total Quantity,${filteredTransactions.reduce((sum, t) => sum + (t.quantity || 1), 0)}\n\n`;
      
      csvContent += 'TRANSACTION DETAILS\n';
      csvContent += 'S.No,Date,Customer Name,Type,Amount,Quantity,Total Amount,Description\n';
      
      filteredTransactions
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
      
      const fileName = `${selectedPeriod}_report_${new Date().toISOString().split('T')[0]}.csv`;
      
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
              dialogTitle: `Share ${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Report CSV`
            });
            Alert.alert('Success', `${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} report CSV shared successfully!`);
          } else {
            Alert.alert('CSV Created', `${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} report CSV saved at: ${fileUri}`);
          }
        } catch (error) {
          console.error('CSV sharing failed:', error);
          // Fallback to text sharing
          const fallbackText = `${businessName} - ${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Report\n\n` +
            `Period: ${getPeriodDisplayText()}\n` +
            `Total Give: ₹${summary.totalDebit.toFixed(0)}\n` +
            `Total Got: ₹${summary.totalCredit.toFixed(0)}\n` +
            `Net Balance: ₹${Math.abs(summary.netBalance).toFixed(0)} ${summary.netBalance >= 0 ? '(Got)' : '(Give)'}\n` +
            `Active Customers: ${summary.uniqueCustomers}\n` +
            `Total Transactions: ${summary.transactionCount}\n\n` +
            `Generated on: ${new Date().toLocaleDateString('en-IN')}`;
          
          const result = await Share.share({
            message: fallbackText,
            title: `${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Report`
          });
          
          if (result.action === Share.sharedAction) {
            Alert.alert('Success', `${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} report shared as text!`);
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
            Periodic Reports
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 20 : 40 }}>
          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#3B82F6' }]}
              onPress={generatePeriodicPDF}
              disabled={isGeneratingPDF}
            >
              <Ionicons name="document-outline" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>
                {isGeneratingPDF ? 'Generating...' : 'Share PDF'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#8B5CF6' }]}
              onPress={exportPeriodicCSV}
              disabled={isExportingCSV}
            >
              <Ionicons name="download-outline" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>
                {isExportingCSV ? 'Exporting...' : 'Export CSV'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Period Selection */}
          <View style={[styles.periodCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
            <Text style={[styles.periodTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
              Select Report Period
            </Text>
            
            <View style={styles.periodButtons}>
              <TouchableOpacity
                style={[
                  styles.periodButton,
                  selectedPeriod === 'daily' && { backgroundColor: '#3B82F6' }
                ]}
                onPress={() => setSelectedPeriod('daily')}
              >
                <Ionicons 
                  name="calendar-outline" 
                  size={Platform.OS === 'web' ? 20 : 16} 
                  color={selectedPeriod === 'daily' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280')} 
                />
                <Text style={[
                  styles.periodButtonText,
                  selectedPeriod === 'daily' && { color: '#FFFFFF' }
                ]}>
                  Daily
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.periodButton,
                  selectedPeriod === 'weekly' && { backgroundColor: '#3B82F6' }
                ]}
                onPress={() => setSelectedPeriod('weekly')}
              >
                <Ionicons 
                  name="calendar-outline" 
                  size={Platform.OS === 'web' ? 20 : 16} 
                  color={selectedPeriod === 'weekly' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280')} 
                />
                <Text style={[
                  styles.periodButtonText,
                  selectedPeriod === 'weekly' && { color: '#FFFFFF' }
                ]}>
                  Weekly
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.periodButton,
                  selectedPeriod === 'monthly' && { backgroundColor: '#3B82F6' }
                ]}
                onPress={() => setSelectedPeriod('monthly')}
              >
                <Ionicons 
                  name="calendar-outline" 
                  size={Platform.OS === 'web' ? 20 : 16} 
                  color={selectedPeriod === 'monthly' ? '#FFFFFF' : (isDarkMode ? '#9CA3AF' : '#6B7280')} 
                />
                <Text style={[
                  styles.periodButtonText,
                  selectedPeriod === 'monthly' && { color: '#FFFFFF' }
                ]}>
                  Monthly
                </Text>
              </TouchableOpacity>
            </View>
            
            <Text style={[styles.periodDisplay, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
              {getPeriodDisplayText()}
            </Text>
          </View>

          {/* Business Report Style Summary */}
          <View style={[styles.businessSummaryCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
            <View style={styles.businessSummaryHeader}>
              <Ionicons name="bar-chart-outline" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              <Text style={[styles.businessSummaryTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                {selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Business Report - {businessName}
              </Text>
            </View>
            
            <View style={styles.businessSummaryContent}>
              <View style={styles.businessSummaryRow}>
                <Text style={[styles.businessSummaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Period:</Text>
                <Text style={[styles.businessSummaryValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {getPeriodDisplayText()}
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
                <Text style={[styles.businessSummaryLabel, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>Active Customers:</Text>
                <Text style={[styles.businessSummaryValue, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                  {summary.uniqueCustomers}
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
                  {filteredTransactions.reduce((sum, t) => sum + (t.quantity || 1), 0)}
                </Text>
              </View>
            </View>
          </View>

          {/* Summary Cards */}
                       <View style={styles.summaryGrid}>
                         <View style={[styles.summaryCard, { backgroundColor: '#FEE2E2' }]}>
                          <Ionicons name="trending-down" size={Platform.OS === 'web' ? 24 : 20} color="#EF4444" />
                          <Text style={[styles.summaryLabel, { color: '#EF4444' }]}>Total Give</Text>
                          <Text style={[styles.summaryValue, { color: '#EF4444' }]}>₹{summary.totalDebit.toFixed(0)}</Text>
                        </View>
                        
                        <View style={[styles.summaryCard, { backgroundColor: '#D1FAE5' }]}>
                          <Ionicons name="trending-up" size={Platform.OS === 'web' ? 24 : 20} color="#10B981" />
                          <Text style={[styles.summaryLabel, { color: '#10B981' }]}>Total Got</Text>
                          <Text style={[styles.summaryValue, { color: '#10B981' }]}>₹{summary.totalCredit.toFixed(0)}</Text>
                        </View>
            
            <View style={[styles.summaryCard, { backgroundColor: summary.netBalance >= 0 ? '#D1FAE5' : '#FEE2E2' }]}>
              <Ionicons 
                name={summary.netBalance >= 0 ? 'arrow-up' : 'arrow-down'} 
                size={Platform.OS === 'web' ? 24 : 20} 
                color={summary.netBalance >= 0 ? '#10B981' : '#EF4444'} 
              />
              <Text style={[styles.summaryLabel, { color: summary.netBalance >= 0 ? '#10B981' : '#EF4444' }]}>
                Net Balance
              </Text>
              <Text style={[styles.summaryValue, { color: summary.netBalance >= 0 ? '#10B981' : '#EF4444' }]}>
                ₹{Math.abs(summary.netBalance).toFixed(0)}
              </Text>
            </View>
            
            <View style={[styles.summaryCard, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="people-outline" size={Platform.OS === 'web' ? 24 : 20} color="#8B5CF6" />
              <Text style={[styles.summaryLabel, { color: '#8B5CF6' }]}>Active Customers</Text>
              <Text style={[styles.summaryValue, { color: '#8B5CF6' }]}>{summary.uniqueCustomers}</Text>
            </View>
          </View>

          {/* Transaction List */}
          <View style={[styles.transactionsCard, { backgroundColor: isDarkMode ? '#374151' : '#FFFFFF' }]}>
            <View style={styles.transactionsHeader}>
              <Text style={[styles.transactionsTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                Transactions ({filteredTransactions.length})
              </Text>
            </View>
            
            {filteredTransactions.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-outline" size={48} color={isDarkMode ? '#6B7280' : '#9CA3AF'} />
                <Text style={[styles.emptyText, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                  No transactions found for this period
                </Text>
              </View>
            ) : (
              <FlatList
                data={filteredTransactions.slice(0, visibleTransactionsCount)} // Show only first 10
                keyExtractor={(item, index) => `${item.id}-${index}`}
                scrollEnabled={false}
                renderItem={({ item }) => {
                  const customer = customers.find(c => c.id === item.customerId);
                  const customerName = customer ? customer.name : 'Unknown Customer';
                  const date = new Date(item.date || item.createdAt).toLocaleDateString('en-IN');
                  const time = new Date(item.date || item.createdAt).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit'
                  });
                  const quantity = item.quantity || 1;
                  const totalAmount = item.amount * quantity;
                  
                  return (
                    <View style={styles.transactionItem}>
                      <View style={styles.transactionLeft}>
                                                                           <View style={[
                            styles.transactionIcon,
                            { backgroundColor: item.type === 'credit' ? '#D1FAE5' : '#FEE2E2' }
                          ]}>
                            <Ionicons 
                              name={item.type === 'credit' ? 'arrow-up' : 'arrow-down'} 
                              size={16} 
                              color={item.type === 'credit' ? '#10B981' : '#EF4444'} 
                            />
                          </View>
                        <View style={styles.transactionDetails}>
                          <Text style={[styles.transactionCustomer, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
                            {customerName}
                          </Text>
                          <Text style={[styles.transactionDate, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                            {date} at {time}
                          </Text>
                          {item.description && (
                            <Text style={[styles.transactionDescription, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                              {item.description}
                            </Text>
                          )}
                        </View>
                      </View>
                      <View style={styles.transactionRight}>
                                                                           <Text style={[
                            styles.transactionAmount,
                            { color: item.type === 'credit' ? '#10B981' : '#EF4444' }
                          ]}>
                            {item.type === 'credit' ? '+' : '-'}₹{item.amount}
                          </Text>
                        {quantity > 1 && (
                          <Text style={[styles.transactionQuantity, { color: isDarkMode ? '#9CA3AF' : '#6B7280' }]}>
                            ×{quantity} = ₹{totalAmount.toFixed(0)}
                          </Text>
                        )}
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
    paddingHorizontal: Platform.OS === 'web' ? 20 : 16,
    paddingVertical: Platform.OS === 'web' ? 16 : 12,
    borderBottomWidth: 1,
    borderBottomColor: isDarkMode ? '#374151' : '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: Platform.OS === 'web' ? 18 : 16,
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
  periodCard: {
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
  periodTitle: {
    fontSize: Platform.OS === 'web' ? 18 : 16,
    fontWeight: '700',
    marginBottom: Platform.OS === 'web' ? 16 : 12,
  },
  periodButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  periodButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Platform.OS === 'web' ? 12 : 10,
    paddingHorizontal: Platform.OS === 'web' ? 16 : 8,
    borderRadius: Platform.OS === 'web' ? 8 : 10,
    backgroundColor: isDarkMode ? '#4B5563' : '#F3F4F6',
    gap: Platform.OS === 'web' ? 8 : 4,
  },
  periodButtonText: {
    fontSize: Platform.OS === 'web' ? 14 : 12,
    fontWeight: '600',
    color: isDarkMode ? '#FFFFFF' : '#1F2937',
    textAlign: 'center',
    flexShrink: 1,
  },
  periodDisplay: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Platform.OS === 'web' ? 12 : 4,
    marginBottom: Platform.OS === 'web' ? 20 : 8,
  },
  summaryCard: {
    width: Platform.OS === 'web' ? '48%' : '48%',
    borderRadius: Platform.OS === 'web' ? 16 : 8,
    padding: Platform.OS === 'web' ? 16 : 8,
    alignItems: 'center',
    gap: Platform.OS === 'web' ? 8 : 4,
    minHeight: Platform.OS === 'web' ? 100 : 50,
    justifyContent: 'center',
    marginBottom: Platform.OS === 'web' ? 0 : 4,
  },
  summaryLabel: {
    fontSize: Platform.OS === 'web' ? 12 : 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  summaryValue: {
    fontSize: Platform.OS === 'web' ? 18 : 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  transactionsCard: {
    borderRadius: Platform.OS === 'web' ? 16 : 10,
    padding: Platform.OS === 'web' ? 20 : 12,
    marginBottom: Platform.OS === 'web' ? 20 : 8,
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
    marginBottom: Platform.OS === 'web' ? 16 : 8,
  },
  transactionsTitle: {
    fontSize: Platform.OS === 'web' ? 18 : 14,
    fontWeight: '700',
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
    alignItems: 'flex-start',
    paddingVertical: Platform.OS === 'web' ? 16 : 8,
    borderBottomWidth: 1,
    borderBottomColor: isDarkMode ? '#4B5563' : '#E5E7EB',
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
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
  transactionCustomer: {
    fontSize: Platform.OS === 'web' ? 16 : 14,
    fontWeight: '600',
    marginBottom: Platform.OS === 'web' ? 4 : 2,
  },
  transactionDate: {
    fontSize: Platform.OS === 'web' ? 14 : 12,
    fontWeight: '500',
    marginBottom: Platform.OS === 'web' ? 4 : 2,
  },
  transactionDescription: {
    fontSize: Platform.OS === 'web' ? 14 : 12,
    fontWeight: '400',
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: Platform.OS === 'web' ? 16 : 14,
    fontWeight: '700',
    marginBottom: Platform.OS === 'web' ? 2 : 1,
  },
  transactionQuantity: {
    fontSize: Platform.OS === 'web' ? 12 : 11,
    fontWeight: '500',
  },
  moreTransactions: {
    alignItems: 'center',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: isDarkMode ? '#4B5563' : '#E5E7EB',
  },
  moreText: {
    fontSize: 14,
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: Platform.OS === 'web' ? 12 : 8,
    marginBottom: Platform.OS === 'web' ? 20 : 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Platform.OS === 'web' ? 12 : 14,
    paddingHorizontal: Platform.OS === 'web' ? 16 : 12,
    borderRadius: Platform.OS === 'web' ? 12 : 10,
    gap: Platform.OS === 'web' ? 8 : 6,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: Platform.OS === 'web' ? 14 : 13,
    fontWeight: '600',
  },
  businessSummaryCard: {
    borderRadius: Platform.OS === 'web' ? 16 : 10,
    padding: Platform.OS === 'web' ? 20 : 12,
    marginBottom: Platform.OS === 'web' ? 20 : 8,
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
    marginBottom: Platform.OS === 'web' ? 16 : 8,
    gap: Platform.OS === 'web' ? 12 : 8,
  },
  businessSummaryTitle: {
    fontSize: Platform.OS === 'web' ? 18 : 14,
    fontWeight: '700',
    flex: 1,
  },
  businessSummaryContent: {
    gap: Platform.OS === 'web' ? 8 : 4,
  },
  businessSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Platform.OS === 'web' ? 4 : 2,
  },
  businessSummaryLabel: {
    fontSize: Platform.OS === 'web' ? 14 : 12,
    fontWeight: '500',
    flex: 1,
  },
  businessSummaryValue: {
    fontSize: Platform.OS === 'web' ? 14 : 12,
    fontWeight: '600',
    textAlign: 'right',
  },
});
