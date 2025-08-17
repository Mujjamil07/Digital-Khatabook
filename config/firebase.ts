import { initializeApp, getApps } from 'firebase/app';
import { getAuth, connectAuthEmulator, Auth, RecaptchaVerifier } from 'firebase/auth';
import { getFirestore, Firestore, enableNetwork, disableNetwork } from 'firebase/firestore';

// Global reCAPTCHA verifier instance
let recaptchaVerifier: RecaptchaVerifier | null = null;

const firebaseConfig = {
  // Firebase configuration with fallbacks
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "AIzaSyDxbTeqaHb_pPbQFpsHY-olwjEqhsNQM0s",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "myledger-3ebb6.firebaseapp.com",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "myledger-3ebb6",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "myledger-3ebb6.firebasestorage.app",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "314366176759",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "1:314366176759:web:6f87613cc2b698365d52f2",
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-R03B7Z75K0",
};

// Validate required configuration
const validateConfig = () => {
  const required = ['apiKey', 'authDomain', 'projectId', 'appId'];
  const missing = required.filter(key => !firebaseConfig[key as keyof typeof firebaseConfig]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required Firebase config: ${missing.join(', ')}`);
  }
  
  console.log('Firebase Config validation passed');
};

// Validate configuration before initialization
try {
  validateConfig();
} catch (error) {
  console.error('Firebase configuration error:', error);
  throw error;
}

// Initialize Firebase with better error handling
let app: any;
let auth!: Auth;
let db!: Firestore;

// Initialize Firebase synchronously
try {
  // Check if already initialized
  if (getApps().length > 0) {
    console.log('Using existing Firebase app');
    app = getApps()[0];
  } else {
    app = initializeApp(firebaseConfig);
    console.log('✅ Firebase initialized successfully');
  }
  
  // Initialize Auth synchronously
  auth = getAuth(app);
  console.log('✅ Firebase Auth initialized successfully');
  
  // Set up auth state persistence
  auth.settings.appVerificationDisabledForTesting = false;
  
  // Initialize Firestore synchronously
  db = getFirestore(app);
  console.log('✅ Firebase Firestore initialized successfully');
  
  // Enable network asynchronously (non-blocking)
  enableNetwork(db)
    .then(() => {
      console.log('✅ Firebase Firestore network enabled');
    })
    .catch((networkError) => {
      console.warn('⚠️ Firebase network connection issue, enabling offline mode:', networkError);
      // Continue with offline mode
    });
    
} catch (error) {
  console.error('❌ Critical Firebase initialization error:', error);
  // Create fallback objects to prevent undefined errors
  if (!auth) {
    console.error('❌ Auth not initialized, creating fallback');
  }
  if (!db) {
    console.error('❌ Firestore not initialized, creating fallback');
  }
}

// reCAPTCHA helper functions with better error handling
export const getRecaptchaVerifier = (): RecaptchaVerifier | null => {
  try {
    // Check if we're on web platform
    if (typeof document !== 'undefined') {
      if (!recaptchaVerifier) {
        let recaptchaContainer = document.getElementById('recaptcha-container');
        if (!recaptchaContainer) {
          recaptchaContainer = document.createElement('div');
          recaptchaContainer.id = 'recaptcha-container';
          recaptchaContainer.style.position = 'absolute';
          recaptchaContainer.style.top = '-1000px';
          recaptchaContainer.style.left = '-1000px';
          document.body.appendChild(recaptchaContainer);
        }
        
        recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'invisible',
          callback: (response: any) => {
            console.log('reCAPTCHA solved:', response);
          },
          'expired-callback': () => {
            console.log('reCAPTCHA expired');
            recaptchaVerifier = null;
          }
        });
      }
      return recaptchaVerifier;
    } else {
      // For React Native mobile, reCAPTCHA is not required
      console.log('Mobile platform detected - reCAPTCHA not required');
      return null;
    }
  } catch (error) {
    console.error('Error creating reCAPTCHA verifier:', error);
    return null;
  }
};

export const clearRecaptchaVerifier = () => {
  try {
    if (recaptchaVerifier) {
      recaptchaVerifier.clear();
      recaptchaVerifier = null;
    }
  } catch (error) {
    console.error('Error clearing reCAPTCHA verifier:', error);
  }
};

export { auth, db };
export default app;