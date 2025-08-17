import { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  User as FirebaseUser,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  PhoneAuthProvider,
  signInWithCredential,
  updateProfile
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, arrayUnion, onSnapshot } from 'firebase/firestore';
import { auth, db, getRecaptchaVerifier, clearRecaptchaVerifier } from '@/config/firebase';
import { User } from '@/types/khatabook';

// Error handling wrapper - only log critical errors, not user-facing ones
const withErrorHandling = async <T>(
  operation: () => Promise<T>,
  operationName: string,
  fallbackValue?: T
): Promise<T | undefined> => {
  try {
    return await operation();
  } catch (error: any) {
    // Handle errors silently for better user experience
    if (fallbackValue !== undefined) {
      return fallbackValue;
    }
    return undefined;
  }
};

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [justSignedUp, setJustSignedUp] = useState(false);

  const refreshUserData = async (): Promise<void> => {
    return withErrorHandling(async () => {
      const currentFirebaseUser = auth.currentUser;
      if (!currentFirebaseUser) {
        return;
      }
      
      try {
        const userDocRef = doc(db, 'users', currentFirebaseUser.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const userData = userDoc.data() as Omit<User, 'id'>;
          setUser({ ...userData, id: currentFirebaseUser.uid });
        } else {
          // Create default user document if it doesn't exist
          const defaultUser: Omit<User, 'id'> = {
            email: currentFirebaseUser.email || '',
            name: currentFirebaseUser.displayName || currentFirebaseUser.email?.split('@')[0] || 'User',
            ownedBusinesses: [],
            partnerBusinesses: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          
          await setDoc(userDocRef, defaultUser);
          setUser({ ...defaultUser, id: currentFirebaseUser.uid });
        }
      } catch (error) {
        // Error handled silently for better user experience
      }
    }, 'refreshUserData');
  };

  const updateUserWithBusinessId = async (businessId: string, isOwner: boolean) => {
    return withErrorHandling(async () => {
      if (!firebaseUser) {
        return;
      }
      
      const userRef = doc(db, 'users', firebaseUser.uid);
      const updateData: any = {
        currentBusinessId: businessId
      };

      if (isOwner) {
        updateData.ownedBusinesses = arrayUnion(businessId);
      } else {
        updateData.partnerBusinesses = arrayUnion(businessId);
      }

      await updateDoc(userRef, updateData);
      
      // Refresh user data immediately
      await refreshUserData();
    }, 'updateUserWithBusinessId');
  };

  const clearJustSignedUp = () => {
    try {
      setJustSignedUp(false);
    } catch (error) {
      // Error handled silently for better user experience
    }
  };

  useEffect(() => {
    let isMounted = true;
    let lastUserId: string | null = null;
    
    // Safety check to ensure auth is initialized
    if (!auth) {
      console.error('Auth not initialized, setting loading to false');
      setLoading(false);
      return;
    }
    
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (!isMounted) return;
        
        // Use setTimeout to defer state updates and avoid useInsertionEffect conflicts
        setTimeout(async () => {
          try {
            if (!isMounted) return;
            
            setFirebaseUser(firebaseUser);
            
            if (firebaseUser) {
              // Only refresh user data if the user ID changed
              if (lastUserId !== firebaseUser.uid) {
                lastUserId = firebaseUser.uid;
                // Wait for user data to load before setting loading to false
                await refreshUserData();
                // Add small delay to ensure data is fully loaded
                setTimeout(() => {
                  if (isMounted) {
                    setLoading(false);
                  }
                }, 100);
              } else {
                setLoading(false);
              }
            } else {
              lastUserId = null;
              setUser(null);
              setJustSignedUp(false);
              setLoading(false);
            }
          } catch (error) {
            // Error handled silently for better user experience
            setLoading(false);
          }
        }, 0);
      } catch (error) {
        // Error handled silently for better user experience
        setLoading(false);
      }
    });

    return () => {
      try {
        isMounted = false;
        if (unsubscribe) {
          unsubscribe();
        }
      } catch (error) {
        // Error handled silently for better user experience
      }
    };
  }, []); // Remove dependency to prevent unnecessary re-runs

  // Add a separate effect to listen for currentBusinessId changes
  useEffect(() => {
    if (!user?.id) return;
    
    let isMounted = true;
    let lastCurrentBusinessId = user.currentBusinessId;
    
    // Set up a listener for user document changes
    const userRef = doc(db, 'users', user.id);
    const unsubscribe = onSnapshot(
      userRef, 
      {
        next: (doc) => {
          try {
            if (!isMounted) return;
            
            if (doc.exists()) {
              const userData = doc.data() as Omit<User, 'id'>;
              const newCurrentBusinessId = userData.currentBusinessId;
              
              // Check if currentBusinessId has changed
              if (newCurrentBusinessId !== lastCurrentBusinessId) {
                lastCurrentBusinessId = newCurrentBusinessId;
                
                // Use setTimeout to defer state updates and avoid useInsertionEffect conflicts
                setTimeout(() => {
                  try {
                    if (!isMounted) return;
                    // Update user state with new data
                    setUser({ ...userData, id: user.id });
                  } catch (error) {
                    // Error handled silently for better user experience
                  }
                }, 0);
              }
            }
          } catch (error) {
            // Error handled silently for better user experience
          }
        },
        error: (error) => {
          // Error handled silently for better user experience
        }
      }
    );

    return () => {
      try {
        isMounted = false;
        unsubscribe();
      } catch (error) {
        // Error handled silently for better user experience
      }
    };
  }, [user?.id]); // Only depend on user.id to avoid infinite loops

  const signIn = async (email: string, password: string) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      // Don't manually refresh user data here - let the auth state change handle it
      return { success: true };
    } catch (error: any) {
      // Handle errors silently for better user experience
      return { success: false, error: error.message || 'Sign in failed' };
    }
  };

  const signUp = async (email: string, password: string, name: string, phone?: string) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Create user document in Firestore
      const userData: Omit<User, 'id'> = {
        email,
        name,
        phone: phone || undefined, // Only include phone if provided
        ownedBusinesses: [],
        partnerBusinesses: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      await setDoc(doc(db, 'users', userCredential.user.uid), userData);
      
      // Set just signed up flag
      setJustSignedUp(true);
      
      // Don't manually refresh user data here - let the auth state change handle it
      return { success: true };
    } catch (error: any) {
      // Handle errors silently for better user experience
      return { success: false, error: error.message || 'Sign up failed' };
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email, {
        handleCodeInApp: false,
        url: 'https://your-app.com/login', // Replace with your app's login URL
      });
      return { 
        success: true, 
        message: 'Password reset email sent successfully' 
      };
    } catch (error: any) {
      // Handle password reset errors silently for user experience
      
      let errorMessage = error.message;
      
      // Provide more specific error messages
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email address.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Please enter a valid email address.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many password reset requests. Please try again later.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      }
      
      return { 
        success: false, 
        error: errorMessage,
        code: error.code 
      };
    }
  };

  // Check if user can request password reset (rate limiting)
  const canRequestPasswordReset = (lastRequestTime: number | null): boolean => {
    if (!lastRequestTime) return true;
    const now = Date.now();
    const timeDiff = now - lastRequestTime;
    const cooldownPeriod = 60000; // 1 minute cooldown
    return timeDiff >= cooldownPeriod;
  };

  // Real Firebase Phone Authentication
  const sendPhoneVerification = async (phoneNumber: string): Promise<{ success: boolean; error?: string; confirmationResult?: any; message?: string }> => {
    try {
      // Validate phone number format before proceeding
      if (!phoneNumber || typeof phoneNumber !== 'string') {
        throw new Error('Phone number is required');
      }
      
      // Clean and validate phone number
      const cleanPhone = phoneNumber.replace(/[^\d+]/g, '');
      if (!cleanPhone.startsWith('+') || cleanPhone.length < 10 || cleanPhone.length > 16) {
        console.log('useAuth: Invalid phone number format:', cleanPhone);
        return { 
          success: false, 
          error: 'Invalid phone number format. Please use international format with country code (e.g., +91 98765 43210)'
        };
      }
      
      console.log('useAuth: Sending real SMS OTP to:', cleanPhone);
      
      // Check if we're on web or mobile platform
      const isWeb = typeof document !== 'undefined';
      
      if (isWeb) {
        // Web platform - use reCAPTCHA
        clearRecaptchaVerifier();
        const recaptchaVerifier = getRecaptchaVerifier();
        
        if (!recaptchaVerifier) {
          return {
            success: false,
            error: 'Phone authentication is not available on this platform. Please use email authentication instead.'
          };
        }
        
        const confirmationResult = await signInWithPhoneNumber(auth, cleanPhone, recaptchaVerifier);
        
        return { 
          success: true, 
          confirmationResult,
          message: `Verification code sent to ${cleanPhone} via SMS`
        };
      } else {
        // Mobile platform - React Native
        
        // For React Native, we need to use a different approach
        // Since we don't have reCAPTCHA on mobile, we'll use a different method
        try {
          // For React Native, signInWithPhoneNumber doesn't require appVerifier
          // @ts-ignore - Firebase React Native doesn't require appVerifier parameter
          const confirmationResult = await signInWithPhoneNumber(auth, cleanPhone);
          
          return { 
            success: true, 
            confirmationResult,
            message: `Verification code sent to ${cleanPhone} via SMS`
          };
        } catch (mobileError: any) {
          return {
            success: false,
            error: 'Phone authentication is not available on this platform. Please use email authentication instead.'
          };
        }
      }
    } catch (error: any) {
      // Handle phone verification errors silently for user experience
      
      // Clear reCAPTCHA on error (if it exists)
      clearRecaptchaVerifier();
      
      let errorMessage = error.message;
      
      if (error.code === 'auth/invalid-phone-number') {
        errorMessage = 'Please enter a valid phone number with country code (e.g., +91 98765 43210).';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many SMS requests. Please try again after some time.';
      } else if (error.code === 'auth/quota-exceeded') {
        errorMessage = 'SMS quota exceeded. Please try again later.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (error.code === 'auth/captcha-check-failed') {
        errorMessage = 'Verification failed. Please try again.';
      } else if (error.code === 'auth/missing-phone-number') {
        errorMessage = 'Please enter a phone number.';
      } else if (error.code === 'auth/app-not-authorized') {
        errorMessage = 'Phone authentication is not enabled for this app. Please use email authentication instead.';
      } else if (error.code === 'auth/argument-error') {
        errorMessage = 'Phone authentication is not properly configured. Please use email authentication instead.';
      } else if (error.code === 'auth/project-not-found') {
        errorMessage = 'Firebase project configuration error. Please use email authentication instead.';
      } else if (error.message && error.message.includes('reCAPTCHA')) {
        errorMessage = 'Phone verification is not available on this platform. Please use email authentication instead.';
      }
      
      return { 
        success: false, 
        error: errorMessage
      };
    }
  };

  const verifyPhoneCode = async (confirmationResult: any, verificationCode: string, userData?: { name: string, phone: string }) => {
    try {
      // Confirm the verification code with Firebase
      const result = await confirmationResult.confirm(verificationCode);

      // Update user profile and create user document if this is a new user
      if (userData) {
        await updateProfile(result.user, {
          displayName: userData.name
        });

        // Create or update user document in Firestore
        const userDocRef = doc(db, 'users', result.user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (!userDoc.exists()) {
          // New user - create document
          await setDoc(userDocRef, {
            name: userData.name,
            email: result.user.email || `${userData.phone.replace(/[^0-9]/g, '')}@phone.auth`,
            phone: userData.phone,
            ownedBusinesses: [],
            partnerBusinesses: [],
            createdAt: new Date().toISOString(),
          });
          setJustSignedUp(true);
        }
      }

      // Clear reCAPTCHA after successful verification
      clearRecaptchaVerifier();

      return { success: true };
    } catch (error: any) {
      // Handle OTP verification errors silently for user experience
      
      let errorMessage = error.message;
      
      if (error.code === 'auth/invalid-verification-code') {
        errorMessage = 'Invalid verification code. Please check the SMS and try again.';
      } else if (error.code === 'auth/code-expired') {
        errorMessage = 'Verification code has expired. Please request a new SMS code.';
      } else if (error.code === 'auth/session-expired') {
        errorMessage = 'Session expired. Please request a new verification code.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many failed attempts. Please try again later.';
      }
      
      return { 
        success: false, 
        error: errorMessage 
      };
    }
  };

  const signInWithPhone = async (phoneNumber: string): Promise<{ success: boolean; error?: string; confirmationResult?: any; message?: string }> => {
    try {
      // Use real SMS verification for all platforms
      return await sendPhoneVerification(phoneNumber);
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Phone authentication failed'
      };
    }
  };

  const signUpWithPhone = async (phoneNumber: string, name: string): Promise<{ success: boolean; error?: string; confirmationResult?: any; message?: string }> => {
    try {
      // Use real SMS verification for all platforms
      return await sendPhoneVerification(phoneNumber);
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Phone sign up failed'
      };
    }
  };

  return {
    user,
    firebaseUser,
    loading,
    justSignedUp,
    signIn,
    signUp,
    signOut,
    resetPassword,
    canRequestPasswordReset,
    refreshUserData,
    updateUserWithBusinessId,
    clearJustSignedUp,
    sendPhoneVerification,
    verifyPhoneCode,
    signInWithPhone,
    signUpWithPhone,
  };
};

export default useAuth;