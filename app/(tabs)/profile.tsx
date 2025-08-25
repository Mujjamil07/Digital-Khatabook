import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Switch,
  Alert,
  Modal,
  Linking,
  Share,
} from 'react-native';
// Using Expo's clipboard API instead of @react-native-clipboard/clipboard
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useBusinessOwners } from '@/hooks/useBusinessOwners';
import { useUserBusinesses } from '@/hooks/useUserBusinesses';
import { useTheme } from '@/hooks/useTheme';
import { useUpdate } from '@/hooks/useUpdate';
import BusinessSwitcher from '@/components/BusinessSwitcher';


export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { business } = useBusiness(user);
  const { owners } = useBusinessOwners(business);
  const { userBusinesses, getOwnedBusinesses, getPartnerBusinesses } = useUserBusinesses(user);
  const { isDarkMode, toggleDarkMode } = useTheme();
  const { isChecking, updateAvailable, checkForUpdates, reloadApp } = useUpdate();
  
  // Modal states
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  


  const ownedBusinesses = getOwnedBusinesses();
  const partnerBusinesses = getPartnerBusinesses();

  const handleBusinessSwitch = () => {
    // This will be called when business is switched
    // Silent refresh after business switch
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  };

  const copyInviteCode = async () => {
    if (business?.inviteCode) {
      try {
        await Clipboard.setStringAsync(business.inviteCode);
        Alert.alert('Success', `Invite code "${business.inviteCode}" copied to clipboard!`);
      } catch (error) {
        Alert.alert('Error', 'Failed to copy invite code to clipboard');
      }
    }
  };

  // Support functions
  const handleShareApp = async () => {
    try {
      await Share.share({
        message: 'Check out Digital Khatabook - A smart ledger app for managing your business transactions! 📱💰',
        url: 'https://expo.dev', // Replace with actual app store link
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to share app');
    }
  };

  const handleHelpSupport = () => {
    Alert.alert(
      'Help & Support',
      'For any queries or support, please contact us at:\n\n📧 mujjamil007.dev@gmail.com\n\nWe\'ll get back to you within 24 hours.',
      [{ text: 'OK' }]
    );
  };

  const handleAbout = () => {
    setShowAboutModal(true);
  };

  // Account functions
  const handleEditProfile = () => {
    setShowEditProfileModal(true);
  };

  const handlePrivacySecurity = () => {
    setShowPrivacyModal(true);
  };

  // Invite Owner function
  const handleInviteOwner = async () => {
    if (business?.inviteCode) {
      try {
        const inviteMessage = `Join my business on Digital Khatabook!\n\nBusiness: ${business.name}\nInvite Code: ${business.inviteCode}\n\nDownload the app and use this code to join.`;
        
        await Share.share({
          message: inviteMessage,
          url: 'https://expo.dev', // Replace with actual app store link
        });
      } catch (error) {
        Alert.alert('Error', 'Failed to share invite');
      }
    } else {
      Alert.alert('Error', 'No invite code available');
    }
  };



  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
    },
    content: {
      flex: 1,
      paddingHorizontal: 20,
      paddingTop: 24,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 28,
      paddingHorizontal: 4,
    },
    headerTitle: {
      fontSize: 28,
      fontWeight: '700',
      color: isDarkMode ? '#F1F5F9' : '#1E293B',
      letterSpacing: -0.5,
    },
    userSection: {
      backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
      borderRadius: 20,
      padding: 24,
      marginBottom: 20,
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.18)',
      borderWidth: 1,
      borderColor: isDarkMode ? '#334155' : '#F1F5F9',
    },
    userInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 20,
    },
    userAvatar: {
      width: 70,
      height: 70,
      borderRadius: 35,
      backgroundColor: '#10B981',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 20,
      boxShadow: '0 3px 12px rgba(0, 0, 0, 0.15)',
    },
    userAvatarText: {
      fontSize: 26,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    userDetails: {
      flex: 1,
    },
    userName: {
      fontSize: 20,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      marginBottom: 4,
    },
    userEmail: {
      fontSize: 14,
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
    },
    businessSection: {
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
      borderRadius: 12,
      padding: 20,
      marginBottom: 16,
      boxShadow: '0 1px 4px rgba(0, 0, 0, 0.08)',
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    businessInfo: {
      marginBottom: 16,
    },
    businessRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 8,
    },
    businessLabel: {
      fontSize: 14,
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
      flex: 1,
    },
    businessValue: {
      fontSize: 14,
      fontWeight: '500',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      flex: 2,
      textAlign: 'right',
    },
    copyButton: {
      backgroundColor: '#10B981',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 6,
      marginLeft: 8,
      flexDirection: 'row',
      alignItems: 'center',
    },
    copyButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '500',
      marginLeft: 4,
    },
    ownersList: {
      marginTop: 12,
    },
    ownerItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#4B5563' : '#F3F4F6',
    },
    ownerItemLast: {
      borderBottomWidth: 0,
    },
    ownerName: {
      fontSize: 14,
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      flex: 1,
    },
    ownerBadge: {
      backgroundColor: '#10B981',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 12,
      marginLeft: 8,
    },
    ownerBadgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '500',
    },
    settingsSection: {
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
      borderRadius: 12,
      padding: 20,
      marginTop: 16,
      marginBottom: 16,
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
      minHeight: 120,
    },
    settingItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 16,
      paddingHorizontal: 4,
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#4B5563' : '#F3F4F6',
      minHeight: 56,
    },
    settingItemLast: {
      borderBottomWidth: 0,
    },
    settingLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    settingIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: isDarkMode ? '#4B5563' : '#F3F4F6',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    settingText: {
      fontSize: 16,
      fontWeight: '500',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    signOutButton: {
      backgroundColor: '#EF4444',
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      marginTop: 24,
      marginBottom: 20,
    },
    signOutButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
    updateBadge: {
      backgroundColor: '#EF4444',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
      marginLeft: 8,
    },
    updateBadgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700',
    },
    statsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginTop: 16,
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: isDarkMode ? '#4B5563' : '#F3F4F6',
    },
    statItem: {
      alignItems: 'center',
    },
    statNumber: {
      fontSize: 24,
      fontWeight: '700',
      color: '#10B981',
    },
    statLabel: {
      fontSize: 12,
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
      marginTop: 4,
    },
    // Modal styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      width: '90%',
      maxHeight: '80%',
      borderRadius: 20,
      padding: 0,
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
      elevation: 5,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: '#E5E7EB',
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '700',
    },
    modalBody: {
      padding: 20,
    },
    aboutSection: {
      marginBottom: 24,
    },
    aboutTitle: {
      fontSize: 18,
      fontWeight: '600',
      marginBottom: 12,
    },
    aboutText: {
      fontSize: 16,
      lineHeight: 24,
      marginBottom: 8,
    },
    featureList: {
      marginTop: 8,
    },
    featureItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginBottom: 12,
    },
    featureText: {
      fontSize: 15,
      lineHeight: 22,
      marginLeft: 12,
      flex: 1,
    },
    contactButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#10B981',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 12,
      marginTop: 8,
    },
    contactButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '500',
      marginLeft: 8,
    },
    // Section header styles
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
    },
    sectionIcon: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: isDarkMode ? '#374151' : '#F3F4F6',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* User Section */}
        <View style={styles.userSection}>
          <View style={styles.userInfo}>
            <View style={styles.userAvatar}>
              <Text style={styles.userAvatarText}>
                <Text>{user?.name?.charAt(0).toUpperCase() || 'U'}</Text>
              </Text>
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.userName}>{String(user?.name || 'User')}</Text>
            <Text style={styles.userEmail}>{String(user?.email || 'user@example.com')}</Text>
            </View>
          </View>
        </View>

        {/* Business Switcher */}
        <BusinessSwitcher user={user!} onBusinessSwitch={handleBusinessSwitch} />

        {/* Current Business Info */}
        {business && (
          <View style={styles.businessSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons name="business-outline" size={18} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              </View>
              <Text style={styles.sectionTitle}>Current Business</Text>
            </View>
            
            <View style={styles.businessInfo}>
              <View style={styles.businessRow}>
                <Text style={styles.businessLabel}>Business Name:</Text>
                <Text style={styles.businessValue}>{String(business.name || 'Unknown Business')}</Text>
              </View>
              
              <View style={styles.businessRow}>
                <Text style={styles.businessLabel}>Invite Code:</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 2 }}>
                  <Text style={styles.businessValue}>{String(business.inviteCode || 'No Code')}</Text>
                  <TouchableOpacity style={styles.copyButton} onPress={copyInviteCode}>
                                         <Ionicons name="copy-outline" size={12} color="#FFFFFF" />
                    <Text style={styles.copyButtonText}>Copy</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={[styles.sectionHeader, { marginTop: 20 }]}>
              <View style={styles.sectionIcon}>
                <Ionicons name="people-outline" size={18} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              </View>
              <Text style={styles.sectionTitle}>Owners</Text>
            </View>
            
            <View style={styles.ownersList}>
              {owners.map((owner: any, index: number) => (
                <View key={owner.id} style={[
                  styles.ownerItem,
                  index === owners.length - 1 && styles.ownerItemLast
                ]}>
                  <Text style={styles.ownerName}>{String(owner.name || 'Unknown Owner')}</Text>
                  {owner.id === user?.id && (
                    <View style={styles.ownerBadge}>
                      <Text style={styles.ownerBadgeText}>OWNER</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}><Text>{ownedBusinesses.length}</Text></Text>
            <Text style={styles.statLabel}>Owned</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}><Text>{partnerBusinesses.length}</Text></Text>
            <Text style={styles.statLabel}>Partner</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}><Text>{userBusinesses.length}</Text></Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </View>

        {/* Settings Section */}
        <View style={styles.settingsSection}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons name="settings-outline" size={18} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
            </View>
            <Text style={styles.sectionTitle}>Settings</Text>
          </View>
          
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                                 {isDarkMode ? (
                   <Ionicons name="moon-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                 ) : (
                   <Ionicons name="sunny-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
                 )}
              </View>
              <Text style={styles.settingText}>Dark Mode</Text>
            </View>
            <Switch
              value={isDarkMode}
              onValueChange={toggleDarkMode}
              trackColor={{ false: '#E5E7EB', true: '#10B981' }}
              thumbColor={isDarkMode ? '#FFFFFF' : '#FFFFFF'}
            />
          </View>
          

          
          <TouchableOpacity style={[styles.settingItem, styles.settingItemLast]} onPress={handleInviteOwner}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="people-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              </View>
              <Text style={styles.settingText}>Invite Owner</Text>
            </View>
                         <Ionicons name="chevron-forward" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
          </TouchableOpacity>
        </View>

        {/* Account Section */}
        <View style={styles.settingsSection}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons name="person-outline" size={18} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
            </View>
            <Text style={styles.sectionTitle}>Account</Text>
          </View>
          
          <TouchableOpacity style={styles.settingItem} onPress={handleEditProfile}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="create-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              </View>
              <Text style={styles.settingText}>Edit Profile</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.settingItem, styles.settingItemLast]} onPress={handlePrivacySecurity}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="shield-checkmark-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              </View>
              <Text style={styles.settingText}>Privacy & Security</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
          </TouchableOpacity>
        </View>

        {/* Support Section */}
        <View style={styles.settingsSection}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons name="help-circle-outline" size={18} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
            </View>
            <Text style={styles.sectionTitle}>Support</Text>
          </View>
          
          <TouchableOpacity 
            style={styles.settingItem} 
            onPress={checkForUpdates}
            disabled={isChecking}
          >
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons 
                  name={isChecking ? "refresh" : "cloud-download-outline"} 
                  size={20} 
                  color={isDarkMode ? '#FFFFFF' : '#1F2937'} 
                />
              </View>
              <Text style={styles.settingText}>
                {isChecking ? 'Checking Updates...' : 'Check for Updates'}
              </Text>
            </View>
            {updateAvailable ? (
              <View style={styles.updateBadge}>
                <Text style={styles.updateBadgeText}>NEW</Text>
              </View>
            ) : (
              <Ionicons name="chevron-forward" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
            )}
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.settingItem} onPress={handleShareApp}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="share-social-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              </View>
              <Text style={styles.settingText}>Share App</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.settingItem} onPress={handleHelpSupport}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="help-circle-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              </View>
              <Text style={styles.settingText}>Help & Support</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.settingItem, styles.settingItemLast]} onPress={handleAbout}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="information-circle-outline" size={20} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              </View>
              <Text style={styles.settingText}>About</Text>
          </View>
            <Ionicons name="chevron-forward" size={20} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
          </TouchableOpacity>
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                         <Ionicons name="log-out-outline" size={20} color="#FFFFFF" />
            <Text style={styles.signOutButtonText}>Sign Out</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
      
      {/* About Modal */}
      <Modal
        visible={showAboutModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAboutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: isDarkMode ? '#F1F5F9' : '#1E293B' }]}>About Digital Khatabook</Text>
              <TouchableOpacity onPress={() => setShowAboutModal(false)}>
                <Ionicons name="close" size={24} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              <View style={styles.aboutSection}>
                <Text style={[styles.aboutTitle, { color: isDarkMode ? '#F1F5F9' : '#1E293B' }]}>What is Digital Khatabook?</Text>
                <Text style={[styles.aboutText, { color: isDarkMode ? '#CBD5E1' : '#4B5563' }]}>
                  Digital Khatabook is a smart and easy-to-use ledger application that helps manage business accounts digitally.
                </Text>
              </View>

              <View style={styles.aboutSection}>
                <Text style={[styles.aboutTitle, { color: isDarkMode ? '#F1F5F9' : '#1E293B' }]}>Key Features</Text>
                <View style={styles.featureList}>
                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={[styles.featureText, { color: isDarkMode ? '#CBD5E1' : '#4B5563' }]}>
                      Maintain customer transaction records
                    </Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={[styles.featureText, { color: isDarkMode ? '#CBD5E1' : '#4B5563' }]}>
                      Track daily transactions
                    </Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={[styles.featureText, { color: isDarkMode ? '#CBD5E1' : '#4B5563' }]}>
                      View reports and summaries instantly
                    </Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={[styles.featureText, { color: isDarkMode ? '#CBD5E1' : '#4B5563' }]}>
                      Make your business paperless and organized
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.aboutSection}>
                <Text style={[styles.aboutTitle, { color: isDarkMode ? '#F1F5F9' : '#1E293B' }]}>Our Mission</Text>
                <Text style={[styles.aboutText, { color: isDarkMode ? '#CBD5E1' : '#4B5563' }]}>
                  Our aim is to help every small to large business owner run their business digitally and smartly.
                </Text>
              </View>

              <View style={styles.aboutSection}>
                <Text style={[styles.aboutTitle, { color: isDarkMode ? '#F1F5F9' : '#1E293B' }]}>Contact Developer</Text>
                <TouchableOpacity 
                  style={styles.contactButton}
                  onPress={() => {
                    Linking.openURL('mailto:mujjamil007.dev@gmail.com');
                  }}
                >
                  <Ionicons name="mail-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.contactButtonText}>mujjamil007.dev@gmail.com</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEditProfileModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditProfileModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: isDarkMode ? '#F1F5F9' : '#1E293B' }]}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setShowEditProfileModal(false)}>
                <Ionicons name="close" size={24} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={[styles.aboutText, { color: isDarkMode ? '#CBD5E1' : '#4B5563' }]}>
                Profile editing feature will be available in the next update.
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* Privacy & Security Modal */}
      <Modal
        visible={showPrivacyModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPrivacyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: isDarkMode ? '#F1F5F9' : '#1E293B' }]}>Privacy & Security</Text>
              <TouchableOpacity onPress={() => setShowPrivacyModal(false)}>
                <Ionicons name="close" size={24} color={isDarkMode ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={[styles.aboutText, { color: isDarkMode ? '#CBD5E1' : '#4B5563' }]}>
                Privacy and security settings will be available in the next update.
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
