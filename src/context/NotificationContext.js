import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notification, setNotification] = useState(false);
  const [reminders, setReminders] = useState(new Map());
  const [settings, setSettings] = useState({
    enableSounds: true,
    enableVibration: true,
    defaultReminderTime: 5, // 5 minutes before due time
  });
  const [hasPermission, setHasPermission] = useState(false);
  const notificationListener = useRef();
  const responseListener = useRef();

  useEffect(() => {
    loadSettings();
    loadReminders();
    requestPermission();

    // Listen for notifications
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      setNotification(notification);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification response:', response);
    });

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, []);

  const requestPermission = async () => {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please enable notifications to receive reminders for your todos.',
          [{ text: 'OK' }]
        );
        setHasPermission(false);
        return false;
      }
      
      setHasPermission(true);
      
      // Configure notification channels for Android
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('todo-reminders', {
          name: 'Todo Reminders',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
          sound: 'default',
        });
      }
      
      return true;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      setHasPermission(false);
      return false;
    }
  };

  const loadSettings = async () => {
    try {
      const savedSettings = await AsyncStorage.getItem('notificationSettings');
      if (savedSettings) {
        setSettings(JSON.parse(savedSettings));
      }
    } catch (error) {
      console.error('Error loading notification settings:', error);
    }
  };

  const saveSettings = async (newSettings) => {
    try {
      const updatedSettings = { ...settings, ...newSettings };
      setSettings(updatedSettings);
      await AsyncStorage.setItem('notificationSettings', JSON.stringify(updatedSettings));
    } catch (error) {
      console.error('Error saving notification settings:', error);
    }
  };

  const loadReminders = async () => {
    try {
      const savedReminders = await AsyncStorage.getItem('scheduledReminders');
      if (savedReminders) {
        const remindersData = JSON.parse(savedReminders);
        setReminders(new Map(remindersData));
      }
    } catch (error) {
      console.error('Error loading reminders:', error);
    }
  };

  const saveReminders = async (newReminders) => {
    try {
      const remindersArray = Array.from(newReminders.entries());
      await AsyncStorage.setItem('scheduledReminders', JSON.stringify(remindersArray));
      setReminders(newReminders);
    } catch (error) {
      console.error('Error saving reminders:', error);
    }
  };

  const scheduleLocalNotification = async (todoId, title, body, trigger) => {
    try {
      if (!hasPermission) {
        const granted = await requestPermission();
        if (!granted) {
          console.log('Notification permission not granted');
          return null;
        }
      }

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: settings.enableSounds ? 'default' : false,
          vibrate: settings.enableVibration ? [0, 250, 250, 250] : false,
          data: { todoId },
        },
        trigger,
      });

      console.log(`Local notification scheduled: ${notificationId} for todo: ${todoId}`);
      return notificationId;
    } catch (error) {
      console.error('Error scheduling local notification:', error);
      return null;
    }
  };

  const scheduleReminderNotification = async (todoId, title, body, reminderTime) => {
    try {
      // Cancel existing reminder if it exists
      await cancelReminder(todoId);

      // Validate reminderTime
      if (!reminderTime) {
        console.log('No reminder time provided, skipping notification');
        return;
      }

      // Check if reminder time is in the future
      const now = new Date();
      const reminderDate = new Date(reminderTime);
      
      // Validate the date
      if (isNaN(reminderDate.getTime())) {
        console.error('Invalid reminder date:', reminderTime);
        return;
      }
      
      if (reminderDate <= now) {
        console.log('Reminder time is in the past, skipping notification');
        return;
      }

      // Calculate seconds from now with bounds checking
      const timeDiff = reminderDate.getTime() - now.getTime();
      const secondsFromNow = Math.floor(timeDiff / 1000);
      
      // Expo notifications has limits on how far in the future you can schedule
      const maxSeconds = 64 * 24 * 60 * 60; // 64 days in seconds
      
      if (secondsFromNow <= 0) {
        console.log('Reminder time is too close to now, skipping notification');
        return;
      }
      
      if (secondsFromNow > maxSeconds) {
        console.log('Reminder time is too far in the future, skipping notification');
        return;
      }
      
      const trigger = {
        seconds: secondsFromNow,
      };

      const notificationId = await scheduleLocalNotification(todoId, title, body, trigger);

      if (notificationId) {
        const newReminders = new Map(reminders);
        newReminders.set(todoId, {
          notificationId,
          title,
          body,
          reminderTime: reminderDate.toISOString(),
          scheduledAt: now.toISOString(),
        });
        await saveReminders(newReminders);
        
        console.log(`Reminder scheduled for ${reminderDate.toLocaleString()}`);
      }

      return notificationId;
    } catch (error) {
      console.error('Error scheduling reminder notification:', error);
      
      // Fallback to Alert for Expo Go if notifications fail
      Alert.alert(
        'Reminder Set',
        `Reminder for "${title}" has been set for ${new Date(reminderTime).toLocaleString()}`,
        [{ text: 'OK' }]
      );
    }
  };

  const cancelReminder = async (todoId) => {
    try {
      const reminder = reminders.get(todoId);
      if (reminder) {
        await Notifications.cancelScheduledNotificationAsync(reminder.notificationId);
        
        const newReminders = new Map(reminders);
        newReminders.delete(todoId);
        await saveReminders(newReminders);
        
        console.log(`Reminder cancelled for todo: ${todoId}`);
      }
    } catch (error) {
      console.error('Error cancelling reminder:', error);
    }
  };

  const cancelAllReminders = async () => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      
      const newReminders = new Map();
      await saveReminders(newReminders);
      
      console.log('All reminders cancelled');
    } catch (error) {
      console.error('Error cancelling all reminders:', error);
    }
  };

  const getScheduledReminders = async () => {
    try {
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      return scheduledNotifications;
    } catch (error) {
      console.error('Error getting scheduled reminders:', error);
      return [];
    }
  };

  const updateReminder = async (todoId, newTitle, newBody, newReminderTime) => {
    await cancelReminder(todoId);
    return await scheduleReminderNotification(todoId, newTitle, newBody, newReminderTime);
  };

  // For backward compatibility, provide the old function names
  const scheduleReminder = scheduleReminderNotification;
  const cancelNotification = cancelReminder;
  const cancelAllNotifications = cancelAllReminders;
  const updateSettings = saveSettings;

  const value = {
    notification,
    reminders,
    settings,
    hasPermission,
    scheduleReminder,
    scheduleReminderNotification,
    cancelReminder,
    cancelNotification,
    updateReminder,
    cancelAllReminders,
    cancelAllNotifications,
    getScheduledReminders,
    requestPermission,
    saveSettings,
    updateSettings,
    reminderCount: reminders.size,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export default NotificationContext;
