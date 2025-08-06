import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Checkbox, Chip, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { formatRelativeDate, isOverdue, isDueToday } from '../utils/dateUtils';
import { useTodos } from '../context/TodoContext';

export default function TodoItem({ todo, onPress, compact = false }) {
  const theme = useTheme();
  const { toggleComplete } = useTodos();

  const handleToggle = async () => {
    await toggleComplete(todo._id);
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return theme.colors.priority.high;
      case 'medium':
        return theme.colors.priority.medium;
      case 'low':
        return theme.colors.priority.low;
      default:
        return theme.colors.onSurfaceVariant;
    }
  };

  const getCategoryColor = (category) => {
    return theme.colors.category[category] || theme.colors.onSurfaceVariant;
  };

  const getDueDateStyle = () => {
    if (!todo.dueDate) return null;
    
    if (isOverdue(new Date(todo.dueDate)) && !todo.completed) {
      return { color: theme.colors.error };
    }
    
    if (isDueToday(new Date(todo.dueDate))) {
      return { color: theme.colors.warning };
    }
    
    return { color: theme.colors.onSurfaceVariant };
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        compact && styles.compactContainer,
        { backgroundColor: 'transparent' }
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={styles.leftContent}>
          <Checkbox
            status={todo.completed ? 'checked' : 'unchecked'}
            onPress={handleToggle}
            color={theme.colors.primary}
          />
          
          <View style={styles.textContent}>
            <Text
              variant={compact ? 'bodyMedium' : 'titleMedium'}
              style={[
                styles.title,
                { color: theme.colors.onSurface },
                todo.completed && styles.completedText
              ]}
              numberOfLines={compact ? 1 : 2}
            >
              {todo.title}
            </Text>
            
            {!compact && todo.description && (
              <Text
                variant="bodySmall"
                style={[
                  styles.description,
                  { color: theme.colors.onSurfaceVariant },
                  todo.completed && styles.completedText
                ]}
                numberOfLines={1}
              >
                {todo.description}
              </Text>
            )}
            
            <View style={styles.metaInfo}>
              {todo.dueDate && (
                <View style={styles.dueDateContainer}>
                  <Icon 
                    name="clock-outline" 
                    size={14} 
                    color={getDueDateStyle()?.color || theme.colors.onSurfaceVariant} 
                  />
                  <Text
                    variant="bodySmall"
                    style={[
                      styles.dueDate,
                      getDueDateStyle(),
                      todo.completed && styles.completedText
                    ]}
                  >
                    {formatRelativeDate(todo.dueDate)}
                  </Text>
                </View>
              )}
              
              {!compact && (
                <View style={styles.chips}>
                  <Chip
                    compact
                    style={[styles.priorityChip, { backgroundColor: getPriorityColor(todo.priority) + '20' }]}
                    textStyle={[styles.chipText, { color: getPriorityColor(todo.priority) }]}
                  >
                    {todo.priority}
                  </Chip>
                  
                  <Chip
                    compact
                    style={[styles.categoryChip, { backgroundColor: getCategoryColor(todo.category) + '20' }]}
                    textStyle={[styles.chipText, { color: getCategoryColor(todo.category) }]}
                  >
                    {todo.category}
                  </Chip>
                </View>
              )}
            </View>
          </View>
        </View>
        
        <View style={styles.rightContent}>
          <View style={[styles.priorityIndicator, { backgroundColor: getPriorityColor(todo.priority) }]} />
          
          {todo.subtasks && todo.subtasks.length > 0 && (
            <View style={styles.subtaskIndicator}>
              <Icon name="format-list-bulleted" size={16} color={theme.colors.onSurfaceVariant} />
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {todo.subtasks.filter(st => st.completed).length}/{todo.subtasks.length}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  compactContainer: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  leftContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  textContent: {
    flex: 1,
    marginLeft: 8,
    marginBottom: 2,
  },
  title: {
    fontWeight: '500',
    lineHeight: 20,
  },
  description: {
    marginTop: 4,
    lineHeight: 16,
  },
  completedText: {
    textDecorationLine: 'line-through',
    opacity: 0.6,
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    flexWrap: 'wrap',
  },
  dueDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  dueDate: {
    marginLeft: 4,
    fontSize: 12,
  },
  chips: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priorityChip: {
    height: 24,
    marginRight: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryChip: {
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 10,
    fontWeight: '500',
    textAlign: 'center',
    marginTop:0,
  },
  rightContent: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  priorityIndicator: {
    width: 4,
    height: 20,
    borderRadius: 2,
    marginBottom: 4,
  },
  subtaskIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
});
