import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
} from 'react-native';
import {
  Text,
  FAB,
  Searchbar,
  Menu,
  Button,
  Surface,
  Chip,
  useTheme,
  IconButton,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { useTodos } from '../../context/TodoContext';
import TodoItem from '../../components/TodoItem';
import FilterModal from '../../components/FilterModal';

export default function TodoListScreen({ navigation, route }) {
  const theme = useTheme();
  const {
    todos,
    loading,
    filter,
    sort,
    search,
    setFilter,
    setSort,
    setSearch,
    refreshTodos,
    clearFilter,
  } = useTodos();

  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState(search);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);

  // Apply route params filter if provided
  useEffect(() => {
    if (route.params?.filter) {
      setFilter(route.params.filter);
    }
  }, [route.params]);

  useEffect(() => {
    refreshTodos();
  }, [filter, sort, search]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshTodos();
    setRefreshing(false);
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    setSearch(query);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearch('');
  };

  const hasActiveFilters = () => {
    return Object.values(filter).some(value => value !== null && value !== undefined);
  };

  const getActiveFilterCount = () => {
    return Object.values(filter).filter(value => value !== null && value !== undefined).length;
  };

  const getSortLabel = () => {
    switch (sort) {
      case 'title':
        return 'Title A-Z';
      case '-title':
        return 'Title Z-A';
      case 'createdAt':
        return 'Oldest First';
      case '-createdAt':
        return 'Newest First';
      case 'dueDate':
        return 'Due Date (Early)';
      case '-dueDate':
        return 'Due Date (Late)';
      case 'priority':
        return 'Priority (Low)';
      case '-priority':
        return 'Priority (High)';
      default:
        return 'Newest First';
    }
  };

  const renderTodoItem = ({ item }) => (
    <TodoItem
      todo={item}
      onPress={() => navigation.navigate('TodoDetail', { todoId: item._id })}
    />
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon 
        name={hasActiveFilters() ? 'filter-off' : 'clipboard-list'} 
        size={80} 
        color={theme.colors.onSurfaceVariant} 
      />
      <Text variant="headlineSmall" style={[styles.emptyTitle, { color: theme.colors.onSurfaceVariant }]}>
        {hasActiveFilters() ? 'No matching tasks' : 'No tasks yet'}
      </Text>
      <Text variant="bodyMedium" style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
        {hasActiveFilters() 
          ? 'Try adjusting your filters to see more tasks'
          : 'Create your first task to get started'
        }
      </Text>
      {hasActiveFilters() ? (
        <Button
          mode="outlined"
          onPress={() => {
            clearFilter();
            clearSearch();
          }}
          style={styles.emptyButton}
          icon="filter-off"
        >
          Clear Filters
        </Button>
      ) : (
        <Button
          mode="contained"
          onPress={() => navigation.navigate('AddTodo')}
          style={styles.emptyButton}
          icon="plus"
        >
          Create First Task
        </Button>
      )}
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      {/* Search Bar */}
      <Searchbar
        placeholder="Search tasks..."
        onChangeText={handleSearch}
        value={searchQuery}
        style={[styles.searchbar, { backgroundColor: theme.colors.surface }]}
        inputStyle={{ color: theme.colors.onSurface }}
        iconColor={theme.colors.onSurfaceVariant}
      />

      {/* Filter and Sort Controls */}
      <View style={styles.controls}>
        <View style={styles.filterControls}>
          <Button
            mode={hasActiveFilters() ? 'contained' : 'outlined'}
            onPress={() => setShowFilterModal(true)}
            style={styles.filterButton}
            icon="filter"
            compact
          >
            Filter {hasActiveFilters() && `(${getActiveFilterCount()})`}
          </Button>

          <Menu
            visible={menuVisible}
            onDismiss={() => setMenuVisible(false)}
            anchor={
              <Button
                mode="outlined"
                onPress={() => setMenuVisible(true)}
                style={styles.sortButton}
                icon="sort"
                compact
              >
                {getSortLabel()}
              </Button>
            }
          >
            <Menu.Item
              onPress={() => {
                setSort('-createdAt');
                setMenuVisible(false);
              }}
              title="Newest First"
              leadingIcon="calendar-clock"
            />
            <Menu.Item
              onPress={() => {
                setSort('createdAt');
                setMenuVisible(false);
              }}
              title="Oldest First"
              leadingIcon="history"
            />
            <Menu.Item
              onPress={() => {
                setSort('-priority');
                setMenuVisible(false);
              }}
              title="Priority (High)"
              leadingIcon="priority-high"
            />
            <Menu.Item
              onPress={() => {
                setSort('priority');
                setMenuVisible(false);
              }}
              title="Priority (Low)"
              leadingIcon="arrow-down"
            />
            <Menu.Item
              onPress={() => {
                setSort('dueDate');
                setMenuVisible(false);
              }}
              title="Due Date (Early)"
              leadingIcon="calendar"
            />
            <Menu.Item
              onPress={() => {
                setSort('-dueDate');
                setMenuVisible(false);
              }}
              title="Due Date (Late)"
              leadingIcon="calendar-alert"
            />
            <Menu.Item
              onPress={() => {
                setSort('title');
                setMenuVisible(false);
              }}
              title="Title A-Z"
              leadingIcon="sort-alphabetical-ascending"
            />
            <Menu.Item
              onPress={() => {
                setSort('-title');
                setMenuVisible(false);
              }}
              title="Title Z-A"
              leadingIcon="sort-alphabetical-descending"
            />
          </Menu>
        </View>

        {hasActiveFilters() && (
          <IconButton
            icon="filter-off"
            size={20}
            onPress={() => {
              clearFilter();
              clearSearch();
            }}
          />
        )}
      </View>

      {/* Active Filters Display */}
      {hasActiveFilters() && (
        <View style={styles.activeFilters}>
          {filter.completed !== null && (
            <Chip
              mode="outlined"
              onClose={() => setFilter({ ...filter, completed: null })}
              style={styles.filterChip}
            >
              {filter.completed ? 'Completed' : 'Pending'}
            </Chip>
          )}
          {filter.priority && (
            <Chip
              mode="outlined"
              onClose={() => setFilter({ ...filter, priority: null })}
              style={styles.filterChip}
            >
              {filter.priority} priority
            </Chip>
          )}
          {filter.category && (
            <Chip
              mode="outlined"
              onClose={() => setFilter({ ...filter, category: null })}
              style={styles.filterChip}
            >
              {filter.category}
            </Chip>
          )}
          {filter.dueDate && (
            <Chip
              mode="outlined"
              onClose={() => setFilter({ ...filter, dueDate: null })}
              style={styles.filterChip}
            >
              Due {filter.dueDate}
            </Chip>
          )}
        </View>
      )}

      {/* Results Count */}
      <View style={styles.resultsInfo}>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {todos.length} task{todos.length !== 1 ? 's' : ''}
          {hasActiveFilters() && ' found'}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={todos}
        renderItem={renderTodoItem}
        keyExtractor={(item) => item._id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={todos.length === 0 ? styles.emptyContainer : styles.container}
        showsVerticalScrollIndicator={false}
      />

      {/* Floating Action Button */}
      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => navigation.navigate('AddTodo')}
      />

      {/* Filter Modal */}
      <FilterModal
        visible={showFilterModal}
        onDismiss={() => setShowFilterModal(false)}
        currentFilter={filter}
        onApplyFilter={setFilter}
        onClearFilter={clearFilter}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
  },
  header: {
    padding: 16,
    paddingBottom: 8,
  },
  searchbar: {
    marginBottom: 16,
    elevation: 2,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  filterControls: {
    flexDirection: 'row',
    flex: 1,
  },
  filterButton: {
    marginRight: 8,
  },
  sortButton: {
    flex: 1,
  },
  activeFilters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  filterChip: {
    marginRight: 8,
    marginBottom: 4,
  },
  resultsInfo: {
    marginBottom: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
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
