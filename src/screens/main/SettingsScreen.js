import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Share,
  Platform,
} from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  List,
  Switch,
  RadioButton,
  Button,
  Divider,
  Dialog,
  Portal,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { useTheme as useAppTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/NotificationContext';
import { useTodos } from '../../context/TodoContext';

const NOTIFICATION_TIMES = [
  { label: '5 minutes before', value: 5 },
  { label: '15 minutes before', value: 15 },
  { label: '30 minutes before', value: 30 },
  { label: '1 hour before', value: 60 },
  { label: '1 day before', value: 1440 },
];

const SORT_OPTIONS = [
  { label: 'Created Date (Newest First)', value: 'createdAt_desc' },
  { label: 'Created Date (Oldest First)', value: 'createdAt_asc' },
  { label: 'Title (A-Z)', value: 'title_asc' },
  { label: 'Title (Z-A)', value: 'title_desc' },
  { label: 'Due Date (Nearest First)', value: 'dueDate_asc' },
  { label: 'Priority (High to Low)', value: 'priority_desc' },
];

export default function SettingsScreen() {
  const theme = useTheme();
  const { isDarkMode, toggleTheme } = useAppTheme();
  const { hasPermission, settings: notificationSettings, updateSettings } = useNotifications();
  const { todos, clearAllTodos, importTodos } = useTodos();

  const [settings, setSettings] = useState({
    defaultNotificationTime: 15,
    defaultSort: 'createdAt_desc',
    showCompletedTasks: true,
    enableSounds: true,
    enableVibration: true,
    autoDeleteCompleted: false,
    autoDeleteDays: 30,
    ...notificationSettings,
  });

  const [showNotificationDialog, setShowNotificationDialog] = useState(false);
  const [showSortDialog, setShowSortDialog] = useState(false);
  const [showClearDataDialog, setShowClearDataDialog] = useState(false);
  const [showDeveloperInfoDialog, setShowDeveloperInfoDialog] = useState(false);
  const [showPrivacyPolicyDialog, setShowPrivacyPolicyDialog] = useState(false);
  const [showTermsOfServiceDialog, setShowTermsOfServiceDialog] = useState(false);
  const [showAppVersionDialog, setShowAppVersionDialog] = useState(false);
  const [showImportConfirmDialog, setShowImportConfirmDialog] = useState(false);
  const [showExportConfirmDialog, setShowExportConfirmDialog] = useState(false);
  const [importData, setImportData] = useState(null);

  const handleSettingChange = async (key, value) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    
    // Save to AsyncStorage
    try {
      await AsyncStorage.setItem('app_settings', JSON.stringify(newSettings));
      
      // Update notification settings if relevant
      if (['defaultNotificationTime', 'enableSounds', 'enableVibration'].includes(key)) {
        await updateSettings(newSettings);
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'Failed to save settings');
    }
  };

  const handleClearAllData = async () => {
    const result = await clearAllTodos();
    if (result.success) {
      Alert.alert('Success', 'All data has been cleared');
    } else {
      Alert.alert('Error', result.message || 'Failed to clear data');
    }
    setShowClearDataDialog(false);
  };

  const handleExportData = async () => {
    try {
      if (!todos || todos.length === 0) {
        Alert.alert('No Data', 'No todos found to export.');
        return;
      }

      // Show custom dialog instead of direct export
      setShowExportConfirmDialog(true);
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Error', 'Failed to export data. Please try again.');
    }
  };

  const handleExportContinue = async () => {
    try {
      // Create export data object
      const exportData = {
        exportDate: new Date().toISOString(),
        appVersion: '1.0.0',
        totalTodos: todos.length,
        todos: todos,
        settings: settings,
      };

      // Convert to JSON string
      const jsonData = JSON.stringify(exportData, null, 2);
      
      // Create filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
      const filename = `TodoApp_Backup_${timestamp}.json`;

      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      
      if (isAvailable) {
        // Save to temporary file
        const fileUri = `${FileSystem.documentDirectory}${filename}`;
        await FileSystem.writeAsStringAsync(fileUri, jsonData);
        
        // Share the file
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Export Todo Data',
        });
        
        Alert.alert('Success', 'Data exported successfully!');
      } else {
        // Fallback: use Share API
        await Share.share({
          message: jsonData,
          title: 'Todo App Data Export',
        });
      }
      
      // Close the dialog
      setShowExportConfirmDialog(false);
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Error', 'Failed to export data. Please try again.');
    }
  };

  const handleImportData = async () => {
    try {
      // Check if DocumentPicker is available
      if (!DocumentPicker?.getDocumentAsync) {
        Alert.alert('Not Available', 'File picker is not available in this environment.');
        return;
      }

      // Show custom dialog instead of Alert
      setShowImportConfirmDialog(true);
    } catch (error) {
      console.error('Import error:', error);
      Alert.alert('Error', 'Failed to import data. Please try again.');
    }
  };

  const handleImportContinue = async () => {
    try {
      // Open document picker
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      // Read the file
      const fileContent = await FileSystem.readAsStringAsync(result.assets[0].uri);
      const parsedImportData = JSON.parse(fileContent);

      // Validate import data structure
      if (!parsedImportData.todos || !Array.isArray(parsedImportData.todos)) {
        Alert.alert('Invalid File', 'The selected file is not a valid Todo App backup.');
        return;
      }

      // Set import data and show confirmation
      setImportData(parsedImportData);
      setShowImportConfirmDialog(false);
      
      // Show final confirmation dialog
      Alert.alert(
        'Confirm Import',
        `Found ${parsedImportData.todos.length} todos from ${parsedImportData.exportDate ? new Date(parsedImportData.exportDate).toLocaleDateString() : 'unknown date'}. This will replace all current data.`,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => setImportData(null) },
          {
            text: 'Import',
            style: 'destructive',
            onPress: async () => {
              try {
                // Import todos using context
                const result = await importTodos(parsedImportData.todos);
                
                if (result.success) {
                  // Import settings if available
                  if (parsedImportData.settings) {
                    setSettings(parsedImportData.settings);
                    await AsyncStorage.setItem('app_settings', JSON.stringify(parsedImportData.settings));
                  }
                  
                  Alert.alert('Success', `Successfully imported ${parsedImportData.todos.length} todos!`);
                } else {
                  Alert.alert('Error', result.message || 'Failed to import todos.');
                }
                setImportData(null);
              } catch (error) {
                console.error('Import error:', error);
                Alert.alert('Error', 'Failed to import data. Please try again.');
                setImportData(null);
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('File read error:', error);
      Alert.alert('Error', 'Failed to read the selected file. Please make sure it\'s a valid JSON file.');
    }
  };

  const getNotificationTimeLabel = (minutes) => {
    const option = NOTIFICATION_TIMES.find(t => t.value === minutes);
    return option?.label || `${minutes} minutes before`;
  };

  const getSortOptionLabel = (value) => {
    const option = SORT_OPTIONS.find(s => s.value === value);
    return option?.label || 'Created Date (Newest First)';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Appearance Section */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Appearance
          </Text>

          <List.Item
            title="Dark Mode"
            description="Switch between light and dark themes"
            left={(props) => <List.Icon {...props} icon="theme-light-dark" />}
            right={() => (
              <Switch
                value={isDarkMode}
                onValueChange={toggleTheme}
                thumbColor={isDarkMode ? theme.colors.primary : theme.colors.outline}
                trackColor={{ 
                  false: theme.colors.surfaceVariant, 
                  true: theme.colors.primaryContainer 
                }}
              />
            )}
          />
        </Surface>

        {/* Notifications Section */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Notifications
          </Text>

          <List.Item
            title="Push Notifications"
            description={hasPermission ? "Enabled" : "Disabled - tap to enable"}
            left={(props) => <List.Icon {...props} icon="bell" />}
            right={() => (
              <Text variant="bodySmall" style={{ color: hasPermission ? theme.colors.primary : theme.colors.error }}>
                {hasPermission ? 'ON' : 'OFF'}
              </Text>
            )}
            disabled={!hasPermission}
          />

          <Divider />

          <List.Item
            title="Default Reminder Time"
            description={getNotificationTimeLabel(settings.defaultNotificationTime)}
            left={(props) => <List.Icon {...props} icon="clock" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => setShowNotificationDialog(true)}
            disabled={!hasPermission}
          />

          <Divider />

          <List.Item
            title="Sound"
            description="Play sound for notifications"
            left={(props) => <List.Icon {...props} icon="volume-high" />}
            right={() => (
              <Switch
                value={settings.enableSounds}
                onValueChange={(value) => handleSettingChange('enableSounds', value)}
                thumbColor={settings.enableSounds ? theme.colors.primary : theme.colors.outline}
                trackColor={{ 
                  false: theme.colors.surfaceVariant, 
                  true: theme.colors.primaryContainer 
                }}
                disabled={!hasPermission}
              />
            )}
          />

          <Divider />

          <List.Item
            title="Vibration"
            description="Vibrate for notifications"
            left={(props) => <List.Icon {...props} icon="vibrate" />}
            right={() => (
              <Switch
                value={settings.enableVibration}
                onValueChange={(value) => handleSettingChange('enableVibration', value)}
                thumbColor={settings.enableVibration ? theme.colors.primary : theme.colors.outline}
                trackColor={{ 
                  false: theme.colors.surfaceVariant, 
                  true: theme.colors.primaryContainer 
                }}
                disabled={!hasPermission}
              />
            )}
          />
        </Surface>

        {/* Task Management Section */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Task Management
          </Text>

          <List.Item
            title="Default Sort Order"
            description={getSortOptionLabel(settings.defaultSort)}
            left={(props) => <List.Icon {...props} icon="sort" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => setShowSortDialog(true)}
          />

          <Divider />

          <List.Item
            title="Show Completed Tasks"
            description="Display completed tasks in task list"
            left={(props) => <List.Icon {...props} icon="check-circle" />}
            right={() => (
              <Switch
                value={settings.showCompletedTasks}
                onValueChange={(value) => handleSettingChange('showCompletedTasks', value)}
                thumbColor={settings.showCompletedTasks ? theme.colors.primary : theme.colors.outline}
                trackColor={{ 
                  false: theme.colors.surfaceVariant, 
                  true: theme.colors.primaryContainer 
                }}
              />
            )}
          />

          <Divider />

          <List.Item
            title="Auto-delete Completed Tasks"
            description={`Automatically delete completed tasks after ${settings.autoDeleteDays} days`}
            left={(props) => <List.Icon {...props} icon="delete-clock" />}
            right={() => (
              <Switch
                value={settings.autoDeleteCompleted}
                onValueChange={(value) => handleSettingChange('autoDeleteCompleted', value)}
                thumbColor={settings.autoDeleteCompleted ? theme.colors.primary : theme.colors.outline}
                trackColor={{ 
                  false: theme.colors.surfaceVariant, 
                  true: theme.colors.primaryContainer 
                }}
              />
            )}
          />

          {settings.autoDeleteCompleted && (
            <>
              <Divider />
              <View style={styles.sliderContainer}>
                <Text variant="bodyMedium" style={[styles.sliderLabel, { color: theme.colors.onSurface }]}>
                  Auto-delete after: {settings.autoDeleteDays} days
                </Text>
                <View style={styles.sliderButtons}>
                  <Button 
                    mode="outlined" 
                    compact
                    onPress={() => handleSettingChange('autoDeleteDays', Math.max(1, settings.autoDeleteDays - 1))}
                  >
                    -
                  </Button>
                  <Text variant="titleMedium" style={styles.sliderValue}>
                    {settings.autoDeleteDays}
                  </Text>
                  <Button 
                    mode="outlined" 
                    compact
                    onPress={() => handleSettingChange('autoDeleteDays', Math.min(90, settings.autoDeleteDays + 1))}
                  >
                    +
                  </Button>
                </View>
              </View>
            </>
          )}
        </Surface>

        {/* Data Management Section */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Data Management
          </Text>

          <List.Item
            title="Export Data"
            description="Export your tasks to a file"
            left={(props) => <List.Icon {...props} icon="export" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={handleExportData}
          />

          <Divider />

          <List.Item
            title="Import Data"
            description="Import tasks from a file"
            left={(props) => <List.Icon {...props} icon="import" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={handleImportData}
          />

          <Divider />

          <List.Item
            title="Clear All Data"
            description="Delete all tasks permanently"
            left={(props) => <List.Icon {...props} icon="delete-forever" color={theme.colors.error} />}
            titleStyle={{ color: theme.colors.error }}
            onPress={() => setShowClearDataDialog(true)}
          />
        </Surface>

        {/* About Section */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            About
          </Text>

          <List.Item
            title="App Version"
            description="v1.0.0&#10;Created by Balavigneshwaran P"
            left={(props) => <List.Icon {...props} icon="information" />}
            onPress={() => setShowAppVersionDialog(true)}
          />

          <Divider />

          <List.Item
            title="Privacy Policy"
            description="View our privacy policy"
            left={(props) => <List.Icon {...props} icon="shield-account" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => setShowPrivacyPolicyDialog(true)}
          />

          <Divider />

          <List.Item
            title="Terms of Service"
            description="View our terms of service"
            left={(props) => <List.Icon {...props} icon="file-document" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => setShowTermsOfServiceDialog(true)}
          />

          <Divider />

          <List.Item
            title="Developer Info"
            description="About the developer"
            left={(props) => <List.Icon {...props} icon="account-circle" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => setShowDeveloperInfoDialog(true)}
          />
        </Surface>
      </ScrollView>

      {/* Notification Time Dialog */}
      <Portal>
        <Dialog style={[styles.dialogContainer, { backgroundColor: theme.colors.surface }]} visible={showNotificationDialog} onDismiss={() => setShowNotificationDialog(false)}>
          <Dialog.Title style={[{ color: theme.colors.primary }]}>Default Reminder Time</Dialog.Title>
          <Dialog.Content>
            <RadioButton.Group
              onValueChange={(value) => handleSettingChange('defaultNotificationTime', parseInt(value))}
              value={settings.defaultNotificationTime.toString()}
            >
              {NOTIFICATION_TIMES.map((option) => (
                <RadioButton.Item
                  key={option.value}
                  label={option.label}
                  value={option.value.toString()}
                />
              ))}
            </RadioButton.Group>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowNotificationDialog(false)}>Done</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Sort Order Dialog */}
      <Portal>
        <Dialog style={[styles.dialogContainer, { backgroundColor: theme.colors.surface }]} visible={showSortDialog} onDismiss={() => setShowSortDialog(false)}>
          <Dialog.Title style={[{ color: theme.colors.primary }]}>Default Sort Order</Dialog.Title>
          <Dialog.Content>
            <RadioButton.Group
              onValueChange={(value) => handleSettingChange('defaultSort', value)}
              value={settings.defaultSort}
            >
              {SORT_OPTIONS.map((option) => (
                <RadioButton.Item
                  key={option.value}
                  label={option.label}
                  value={option.value}
                />
              ))}
            </RadioButton.Group>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowSortDialog(false)}>Done</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Clear Data Confirmation Dialog */}
      <Portal>
        <Dialog 
          visible={showClearDataDialog} 
          onDismiss={() => setShowClearDataDialog(false)}
          style={[styles.dialogContainer, { backgroundColor: theme.colors.surface }]}
        >
          <Dialog.Title style={[styles.dialogTitle, { color: theme.colors.primary }]}  >
            ⚠️ Clear All Data
          </Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text variant="bodyMedium" style={[styles.dialogText, { color: theme.colors.onSurface }]}>
              This will permanently delete all your tasks and cannot be undone. Are you sure you want to continue?
            </Text>
            {/* <Text variant="bodySmall" style={[styles.dialogSubtext, { color: theme.colors.onSurfaceVariant }]}>
              💡 Tip: Consider exporting your data first from Data Management section.
            </Text> */}
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            <Button 
              mode="outlined" 
              onPress={() => setShowClearDataDialog(false)}
              style={[styles.dialogButton, { borderColor: theme.colors.primary }]}
            >
              Cancel
            </Button>
            <Button 
              mode="contained" 
              onPress={handleClearAllData} 
              buttonColor={theme.colors.error}
              textColor={theme.colors.onError}
              style={styles.dialogButton}
            >
              Delete All
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Privacy Policy Dialog */}
      <Portal>
        <Dialog 
          visible={showPrivacyPolicyDialog} 
          onDismiss={() => setShowPrivacyPolicyDialog(false)}
          style={[styles.dialogContainer, { backgroundColor: theme.colors.surface }]}
        >
          <Dialog.Title style={[styles.dialogTitle, { color: theme.colors.primary }]}>
            🛡️ Privacy Policy
          </Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              <Text variant="bodyMedium" style={[styles.dialogText, { color: theme.colors.onSurface, textAlign: 'left' }]}>
                <Text style={{ fontWeight: 'bold' }}>Todo Task Management App Privacy Policy</Text>{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>1. DATA COLLECTION:</Text>{'\n'}
                • We collect only the data you provide (tasks, notes, reminders){'\n'}
                • All data is stored locally on your device{'\n'}
                • No personal information is transmitted to external servers{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>2. DATA USAGE:</Text>{'\n'}
                • Your data is used solely for app functionality{'\n'}
                • We do not share, sell, or distribute your data{'\n'}
                • Data remains private and secure on your device{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>3. DATA SECURITY:</Text>{'\n'}
                • All data is stored securely using device encryption{'\n'}
                • We implement industry-standard security practices{'\n'}
                • You have full control over your data{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>4. NOTIFICATIONS:</Text>{'\n'}
                • Notification permissions are used only for task reminders{'\n'}
                • You can disable notifications at any time{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>5. CONTACT INFORMATION:</Text>{'\n'}
                • Developer: Balavigneshwaran P{'\n'}
                • Email: vh12305_cse22@velhightech.com{'\n'}
                • Web: Search "balavigneshwaranp.me" on Google{'\n'}
                • Institution: Pursuing CSE at Vel Tech High Tech Engineering College{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>Last updated: August 2025</Text>
              </Text>
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            <Button 
              mode="contained" 
              onPress={() => setShowPrivacyPolicyDialog(false)}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              style={styles.dialogButton}
            >
              Understood
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Terms of Service Dialog */}
      <Portal>
        <Dialog 
          visible={showTermsOfServiceDialog} 
          onDismiss={() => setShowTermsOfServiceDialog(false)}
          style={[styles.dialogContainer, { backgroundColor: theme.colors.surface }]}
        >
          <Dialog.Title style={[styles.dialogTitle, { color: theme.colors.primary }]}>
            📄 Terms of Service
          </Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              <Text variant="bodyMedium" style={[styles.dialogText, { color: theme.colors.onSurface, textAlign: 'left' }]}>
                <Text style={{ fontWeight: 'bold' }}>Todo Task Management App Terms of Service</Text>{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>1. ACCEPTANCE OF TERMS:</Text>{'\n'}
                By using this app, you agree to these terms and conditions.{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>2. APP USAGE:</Text>{'\n'}
                • This app is provided "as is" for personal task management{'\n'}
                • Users are responsible for their own data backup{'\n'}
                • App usage should comply with local laws and regulations{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>3. INTELLECTUAL PROPERTY:</Text>{'\n'}
                • App developed by Balavigneshwaran P{'\n'}
                • Pursuing CSE at Vel Tech High Tech Engineering College{'\n'}
                • Full Stack Developer{'\n'}
                • This is the developer's first mobile application{'\n'}
                • All rights reserved to the developer{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>4. LIABILITY:</Text>{'\n'}
                • App provided without warranty of any kind{'\n'}
                • Developer not liable for data loss or damages{'\n'}
                • Users use the app at their own risk{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>5. MODIFICATIONS:</Text>{'\n'}
                • Terms may be updated without prior notice{'\n'}
                • Continued use constitutes acceptance of changes{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>6. CONTACT & SUPPORT:</Text>{'\n'}
                • Developer: Balavigneshwaran P{'\n'}
                • Email: vh12305_cse22@velhightech.com{'\n'}
                • Web: Search "balavigneshwaranp.me" on Google{'\n'}
                • Institution: Pursuing CSE at Vel Tech High Tech Engineering College{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>Last updated: August 2025</Text>
              </Text>
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            <Button 
              mode="contained" 
              onPress={() => setShowTermsOfServiceDialog(false)}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              style={styles.dialogButton}
            >
              I Agree
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* App Version Dialog */}
      <Portal>
        <Dialog 
          visible={showAppVersionDialog} 
          onDismiss={() => setShowAppVersionDialog(false)}
          style={[styles.dialogContainer, { backgroundColor: theme.colors.surface }]}
        >
          <Dialog.Title style={[styles.dialogTitle, { color: theme.colors.primary }]}>
            📱 App Information
          </Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              <Text variant="bodyMedium" style={[styles.dialogText, { color: theme.colors.onSurface, textAlign: 'left' }]}>
                <Text style={{ fontWeight: 'bold' }}>TODO TASK MANAGEMENT</Text>{'\n'}
                Version: 1.0.0{'\n'}
                Release: August 2025{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>👨‍💻 DEVELOPED BY:</Text>{'\n'}
                Balavigneshwaran P{'\n'}
                Full Stack Developer{'\n'}
                Pursuing CSE at Vel Tech High Tech Engineering College{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>🛠️ BUILT WITH:</Text>{'\n'}
                • React Native & Expo{'\n'}
                • Node.js & Express{'\n'}
                • MongoDB Database{'\n'}
                • Modern UI/UX Design{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>🔗 FIND THE DEVELOPER:</Text>{'\n'}
                Search "balavigneshwaranp.me" or "Balavigneshwaran P" on Google
              </Text>
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            <Button 
              mode="contained" 
              onPress={() => setShowAppVersionDialog(false)}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              style={styles.dialogButton}
            >
              Great!
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Developer Info Dialog */}
      <Portal>
        <Dialog 
          visible={showDeveloperInfoDialog} 
          onDismiss={() => setShowDeveloperInfoDialog(false)}
          style={[styles.dialogContainer, { backgroundColor: theme.colors.surface }]}
        >
          <Dialog.Title style={[styles.dialogTitle, { color: theme.colors.primary }]}>
            👨‍💻 Developer Information
          </Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              <Text variant="bodyMedium" style={[styles.dialogText, { color: theme.colors.onSurface, textAlign: 'left' }]}>
                <Text style={{ fontWeight: 'bold' }}>DEVELOPER DETAILS</Text>{'\n\n'}
                • Name: Balavigneshwaran P{'\n'}
                • Role: Full Stack Developer{'\n'}
                • Institution: Pursuing CSE at Vel Tech High Tech Engineering College{'\n'}
                • Specialization: Mobile & Web App Development{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>🔍 FIND ME ONLINE:</Text>{'\n'}
                • Search "balavigneshwaranp.me" on Google{'\n'}
                • Search "Balavigneshwaran P" for professional profiles{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>💡 ABOUT THIS APP:</Text>{'\n'}
                This Todo Task Management app was created as part of my journey in full-stack development, combining modern mobile technologies with intuitive user experience design.{'\n\n'}
                
                <Text style={{ fontWeight: 'bold' }}>🎓 ACADEMIC BACKGROUND:</Text>{'\n'}
                Currently pursuing CSE (Computer Science Engineering) at Vel Tech High Tech Engineering College, focusing on cutting-edge software development technologies.{'\n\n'}
                
                Thank you for using my app! 🚀
              </Text>
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            <Button 
              mode="contained" 
              onPress={() => setShowDeveloperInfoDialog(false)}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              style={styles.dialogButton}
            >
              Awesome!
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Export Confirmation Dialog */}
      <Portal>
        <Dialog 
          visible={showExportConfirmDialog} 
          onDismiss={() => setShowExportConfirmDialog(false)}
          style={[styles.dialogContainer, { backgroundColor: theme.colors.surface }]}
        >
          <Dialog.Title style={[styles.dialogTitle, { color: theme.colors.primary }]}>
            📤 Export Data
          </Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text variant="bodyMedium" style={[styles.dialogText, { color: theme.colors.onSurface }]}>
              Export all your todos and settings to a backup file. You can save it to your device or cloud storage.
            </Text>
            <Text variant="bodySmall" style={[styles.dialogSubtext, { color: theme.colors.onSurfaceVariant }]}>
              📊 Found {todos?.length || 0} todos to export
            </Text>
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            <Button 
              mode="outlined" 
              onPress={() => setShowExportConfirmDialog(false)}
              style={[styles.dialogButton, { borderColor: theme.colors.primary }]}
              textColor={theme.colors.primary}
            >
              Cancel
            </Button>
            <Button 
              mode="contained" 
              onPress={handleExportContinue}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              style={styles.dialogButton}
            >
              Export
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Import Confirmation Dialog */}
      <Portal>
        <Dialog 
          visible={showImportConfirmDialog} 
          onDismiss={() => setShowImportConfirmDialog(false)}
          style={[styles.dialogContainer, { backgroundColor: theme.colors.surface }]}
        >
          <Dialog.Title style={[styles.dialogTitle, { color: theme.colors.primary }]}>
            📥 Import Data
          </Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text variant="bodyMedium" style={[styles.dialogText, { color: theme.colors.onSurface }]}>
              This will replace all your current todos. Make sure to export your current data first if needed.
            </Text>
            <Text variant="bodySmall" style={[styles.dialogSubtext, { color: theme.colors.onSurfaceVariant }]}>
              💡 Tip: Consider exporting your data first from Data Management section.
            </Text>
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            <Button 
              mode="outlined" 
              onPress={() => setShowImportConfirmDialog(false)}
              style={[styles.dialogButton, { borderColor: theme.colors.primary }]}
              textColor={theme.colors.primary}
            >
              Cancel
            </Button>
            <Button 
              mode="contained" 
              onPress={handleImportContinue}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              style={styles.dialogButton}
            >
              Continue
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    margin: 16,
    marginTop: 8,
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sliderContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sliderLabel: {
    marginBottom: 12,
    textAlign: 'center',
  },
  sliderButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  sliderValue: {
    minWidth: 40,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  // Dialog Styles
  dialogContainer: {
    borderRadius: 8,
    margin: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  dialogTitle: {
    fontWeight: 'bold',
    fontSize: 18,
    textAlign: 'center',
    paddingBottom: 8,
  },
  dialogContent: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  dialogText: {
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 22,
  },
  dialogSubtext: {
    textAlign: 'center',
    fontStyle: 'italic',
    fontSize: 12,
  },
  dialogActions: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  dialogButton: {
    flex: 1,
    borderRadius: 5,
  },
});
