import { useState, useEffect } from 'react';
import * as Updates from 'expo-updates';
import { Alert } from 'react-native';

export function useUpdate() {
  const [isChecking, setIsChecking] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  const checkForUpdates = async () => {
    if (!Updates.isEnabled) return;
    
    setIsChecking(true);
    try {
      const update = await Updates.checkForUpdateAsync();
      if (update.isAvailable) {
        setUpdateAvailable(true);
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
    } catch (error) {
      console.log('Update check failed:', error);
    } finally {
      setIsChecking(false);
    }
  };

  const reloadApp = () => {
    Updates.reloadAsync();
  };

  useEffect(() => {
    // Check for updates when hook is first used
    checkForUpdates();
  }, []);

  return {
    isChecking,
    updateAvailable,
    checkForUpdates,
    reloadApp
  };
}





