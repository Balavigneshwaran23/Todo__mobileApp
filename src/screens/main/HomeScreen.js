import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
} from 'react-native';

import {
  Text,
  Card,
  Button,
  FAB,
  useTheme,
  Surface,
  IconButton,
  Chip,
  Avatar,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { useAuth } from '../../context/AuthContext';
import { useTodos } from '../../context/TodoContext';
import { formatRelativeDate, isOverdue, isDueToday } from '../../utils/dateUtils';
import TodoItem from '../../components/TodoItem';

const { width } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  const theme = useTheme();
  const { user } = useAuth();
  const { todos, stats, loading, refreshTodos, fetchStats } = useTodos();
  const [refreshing, setRefreshing] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    refreshTodos();
    fetchStats();
  }, []);

  // Refresh stats when screen comes into focus
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchStats();
    });

    return unsubscribe;
  }, [navigation, fetchStats]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshTodos();
    await fetchStats();
    setRefreshing(false);
  };

  // Get recent todos (limit to 5)
  const recentTodos = todos.slice(0, 5);
  
  // Get today's todos
  const todayTodos = todos.filter(todo => 
    !todo.completed && todo.dueDate && isDueToday(new Date(todo.dueDate))
  );
  
  // Get overdue todos
  const overdueTodos = todos.filter(todo => 
    !todo.completed && todo.dueDate && isOverdue(new Date(todo.dueDate))
  );

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const StatsCard = ({ title, value, icon, color, onPress }) => (
    <Surface
      style={[styles.statsCard, { backgroundColor: theme.colors.surface }]}
      elevation={2}
    >
      <Button
        mode="text"
        onPress={onPress}
        contentStyle={styles.statsCardContent}
        style={styles.statsCardButton}
      >
        <View style={styles.statsCardInner}>
          <Icon name={icon} size={24} color={color} />
          <Text variant="headlineSmall" style={[styles.statsValue, { color }]}>
            {value}
          </Text>
          <Text variant="bodySmall" style={[styles.statsTitle, { color: theme.colors.onSurfaceVariant }]}>
            {title}
          </Text>
        </View>
      </Button>
    </Surface>
  );

  const QuickActionCard = ({ title, icon, color, onPress }) => (
    <Surface
      style={[styles.quickActionCard, { backgroundColor: theme.colors.surface }]}
      elevation={1}
    >
      <Button
        mode="text"
        onPress={onPress}
        contentStyle={styles.quickActionContent}
        style={styles.quickActionButton}
      >
        <View style={styles.quickActionInner}>
          <Icon name={icon} size={32} color={color} />
          <Text variant="bodyMedium" style={[styles.quickActionTitle, { color: theme.colors.onSurface }]}>
            {title}
          </Text>
        </View>
      </Button>
    </Surface>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text variant="headlineMedium" style={[styles.greeting, { color: theme.colors.onBackground }]}>
              {getGreeting()}
            </Text>
            <Text variant="titleMedium" style={[styles.userName, { color: theme.colors.primary }]}>
              {user?.name}
            </Text>
          </View>
          <View>
            <Button
              mode="text"
              onPress={() => navigation.navigate('Profile')}
              contentStyle={{ padding: 0 }}
            >
              {user?.avatar && !avatarError ? (
                <Avatar.Image 
                  size={40} 
                  source={{ 
                    uri: user.avatar,
                    headers: { 'User-Agent': 'TodoApp/1.0' }
                  }}
                  onError={() => {
                    console.log('HomeScreen avatar loading failed, using fallback');
                    setAvatarError(true);
                  }}
                />
              ) : user?.avatar && avatarError ? (
                <Avatar.Text 
                  size={40} 
                  label="E"
                  style={{ backgroundColor: theme.colors.error }}
                />
              ) : (
                <Avatar.Text 
                  size={40} 
                  label={user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  style={{ backgroundColor: theme.colors.primary }}
                />
              )}
            </Button>
          </View>
        </View>

        {/* Stats Overview */}
        <View style={styles.section}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
            Overview
          </Text>
          <View style={styles.statsContainer}>
            <StatsCard
              title="Total Tasks"
              value={stats?.total || 0}
              icon="clipboard-list"
              color={theme.colors.primary}
              onPress={() => navigation.navigate('Todos')}
            />
            <StatsCard
              title="Completed"
              value={stats?.completed || 0}
              icon="check-circle"
              color={theme.colors.success}
              onPress={() => navigation.navigate('Todos', { filter: { completed: true } })}
            />
            <StatsCard
              title="Pending"
              value={stats?.pending || 0}
              icon="clock-outline"
              color={theme.colors.warning}
              onPress={() => navigation.navigate('Todos', { filter: { completed: false } })}
            />
            <StatsCard
              title="Overdue"
              value={stats?.overdue || 0}
              icon="alert"
              color={theme.colors.error}
              onPress={() => navigation.navigate('Todos', { filter: { overdue: true } })}
            />
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
            Quick Actions
          </Text>
          <View style={styles.quickActionsContainer}>
            <QuickActionCard
              title="Add Task"
              icon="plus-circle"
              color={theme.colors.primary}
              onPress={() => navigation.navigate('AddTodo')}
            />
            <QuickActionCard
              title="View All"
              icon="format-list-bulleted"
              color={theme.colors.secondary}
              onPress={() => navigation.navigate('Todos')}
            />
            <QuickActionCard
              title="Statistics"
              icon="chart-bar"
              color={theme.colors.tertiary}
              onPress={() => navigation.navigate('Stats')}
            />
          </View>
        </View>

        {/* Urgent Tasks */}
        {(overdueTodos.length > 0 || todayTodos.length > 0) && (
          <View style={styles.section}>
            <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
              Urgent Tasks
            </Text>
            
            {overdueTodos.length > 0 && (
              <Card style={[styles.urgentCard, { backgroundColor: theme.colors.errorContainer }]}>
                <Card.Content>
                  <View style={styles.urgentHeader}>
                    <Icon name="alert" size={20} color={theme.colors.error} />
                    <Text variant="titleMedium" style={[styles.urgentTitle, { color: theme.colors.error }]}>
                      Overdue ({overdueTodos.length})
                    </Text>
                  </View>
                  {overdueTodos.slice(0, 3).map(todo => (
                    <TodoItem
                      key={todo._id}
                      todo={todo}
                      onPress={() => navigation.navigate('TodoDetail', { todoId: todo._id })}
                      compact
                    />
                  ))}
                  {overdueTodos.length > 3 && (
                    <Button
                      mode="text"
                      onPress={() => navigation.navigate('Todos', { filter: { overdue: true } })}
                      style={styles.viewMoreButton}
                    >
                      View All Overdue Tasks
                    </Button>
                  )}
                </Card.Content>
              </Card>
            )}

            {todayTodos.length > 0 && (
              <Card style={[styles.urgentCard, { backgroundColor: theme.colors.surface }]}>
                <Card.Content>
                  <View style={styles.urgentHeader}>
                    <Icon name="calendar-today" size={20} color={theme.colors.primary} />
                    <Text variant="titleMedium" style={[styles.urgentTitle, { color: theme.colors.onSurface }]}>
                      Due Today ({todayTodos.length})
                    </Text>
                  </View>
                  {todayTodos.slice(0, 3).map(todo => (
                    <TodoItem
                      key={todo._id}
                      todo={todo}
                      onPress={() => navigation.navigate('TodoDetail', { todoId: todo._id })}
                      compact
                    />
                  ))}
                  {todayTodos.length > 3 && (
                    <Button
                      mode="text"
                      onPress={() => navigation.navigate('Todos', { filter: { dueDate: 'today' } })}
                      style={styles.viewMoreButton}
                    >
                      View All Today's Tasks
                    </Button>
                  )}
                </Card.Content>
              </Card>
            )}
          </View>
        )}

        {/* Recent Tasks */}
        {recentTodos.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
                Recent Tasks
              </Text>
              <Button
                mode="text"
                onPress={() => navigation.navigate('Todos')}
                compact
              >
                View All
              </Button>
            </View>
            <Card style={[styles.recentCard, { backgroundColor: theme.colors.surface }]}>
              <Card.Content>
                {recentTodos.map((todo, index) => (
                  <View key={todo._id}>
                    <TodoItem
                      todo={todo}
                      onPress={() => navigation.navigate('TodoDetail', { todoId: todo._id })}
                      compact
                    />
                    {index < recentTodos.length - 1 && (
                      <View style={[styles.divider, { backgroundColor: theme.colors.outline }]} />
                    )}
                  </View>
                ))}
              </Card.Content>
            </Card>
          </View>
        )}

        {todos.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Icon name="clipboard-list" size={80} color={theme.colors.onSurfaceVariant} />
            <Text variant="headlineSmall" style={[styles.emptyTitle, { color: theme.colors.onSurfaceVariant }]}>
              No tasks yet
            </Text>
            <Text variant="bodyMedium" style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              Create your first task to get started with organizing your day
            </Text>
            <Button
              mode="contained"
              onPress={() => navigation.navigate('AddTodo')}
              style={styles.emptyButton}
              icon="plus"
            >
              Create First Task
            </Button>
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => navigation.navigate('AddTodo')}
      />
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 8,
  },
  greeting: {
    fontWeight: 'bold',
  },
  userName: {
    fontWeight: '500',
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statsCard: {
    width: (width - 48) / 2,
    marginBottom: 12,
    borderRadius: 12,
  },
  statsCardButton: {
    borderRadius: 12,
  },
  statsCardContent: {
    padding: 0,
  },
  statsCardInner: {
    alignItems: 'center',
    padding: 16,
  },
  statsValue: {
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 4,
  },
  statsTitle: {
    textAlign: 'center',
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickActionCard: {
    flex: 1,
    marginHorizontal: 4,
    borderRadius: 12,
  },
  quickActionButton: {
    borderRadius: 12,
  },
  quickActionContent: {
    padding: 0,
  },
  quickActionInner: {
    alignItems: 'center',
    padding: 16,
  },
  quickActionTitle: {
    marginTop: 8,
    textAlign: 'center',
    fontSize: 12,
  },
  urgentCard: {
    marginBottom: 12,
    borderRadius: 12,
  },
  urgentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  urgentTitle: {
    marginLeft: 8,
    fontWeight: '600',
  },
  viewMoreButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  recentCard: {
    borderRadius: 12,
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
    marginTop: 40,
  },
  emptyTitle: {
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    textAlign: 'center',
    marginBottom: 24,
    maxWidth: 280,
    lineHeight: 20,
  },
  emptyButton: {
    paddingHorizontal: 24,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});
