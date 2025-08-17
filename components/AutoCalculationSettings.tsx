import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
  ScrollView,
  Alert,
  Animated,
  Easing,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { CalculationService, AutoCalculationSettings } from '@/utils/calculationService';


interface AutoCalculationSettingsProps {
  visible: boolean;
  onClose: () => void;
  businessName: string;
  businessPhone: string;
}

export default function AutoCalculationSettingsModal({
  visible,
  onClose,
  businessName,
  businessPhone,
}: AutoCalculationSettingsProps) {
  const { isDarkMode } = useTheme();
  
  // Calculation Settings
  const [calcSettings, setCalcSettings] = useState<AutoCalculationSettings>(
    CalculationService.getSettings()
  );
  
  const [activeTab, setActiveTab] = useState<'calculation'>('calculation');
  const [saving, setSaving] = useState(false);
  
  // Animation values
  const slideAnimation = useState(new Animated.Value(0))[0];
  const fadeAnimation = useState(new Animated.Value(1))[0];
  const scaleAnimation = useState(new Animated.Value(1))[0];

  useEffect(() => {
    if (visible) {
      setCalcSettings(CalculationService.getSettings());
      // SMS settings removed
    }
  }, [visible, businessName, businessPhone]);

  const handleSaveSettings = async () => {
    if (saving) return;
    
    setSaving(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500)); // Small delay for better UX
      CalculationService.updateSettings(calcSettings);
      // SMS service removed
      
      Alert.alert('Success', 'Settings saved successfully!');
      onClose();
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const updateCalcSetting = (key: keyof AutoCalculationSettings, value: any) => {
    setCalcSettings(prev => ({ ...prev, [key]: value }));
  };



  const handleTabSwitch = (tab: 'calculation') => {
    if (tab === activeTab) return;
    
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnimation, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnimation, {
          toValue: 0.95,
          duration: 150,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(slideAnimation, {
        toValue: tab === 'calculation' ? 0 : 1,
        duration: 200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setActiveTab(tab);
      Animated.parallel([
        Animated.timing(fadeAnimation, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnimation, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const renderCalculationSettings = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Auto Tax Settings */}
      <View style={styles.settingGroup}>
        <View style={styles.settingHeader}>
          <Ionicons name="calculator" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
          <Text style={[styles.settingTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            Automatic Tax Calculation
          </Text>
        </View>
        
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            Enable Auto Tax
          </Text>
          <Switch
            value={calcSettings.enableAutoTax}
            onValueChange={(value) => updateCalcSetting('enableAutoTax', value)}
            trackColor={{ false: '#767577', true: '#10B981' }}
            thumbColor={calcSettings.enableAutoTax ? '#FFFFFF' : '#f4f3f4'}
          />
        </View>
        
        {calcSettings.enableAutoTax && (
          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
              Tax Percentage (%)
            </Text>
            <TextInput
              style={[styles.numberInput, {
                backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
                color: isDarkMode ? '#FFFFFF' : '#1F2937',
                borderColor: isDarkMode ? '#4B5563' : '#E5E7EB'
              }]}
              value={calcSettings.taxPercentage.toString()}
              onChangeText={(text) => updateCalcSetting('taxPercentage', Number(text) || 0)}
              keyboardType="numeric"
              placeholder="18"
            />
          </View>
        )}
      </View>

      {/* Auto Discount Settings */}
      <View style={styles.settingGroup}>
        <View style={styles.settingHeader}>
          <Ionicons name="calculator" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
          <Text style={[styles.settingTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            Automatic Discount
          </Text>
        </View>
        
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            Enable Auto Discount
          </Text>
          <Switch
            value={calcSettings.enableAutoDiscount}
            onValueChange={(value) => updateCalcSetting('enableAutoDiscount', value)}
            trackColor={{ false: '#767577', true: '#3B82F6' }}
            thumbColor={calcSettings.enableAutoDiscount ? '#FFFFFF' : '#f4f3f4'}
          />
        </View>
        
        {calcSettings.enableAutoDiscount && (
          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
              Discount Percentage (%)
            </Text>
            <TextInput
              style={[styles.numberInput, {
                backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
                color: isDarkMode ? '#FFFFFF' : '#1F2937',
                borderColor: isDarkMode ? '#4B5563' : '#E5E7EB'
              }]}
              value={calcSettings.discountPercentage.toString()}
              onChangeText={(text) => updateCalcSetting('discountPercentage', Number(text) || 0)}
              keyboardType="numeric"
              placeholder="5"
            />
          </View>
        )}
      </View>

      {/* Rounding Settings */}
      <View style={styles.settingGroup}>
        <View style={styles.settingHeader}>
          <Ionicons name="calculator" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
          <Text style={[styles.settingTitle, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            Amount Rounding
          </Text>
        </View>
        
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, { color: isDarkMode ? '#FFFFFF' : '#1F2937' }]}>
            Round to Nearest
          </Text>
          <View style={styles.roundingOptions}>
            {[0.01, 0.1, 1, 5, 10].map((value) => (
              <TouchableOpacity
                key={value}
                style={[
                  styles.roundingOption,
                  {
                    backgroundColor: calcSettings.roundToNearest === value 
                      ? '#10B981' 
                      : (isDarkMode ? '#374151' : '#F3F4F6'),
                    borderColor: isDarkMode ? '#4B5563' : '#E5E7EB'
                  }
                ]}
                onPress={() => updateCalcSetting('roundToNearest', value)}
              >
                <Text style={[
                  styles.roundingOptionText,
                  {
                    color: calcSettings.roundToNearest === value 
                      ? '#FFFFFF' 
                      : (isDarkMode ? '#FFFFFF' : '#1F2937')
                  }
                ]}>
                  ₹{value}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </ScrollView>
  );



  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
      borderRadius: 12,
      width: '95%',
      maxWidth: 500,
      maxHeight: '85%',
      minHeight: 400,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#374151' : '#E5E7EB',
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    tabContainer: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#374151' : '#E5E7EB',
    },
    tab: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 14,
      paddingHorizontal: 8,
      gap: 6,
      backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
      minHeight: 50,
    },
    activeTab: {
      borderBottomWidth: 2,
      borderBottomColor: '#10B981',
    },
    tabText: {
      fontSize: 14,
      fontWeight: '500',
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
    },
    activeTabText: {
      color: '#10B981',
      fontWeight: '600',
    },
    contentContainer: {
      flex: 1,
    },
    tabContent: {
      flex: 1,
      padding: 16,
      paddingBottom: 20,
    },
    settingGroup: {
      marginBottom: 24,
    },
    settingHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
    },
    settingTitle: {
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    settingSubtitle: {
      fontSize: 14,
      fontWeight: '500',
      marginBottom: 12,
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
    },
    settingLabel: {
      fontSize: 14,
      flex: 1,
    },
    numberInput: {
      width: 80,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 6,
      borderWidth: 1,
      textAlign: 'center',
      fontSize: 14,
    },
    textInput: {
      paddingHorizontal: 12,
      paddingVertical: 12,
      borderRadius: 8,
      borderWidth: 1,
      fontSize: 14,
    },
    inputGroup: {
      marginBottom: 16,
    },
    inputLabel: {
      fontSize: 14,
      fontWeight: '500',
      marginBottom: 8,
    },
    roundingOptions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    roundingOption: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 6,
      borderWidth: 1,
    },
    roundingOptionText: {
      fontSize: 12,
      fontWeight: '500',
    },
    footer: {
      flexDirection: 'row',
      padding: 20,
      borderTopWidth: 1,
      borderTopColor: isDarkMode ? '#374151' : '#E5E7EB',
      gap: 12,
    },
    footerButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
    },
    cancelButton: {
      backgroundColor: isDarkMode ? '#374151' : '#F3F4F6',
      borderWidth: 1,
      borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
    },
    saveButton: {
      backgroundColor: '#10B981',
    },
    footerButtonText: {
      fontSize: 14,
      fontWeight: '600',
      marginLeft: 8,
    },
    cancelButtonText: {
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    saveButtonText: {
      color: '#FFFFFF',
    },
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Auto Calculation Settings</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
            </TouchableOpacity>
          </View>



          <Animated.View 
            style={[
              styles.contentContainer,
              {
                opacity: fadeAnimation,
                transform: [{ scale: scaleAnimation }],
              }
            ]}
          >
            {renderCalculationSettings()}
          </Animated.View>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.footerButton, styles.cancelButton]}
              onPress={onClose}
            >
              <Ionicons name="close" size={16} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              <Text style={[styles.footerButtonText, styles.cancelButtonText]}>
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.footerButton, 
                styles.saveButton,
                { opacity: saving ? 0.7 : 1 }
              ]}
              onPress={handleSaveSettings}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="save" size={16} color="#FFFFFF" />
              )}
              <Text style={[styles.footerButtonText, styles.saveButtonText]}>
                {saving ? 'Saving...' : 'Save Settings'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}