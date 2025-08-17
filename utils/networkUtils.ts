// Network utility functions for handling connectivity issues

/**
 * Check if the device has network connectivity
 */
export const checkNetworkConnectivity = async (): Promise<boolean> => {
  try {
    // For web environment
    if (typeof navigator !== 'undefined' && 'onLine' in navigator) {
      return navigator.onLine;
    }
    
    // Fallback: Try to fetch a small resource
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    try {
      const response = await fetch('https://www.google.com/favicon.ico', {
        method: 'HEAD',
        mode: 'no-cors',
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return true;
    } catch (error) {
      clearTimeout(timeoutId);
      return false;
    }
  } catch (error) {
    console.warn('Network connectivity check failed:', error);
    return false;
  }
};

/**
 * Retry a network operation with exponential backoff
 */
export const retryNetworkOperation = async <T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> => {
  let lastError: Error;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === maxRetries) {
        throw lastError;
      }
      
      // Exponential backoff
      const delay = baseDelay * Math.pow(2, attempt);
      console.log(`Network operation failed, retrying in ${delay}ms... (attempt ${attempt + 1}/${maxRetries + 1})`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError!;
};

/**
 * Handle network errors with user-friendly messages
 */
export const handleNetworkError = (error: any): string => {
  if (!error) return 'Unknown network error';
  
  const errorMessage = error.message || error.toString();
  
  // Common network error patterns
  if (errorMessage.includes('fetch') || errorMessage.includes('network')) {
    return 'Network connection failed. Please check your internet connection and try again.';
  }
  
  if (errorMessage.includes('timeout')) {
    return 'Request timed out. Please check your internet connection and try again.';
  }
  
  if (errorMessage.includes('CORS')) {
    return 'Network security error. Please try again later.';
  }
  
  if (errorMessage.includes('Firebase') || errorMessage.includes('firestore')) {
    return 'Database connection failed. Please check your internet connection and try again.';
  }
  
  return 'Network error occurred. Please check your internet connection and try again.';
};

/**
 * Add network event listeners for connectivity changes
 */
export const addNetworkListeners = (onOnline: () => void, onOffline: () => void) => {
  if (typeof window !== 'undefined') {
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    
    // Return cleanup function
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }
  
  return () => {}; // No-op cleanup for non-web environments
};