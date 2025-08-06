import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Share,
} from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  Chip,
  IconButton,
  Button,
  Divider,
  ActivityIndicator,
  List,
  Badge,
  Portal,
  Dialog,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTodos } from '../../context/TodoContext';
import { formatDateTime, formatRelativeTime, isOverdue, getDaysUntilDue } from '../../utils/dateUtils';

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
  { value: 'low', label: 'Low Priority', color: '#4CAF50', icon: 'flag' },
  { value: 'medium', label: 'Medium Priority', color: '#FF9800', icon: 'flag' },
  { value: 'high', label: 'High Priority', color: '#F44336', icon: 'flag' },
];

export default function TodoDetailScreen({ route, navigation }) {
  const theme = useTheme();
  const { todoId } = route.params;
  const { todos, toggleComplete, deleteTodo, loading } = useTodos();
  const [todo, setTodo] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    const foundTodo = todos.find(t => t._id === todoId);
    if (foundTodo) {
      setTodo(foundTodo);
    } else {
      // If todo not found, navigate back
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('Home');
      }
    }
  }, [todos, todoId, navigation]);

  const handleToggleComplete = async () => {
    const result = await toggleComplete(todoId);
    if (!result.success) {
      Alert.alert('Error', result.message || 'Failed to update task');
    }
  };

  const handleDelete = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    setShowDeleteDialog(false);
    const result = await deleteTodo(todoId);
    if (result.success) {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('Home');
      }
    } else {
      Alert.alert('Error', result.message || 'Failed to delete task');
    }
  };

  const handleEdit = () => {
    navigation.navigate('EditTodo', { todoId });
  };

  const handleShare = async () => {
    if (!todo) return;

    const shareMessage = `Task: ${todo.title}\n${todo.description ? `Description: ${todo.description}\n` : ''}${todo.dueDate ? `Due: ${formatDateTime(todo.dueDate)}\n` : ''}Priority: ${PRIORITIES.find(p => p.value === todo.priority)?.label || 'Medium'}\nCategory: ${CATEGORIES.find(c => c.value === todo.category)?.label || 'Personal'}${todo.tags.length > 0 ? `\nTags: ${todo.tags.join(', ')}` : ''}`;

    try {
      await Share.share({
        message: shareMessage,
        title: `Task: ${todo.title}`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const getPriorityConfig = (priority) => {
    return PRIORITIES.find(p => p.value === priority) || PRIORITIES[1];
  };

  const getCategoryConfig = (category) => {
    return CATEGORIES.find(c => c.value === category) || CATEGORIES[0];
  };

  const getDueDateStatus = () => {
    if (!todo?.dueDate) return null;

    const dueDate = new Date(todo.dueDate);
    const overdue = isOverdue(dueDate) && !todo.completed;
    const daysUntil = getDaysUntilDue(dueDate);

    if (overdue) {
      return {
        text: `Overdue by ${Math.abs(daysUntil)} day(s)`,
        color: theme.colors.error,
        icon: 'alert-circle',
      };
    } else if (daysUntil <= 1) {
      return {
        text: daysUntil === 0 ? 'Due today' : 'Due tomorrow',
        color: theme.colors.tertiary,
        icon: 'clock-alert',
      };
    } else if (daysUntil <= 7) {
      return {
        text: `Due in ${daysUntil} days`,
        color: theme.colors.secondary,
        icon: 'clock',
      };
    }

    return {
      text: `Due in ${daysUntil} days`,
      color: theme.colors.onSurfaceVariant,
      icon: 'calendar',
    };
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

  const priorityConfig = getPriorityConfig(todo.priority);
  const categoryConfig = getCategoryConfig(todo.category);
  const dueDateStatus = getDueDateStatus();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Surface style={[styles.headerSurface, { backgroundColor: theme.colors.surface }]} elevation={2}>
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <Text 
                variant="headlineSmall" 
                style={[
                  styles.title, 
                  { 
                    color: theme.colors.onSurface,
                    textDecorationLine: todo.completed ? 'line-through' : 'none',
                    opacity: todo.completed ? 0.7 : 1,
                  }
                ]}
              >
                {todo.title}
              </Text>
              <View style={styles.statusRow}>
                <Chip
                  icon={todo.completed ? 'check-circle' : 'circle-outline'}
                  style={[
                    styles.statusChip,
                    {
                      backgroundColor: todo.completed 
                        ? theme.colors.primaryContainer 
                        : theme.colors.surfaceVariant,
                    }
                  ]}
                  textStyle={{
                    color: todo.completed 
                      ? theme.colors.onPrimaryContainer 
                      : theme.colors.onSurfaceVariant,
                  }}
                >
                  {todo.completed ? 'Completed' : 'Pending'}
                </Chip>
              </View>
            </View>
            <View style={styles.headerActions}>
              <IconButton
                icon="pencil"
                size={24}
                onPress={handleEdit}
                iconColor={theme.colors.primary}
              />
              <IconButton
                icon="share"
                size={24}
                onPress={handleShare}
                iconColor={theme.colors.primary}
              />
            </View>
          </View>
        </Surface>

        {/* Description */}
        {todo.description && (
          <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
            <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Description
            </Text>
            <Text 
              variant="bodyMedium" 
              style={[styles.description, { color: theme.colors.onSurfaceVariant }]}
            >
              {todo.description}
            </Text>
          </Surface>
        )}

        {/* Task Details */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Task Details
          </Text>

          {/* Priority */}
          <List.Item
            title="Priority"
            description={priorityConfig.label}
            left={(props) => (
              <List.Icon 
                {...props} 
                icon={priorityConfig.icon} 
                color={priorityConfig.color}
              />
            )}
            right={() => (
              <Badge 
                style={{ backgroundColor: priorityConfig.color }}
              >
                {priorityConfig.value.toUpperCase()}
              </Badge>
            )}
          />

          <Divider />

          {/* Category */}
          <List.Item
            title="Category"
            description={categoryConfig.label}
            left={(props) => (
              <List.Icon 
                {...props} 
                icon={categoryConfig.icon} 
                color={theme.colors.primary}
              />
            )}
          />

          {/* Due Date */}
          {todo.dueDate && (
            <>
              <Divider />
              <List.Item
                title="Due Date"
                description={formatDateTime(new Date(todo.dueDate))}
                left={(props) => (
                  <List.Icon 
                    {...props} 
                    icon={dueDateStatus?.icon || 'calendar'} 
                    color={dueDateStatus?.color || theme.colors.primary}
                  />
                )}
                right={() => (
                  dueDateStatus && (
                    <Text 
                      variant="bodySmall" 
                      style={[styles.dueDateStatus, { color: dueDateStatus.color }]}
                    >
                      {dueDateStatus.text}
                    </Text>
                  )
                )}
              />
            </>
          )}

          {/* Reminder */}
          {todo.reminder && (
            <>
              <Divider />
              <List.Item
                title="Reminder"
                description={formatDateTime(new Date(todo.reminder))}
                left={(props) => (
                  <List.Icon 
                    {...props} 
                    icon="bell" 
                    color={theme.colors.secondary}
                  />
                )}
              />
            </>
          )}

          <Divider />

          {/* Created Date */}
          <List.Item
            title="Created"
            description={formatRelativeTime(new Date(todo.createdAt))}
            left={(props) => (
              <List.Icon 
                {...props} 
                icon="plus-circle" 
                color={theme.colors.onSurfaceVariant}
              />
            )}
          />

          {/* Updated Date */}
          {todo.updatedAt && todo.updatedAt !== todo.createdAt && (
            <>
              <Divider />
              <List.Item
                title="Last Updated"
                description={formatRelativeTime(new Date(todo.updatedAt))}
                left={(props) => (
                  <List.Icon 
                    {...props} 
                    icon="pencil-circle" 
                    color={theme.colors.onSurfaceVariant}
                  />
                )}
              />
            </>
          )}
        </Surface>

        {/* Tags */}
        {todo.tags.length > 0 && (
          <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
            <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Tags
            </Text>
            <View style={styles.tagsContainer}>
              {todo.tags.map((tag, index) => (
                <Chip
                  key={index}
                  style={[styles.tag, { backgroundColor: theme.colors.primaryContainer }]}
                  textStyle={{ color: theme.colors.onPrimaryContainer }}
                  icon="tag"
                >
                  {tag}
                </Chip>
              ))}
            </View>
          </Surface>
        )}

        {/* Action Buttons */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <View style={styles.actionButtons}>
            <Button
              mode="contained"
              onPress={handleToggleComplete}
              loading={loading}
              disabled={loading}
              style={[
                styles.actionButton,
                {
                  backgroundColor: todo.completed 
                    ? theme.colors.secondary 
                    : theme.colors.primary,
                }
              ]}
              icon={todo.completed ? 'undo' : 'check'}
            >
              {todo.completed ? 'Mark Incomplete' : 'Mark Complete'}
            </Button>

            <Button
              mode="outlined"
              onPress={handleDelete}
              disabled={loading}
              style={[styles.actionButton, styles.deleteButton]}
              textColor={theme.colors.error}
              icon="delete"
            >
              Delete Task
            </Button>
          </View>
          </Surface>
        </ScrollView>

        {/* Delete Confirmation Dialog */}
        <Portal>
          <Dialog
            visible={showDeleteDialog}
            onDismiss={() => setShowDeleteDialog(false)}
            style={{
              backgroundColor: theme.colors.surface,
              borderRadius: 16,
            }}
          >
            <Dialog.Title style={{ color: theme.colors.onSurface }}>
              Delete Task
            </Dialog.Title>
            <Dialog.Content>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                Are you sure you want to delete this task? This action cannot be undone.
              </Text>
            </Dialog.Content>
            <Dialog.Actions>
              <Button
                onPress={() => setShowDeleteDialog(false)}
                textColor={theme.colors.primary}
              >
                Cancel
              </Button>
              <Button
                onPress={handleDeleteConfirm}
                textColor={theme.colors.error}
              >
                Delete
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
  },
  headerSurface: {
    margin: 16,
    marginBottom: 8,
    borderRadius: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 20,
  },
  headerContent: {
    flex: 1,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusChip: {
    alignSelf: 'flex-start',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  section: {
    margin: 16,
    marginTop: 8,
    marginBottom: 8,
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    fontWeight: '600',
    marginBottom: 12,
  },
  description: {
    lineHeight: 20,
  },
  dueDateStatus: {
    fontWeight: '500',
    textAlign: 'right',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    marginRight: 8,
    marginBottom: 8,
  },
  actionButtons: {
    gap: 12,
  },
  actionButton: {
    marginBottom: 8,
  },
  deleteButton: {
    borderColor: 'rgba(244, 67, 54, 0.5)',
  },
});
