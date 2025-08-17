import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useBusiness } from '@/hooks/useBusiness';
import { useTheme } from '@/hooks/useTheme';
import { useNotification } from '@/hooks/useNotification';
import { User } from '@/types/khatabook';

interface BusinessSetupProps {
  user: User;
  refreshUserData?: (businessId: string, isOwner: boolean) => Promise<void>;
  onBusinessSetupComplete?: () => void;
  isAdditionalBusiness?: boolean;
}

export default function BusinessSetup({ 
  user, 
  refreshUserData, 
  onBusinessSetupComplete,
  isAdditionalBusiness = false 
}: BusinessSetupProps) {
  const [mode, setMode] = useState<'choose' | 'create' | 'join'>('choose');
  const [businessName, setBusinessName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const { createBusiness, joinBusiness } = useBusiness(user, refreshUserData);
  const { isDarkMode } = useTheme();
  const { addNotification } = useNotification();

  const handleCreateBusiness = async () => {
    if (!businessName.trim()) {
      Alert.alert('Error', 'Please enter a business name');
      return;
    }

    setLoading(true);
    console.log('BusinessSetup: Attempting to create business:', businessName.trim());
    console.log('BusinessSetup: User:', { email: user.email, id: user.id, name: user.name });
    console.log('BusinessSetup: refreshUserData function:', !!refreshUserData);
    console.log('BusinessSetup: onBusinessSetupComplete function:', !!onBusinessSetupComplete);

    try {
      const result = await createBusiness(businessName.trim());
      console.log('BusinessSetup: Business creation result:', result);

      if (result.success) {
        console.log('BusinessSetup: Business created successfully');
        console.log('BusinessSetup: Waiting for database sync...');
        
        // Force a small delay to ensure database sync
        await new Promise(resolve => setTimeout(resolve, 200));
        
        console.log('BusinessSetup: Calling onBusinessSetupComplete callback');
        onBusinessSetupComplete?.();
        console.log('BusinessSetup: Business creation flow completed');
        
        // Show success notification
        addNotification({
          businessId: '',
          message: `Business "${businessName.trim()}" created successfully!`,
          type: 'success',
          createdBy: user.id,
        });
      } else {
        console.error('BusinessSetup: Business creation failed:', result.error);
        const errorMessage = result.error || 'Failed to create business';
        
        // Show error notification
        addNotification({
          businessId: '',
          message: errorMessage,
          type: 'error',
          createdBy: user.id,
        });
        
        Alert.alert('Error', errorMessage);
      }
    } catch (error) {
      console.error('BusinessSetup: Error creating business:', error);
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinBusiness = async () => {
    if (!inviteCode.trim()) {
      Alert.alert('Error', 'Please enter invite code');
      return;
    }

    setLoading(true);
    try {
      const result = await joinBusiness(inviteCode.trim().toUpperCase());
      
      if (!result.success) {
        const errorMessage = result.error || 'Failed to join business';
        
        // Show error notification
        addNotification({
          businessId: '',
          message: errorMessage,
          type: 'error',
          createdBy: user.id,
        });
        
        Alert.alert('Error', errorMessage);
      } else {
        console.log('BusinessSetup: Business joined successfully');
        
        // Show success notification
        addNotification({
          businessId: '',
          message: 'Business joined successfully!',
          type: 'success',
          createdBy: user.id,
        });
        
        // Wait a moment for the database to update
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Call the callback to handle completion
        onBusinessSetupComplete?.();
      }
    } catch (error) {
      console.error('BusinessSetup: Unexpected error joining business:', error);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDarkMode ? '#1F2937' : '#F9FAFB',
    },
    content: {
      flex: 1,
      paddingHorizontal: 24,
      justifyContent: 'center',
    },
    header: {
      alignItems: 'center',
      marginBottom: 40,
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      marginTop: 16,
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 16,
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
      textAlign: 'center',
      lineHeight: 24,
    },
    backButton: {
      position: 'absolute',
      top: 60,
      left: 24,
      padding: 8,
    },
    options: {
      gap: 16,
    },
    optionCard: {
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
      borderRadius: 16,
      padding: 24,
      alignItems: 'center',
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
    optionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
      marginTop: 12,
      marginBottom: 8,
    },
    optionDescription: {
      fontSize: 14,
      color: isDarkMode ? '#9CA3AF' : '#6B7280',
      textAlign: 'center',
      lineHeight: 20,
    },
    form: {
      gap: 16,
    },
    input: {
      backgroundColor: isDarkMode ? '#374151' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDarkMode ? '#4B5563' : '#E5E7EB',
      borderRadius: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 16,
      color: isDarkMode ? '#FFFFFF' : '#1F2937',
    },
    primaryButton: {
      backgroundColor: '#10B981',
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
    },
    disabledButton: {
      opacity: 0.6,
    },
    primaryButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
    secondaryButton: {
      backgroundColor: isDarkMode ? '#4B5563' : '#F3F4F6',
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
    },
    secondaryButtonText: {
      color: isDarkMode ? '#FFFFFF' : '#6B7280',
      fontSize: 16,
      fontWeight: '600',
    },
  });

  if (mode === 'choose') {
    return (
      <SafeAreaView style={styles.container}>
        {isAdditionalBusiness && (
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => onBusinessSetupComplete?.()}
          >
            <Ionicons name="arrow-back" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
          </TouchableOpacity>
        )}
        
        <View style={styles.content}>
          <View style={styles.header}>
            <Ionicons name="business" size={48} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
            <Text style={styles.title}>
              {isAdditionalBusiness ? 'Add Business' : 'Setup Your Business'}
            </Text>
            <Text style={styles.subtitle}>
              {isAdditionalBusiness 
                ? 'Create a new business or join an existing one'
                : 'Create a new business or join an existing one to get started'
              }
            </Text>
          </View>

          <View style={styles.options}>
            <TouchableOpacity
              style={styles.optionCard}
              onPress={() => setMode('create')}
            >
              <Ionicons name="add" size={32} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              <Text style={styles.optionTitle}>Create New Business</Text>
              <Text style={styles.optionDescription}>
                Start fresh with your own business ledger
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.optionCard}
              onPress={() => setMode('join')}
            >
              <Ionicons name="people" size={32} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
              <Text style={styles.optionTitle}>Join Existing Business</Text>
              <Text style={styles.optionDescription}>
                Use an invite code to join a business
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (mode === 'create') {
    return (
      <SafeAreaView style={styles.container}>
        {isAdditionalBusiness && (
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => setMode('choose')}
          >
            <Ionicons name="arrow-back" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
          </TouchableOpacity>
        )}
        
        <View style={styles.content}>
          <View style={styles.header}>
            <Ionicons name="add" size={48} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
            <Text style={styles.title}>Create Business</Text>
            <Text style={styles.subtitle}>
              Set up your business ledger
            </Text>
          </View>

          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="Business Name"
              placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
              value={businessName}
              onChangeText={setBusinessName}
              autoCapitalize="words"
            />

            <TouchableOpacity
              style={[styles.primaryButton, loading && styles.disabledButton]}
              onPress={handleCreateBusiness}
              disabled={loading}
            >
              <Text style={styles.primaryButtonText}>
                {loading ? 'Creating...' : 'Create Business'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setMode('choose')}
            >
              <Text style={styles.secondaryButtonText}>Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {isAdditionalBusiness && (
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => setMode('choose')}
        >
          <Ionicons name="arrow-back" size={24} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
        </TouchableOpacity>
      )}
      
      <View style={styles.content}>
        <View style={styles.header}>
          <Ionicons name="people" size={48} color={isDarkMode ? '#FFFFFF' : '#1F2937'} />
          <Text style={styles.title}>Join Business</Text>
          <Text style={styles.subtitle}>
            Enter the invite code shared by business owner
          </Text>
        </View>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Invite Code (e.g., ABC123)"
            placeholderTextColor={isDarkMode ? '#9CA3AF' : '#6B7280'}
            value={inviteCode}
            onChangeText={setInviteCode}
            autoCapitalize="characters"
            maxLength={6}
          />

          <TouchableOpacity
            style={[styles.primaryButton, loading && styles.disabledButton]}
            onPress={handleJoinBusiness}
            disabled={loading}
          >
            <Text style={styles.primaryButtonText}>
              {loading ? 'Joining...' : 'Join Business'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => setMode('choose')}
          >
            <Text style={styles.secondaryButtonText}>Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}