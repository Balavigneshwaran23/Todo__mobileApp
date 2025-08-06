import React, { useState, useEffect } from 'react';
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
  ActivityIndicator,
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

export default function EditTodoScreen({ route, navigation }) {
  const theme = useTheme();
  const { todoId } = route.params;
  const { todos, updateTodo, loading } = useTodos();
  const { 
    scheduleReminderNotification, 
    scheduleDueDateNotification,
    cancelNotifications 
  } = useNotifications();

  const [todo, setTodo] = useState(null);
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
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    const foundTodo = todos.find(t => t._id === todoId);
    if (foundTodo) {
      setTodo(foundTodo);
      setFormData({
        title: foundTodo.title || '',
        description: foundTodo.description || '',
        priority: foundTodo.priority || 'medium',
        category: foundTodo.category || 'personal',
        dueDate: foundTodo.dueDate ? new Date(foundTodo.dueDate) : null,
        reminder: foundTodo.reminder ? new Date(foundTodo.reminder) : null,
        tags: foundTodo.tags || [],
      });
    }
  }, [todos, todoId]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
    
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
      setHasChanges(true);
    }
    setTagInput('');
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
    setHasChanges(true);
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

    const result = await updateTodo(todoId, todoData);

    if (result.success) {
      // Cancel existing notifications
      await cancelNotifications(todoId);

      // Schedule new notifications if needed
      if (result.todo.reminder) {
        await scheduleReminderNotification(result.todo);
      }
      if (result.todo.dueDate) {
        await scheduleDueDateNotification(result.todo);
      }

      Alert.alert('Success', 'Task updated successfully!', [
        { text: 'OK', onPress: () => {
          if (navigation.canGoBack()) {
            navigation.goBack();
          } else {
            navigation.navigate('Home');
          }
        }}
      ]);
    } else {
      Alert.alert('Error', result.message || 'Failed to update task');
    }
  };

  const handleDiscard = () => {
    const navigateBack = () => {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('Home');
      }
    };

    if (hasChanges) {
      Alert.alert(
        'Discard Changes?',
        'You have unsaved changes. Are you sure you want to discard them?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: navigateBack },
        ]
      );
    } else {
      navigateBack();
    }
  };

  const getPriorityColor = (priority) => {
    const priorityConfig = PRIORITIES.find(p => p.value === priority);
    return priorityConfig?.color || theme.colors.onSurfaceVariant;
  };

  const getCategoryConfig = (category) => {
    return CATEGORIES.find(c => c.value === category) || CATEGORIES[0];
  };

  if (!todo) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurface }]}>
            Loading task...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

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
            <View style={styles.section}>
              <Text variant="bodyMedium" style={[styles.label, { color: theme.colors.onSurface }]}>
                Due Date
              </Text>
              <View style={styles.dateRow}>
                <Button
                  mode="outlined"
                  onPress={() => setShowDueDatePicker(true)}
                  style={styles.dateButton}
                  icon="calendar"
                >
                  {formData.dueDate ? formatDateTime(formData.dueDate) : 'Set Due Date'}
                </Button>
                {formData.dueDate && (
                  <IconButton
                    icon="close"
                    size={20}
                    onPress={() => handleInputChange('dueDate', null)}
                  />
                )}
              </View>
            </View>

            {/* Reminder */}
            <View style={styles.section}>
              <Text variant="bodyMedium" style={[styles.label, { color: theme.colors.onSurface }]}>
                Reminder
              </Text>
              <View style={styles.dateRow}>
                <Button
                  mode="outlined"
                  onPress={() => setShowReminderPicker(true)}
                  style={styles.dateButton}
                  icon="bell"
                  disabled={!formData.dueDate}
                >
                  {formData.reminder ? formatDateTime(formData.reminder) : 'Set Reminder'}
                </Button>
                {formData.reminder && (
                  <IconButton
                    icon="close"
                    size={20}
                    onPress={() => handleInputChange('reminder', null)}
                  />
                )}
              </View>
              {!formData.dueDate && (
                <Text variant="bodySmall" style={[styles.helperText, { color: theme.colors.onSurfaceVariant }]}>
                  Set a due date first to enable reminders
                </Text>
              )}
              {errors.reminder && (
                <Text variant="bodySmall" style={[styles.errorText, { color: theme.colors.error }]}>
                  {errors.reminder}
                </Text>
              )}
            </View>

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

            {/* Task Status Info */}
            {todo && (
              <View style={styles.statusInfo}>
                <Text variant="bodySmall" style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}>
                  Created: {formatDateTime(new Date(todo.createdAt))}
                </Text>
                {todo.updatedAt && (
                  <Text variant="bodySmall" style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}>
                    Last Updated: {formatDateTime(new Date(todo.updatedAt))}
                  </Text>
                )}
                <Text variant="bodySmall" style={[styles.infoText, { color: theme.colors.onSurfaceVariant }]}>
                  Status: {todo.completed ? 'Completed' : 'Pending'}
                </Text>
              </View>
            )}
          </Surface>
        </ScrollView>

        {/* Action Buttons */}
        <View style={[styles.actions, { backgroundColor: theme.colors.surface }]}>
          <Button
            mode="outlined"
            onPress={handleDiscard}
            style={styles.actionButton}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={handleSave}
            loading={loading}
            disabled={loading || !hasChanges}
            style={styles.actionButton}
          >
            Save Changes
          </Button>
        </View>
      </KeyboardAvoidingView>

      {/* Date Pickers */}
      <DatePicker
        modal
        open={showDueDatePicker}
        date={formData.dueDate || new Date()}
        onConfirm={(date) => {
          setShowDueDatePicker(false);
          handleInputChange('dueDate', date);
        }}
        onCancel={() => setShowDueDatePicker(false)}
        minimumDate={new Date()}
        mode="datetime"
        title="Select Due Date"
      />

      <DatePicker
        modal
        open={showReminderPicker}
        date={formData.reminder || formData.dueDate || new Date()}
        onConfirm={(date) => {
          setShowReminderPicker(false);
          handleInputChange('reminder', date);
        }}
        onCancel={() => setShowReminderPicker(false)}
        minimumDate={new Date()}
        maximumDate={formData.dueDate}
        mode="datetime"
        title="Select Reminder Time"
      />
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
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
  statusInfo: {
    marginTop: 16,
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 8,
  },
  infoText: {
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
