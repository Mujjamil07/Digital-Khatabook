import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUserBusinesses } from '@/hooks/useUserBusinesses';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { User as UserType } from '@/types/khatabook';
import BusinessSetup from './BusinessSetup';

interface BusinessSwitcherProps {
  user: UserType;
  onBusinessSwitch?: () => void;
}

export default function BusinessSwitcher({ user, onBusinessSwitch }: BusinessSwitcherProps) {
  const [showModal, setShowModal] = useState(false);
  const [showCreateBusiness, setShowCreateBusiness] = useState(false);
  const { userBusinesses, switchToBusiness, getCurrentBusiness, getOwnedBusinesses, getPartnerBusinesses } = useUserBusinesses(user);
  const { updateUserWithBusinessId, refreshUserData } = useAuth();
  const { isDarkMode } = useTheme();

  const currentBusiness = getCurrentBusiness();
  const ownedBusinesses = getOwnedBusinesses();
  const partnerBusinesses = getPartnerBusinesses();

  const handleOpenModal = async () => {
    console.log('BusinessSwitcher: Opening modal, refreshing user data');
    setShowModal(true);
    
    // Force refresh user data when modal opens to ensure latest business list
    if (refreshUserData) {
      console.log('BusinessSwitcher: Refreshing user data on modal open');
      await refreshUserData();
      console.log('BusinessSwitcher: User data refreshed on modal open');
    }
  };

  const handleSwitchBusiness = async (businessId: string) => {
    console.log('BusinessSwitcher: Switching to business:', businessId);
    
    // Prevent multiple rapid switches
    if (businessId === user.currentBusinessId) {
      console.log('BusinessSwitcher: Already on this business, no need to switch');
      setShowModal(false);
      return;
    }
    
    // Prevent multiple rapid switches by checking if already switching
    if (showModal === false) {
      console.log('BusinessSwitcher: Modal already closed, ignoring switch request');
      return;
    }
    
    // Optimistic UI update - close modal immediately
    setShowModal(false);
    
    const result = await switchToBusiness(businessId);
    if (result.success) {
      console.log('BusinessSwitcher: Business switch successful');
      
      // Force refresh user data after business switch
      if (refreshUserData) {
        console.log('BusinessSwitcher: Refreshing user data after business switch');
        await refreshUserData();
      }
      
      // Call the callback to trigger UI updates
      console.log('BusinessSwitcher: Calling onBusinessSwitch callback');
      onBusinessSwitch?.();
    } else {
      console.error('BusinessSwitcher: Business switch failed:', result.error);
      Alert.alert('Error', result.error || 'Failed to switch business');
      // Reopen modal if switch failed
      setShowModal(true);
    }
  };

  const handleCreateNewBusiness = () => {
    console.log('Creating new business from BusinessSwitcher');
    setShowModal(false);
    setShowCreateBusiness(true);
  };

  const handleBusinessSetupComplete = async () => {
    console.log('BusinessSwitcher: Business setup completed, refreshing user data');
    setShowCreateBusiness(false);
    
    // Force refresh user data to get updated business relationships
    if (refreshUserData) {
      console.log('BusinessSwitcher: Calling refreshUserData');
      await refreshUserData();
      console.log('BusinessSwitcher: refreshUserData completed');
    } else {
      console.log('BusinessSwitcher: No refreshUserData function available');
    }
    
    // Force a small delay to ensure all state updates are processed
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Call the callback to trigger UI updates
    console.log('BusinessSwitcher: Calling onBusinessSwitch callback');
    onBusinessSwitch?.();
    console.log('BusinessSwitcher: Business setup complete flow finished');
  };

  const styles = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
      borderRadius: 12,
      padding: 20,
      marginBottom: 16,
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    },
    businessIcon: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: isDarkMode ? '#374151' : '#F3F4F6',
      alignItems: 'center',
      justifyContent: 'center',
    },
    sectionIcon: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: isDarkMode ? '#374151' : '#F3F4F6',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 8,
    },
    businessInfo: {
      flex: 1,
      marginLeft: 12,
    },
    businessName: {
      fontSize: 16,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      marginBottom: 4,
    },
    businessRole: {
      fontSize: 12,
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
    },
    switchButton: {
      padding: 8,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      maxHeight: '80%',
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
    closeButton: {
      padding: 4,
    },
    businessList: {
      padding: 20,
    },
    sectionTitle: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    sectionTitleText: {
      fontSize: 16,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    businessItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
      borderRadius: 8,
      marginBottom: 8,
    },
    businessItemActive: {
      backgroundColor: isDarkMode ? '#10B981' : '#10B981',
    },
    businessItemInfo: {
      flex: 1,
      marginLeft: 12,
    },
    businessItemName: {
      fontSize: 14,
      fontWeight: '500',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    businessItemRole: {
      fontSize: 12,
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
      marginTop: 2,
    },
    activeBadge: {
      backgroundColor: isDarkMode ? '#FFFFFF' : '#FFFFFF',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 12,
      marginLeft: 8,
    },
    activeBadgeText: {
      color: '#10B981',
      fontSize: 10,
      fontWeight: '500',
    },
    createButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: isDarkMode ? '#374151' : '#F9FAFB',
      borderRadius: 8,
      marginTop: 16,
    },
    createButtonText: {
      fontSize: 14,
      fontWeight: '500',
      color: '#10B981',
      marginLeft: 12,
    },
  });

  if (showCreateBusiness) {
    return (
      <BusinessSetup 
        user={user} 
        refreshUserData={updateUserWithBusinessId}
        onBusinessSetupComplete={handleBusinessSetupComplete}
        isAdditionalBusiness={true}
      />
    );
  }

  return (
    <>
      <TouchableOpacity style={styles.container} onPress={handleOpenModal}>
        <View style={styles.businessIcon}>
          <Ionicons name="business-outline" size={18} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
        </View>
        <View style={styles.businessInfo}>
          <Text style={styles.businessName}>
            {currentBusiness?.businessName || 'Select Business'}
          </Text>
          <Text style={styles.businessRole}>
            {currentBusiness?.role === 'owner' ? 'Owner' : 'Partner'}
          </Text>
        </View>
        <TouchableOpacity style={styles.switchButton}>
                     <Ionicons name="chevron-forward" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
        </TouchableOpacity>
      </TouchableOpacity>

      <Modal
        visible={showModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Switch Business</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => setShowModal(false)}
              >
                                 <Ionicons name="close" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.businessList}>
              {ownedBusinesses.length > 0 && (
                <View>
                  <View style={styles.sectionTitle}>
                    <View style={styles.sectionIcon}>
                      <Ionicons name="star" size={16} color="#10B981" />
                    </View>
                    <Text style={styles.sectionTitleText}>
                      Your Businesses
                    </Text>
                  </View>
                  {ownedBusinesses.map((business) => (
                    <TouchableOpacity
                      key={business.businessId}
                      style={[
                        styles.businessItem,
                        business.isActive && styles.businessItemActive
                      ]}
                      onPress={() => handleSwitchBusiness(business.businessId)}
                    >
                      <Ionicons name="business-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                      <View style={styles.businessItemInfo}>
                        <Text style={[
                          styles.businessItemName,
                          business.isActive && { color: '#FFFFFF' }
                        ]}>
                          {business.businessName}
                        </Text>
                        <Text style={[
                          styles.businessItemRole,
                          business.isActive && { color: '#E5E7EB' }
                        ]}>
                          Owner
                        </Text>
                      </View>
                      {business.isActive && (
                        <View style={styles.activeBadge}>
                          <Text style={styles.activeBadgeText}>ACTIVE</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {partnerBusinesses.length > 0 && (
                <View style={{ marginTop: 20 }}>
                  <View style={styles.sectionTitle}>
                    <View style={styles.sectionIcon}>
                      <Ionicons name="people-outline" size={16} color="#10B981" />
                    </View>
                    <Text style={styles.sectionTitleText}>
                      Partner Businesses
                    </Text>
                  </View>
                  {partnerBusinesses.map((business) => (
                    <TouchableOpacity
                      key={business.businessId}
                      style={[
                        styles.businessItem,
                        business.isActive && styles.businessItemActive
                      ]}
                      onPress={() => handleSwitchBusiness(business.businessId)}
                    >
                      <Ionicons name="business-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                      <View style={styles.businessItemInfo}>
                        <Text style={[
                          styles.businessItemName,
                          business.isActive && { color: '#FFFFFF' }
                        ]}>
                          {business.businessName}
                        </Text>
                        <Text style={[
                          styles.businessItemRole,
                          business.isActive && { color: '#E5E7EB' }
                        ]}>
                          Partner
                        </Text>
                      </View>
                      {business.isActive && (
                        <View style={styles.activeBadge}>
                          <Text style={styles.activeBadgeText}>ACTIVE</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <TouchableOpacity 
                style={styles.createButton}
                onPress={handleCreateNewBusiness}
              >
                                 <Ionicons name="add" size={20} color="#10B981" />
                <Text style={styles.createButtonText}>Create Another Business</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}
