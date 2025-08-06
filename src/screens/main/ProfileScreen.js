import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
} from 'react-native';

import {
  Text,
  Surface,
  useTheme,
  List,
  Avatar,
  Button,
  TextInput,
  Switch,
  Divider,
  ActivityIndicator,
  IconButton,
  Card,
  Dialog,
  Portal,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import DatePickerModal from '../../components/DatePickerModal';

import { useAuth } from '../../context/AuthContext';
import { useTheme as useAppTheme } from '../../context/ThemeContext';
import { useTodos } from '../../context/TodoContext';
import { useNotifications } from '../../context/NotificationContext';
import { formatDateTime, formatAge, formatDate } from '../../utils/dateUtils';
import { apiRequest } from '../../utils/api';

export default function ProfileScreen({ navigation }) {
  const theme = useTheme();
  const { user, updateUser, updateAvatar, logout, loading, token } = useAuth();
  const { isDarkMode, toggleTheme } = useAppTheme();
  const { todos, stats, fetchStats } = useTodos();
  const { hasPermission, requestPermission } = useNotifications();

  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    dateOfBirth: user?.dateOfBirth || '',
  });
  const [uploading, setUploading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [birthdayData, setBirthdayData] = useState(null);
  const [loadingBirthday, setLoadingBirthday] = useState(false);
  const [showPrivacyPolicyDialog, setShowPrivacyPolicyDialog] = useState(false);
  const [showTermsOfServiceDialog, setShowTermsOfServiceDialog] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [showAboutDialog, setShowAboutDialog] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  // Check for birthday when component mounts
  useEffect(() => {
    checkBirthday();
    fetchStats();
  }, [user]);

  // Refresh stats when screen comes into focus
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchStats();
    });

    return unsubscribe;
  }, [navigation, fetchStats]);

  const checkBirthday = async () => {
    if (!user?.dateOfBirth || !token) return;
    
    setLoadingBirthday(true);
    try {
      const response = await apiRequest('/users/birthday', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.success) {
        setBirthdayData(response);
      }
    } catch (error) {
      console.error('Error checking birthday:', error);
    } finally {
      setLoadingBirthday(false);
    }
  };

  const profileStats = {
    totalTasks: stats?.total || 0,
    completedTasks: stats?.completed || 0,
    pendingTasks: stats?.pending || 0,
    joinDate: user?.createdAt ? new Date(user.createdAt) : new Date(),
  };

  const handleUpdateProfile = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }

    const result = await updateUser({
      name: formData.name.trim(),
      dateOfBirth: formData.dateOfBirth || null,
    });

    if (result.success) {
      setEditMode(false);
      Alert.alert('Success', 'Profile updated successfully');
    } else {
      Alert.alert('Error', result.message || 'Failed to update profile');
    }
  };

  const handleCancelEdit = () => {
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
    });
    setEditMode(false);
  };

  const handleImagePicker = async () => {
    try {
      // Check if ImagePicker is available and has the required methods
      if (!ImagePicker?.launchImageLibraryAsync || !ImagePicker?.requestMediaLibraryPermissionsAsync) {
        Alert.alert('Not Available', 'Image picker is not available in this environment. Please use a development build.');
        return;
      }

      // For Expo Go, we need to use a fallback approach
      const isExpoGo = __DEV__ && typeof __expo !== 'undefined';
      
      if (isExpoGo) {
        Alert.alert(
          'Feature Limited in Expo Go', 
          'Image picker functionality is limited in Expo Go. For full functionality, please use a development build or EAS Build.',
          [
            { text: 'OK', style: 'default' },
            { 
              text: 'Learn More', 
              onPress: () => console.log('Visit: https://docs.expo.dev/develop/development-builds/introduction/') 
            }
          ]
        );
        return;
      }

      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'We need camera roll permissions to change your profile picture.');
        return;
      }

      // Use a more compatible configuration for Expo Go
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images', // Use string instead of ImagePicker.MediaType.Images
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setUploading(true);
        try {
          // Upload the image to the backend
          const uploadResult = await updateAvatar(result.assets[0].uri);
          
          if (uploadResult.success) {
            Alert.alert('Success', 'Profile picture updated successfully!');
          } else {
            Alert.alert('Error', uploadResult.message || 'Failed to upload image');
          }
        } catch (error) {
          console.error('Upload error:', error);
          Alert.alert('Error', 'Failed to upload image to server');
        } finally {
          setUploading(false);
        }
      }
    } catch (error) {
      console.error('ImagePicker error:', error);
      Alert.alert('Error', 'Failed to access image picker. This feature requires a development build.');
    }
  };

  const handleLogout = () => {
    setShowLogoutDialog(true);
  };

  const confirmLogout = async () => {
    setShowLogoutDialog(false);
    const result = await logout();
    if (!result.success) {
      Alert.alert('Error', result.message || 'Failed to logout');
    }
  };

  const handleNotificationPermission = async () => {
    if (!hasPermission) {
      const granted = await requestPermission();
      if (!granted) {
        Alert.alert(
          'Permission Denied',
          'You can enable notifications later in your device settings.'
        );
      }
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Birthday Card */}
        {birthdayData?.isBirthday && (
          <Card style={[styles.birthdayCard, { backgroundColor: theme.colors.primaryContainer }]} elevation={3}>
            <Card.Content style={styles.birthdayContent}>
              <Text variant="headlineSmall" style={[styles.birthdayTitle, { color: theme.colors.onPrimaryContainer }]}>
                🎉 {birthdayData.message} 🎂
              </Text>
              <Text variant="bodyMedium" style={[styles.birthdaySubtitle, { color: theme.colors.onPrimaryContainer }]}>
                Hope you have a wonderful day filled with joy and happiness!
              </Text>
            </Card.Content>
          </Card>
        )}

        {/* Profile Header */}
        <Surface style={[styles.headerSection, { backgroundColor: theme.colors.surface }]} elevation={2}>
          <View style={styles.profileHeader}>
            <View style={styles.avatarContainer}>
              {user?.avatar && !avatarError ? (
                <Avatar.Image 
                  size={80} 
                  source={{ 
                    uri: user.avatar,
                    headers: {
                      'User-Agent': 'TodoApp/1.0'
                    }
                  }}
                  style={{
                    backgroundColor: theme.colors.surfaceVariant
                  }}
                  onError={() => {
                    // Fallback to error image if avatar loading fails
                    console.log('Avatar loading failed, using fallback');
                    setAvatarError(true);
                  }}
                />
              ) : user?.avatar && avatarError ? (
                <Avatar.Text 
                  size={80} 
                  label="E"
                  style={{
                    backgroundColor: theme.colors.error
                  }}
                />
              ) : (
                <Avatar.Text 
                  size={80} 
                  label={user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  style={{ backgroundColor: theme.colors.primary }}
                />
              )}
              
              {user?.provider === 'google' && (
                <View style={[styles.providerBadge, { backgroundColor: theme.colors.primary }]}>
                  <Icon name="google" size={12} color={theme.colors.onPrimary} />
                </View>
              )}
              
              <Button
                mode="outlined"
                onPress={handleImagePicker}
                style={styles.changePhotoButton}
                compact
                loading={uploading}
                disabled={uploading}
              >
                {user?.provider === 'google' ? 'Update Photo' : 'Change Photo'}
              </Button>
            </View>

            <View style={styles.profileInfo}>
              {editMode ? (
                <View style={styles.editForm}>
                  <TextInput
                    label="Name"
                    value={formData.name}
                    onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
                    mode="outlined"
                    style={styles.editInput}
                  />
                  
                  <View style={styles.datePickerContainer}>
                    <TextInput
                      label="Date of Birth"
                      value={formData.dateOfBirth ? new Date(formData.dateOfBirth).toLocaleDateString() : ''}
                      mode="outlined"
                      style={styles.editInput}
                      editable={false}
                      right={
                        <TextInput.Icon 
                          icon="calendar" 
                          onPress={() => setShowDatePicker(true)}
                        />
                      }
                    />
                    {formData.dateOfBirth && (
                      <IconButton
                        icon="close"
                        size={20}
                        onPress={() => setFormData(prev => ({ ...prev, dateOfBirth: '' }))}
                        style={styles.clearDateButton}
                      />
                    )}
                  </View>
                  <View style={styles.editActions}>
                    <Button
                      mode="outlined"
                      onPress={handleCancelEdit}
                      style={styles.editButton}
                      disabled={loading}
                    >
                      Cancel
                    </Button>
                    <Button
                      mode="contained"
                      onPress={handleUpdateProfile}
                      style={styles.editButton}
                      loading={loading}
                      disabled={loading}
                    >
                      Save
                    </Button>
                  </View>
                </View>
              ) : (
                <>
                  <Text variant="headlineSmall" style={[styles.userName, { color: theme.colors.onSurface }]}>
                    {user?.name || 'User'}
                  </Text>
                  <Text variant="bodyMedium" style={[styles.userEmail, { color: theme.colors.onSurfaceVariant }]}>
                    {user?.email || 'user@example.com'}
                  </Text>
                  {user?.provider === 'google' && (
                    <View style={styles.providerInfo}>
                      <Icon name="google" size={16} color={theme.colors.primary} />
                      <Text variant="bodySmall" style={[styles.providerText, { color: theme.colors.primary }]}>
                        Connected with Google
                      </Text>
                    </View>
                  )}
                  {user?.dateOfBirth && (
                    <View style={styles.birthdayContainer}>
                      <Text variant="bodyMedium" style={[styles.userBirthday, { color: theme.colors.onSurfaceVariant }]}>
                        🎂 Birthday: {formatDate(user.dateOfBirth)}
                      </Text>
                      <Text variant="bodyMedium" style={[styles.userAge, { color: theme.colors.primary }]}>
                        🎉 Age: {user.age || formatAge(user.dateOfBirth)}
                      </Text>
                      {birthdayData && !birthdayData.isBirthday && (
                        <Text variant="bodySmall" style={[styles.nextBirthday, { color: theme.colors.onSurfaceVariant }]}>
                          🎈 {birthdayData.message}
                        </Text>
                      )}
                    </View>
                  )}
                  <Text variant="bodySmall" style={[styles.joinDate, { color: theme.colors.onSurfaceVariant }]}>
                    Member since {formatDateTime(profileStats.joinDate, 'MMM YYYY')}
                  </Text>
                  <Button
                    mode="outlined"
                    onPress={() => setEditMode(true)}
                    style={styles.editProfileButton}
                    icon="pencil"
                  >
                    Edit Profile
                  </Button>
                </>
              )}
            </View>
          </View>
        </Surface>

        {/* Stats Section */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Your Statistics
          </Text>
          
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text variant="headlineMedium" style={[styles.statNumber, { color: theme.colors.primary }]}>
                {profileStats.totalTasks}
              </Text>
              <Text variant="bodyMedium" style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Total Tasks
              </Text>
            </View>
            
            <View style={styles.statItem}>
              <Text variant="headlineMedium" style={[styles.statNumber, { color: theme.colors.secondary }]}>
                {profileStats.completedTasks}
              </Text>
              <Text variant="bodyMedium" style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Completed
              </Text>
            </View>
            
            <View style={styles.statItem}>
              <Text variant="headlineMedium" style={[styles.statNumber, { color: theme.colors.tertiary }]}>
                {profileStats.pendingTasks}
              </Text>
              <Text variant="bodyMedium" style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                Pending
              </Text>
            </View>
          </View>
        </Surface>

        {/* Settings Section */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Preferences
          </Text>

          {/* Theme Toggle */}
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

          <Divider />

          {/* Notifications */}
          <List.Item
            title="Push Notifications"
            description={hasPermission ? "Notifications are enabled" : "Enable notifications for reminders"}
            left={(props) => <List.Icon {...props} icon="bell" />}
            right={() => (
              !hasPermission ? (
                <Button
                  mode="outlined"
                  onPress={handleNotificationPermission}
                  compact
                >
                  Enable
                </Button>
              ) : (
                <List.Icon icon="check" color={theme.colors.primary} />
              )
            )}
          />

          <Divider />

          {/* Settings Navigation */}
          <List.Item
            title="App Settings"
            description="Manage app preferences and data"
            left={(props) => <List.Icon {...props} icon="cog" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => navigation.navigate('Settings')}
          />
        </Surface>

        {/* Account Section */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Account
          </Text>

          <List.Item
            title="Privacy Policy"
            description="Your data privacy and security details"
            left={(props) => <List.Icon {...props} icon="shield-account" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => setShowPrivacyPolicyDialog(true)}
          />

          <Divider />

          <List.Item
            title="Terms of Service"
            description="App usage terms and conditions"
            left={(props) => <List.Icon {...props} icon="file-document" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => setShowTermsOfServiceDialog(true)}
          />

          <Divider />

          <List.Item
            title="About"
            description="App info and developer details"
            left={(props) => <List.Icon {...props} icon="information" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => setShowAboutDialog(true)}
          />
        </Surface>

        {/* Logout Section */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <List.Item
            title="Logout"
            description="Sign out of your account"
            left={(props) => <List.Icon {...props} icon="logout" color={theme.colors.error} />}
            titleStyle={{ color: theme.colors.error }}
            onPress={handleLogout}
          />
        </Surface>

        {/* Footer */}
        <View style={styles.footer}>
          <Text variant="bodySmall" style={[styles.footerText, { color: theme.colors.onSurfaceVariant }]}>
            Todo Task Management v1.0.0
          </Text>
          <Text variant="bodySmall" style={[styles.footerText, { color: theme.colors.primary, marginTop: 4 }]}>
            © 2025 Balavigneshwaran P
          </Text>
        </View>
      </ScrollView>
      
      {/* Privacy Policy Dialog */}
      <Portal>
        <Dialog
          visible={showPrivacyPolicyDialog}
          onDismiss={() => setShowPrivacyPolicyDialog(false)}
          style={{ borderRadius: 8 }}
        >
          <Dialog.Title style={{ color: theme.colors.primary }}>Privacy Policy</Dialog.Title>
          <Dialog.ScrollArea>
            <ScrollView style={{ maxHeight: 400 }}>
              <Text style={{ textAlign: 'left', lineHeight: 20 }}>
                <Text style={{ fontWeight: 'bold' }}>Your Privacy Matters to Us</Text>{'\n\n'}
                • All your tasks are stored securely on your device{'\n'}
                • No personal data is shared with third parties{'\n'}
                • We use industry-standard encryption for protection{'\n'}
                • Notifications are used only for task reminders{'\n\n'}
                <Text style={{ fontWeight: 'bold' }}>Developer:</Text> Balavigneshwaran P{'\n'}
                <Text style={{ fontWeight: 'bold' }}>Email:</Text> vh12305_cse22@velhightech.com{'\n'}
                <Text style={{ fontWeight: 'bold' }}>Institution:</Text> Pursuing CSE at Vel Tech High Tech Engineering College{'\n\n'}
                For complete privacy details, visit Settings {'>'}  About.
              </Text>
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button
              onPress={() => setShowPrivacyPolicyDialog(false)}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              mode="contained"
              style={{ borderRadius: 5 }}
            >
              Got It
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Terms of Service Dialog */}
      <Portal>
        <Dialog
          visible={showTermsOfServiceDialog}
          onDismiss={() => setShowTermsOfServiceDialog(false)}
          style={{ borderRadius: 8 }}
        >
          <Dialog.Title style={{ color: theme.colors.primary }}>Terms of Service</Dialog.Title>
          <Dialog.ScrollArea>
            <ScrollView style={{ maxHeight: 400 }}>
              <Text style={{ textAlign: 'left', lineHeight: 20 }}>
                <Text style={{ fontWeight: 'bold' }}>Usage Terms & Conditions</Text>{'\n\n'}
                • App provided "as is" for personal task management{'\n'}
                • Users responsible for their own data backup{'\n'}
                • Developed by Balavigneshwaran P (CSE Student Developer){'\n'}
                • This is my first mobile application project{'\n'}
                • All rights reserved to the developer{'\n\n'}
                <Text style={{ fontWeight: 'bold' }}>Contact & Support:</Text>{'\n'}
                <Text style={{ fontWeight: 'bold' }}>Email:</Text> vh12305_cse22@velhightech.com{'\n'}
                <Text style={{ fontWeight: 'bold' }}>Web:</Text> Search "balavigneshwaranp.me" on Google{'\n\n'}
                For detailed terms, visit Settings {'>'}  About.
              </Text>
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button
              onPress={() => setShowTermsOfServiceDialog(false)}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              mode="contained"
              style={{ borderRadius: 5 }}
            >
              I Agree
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* About Dialog */}
      <Portal>
        <Dialog
          visible={showAboutDialog}
          onDismiss={() => setShowAboutDialog(false)}
          style={{ borderRadius: 8 }}
        >
          <Dialog.Title style={{ color: theme.colors.primary }}>About This App</Dialog.Title>
          <Dialog.ScrollArea>
            <ScrollView style={{ maxHeight: 400 }}>
              <Text style={{ textAlign: 'left', lineHeight: 20 }}>
                <Text style={{ fontWeight: 'bold' }}>📱 TODO TASK MANAGEMENT v1.0.0</Text>{'\n'}
                Release: August 2025{'\n\n'}
                <Text style={{ fontWeight: 'bold' }}>👨‍💻 CREATED BY:</Text>{'\n'}
                Balavigneshwaran P{'\n'}
                Full Stack Developer{'\n'}
                Pursuing CSE at Vel Tech High Tech Engineering College{'\n\n'}
                <Text style={{ fontWeight: 'bold' }}>🎯 MY FIRST MOBILE APP:</Text>{'\n'}
                Built with React Native, Express.js & MongoDB{'\n\n'}
                <Text style={{ fontWeight: 'bold' }}>🔗 FIND ME:</Text>{'\n'}
                Search "balavigneshwaranp.me" on Google{'\n\n'}
                Thank you for using my app! 🚀
              </Text>
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button
              onPress={() => setShowAboutDialog(false)}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              mode="contained"
              style={{ borderRadius: 5 }}
            >
              Cool!
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Logout Confirmation Dialog */}
      <Portal>
        <Dialog
          visible={showLogoutDialog}
          onDismiss={() => setShowLogoutDialog(false)}
          style={{ borderRadius: 8 }}
        >
          <Dialog.Title style={{ color: theme.colors.error }}>Logout</Dialog.Title>
          <Dialog.Content>
            <Text style={{ textAlign: 'left', lineHeight: 20 }}>
              Are you sure you want to logout?
            </Text>
          </Dialog.Content>
          <Dialog.Actions style={{ justifyContent: 'space-between', paddingHorizontal: 16 }}>
            <Button
              onPress={() => setShowLogoutDialog(false)}
              buttonColor={theme.colors.onPrimary}
              textColor={theme.colors.primary}
              mode="contained"
              style={[{ borderRadius: 5, flex: 1, marginRight: 8, borderColor: theme.colors.primary, borderWidth: 1 }]}
            >
              Cancel
            </Button>
            <Button
              onPress={confirmLogout}
              buttonColor={theme.colors.error}
              textColor={theme.colors.onError}
              mode="contained"
              style={{ borderRadius: 5, flex: 1, marginLeft: 8 }}
            >
              Logout
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
      {/* Date Picker Modal */}
      {showDatePicker && (
        <DatePickerModal
          isVisible={showDatePicker}
          mode="date"
          onConfirm={(date) => {
            setFormData(prev => ({ ...prev, dateOfBirth: date.toISOString() }));
            setShowDatePicker(false);
          }}
          onCancel={() => setShowDatePicker(false)}
          maximumDate={new Date()}
          value={formData.dateOfBirth ? new Date(formData.dateOfBirth) : new Date()}
        />
      )}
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
  birthdayCard: {
    margin: 16,
    borderRadius: 16,
  },
  birthdayContent: {
    alignItems: 'center',
    padding: 8,
  },
  birthdayTitle: {
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  birthdaySubtitle: {
    textAlign: 'center',
    fontStyle: 'italic',
  },
  headerSection: {
    margin: 16,
    borderRadius: 16,
    padding: 20,
  },
  profileHeader: {
    alignItems: 'center',
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 16,
    position: 'relative',
  },
  providerBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  providerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  providerText: {
    marginLeft: 4,
    fontSize: 12,
  },
  changePhotoButton: {
    marginTop: 8,
  },
  profileInfo: {
    alignItems: 'center',
    width: '100%',
  },
  userName: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  userEmail: {
    marginBottom: 4,
  },
  joinDate: {
    marginBottom: 16,
  },
  editProfileButton: {
    marginTop: 8,
  },
  editForm: {
    width: '100%',
  },
  editInput: {
    marginBottom: 16,
  },
  datePickerContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  clearDateButton: {
    position: 'absolute',
    right: 40,
    top: 8,
  },
  userBirthday: {
    marginBottom: 4,
  },
  birthdayContainer: {
    marginBottom: 8,
  },
  userAge: {
    marginBottom: 4,
    fontWeight: '600',
  },
  nextBirthday: {
    marginTop: 4,
    fontStyle: 'italic',
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  editButton: {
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
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    padding: 20,
  },
  footerText: {
    fontSize: 12,
  },
});