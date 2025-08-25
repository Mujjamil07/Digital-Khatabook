import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useUserBusinesses } from '@/hooks/useUserBusinesses';
import { ThemeProvider, useTheme } from '@/hooks/useTheme';
import { NotificationProvider, useNotification } from '@/hooks/useNotification';
import AuthScreen from '@/components/AuthScreen';
import BusinessSetup from '@/components/BusinessSetup';
import NotificationBanner from '@/components/NotificationBanner';
import { View, ActivityIndicator, StyleSheet, Text, Alert, AppState, TouchableOpacity } from 'react-native';
import { Notification } from '@/types/khatabook';

import { MemoryManager } from '@/utils/memoryManager';

// Import the dedicated NotificationManager component
import NotificationManager from '@/components/NotificationManager';

// Enhanced Error Boundary Component
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    console.log('ErrorBoundary caught error:', error);
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('ErrorBoundary componentDidCatch:', error, errorInfo);
    
    // Clear any potential memory leaks
    if (global.gc) {
      try {
        global.gc();
      } catch (e) {
        console.log('GC not available');
      }
    }
  }

  handleRestart = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorMessage}>
            The app encountered an error. This might be a memory or threading issue.
          </Text>
          <Text style={styles.errorDetails}>
            Error: {this.state.error?.message || 'Unknown error'}
          </Text>
          <TouchableOpacity style={styles.errorButton} onPress={this.handleRestart}>
            <Text style={styles.errorButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

function AppContent() {
  const [appError, setAppError] = useState<string | null>(null);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [userDataLoaded, setUserDataLoaded] = useState(false);
  const [servicesInitialized, setServicesInitialized] = useState(false);
  
  try {
    useFrameworkReady();
    const { user, loading: authLoading, justSignedUp, updateUserWithBusinessId, clearJustSignedUp, refreshUserData } = useAuth();
    const { business, loading: businessLoading } = useBusiness(user, updateUserWithBusinessId);
    const { userBusinesses, loading: userBusinessesLoading } = useUserBusinesses(user);
    const { isDarkMode } = useTheme();

    // Initialize memory manager and services
    useEffect(() => {
      // MemoryManager is a React component, not a singleton class
      // We'll handle memory management differently
      console.log('Memory management initialized');
      
      const initializeServices = async () => {
        try {
          // Add timeout to prevent hanging
          // Services initialization removed
          const initPromise = Promise.resolve();
          
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Service initialization timeout')), 10000)
          );
          
          await Promise.race([initPromise, timeoutPromise]);
          setServicesInitialized(true);
        } catch (error) {
          console.error('Failed to initialize services:', error);
          setAppError(`Service initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
          // Continue without services rather than crashing
          setServicesInitialized(true);
        }
      };
      
      // Delay initialization slightly to prevent race conditions
      const timer = setTimeout(initializeServices, 100);
      
      // Cleanup on unmount
              return () => {
          clearTimeout(timer);
        };
    }, []);

    // Handle app state changes for memory management
    useEffect(() => {
      const handleAppStateChange = (nextAppState: string) => {
        if (nextAppState === 'background') {
          // Trigger cleanup when app goes to background
          if (global.gc) {
            try {
              global.gc();
            } catch (e) {
              console.log('GC not available');
            }
          }
        }
      };

      const subscription = AppState.addEventListener('change', handleAppStateChange);
      
      return () => {
        subscription?.remove();
      };
    }, []);

    // Track when user data is fully loaded
    useEffect(() => {
      if (!authLoading) {
        setUserDataLoaded(true);
        // Set initial load complete after a short delay
        const timer = setTimeout(() => {
          setInitialLoadComplete(true);
        }, 50); // Reduced delay
        return () => clearTimeout(timer);
      } else {
        setUserDataLoaded(false);
        setInitialLoadComplete(false);
      }
    }, [authLoading, user]);

    // Check for app updates
    useEffect(() => {
      const checkForUpdates = async () => {
        try {
          if (Updates.isEnabled) {
            const update = await Updates.checkForUpdateAsync();
            if (update.isAvailable) {
              await Updates.fetchUpdateAsync();
              Alert.alert(
                'Update Available',
                'A new version is ready. Restart the app to apply the update.',
                [
                  { text: 'Later', style: 'cancel' },
                  { 
                    text: 'Restart Now', 
                    onPress: () => Updates.reloadAsync() 
                  }
                ]
              );
            }
          }
        } catch (error) {
          console.log('Update check failed:', error);
        }
      };

      // Check for updates when app starts
      checkForUpdates();
    }, []);

    // Force refresh user data when business is null but user has currentBusinessId
    useEffect(() => {
      try {
        if (user?.currentBusinessId && !business && !businessLoading && initialLoadComplete) {
          // Add a small delay to prevent rapid refreshes
          const timer = setTimeout(() => {
            refreshUserData();
          }, 1000);
          return () => clearTimeout(timer);
        }
      } catch (error) {
        console.error('Failed to refresh business data:', error);
        setAppError('Failed to refresh business data');
      }
    }, [user?.currentBusinessId, business, businessLoading, refreshUserData, initialLoadComplete]);

    if (appError) {
      return (
        <View style={[styles.errorContainer, { backgroundColor: isDarkMode ? '#1F2937' : '#F9FAFB' }]}>
          <Text style={[styles.errorTitle, { color: isDarkMode ? '#FFFFFF' : '#000000' }]}>Error</Text>
          <Text style={[styles.errorMessage, { color: isDarkMode ? '#CCCCCC' : '#666666' }]}>
            {appError || 'An unknown error occurred'}
          </Text>
        </View>
      );
    }

    // Show loading screen while authentication, business data, and services are loading
    if (authLoading || !initialLoadComplete || !servicesInitialized) {
      return (
        <View style={[styles.loadingContainer, { backgroundColor: isDarkMode ? '#1F2937' : '#F9FAFB' }]}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={[styles.loadingText, { color: isDarkMode ? '#FFFFFF' : '#000000' }]}>
            {!servicesInitialized ? 'Initializing services...' : 'Loading...'}
          </Text>
          {appError && (
            <Text style={[styles.errorText, { color: '#EF4444' }]}>
              {appError}
            </Text>
          )}
        </View>
      );
    }

    if (!user) {
      return <AuthScreen />;
    }

    // If user just signed up, always show business setup first
    if (justSignedUp) {
      return <BusinessSetup user={user} refreshUserData={updateUserWithBusinessId} onBusinessSetupComplete={clearJustSignedUp} />;
    }

    // Check if user has any businesses (owned or partner) with null safety
    const hasAnyBusinesses = (user.ownedBusinesses && user.ownedBusinesses.length > 0) || 
                            (user.partnerBusinesses && user.partnerBusinesses.length > 0);

    // If user has no businesses at all, show business setup
    if (!hasAnyBusinesses) {
      return <BusinessSetup user={user} refreshUserData={updateUserWithBusinessId} onBusinessSetupComplete={clearJustSignedUp} />;
    }

    // If user has businesses but no current business selected, show business setup
    if (!user.currentBusinessId) {
      return <BusinessSetup user={user} refreshUserData={updateUserWithBusinessId} onBusinessSetupComplete={clearJustSignedUp} />;
    }

    // If user has currentBusinessId and business is loaded, show main app immediately
    if (user.currentBusinessId && business) {
      return (
        <>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="+not-found" />
          </Stack>
          <StatusBar style={isDarkMode ? 'light' : 'dark'} />
        </>
      );
    }

    // If user has currentBusinessId but business is not loaded yet, show loading
    if (user.currentBusinessId && !business && businessLoading) {
      return (
        <View style={[styles.loadingContainer, { backgroundColor: isDarkMode ? '#1F2937' : '#F9FAFB' }]}>
          <ActivityIndicator size="large" color="#10B981" />
        </View>
      );
    }

    // If user has currentBusinessId but business failed to load, show business setup
    if (user.currentBusinessId && !business && !businessLoading) {
      return <BusinessSetup user={user} refreshUserData={updateUserWithBusinessId} onBusinessSetupComplete={clearJustSignedUp} />;
    }

    // This should never be reached due to the early return above, but keeping as fallback
    return (
      <>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      </>
    );
  } catch (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>App Error</Text>
        <Text style={styles.errorMessage}>
          <Text><Text>An unexpected error occurred. Please restart the app.</Text></Text>
        </Text>
      </View>
    );
  }
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <NotificationProvider>
        <ErrorBoundary>
          <AppContent />
          <NotificationManager />
        </ErrorBoundary>
      </NotificationProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  errorText: {
    marginTop: 8,
    fontSize: 14,
    color: '#EF4444',
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F9FAFB',
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#EF4444',
  },
  errorMessage: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666666',
    lineHeight: 24,
    marginBottom: 12,
  },
  errorDetails: {
    fontSize: 14,
    color: '#991B1B',
    textAlign: 'center',
    fontFamily: 'monospace',
    marginBottom: 20,
  },
  errorButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  errorButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});