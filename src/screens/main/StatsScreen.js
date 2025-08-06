import React, { useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  Card,
  ProgressBar,
  Chip,
  List,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PieChart, BarChart } from 'react-native-chart-kit';

import { useTodos } from '../../context/TodoContext';
import { isOverdue, getDaysUntilDue } from '../../utils/dateUtils';

const screenWidth = Dimensions.get('window').width;

const CATEGORIES = [
  { value: 'personal', label: 'Personal', color: '#6200EE' },
  { value: 'work', label: 'Work', color: '#03DAC6' },
  { value: 'shopping', label: 'Shopping', color: '#FF9800' },
  { value: 'health', label: 'Health', color: '#F44336' },
  { value: 'education', label: 'Education', color: '#4CAF50' },
  { value: 'travel', label: 'Travel', color: '#2196F3' },
  { value: 'other', label: 'Other', color: '#9C27B0' },
];

const PRIORITIES = [
  { value: 'low', label: 'Low', color: '#4CAF50' },
  { value: 'medium', label: 'Medium', color: '#FF9800' },
  { value: 'high', label: 'High', color: '#F44336' },
];

export default function StatsScreen() {
  const theme = useTheme();
  const { todos } = useTodos();

  const stats = useMemo(() => {
    const totalTasks = todos.length;
    const completedTasks = todos.filter(todo => todo.completed).length;
    const pendingTasks = totalTasks - completedTasks;
    const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

    // Overdue tasks
    const overdueTasks = todos.filter(todo => 
      !todo.completed && todo.dueDate && isOverdue(new Date(todo.dueDate))
    ).length;

    // Due today/tomorrow
    const dueTodayTasks = todos.filter(todo => {
      if (!todo.dueDate || todo.completed) return false;
      const days = getDaysUntilDue(new Date(todo.dueDate));
      return days === 0;
    }).length;

    const dueTomorrowTasks = todos.filter(todo => {
      if (!todo.dueDate || todo.completed) return false;
      const days = getDaysUntilDue(new Date(todo.dueDate));
      return days === 1;
    }).length;

    // Category distribution
    const categoryStats = CATEGORIES.map(category => {
      const count = todos.filter(todo => todo.category === category.value).length;
      const completed = todos.filter(todo => 
        todo.category === category.value && todo.completed
      ).length;
      return {
        ...category,
        count,
        completed,
        pending: count - completed,
        completionRate: count > 0 ? (completed / count) * 100 : 0,
      };
    }).filter(stat => stat.count > 0);

    // Priority distribution
    const priorityStats = PRIORITIES.map(priority => {
      const count = todos.filter(todo => todo.priority === priority.value).length;
      const completed = todos.filter(todo => 
        todo.priority === priority.value && todo.completed
      ).length;
      return {
        ...priority,
        count,
        completed,
        pending: count - completed,
        completionRate: count > 0 ? (completed / count) * 100 : 0,
      };
    }).filter(stat => stat.count > 0);

    // Weekly progress (last 7 days)
    const weeklyProgress = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

      const completedOnDay = todos.filter(todo => {
        if (!todo.completed || !todo.updatedAt) return false;
        const updatedDate = new Date(todo.updatedAt);
        return updatedDate >= dayStart && updatedDate < dayEnd;
      }).length;

      weeklyProgress.push({
        date: dayStart,
        completed: completedOnDay,
        label: dayStart.toLocaleDateString('en', { weekday: 'short' }),
      });
    }

    return {
      totalTasks,
      completedTasks,
      pendingTasks,
      completionRate,
      overdueTasks,
      dueTodayTasks,
      dueTomorrowTasks,
      categoryStats,
      priorityStats,
      weeklyProgress,
    };
  }, [todos]);

  const chartConfig = {
    backgroundGradientFrom: theme.colors.surface,
    backgroundGradientTo: theme.colors.surface,
    color: (opacity = 1) => theme.colors.primary,
    strokeWidth: 2,
    barPercentage: 0.7,
    useShadowColorFromDataset: false,
  };

  const categoryPieData = stats.categoryStats.map((stat, index) => ({
    name: stat.label,
    count: stat.count,
    color: stat.color,
    legendFontColor: theme.colors.onSurface,
    legendFontSize: 12,
  }));

  const weeklyBarData = {
    labels: stats.weeklyProgress.map(day => day.label),
    datasets: [
      {
        data: stats.weeklyProgress.map(day => day.completed),
        color: (opacity = 1) => theme.colors.primary,
      },
    ],
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Overview Cards */}
        <View style={styles.overviewSection}>
          <View style={styles.cardRow}>
            <Card style={[styles.statCard, { backgroundColor: theme.colors.primaryContainer }]}>
              <Card.Content style={styles.statCardContent}>
                <Text variant="headlineMedium" style={[styles.statNumber, { color: theme.colors.onPrimaryContainer }]}>
                  {stats.totalTasks}
                </Text>
                <Text variant="bodyMedium" style={[styles.statLabel, { color: theme.colors.onPrimaryContainer }]}>
                  Total Tasks
                </Text>
              </Card.Content>
            </Card>

            <Card style={[styles.statCard, { backgroundColor: theme.colors.secondaryContainer }]}>
              <Card.Content style={styles.statCardContent}>
                <Text variant="headlineMedium" style={[styles.statNumber, { color: theme.colors.onSecondaryContainer }]}>
                  {stats.completedTasks}
                </Text>
                <Text variant="bodyMedium" style={[styles.statLabel, { color: theme.colors.onSecondaryContainer }]}>
                  Completed
                </Text>
              </Card.Content>
            </Card>
          </View>

          <View style={styles.cardRow}>
            <Card style={[styles.statCard, { backgroundColor: theme.colors.tertiaryContainer }]}>
              <Card.Content style={styles.statCardContent}>
                <Text variant="headlineMedium" style={[styles.statNumber, { color: theme.colors.onTertiaryContainer }]}>
                  {stats.pendingTasks}
                </Text>
                <Text variant="bodyMedium" style={[styles.statLabel, { color: theme.colors.onTertiaryContainer }]}>
                  Pending
                </Text>
              </Card.Content>
            </Card>

            <Card style={[styles.statCard, { backgroundColor: stats.overdueTasks > 0 ? theme.colors.errorContainer : theme.colors.surfaceVariant }]}>
              <Card.Content style={styles.statCardContent}>
                <Text variant="headlineMedium" style={[styles.statNumber, { color: stats.overdueTasks > 0 ? theme.colors.onErrorContainer : theme.colors.onSurfaceVariant }]}>
                  {stats.overdueTasks}
                </Text>
                <Text variant="bodyMedium" style={[styles.statLabel, { color: stats.overdueTasks > 0 ? theme.colors.onErrorContainer : theme.colors.onSurfaceVariant }]}>
                  Overdue
                </Text>
              </Card.Content>
            </Card>
          </View>
        </View>

        {/* Completion Rate */}
        <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={2}>
          <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Completion Rate
          </Text>
          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Text variant="headlineSmall" style={{ color: theme.colors.primary }}>
                {stats.completionRate.toFixed(1)}%
              </Text>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {stats.completedTasks} of {stats.totalTasks} tasks completed
              </Text>
            </View>
            <ProgressBar 
              progress={stats.completionRate / 100} 
              color={theme.colors.primary}
              style={styles.progressBar}
            />
          </View>
        </Surface>

        {/* Upcoming Tasks */}
        {(stats.dueTodayTasks > 0 || stats.dueTomorrowTasks > 0) && (
          <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={2}>
            <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Upcoming Tasks
            </Text>
            <View style={styles.upcomingTasks}>
              {stats.dueTodayTasks > 0 && (
                <Chip
                  icon="calendar-today"
                  style={[styles.upcomingChip, { backgroundColor: theme.colors.errorContainer }]}
                  textStyle={{ color: theme.colors.onErrorContainer }}
                >
                  {stats.dueTodayTasks} due today
                </Chip>
              )}
              {stats.dueTomorrowTasks > 0 && (
                <Chip
                  icon="tomorrow"
                  style={[styles.upcomingChip, { backgroundColor: theme.colors.tertiaryContainer }]}
                  textStyle={{ color: theme.colors.onTertiaryContainer }}
                >
                  {stats.dueTomorrowTasks} due tomorrow
                </Chip>
              )}
            </View>
          </Surface>
        )}

        {/* Weekly Progress */}
        {stats.weeklyProgress.some(day => day.completed > 0) && (
          <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={2}>
            <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Weekly Progress
            </Text>
            <Text variant="bodyMedium" style={[styles.sectionSubtitle, { color: theme.colors.onSurfaceVariant }]}>
              Tasks completed per day (last 7 days)
            </Text>
            <BarChart
              data={weeklyBarData}
              width={screenWidth - 64}
              height={200}
              chartConfig={chartConfig}
              style={styles.chart}
              yAxisSuffix=""
              yAxisInterval={1}
              fromZero={true}
            />
          </Surface>
        )}

        {/* Categories Distribution */}
        {categoryPieData.length > 0 && (
          <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={2}>
            <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Tasks by Category
            </Text>
            <PieChart
              data={categoryPieData}
              width={screenWidth - 64}
              height={200}
              chartConfig={chartConfig}
              accessor="count"
              backgroundColor="transparent"
              paddingLeft="15"
              style={styles.chart}
            />
            <View style={styles.categoryDetails}>
              {stats.categoryStats.map((stat, index) => (
                <List.Item
                  key={stat.value}
                  title={stat.label}
                  description={`${stat.completed}/${stat.count} completed (${stat.completionRate.toFixed(0)}%)`}
                  left={() => (
                    <View style={[styles.colorIndicator, { backgroundColor: stat.color }]} />
                  )}
                  right={() => (
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {stat.count}
                    </Text>
                  )}
                />
              ))}
            </View>
          </Surface>
        )}

        {/* Priority Distribution */}
        {stats.priorityStats.length > 0 && (
          <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={2}>
            <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Tasks by Priority
            </Text>
            <View style={styles.priorityStats}>
              {stats.priorityStats.map((stat, index) => (
                <View key={stat.value} style={styles.priorityStatItem}>
                  <View style={styles.priorityHeader}>
                    <View style={[styles.colorIndicator, { backgroundColor: stat.color }]} />
                    <Text variant="titleMedium" style={[styles.priorityLabel, { color: theme.colors.onSurface }]}>
                      {stat.label} Priority
                    </Text>
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                      {stat.count}
                    </Text>
                  </View>
                  <View style={styles.priorityProgress}>
                    <ProgressBar 
                      progress={stat.completionRate / 100} 
                      color={stat.color}
                      style={styles.priorityProgressBar}
                    />
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {stat.completionRate.toFixed(0)}%
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </Surface>
        )}

        {/* Empty State */}
        {stats.totalTasks === 0 && (
          <Surface style={[styles.section, { backgroundColor: theme.colors.surface }]} elevation={2}>
            <View style={styles.emptyState}>
              <Text variant="headlineSmall" style={[styles.emptyTitle, { color: theme.colors.onSurface }]}>
                No Tasks Yet
              </Text>
              <Text variant="bodyMedium" style={[styles.emptyMessage, { color: theme.colors.onSurfaceVariant }]}>
                Create your first task to see statistics and insights about your productivity.
              </Text>
            </View>
          </Surface>
        )}
      </ScrollView>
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
  overviewSection: {
    padding: 16,
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    marginHorizontal: 6,
    borderRadius: 16,
  },
  statCardContent: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  statNumber: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    textAlign: 'center',
  },
  section: {
    margin: 16,
    padding: 20,
    borderRadius: 16,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionSubtitle: {
    marginBottom: 16,
  },
  progressSection: {
    marginTop: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
  },
  upcomingTasks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  upcomingChip: {
    marginBottom: 4,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  categoryDetails: {
    marginTop: 8,
  },
  colorIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
    alignSelf: 'center',
  },
  priorityStats: {
    gap: 16,
  },
  priorityStatItem: {
    marginBottom: 8,
  },
  priorityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  priorityLabel: {
    flex: 1,
    marginLeft: 8,
  },
  priorityProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  priorityProgressBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyMessage: {
    textAlign: 'center',
    maxWidth: 280,
  },
});
