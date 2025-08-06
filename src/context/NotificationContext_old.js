import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Simplified notification context without expo-notifications for Expo Go compatibility
const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [reminders, setReminders] = useState(new Map());
  const [settings, setSettings] = useState({
    enableSounds: true,
    enableVibration: true,
    defaultReminderTime: 15,
  });

  useEffect(() => {
    loadSettings();
    // Load existing reminders from storage
    loadReminders();
  }, []);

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

  const loadReminders = async () => {
    try {
      const savedReminders = await AsyncStorage.getItem('scheduled_reminders');
      if (savedReminders) {
        const reminderMap = new Map(JSON.parse(savedReminders));
        setReminders(reminderMap);
      }
    } catch (error) {
      console.error('Error loading reminders:', error);
    }
  };

  const saveReminders = async (reminderMap) => {
    try {
      await AsyncStorage.setItem('scheduled_reminders', JSON.stringify([...reminderMap]));
    } catch (error) {
      console.error('Error saving reminders:', error);
    }
  };

  const updateSettings = async (newSettings) => {
    try {
      const updatedSettings = { ...settings, ...newSettings };
      setSettings(updatedSettings);
      await AsyncStorage.setItem('notification_settings', JSON.stringify(updatedSettings));
      return { success: true };
    } catch (error) {
      console.error('Error saving notification settings:', error);
      return { success: false, message: error.message };
    }
  };

  // Simple local reminder system using setTimeout
  const scheduleLocalReminder = (todo) => {
    if (!todo.reminder) return null;

    const reminderDate = new Date(todo.reminder);
    const now = new Date();
    const timeDiff = reminderDate.getTime() - now.getTime();

    if (timeDiff <= 0) {
      console.log('Reminder time is in the past, not scheduling');
      return null;
    }

    console.log(`Scheduling reminder for "${todo.title}" in ${Math.round(timeDiff / 1000)} seconds`);

    const timerId = setTimeout(() => {
      // Show alert as reminder
      Alert.alert(
        '🔔 Reminder',
        `Time to: ${todo.title}`,
        [
          { text: 'Dismiss', style: 'cancel' },
          { text: 'Mark Complete', onPress: () => console.log('Mark complete:', todo._id) }
        ],
        { cancelable: true }
      );

      // Remove from reminders map
      const newReminders = new Map(reminders);
      newReminders.delete(todo._id);
      setReminders(newReminders);
      saveReminders(newReminders);
    }, timeDiff);

    // Store reminder
    const newReminders = new Map(reminders);
    newReminders.set(todo._id, {
      timerId,
      todoTitle: todo.title,
      reminderTime: reminderDate.toISOString()
    });
    setReminders(newReminders);
    saveReminders(newReminders);

    return `local-${todo._id}`;
  };

  const cancelReminder = (todoId) => {
    const reminder = reminders.get(todoId);
    if (reminder) {
      clearTimeout(reminder.timerId);
      const newReminders = new Map(reminders);
      newReminders.delete(todoId);
      setReminders(newReminders);
      saveReminders(newReminders);
      console.log(`Cancelled reminder for todo: ${todoId}`);
    }
  };

  const cancelAllReminders = () => {
    reminders.forEach((reminder) => {
      clearTimeout(reminder.timerId);
    });
    setReminders(new Map());
    saveReminders(new Map());
    console.log('Cancelled all reminders');
  };

  // Legacy compatibility functions (return mock values)
  const scheduleNotification = async ({ title, body }) => {
    console.log('Mock notification scheduled:', title, body);
    return `mock-${Date.now()}`;
  };

  const scheduleReminderNotification = (todo) => {
    return scheduleLocalReminder(todo);
  };

  const scheduleDueDateNotification = (todo) => {
    if (!todo.dueDate) return null;
    
    const dueDate = new Date(todo.dueDate);
    const now = new Date();
    const timeDiff = dueDate.getTime() - now.getTime();
    const oneHour = 60 * 60 * 1000;

    if (timeDiff > oneHour) {
      // Schedule reminder 1 hour before due date
      const reminderTodo = {
        ...todo,
        reminder: new Date(dueDate.getTime() - oneHour).toISOString(),
        title: `Due Soon: ${todo.title}`
      };
      return scheduleLocalReminder(reminderTodo);
    } else if (timeDiff > 0) {
      // Due soon, show immediate alert
      Alert.alert(
        '⚠️ Due Soon',
        `Task "${todo.title}" is due soon!`,
        [{ text: 'OK' }]
      );
    }
    
    return null;
  };

  const cancelNotification = (notificationId) => {
    if (notificationId && notificationId.startsWith('local-')) {
      const todoId = notificationId.replace('local-', '');
      cancelReminder(todoId);
    }
  };

  const sendImmediateNotification = ({ title, body }) => {
    Alert.alert(title, body, [{ text: 'OK' }]);
    return Promise.resolve(`immediate-${Date.now()}`);
  };

  const getScheduledNotifications = () => {
    return Promise.resolve([...reminders.values()].map(r => ({
      identifier: r.todoTitle,
      content: { title: '🔔 Reminder', body: r.todoTitle },
      trigger: { date: r.reminderTime }
    })));
  };

  const value = {
    // Mock expo-notifications properties
    expoPushToken: null,
    notification: null,
    notificationPermission: 'granted', // Mock permission
    hasPermission: true, // Always true for local reminders
    settings,
    
    // Functional methods
    scheduleNotification,
    scheduleReminderNotification,
    scheduleDueDateNotification,
    cancelNotification,
    cancelAllNotifications: cancelAllReminders,
    sendImmediateNotification,
    getScheduledNotifications,
    requestPermission: () => Promise.resolve(true),
    updateSettings,
    
    // Additional info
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
