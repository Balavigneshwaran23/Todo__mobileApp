import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [expoPushToken, setExpoPushToken] = useState('');
  const [notification, setNotification] = useState(false);
  const [reminders, setReminders] = useState(new Map());
  const [settings, setSettings] = useState({
    enableSounds: true,
    enableVibration: true,
    defaultReminderTime: 5, // 5 minutes before due time
  });
  const notificationListener = useRef();
  const responseListener = useRef();

  useEffect(() => {
    loadSettings();
    loadReminders();
    registerForPushNotificationsAsync().then(token => setExpoPushToken(token));

    // Listen for notifications
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      setNotification(notification);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification response:', response);
    });

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []);

  const registerForPushNotificationsAsync = async () => {
    let token;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Todo Reminders',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
        sound: 'default',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        Alert.alert('Permission Required', 'Push notifications are required for todo reminders!');
        return;
      }
      try {
        token = (await Notifications.getExpoPushTokenAsync()).data;
        console.log('Expo push token:', token);
      } catch (error) {
        console.error('Error getting push token:', error);
      }
    } else {
      console.log('Must use physical device for Push Notifications');
    }

    return token;
  };

  const loadSettings = async () => {
    try {
      const savedSettings = await AsyncStorage.getItem('notification_settings');
      if (savedSettings) {
        setSettings({ ...settings, ...JSON.parse(savedSettings) });
      }
    } catch (error) {
      console.error('Error loading notification settings:', error);
    }
  };

  const saveSettings = async (newSettings) => {
    try {
      const updatedSettings = { ...settings, ...newSettings };
      await AsyncStorage.setItem('notification_settings', JSON.stringify(updatedSettings));
      setSettings(updatedSettings);
    } catch (error) {
      console.error('Error saving notification settings:', error);
    }
  };

  const loadReminders = async () => {
    try {
      const savedReminders = await AsyncStorage.getItem('scheduled_reminders');
      if (savedReminders) {
        const parsedReminders = JSON.parse(savedReminders);
        setReminders(new Map(Object.entries(parsedReminders)));
      }
    } catch (error) {
      console.error('Error loading reminders:', error);
    }
  };

  const saveReminders = async (remindersMap) => {
    try {
      const remindersObj = Object.fromEntries(remindersMap);
      await AsyncStorage.setItem('scheduled_reminders', JSON.stringify(remindersObj));
    } catch (error) {
      console.error('Error saving reminders:', error);
    }
  };

  const scheduleNotification = async (todoId, title, body, trigger) => {
    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `📝 Todo Reminder`,
          body: `${title}\n${body}`,
          sound: settings.enableSounds ? 'default' : null,
          vibrate: settings.enableVibration ? [0, 250, 250, 250] : null,
          priority: Notifications.AndroidNotificationPriority.HIGH,
          data: { todoId },
        },
        trigger,
      });

      console.log('Scheduled notification:', notificationId, 'for todo:', todoId);
      return notificationId;
    } catch (error) {
      console.error('Error scheduling notification:', error);
      return null;
    }
  };

  const calculateReminderTime = (dueDate, reminderTime) => {
    const due = new Date(dueDate);
    let reminderDate;

    if (reminderTime) {
      // If specific reminder time is set
      reminderDate = new Date(reminderTime);
    } else {
      // Default: 5 minutes before due time
      reminderDate = new Date(due.getTime() - (settings.defaultReminderTime * 60 * 1000));
    }

    // Don't schedule past reminders
    const now = new Date();
    if (reminderDate <= now) {
      return null;
    }

    return reminderDate;
  };

  const scheduleReminder = async (todo) => {
    try {
      // Cancel existing reminder if any
      await cancelReminder(todo._id);

      if (!todo.dueDate) {
        console.log('No due date set for todo:', todo._id);
        return false;
      }

      const reminderTime = calculateReminderTime(todo.dueDate, todo.reminderTime);
      
      if (!reminderTime) {
        console.log('Reminder time is in the past for todo:', todo._id);
        return false;
      }

      const trigger = {
        date: reminderTime,
      };

      const notificationId = await scheduleNotification(
        todo._id,
        todo.title,
        todo.description || 'Don\'t forget about this task!',
        trigger
      );

      if (notificationId) {
        const updatedReminders = new Map(reminders);
        updatedReminders.set(todo._id, {
          notificationId,
          todoId: todo._id,
          title: todo.title,
          reminderTime: reminderTime.toISOString(),
          dueDate: todo.dueDate,
        });
        
        setReminders(updatedReminders);
        await saveReminders(updatedReminders);
        
        console.log(`Reminder scheduled for "${todo.title}" at ${reminderTime.toLocaleString()}`);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error scheduling reminder:', error);
      return false;
    }
  };

  const cancelReminder = async (todoId) => {
    try {
      const reminder = reminders.get(todoId);
      if (reminder) {
        await Notifications.cancelScheduledNotificationAsync(reminder.notificationId);
        
        const updatedReminders = new Map(reminders);
        updatedReminders.delete(todoId);
        setReminders(updatedReminders);
        await saveReminders(updatedReminders);
        
        console.log('Cancelled reminder for todo:', todoId);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error cancelling reminder:', error);
      return false;
    }
  };

  const updateReminder = async (todo) => {
    // Simply reschedule the reminder
    return await scheduleReminder(todo);
  };

  const cancelAllReminders = async () => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      setReminders(new Map());
      await AsyncStorage.removeItem('scheduled_reminders');
      console.log('All reminders cancelled');
      return true;
    } catch (error) {
      console.error('Error cancelling all reminders:', error);
      return false;
    }
  };

  const getScheduledReminders = async () => {
    try {
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      console.log('Scheduled notifications:', scheduledNotifications.length);
      return scheduledNotifications;
    } catch (error) {
      console.error('Error getting scheduled reminders:', error);
      return [];
    }
  };

  const hasPermission = async () => {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error checking notification permission:', error);
      return false;
    }
  };

  const requestPermission = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  };

  // Legacy compatibility functions
  const scheduleReminderNotification = scheduleReminder;
  const cancelNotification = cancelReminder;
  const cancelAllNotifications = cancelAllReminders;
  const updateSettings = saveSettings;

  const value = {
    expoPushToken,
    notification,
    reminders,
    settings,
    scheduleReminder,
    scheduleReminderNotification,
    cancelReminder,
    cancelNotification,
    updateReminder,
    cancelAllReminders,
    cancelAllNotifications,
    getScheduledReminders,
    hasPermission,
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
