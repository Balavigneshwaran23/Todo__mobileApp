import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Clear all app data - useful for debugging JWT issues
 */
export const clearAppData = async () => {
  try {
    await AsyncStorage.clear();
    console.log('App data cleared successfully');
    return true;
  } catch (error) {
    console.error('Error clearing app data:', error);
    return false;
  }
};

/**
 * Clear just authentication data
 */
export const clearAuthData = async () => {
  try {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    console.log('Auth data cleared successfully');
    return true;
  } catch (error) {
    console.error('Error clearing auth data:', error);
    return false;
  }
};
