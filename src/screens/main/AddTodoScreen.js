import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Surface,
  useTheme,
  Chip,
  Menu,
  IconButton,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import CustomDateTimePicker from '../../components/DateTimePicker';

import { useTodos } from '../../context/TodoContext';
import { useNotifications } from '../../context/NotificationContext';
import { validateTodoTitle, validateTodoDescription } from '../../utils/validation';
import { formatDateTime } from '../../utils/dateUtils';

const CATEGORIES = [
  { value: 'personal', label: 'Personal', icon: 'account' },
  { value: 'work', label: 'Work', icon: 'briefcase' },
  { value: 'shopping', label: 'Shopping', icon: 'cart' },
  { value: 'health', label: 'Health', icon: 'heart' },
  { value: 'education', label: 'Education', icon: 'school' },
  { value: 'travel', label: 'Travel', icon: 'airplane' },
  { value: 'other', label: 'Other', icon: 'dots-horizontal' },
];

const PRIORITIES = [
  { value: 'low', label: 'Low Priority', color: '#4CAF50' },
  { value: 'medium', label: 'Medium Priority', color: '#FF9800' },
  { value: 'high', label: 'High Priority', color: '#F44336' },
];

export default function AddTodoScreen({ navigation }) {
  const theme = useTheme();
  const { addTodo, loading } = useTodos();
  const { scheduleReminderNotification, scheduleDueDateNotification } = useNotifications();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    category: 'personal',
    dueDate: null,
    reminder: null,
    tags: [],
  });

  const [errors, setErrors] = useState({});
  const [tagInput, setTagInput] = useState('');
  const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);
  const [priorityMenuVisible, setPriorityMenuVisible] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear field error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !formData.tags.includes(tag)) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tag]
      }));
    }
    setTagInput('');
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const validateForm = () => {
    const validationErrors = {};

    if (!validateTodoTitle(formData.title)) {
      validationErrors.title = 'Title is required and must be less than 200 characters';
    }

    if (!validateTodoDescription(formData.description)) {
      validationErrors.description = 'Description must be less than 1000 characters';
    }

    if (formData.reminder && formData.dueDate && formData.reminder > formData.dueDate) {
      validationErrors.reminder = 'Reminder must be before due date';
    }

    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    const todoData = {
      ...formData,
      title: formData.title.trim(),
      description: formData.description.trim(),
      tags: formData.tags.filter(tag => tag.trim()),
    };

    const result = await addTodo(todoData);

    if (result.success) {
      // Schedule notifications
      if (result.todo.reminder) {
        await scheduleReminderNotification(result.todo);
      }
      if (result.todo.dueDate) {
        await scheduleDueDateNotification(result.todo);
      }

      // Navigate to the appropriate screen after task creation
      // Check which tab/screen the user came from and return there
      const routes = navigation.getState()?.routes || [];
      const previousRoute = routes[routes.length - 2];
      
      if (previousRoute) {
        // Go back to previous screen (could be Home, Todos, etc.)
        navigation.goBack();
      } else {
        // If no previous route, navigate to Home by default
        navigation.navigate('Home');
      }
    } else {
      Alert.alert('Error', result.message || 'Failed to create task');
    }
  };

  const getPriorityColor = (priority) => {
    const priorityConfig = PRIORITIES.find(p => p.value === priority);
    return priorityConfig?.color || theme.colors.onSurfaceVariant;
  };

  const getCategoryConfig = (category) => {
    return CATEGORIES.find(c => c.value === category) || CATEGORIES[0];
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <Surface style={[styles.form, { backgroundColor: theme.colors.surface }]} elevation={2}>
            {/* Title */}
            <TextInput
              label="Task Title *"
              value={formData.title}
              onChangeText={(value) => handleInputChange('title', value)}
              mode="outlined"
              error={!!errors.title}
              style={styles.input}
              maxLength={200}
            />
            {errors.title && (
              <Text variant="bodySmall" style={[styles.errorText, { color: theme.colors.error }]}>
                {errors.title}
              </Text>
            )}

            {/* Description */}
            <TextInput
              label="Description"
              value={formData.description}
              onChangeText={(value) => handleInputChange('description', value)}
              mode="outlined"
              multiline
              numberOfLines={3}
              error={!!errors.description}
              style={styles.input}
              maxLength={1000}
            />
            {errors.description && (
              <Text variant="bodySmall" style={[styles.errorText, { color: theme.colors.error }]}>
                {errors.description}
              </Text>
            )}

            {/* Priority and Category Row */}
            <View style={styles.row}>
              <View style={styles.halfWidth}>
                <Text variant="bodyMedium" style={[styles.label, { color: theme.colors.onSurface }]}>
                  Priority
                </Text>
                <Menu
                  visible={priorityMenuVisible}
                  onDismiss={() => setPriorityMenuVisible(false)}
                  anchor={
                    <Button
                      mode="outlined"
                      onPress={() => setPriorityMenuVisible(true)}
                      style={styles.menuButton}
                      icon="flag"
                      contentStyle={styles.menuButtonContent}
                    >
                      <Text style={{ color: getPriorityColor(formData.priority) }}>
                        {PRIORITIES.find(p => p.value === formData.priority)?.label}
                      </Text>
                    </Button>
                  }
                >
                  {PRIORITIES.map(priority => (
                    <Menu.Item
                      key={priority.value}
                      onPress={() => {
                        handleInputChange('priority', priority.value);
                        setPriorityMenuVisible(false);
                      }}
                      title={priority.label}
                      titleStyle={{ color: priority.color }}
                      leadingIcon="flag"
                    />
                  ))}
                </Menu>
              </View>

              <View style={styles.halfWidth}>
                <Text variant="bodyMedium" style={[styles.label, { color: theme.colors.onSurface }]}>
                  Category
                </Text>
                <Menu
                  visible={categoryMenuVisible}
                  onDismiss={() => setCategoryMenuVisible(false)}
                  anchor={
                    <Button
                      mode="outlined"
                      onPress={() => setCategoryMenuVisible(true)}
                      style={styles.menuButton}
                      icon={getCategoryConfig(formData.category).icon}
                      contentStyle={styles.menuButtonContent}
                    >
                      {getCategoryConfig(formData.category).label}
                    </Button>
                  }
                >
                  {CATEGORIES.map(category => (
                    <Menu.Item
                      key={category.value}
                      onPress={() => {
                        handleInputChange('category', category.value);
                        setCategoryMenuVisible(false);
                      }}
                      title={category.label}
                      leadingIcon={category.icon}
                    />
                  ))}
                </Menu>
              </View>
            </View>

            {/* Due Date */}
            <CustomDateTimePicker
              date={formData.dueDate}
              onDateChange={(date) => handleInputChange('dueDate', date)}
              label="Due Date"
              minimumDate={new Date()}
              style={styles.datePickerContainer}
            />
            {formData.dueDate && (
              <Button
                mode="text"
                onPress={() => handleInputChange('dueDate', null)}
                icon="close"
                style={styles.clearButton}
              >
                Clear Due Date
              </Button>
            )}

            {/* Reminder */}
            {formData.dueDate ? (
              <>
                <CustomDateTimePicker
                  date={formData.reminder}
                  onDateChange={(date) => handleInputChange('reminder', date)}
                  label="Reminder"
                  minimumDate={new Date()}
                  style={styles.datePickerContainer}
                />
                {formData.reminder && (
                  <Button
                    mode="text"
                    onPress={() => handleInputChange('reminder', null)}
                    icon="close"
                    style={styles.clearButton}
                  >
                    Clear Reminder
                  </Button>
                )}
                {errors.reminder && (
                  <Text variant="bodySmall" style={[styles.errorText, { color: theme.colors.error }]}>
                    {errors.reminder}
                  </Text>
                )}
              </>
            ) : (
              <Surface style={[styles.datePickerContainer, { opacity: 0.6 }]} elevation={1}>
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 8 }}>
                  Reminder
                </Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  Set a due date first to enable reminders
                </Text>
              </Surface>
            )}

            {/* Tags */}
            <View style={styles.section}>
              <Text variant="bodyMedium" style={[styles.label, { color: theme.colors.onSurface }]}>
                Tags
              </Text>
              <View style={styles.tagInputRow}>
                <TextInput
                  value={tagInput}
                  onChangeText={setTagInput}
                  placeholder="Add tag..."
                  mode="outlined"
                  style={styles.tagInput}
                  onSubmitEditing={addTag}
                  returnKeyType="done"
                />
                <Button
                  mode="contained"
                  onPress={addTag}
                  disabled={!tagInput.trim()}
                  style={styles.addTagButton}
                  compact
                >
                  Add
                </Button>
              </View>
              
              {formData.tags.length > 0 && (
                <View style={styles.tagsContainer}>
                  {formData.tags.map((tag, index) => (
                    <Chip
                      key={index}
                      onClose={() => removeTag(tag)}
                      style={styles.tag}
                    >
                      {tag}
                    </Chip>
                  ))}
                </View>
              )}
            </View>
          </Surface>
        </ScrollView>

        {/* Action Buttons */}
        <View style={[styles.actions, { backgroundColor: theme.colors.surface }]}>
          <Button
            mode="outlined"
            onPress={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              } else {
                navigation.navigate('Home');
              }
            }}
            style={styles.actionButton}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={() => {
  handleSave(); 

  if (navigation.canGoBack()) {
    navigation.goBack(); 
  } else {
    navigation.navigate('Home'); 
  }
}}
            loading={loading}
            disabled={loading}
            style={styles.actionButton}
          >
            Create Task
          </Button>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  form: {
    margin: 16,
    padding: 20,
    borderRadius: 16,
  },
  input: {
    marginBottom: 8,
  },
  label: {
    marginBottom: 8,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  halfWidth: {
    flex: 1,
    marginHorizontal: 4,
  },
  section: {
    marginBottom: 16,
  },
  menuButton: {
    justifyContent: 'flex-start',
  },
  menuButtonContent: {
    justifyContent: 'flex-start',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateButton: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  tagInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tagInput: {
    flex: 1,
    marginRight: 8,
    height: 40,
  },
  addTagButton: {
    height: 40,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    marginRight: 8,
    marginBottom: 4,
  },
  helperText: {
    marginTop: 4,
    fontSize: 12,
  },
  errorText: {
    marginTop: 4,
    marginBottom: 8,
    fontSize: 12,
  },
  datePickerContainer: {
    marginVertical: 8,
  },
  clearButton: {
    alignSelf: 'flex-start',
    marginTop: -8,
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 8,
  },
});
