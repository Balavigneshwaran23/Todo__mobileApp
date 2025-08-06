import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationContext';

const TodoContext = createContext();

const todoReducer = (state, action) => {
  switch (action.type) {
    case 'SET_LOADING':
      return {
        ...state,
        loading: action.payload,
      };
    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
        loading: false,
      };
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null,
      };
    case 'SET_TODOS':
      return {
        ...state,
        todos: action.payload,
        loading: false,
        error: null,
      };
    case 'ADD_TODO':
      return {
        ...state,
        todos: [action.payload, ...state.todos],
      };
    case 'UPDATE_TODO':
      return {
        ...state,
        todos: state.todos.map(todo =>
          todo._id === action.payload._id ? action.payload : todo
        ),
      };
    case 'DELETE_TODO':
      return {
        ...state,
        todos: state.todos.filter(todo => todo._id !== action.payload),
      };
    case 'CLEAR_ALL_TODOS':
      return {
        ...state,
        todos: [],
      };
    case 'SET_FILTER':
      return {
        ...state,
        filter: action.payload,
      };
    case 'SET_SORT':
      return {
        ...state,
        sort: action.payload,
      };
    case 'SET_SEARCH':
      return {
        ...state,
        search: action.payload,
      };
    case 'SET_STATS':
      return {
        ...state,
        stats: action.payload,
      };
    case 'BULK_UPDATE':
      return {
        ...state,
        todos: state.todos.map(todo =>
          action.payload.todoIds.includes(todo._id)
            ? { ...todo, ...action.payload.updates }
            : todo
        ),
      };
    default:
      return state;
  }
};

export const TodoProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const { scheduleReminderNotification, cancelReminder } = useNotifications();
  const [state, dispatch] = useReducer(todoReducer, {
    todos: [],
    loading: false,
    error: null,
    filter: {
      completed: null,
      priority: null,
      category: null,
      dueDate: null,
    },
    sort: '-createdAt',
    search: '',
    stats: null,
  });

  // Load todos when authenticated
  useEffect(() => {
    if (isAuthenticated && token) {
      fetchTodos();
      fetchStats();
    } else {
      dispatch({ type: 'SET_TODOS', payload: [] });
    }
  }, [isAuthenticated, token]);

  const makeAuthenticatedRequest = async (endpoint, options = {}) => {
    if (!token) {
      throw new Error('No authentication token');
    }

    return await apiRequest(endpoint, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
  };

  const fetchTodos = async (params = {}) => {
    dispatch({ type: 'SET_LOADING', payload: true });

    try {
      const filterParams = {
        ...state.filter,
        sort: state.sort,
        search: state.search,
        ...params,
      };

      // Remove null/undefined/empty values before creating URLSearchParams
      const cleanParams = {};
      for (const [key, value] of Object.entries(filterParams)) {
        if (value !== null && value !== undefined && value !== '' && value !== 'null') {
          cleanParams[key] = value;
        }
      }

      const queryString = new URLSearchParams(cleanParams).toString();
      const endpoint = `/todos${queryString ? `?${queryString}` : ''}`;

      const response = await makeAuthenticatedRequest(endpoint);

      if (response.success) {
        dispatch({ type: 'SET_TODOS', payload: response.todos });
      } else {
        dispatch({ type: 'SET_ERROR', payload: response.message });
      }
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    }
  };

  const fetchStats = async () => {
    try {
      const response = await makeAuthenticatedRequest('/todos/stats/overview');
      if (response.success) {
        dispatch({ type: 'SET_STATS', payload: response.stats });
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  // Helper function to calculate notification time
  const calculateNotificationTime = (todo) => {
    // If reminder time is set, use it (check both field names for compatibility)
    const reminderTime = todo.reminderTime || todo.reminder;
    if (reminderTime) {
      return new Date(reminderTime);
    }
    
    // If due date is set but no reminder time, default to 5 minutes before due time
    if (todo.dueDate) {
      const dueDate = new Date(todo.dueDate);
      const notificationTime = new Date(dueDate.getTime() - (5 * 60 * 1000)); // 5 minutes before
      return notificationTime;
    }
    
    return null;
  };

  // Helper function to schedule notification for a todo
  const scheduleNotificationForTodo = async (todo) => {
    if (!todo || !todo._id) {
      console.error('Invalid todo object for scheduling notification:', todo);
      return;
    }

    const notificationTime = calculateNotificationTime(todo);
    
    if (notificationTime && notificationTime > new Date()) {
      const title = `Reminder: ${todo.title}`;
      const body = todo.description || 'You have a task due soon!';
      
      try {
        await scheduleReminderNotification(
          todo._id,
          title,
          body,
          notificationTime
        );
        console.log(`Notification scheduled for todo: ${todo.title} at ${notificationTime}`);
      } catch (error) {
        console.error('Error scheduling notification:', error);
      }
    }
  };

  const addTodo = async (todoData) => {
    try {
      // Clean up the data before sending
      const cleanedData = {
        ...todoData,
        // Convert null values to actual null instead of string 'null'
        dueDate: todoData.dueDate === null || todoData.dueDate === 'null' || todoData.dueDate === '' ? null : todoData.dueDate,
        reminder: todoData.reminder === null || todoData.reminder === 'null' || todoData.reminder === '' ? null : todoData.reminder,
        // Ensure tags is always an array
        tags: Array.isArray(todoData.tags) ? todoData.tags : [],
      };

      console.log('Sending todo data:', JSON.stringify(cleanedData, null, 2));

      const response = await makeAuthenticatedRequest('/todos', {
        method: 'POST',
        body: JSON.stringify(cleanedData),
      });

      if (response.success) {
        dispatch({ type: 'ADD_TODO', payload: response.todo });
        
        // Schedule notification for the new todo
        await scheduleNotificationForTodo(response.todo);
        
        // Update stats immediately after adding
        await fetchStats();
        
        // Also refresh todos to ensure consistency
        await fetchTodos();
        
        return { success: true, todo: response.todo };
      } else {
        console.error('Add todo failed:', response);
        return { success: false, message: response.message || response.details || 'Failed to create task' };
      }
    } catch (error) {
      console.error('Add todo error:', error);
      return { success: false, message: error.message || 'Failed to create task' };
    }
  };

  const updateTodo = async (todoId, updates) => {
    try {
      const response = await makeAuthenticatedRequest(`/todos/${todoId}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });

      if (response.success) {
        dispatch({ type: 'UPDATE_TODO', payload: response.todo });
        
        // Cancel existing notification
        await cancelReminder(todoId);
        
        // Schedule new notification if needed
        await scheduleNotificationForTodo(response.todo);
        
        // Update stats immediately after updating
        await fetchStats();
        
        return { success: true, todo: response.todo };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const deleteTodo = async (todoId) => {
    try {
      const response = await makeAuthenticatedRequest(`/todos/${todoId}`, {
        method: 'DELETE',
      });

      if (response.success) {
        dispatch({ type: 'DELETE_TODO', payload: todoId });
        
        // Cancel notification for deleted todo
        await cancelReminder(todoId);
        
        // Update stats immediately after deleting
        await fetchStats();
        
        return { success: true };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const toggleComplete = async (todoId) => {
    const todo = state.todos.find(t => t._id === todoId);
    if (!todo) return { success: false, message: 'Todo not found' };

    return await updateTodo(todoId, { completed: !todo.completed });
  };

  const clearAllTodos = async () => {
    try {
      const response = await makeAuthenticatedRequest('/todos/clear-all', {
        method: 'DELETE',
      });

      if (response.success) {
        dispatch({ type: 'CLEAR_ALL_TODOS' });
        
        // Cancel all notifications
        for (const todo of state.todos) {
          await cancelReminder(todo._id);
        }
        
        fetchStats(); // Update stats
        return { success: true };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const importTodos = async (todosToImport) => {
    try {
      // First, clear all existing todos
      const clearResult = await clearAllTodos();
      if (!clearResult.success) {
        return { success: false, message: 'Failed to clear existing todos' };
      }

      // Import each todo
      let successCount = 0;
      let failCount = 0;
      
      for (const todoData of todosToImport) {
        try {
          // Remove _id and other MongoDB specific fields
          const { _id, __v, createdAt, updatedAt, user, ...cleanTodoData } = todoData;
          
          // Ensure required fields have proper default values
          const todoToAdd = {
            title: cleanTodoData.title || 'Imported Todo',
            description: cleanTodoData.description || '',
            completed: cleanTodoData.completed || false,
            priority: cleanTodoData.priority || 'medium',
            category: cleanTodoData.category || '',
            dueDate: cleanTodoData.dueDate || null,
            reminder: cleanTodoData.reminder || cleanTodoData.reminderTime || null,
            tags: Array.isArray(cleanTodoData.tags) ? cleanTodoData.tags : [],
          };

          const result = await addTodo(todoToAdd);
          if (result.success) {
            successCount++;
          } else {
            failCount++;
            console.error('Failed to import todo:', todoData.title, result.message);
          }
        } catch (error) {
          failCount++;
          console.error('Error importing individual todo:', error);
        }
      }

      // Refresh todos and stats
      await fetchTodos();
      await fetchStats();

      if (successCount > 0) {
        return { 
          success: true, 
          message: `Successfully imported ${successCount} todos${failCount > 0 ? ` (${failCount} failed)` : ''}` 
        };
      } else {
        return { success: false, message: 'Failed to import any todos' };
      }
    } catch (error) {
      console.error('Import todos error:', error);
      return { success: false, message: error.message || 'Failed to import todos' };
    }
  };

  const bulkUpdate = async (todoIds, updates) => {
    try {
      const response = await makeAuthenticatedRequest('/todos/bulk', {
        method: 'PATCH',
        body: JSON.stringify({ todoIds, updates }),
      });

      if (response.success) {
        dispatch({ type: 'BULK_UPDATE', payload: { todoIds, updates } });
        
        // Update notifications for affected todos
        for (const todoId of todoIds) {
          const updatedTodo = state.todos.find(t => t._id === todoId);
          if (updatedTodo) {
            await cancelReminder(todoId);
            await scheduleNotificationForTodo({ ...updatedTodo, ...updates });
          }
        }
        
        fetchStats(); // Update stats
        return { success: true };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const bulkDelete = async (todoIds) => {
    try {
      const response = await makeAuthenticatedRequest('/todos/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ todoIds }),
      });

      if (response.success) {
        // Remove todos from state
        const updatedTodos = state.todos.filter(todo => !todoIds.includes(todo._id));
        dispatch({ type: 'SET_TODOS', payload: updatedTodos });
        
        // Cancel notifications for deleted todos
        for (const todoId of todoIds) {
          await cancelReminder(todoId);
        }
        
        fetchStats(); // Update stats
        return { success: true };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const setFilter = (filter) => {
    dispatch({ type: 'SET_FILTER', payload: filter });
  };

  const clearFilter = () => {
    dispatch({ type: 'SET_FILTER', payload: {
      completed: null,
      priority: null,
      category: null,
      dueDate: null,
    }});
  };

  const setSort = (sort) => {
    dispatch({ type: 'SET_SORT', payload: sort });
  };

  const setSearch = (search) => {
    dispatch({ type: 'SET_SEARCH', payload: search });
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const getFilteredTodos = () => {
    let filtered = [...state.todos];

    // Apply search filter
    if (state.search) {
      const searchLower = state.search.toLowerCase();
      filtered = filtered.filter(todo =>
        todo.title.toLowerCase().includes(searchLower) ||
        (todo.description && todo.description.toLowerCase().includes(searchLower)) ||
        (todo.category && todo.category.toLowerCase().includes(searchLower))
      );
    }

    // Apply completion filter
    if (state.filter.completed !== null) {
      filtered = filtered.filter(todo => todo.completed === state.filter.completed);
    }

    // Apply priority filter
    if (state.filter.priority) {
      filtered = filtered.filter(todo => todo.priority === state.filter.priority);
    }

    // Apply category filter
    if (state.filter.category) {
      filtered = filtered.filter(todo => todo.category === state.filter.category);
    }

    // Apply due date filter
    if (state.filter.dueDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const nextWeek = new Date(today);
      nextWeek.setDate(nextWeek.getDate() + 7);

      filtered = filtered.filter(todo => {
        if (!todo.dueDate) return false;
        const dueDate = new Date(todo.dueDate);
        dueDate.setHours(0, 0, 0, 0);

        switch (state.filter.dueDate) {
          case 'today':
            return dueDate.getTime() === today.getTime();
          case 'tomorrow':
            return dueDate.getTime() === tomorrow.getTime();
          case 'week':
            return dueDate >= today && dueDate <= nextWeek;
          case 'overdue':
            return dueDate < today && !todo.completed;
          default:
            return true;
        }
      });
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (state.sort) {
        case 'title':
          return a.title.localeCompare(b.title);
        case '-title':
          return b.title.localeCompare(a.title);
        case 'dueDate':
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate) - new Date(b.dueDate);
        case '-dueDate':
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return -1;
          if (!b.dueDate) return 1;
          return new Date(b.dueDate) - new Date(a.dueDate);
        case 'priority':
          const priorityOrder = { high: 3, medium: 2, low: 1 };
          return (priorityOrder[a.priority] || 0) - (priorityOrder[b.priority] || 0);
        case '-priority':
          const priorityOrderDesc = { high: 3, medium: 2, low: 1 };
          return (priorityOrderDesc[b.priority] || 0) - (priorityOrderDesc[a.priority] || 0);
        case 'createdAt':
          return new Date(a.createdAt) - new Date(b.createdAt);
        case '-createdAt':
        default:
          return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });

    return filtered;
  };

  const value = {
    ...state,
    filteredTodos: getFilteredTodos(),
    addTodo,
    updateTodo,
    deleteTodo,
    toggleComplete,
    clearAllTodos,
    importTodos,
    bulkUpdate,
    bulkDelete,
    fetchTodos,
    refreshTodos: fetchTodos, // Alias for backward compatibility
    fetchStats,
    setFilter,
    clearFilter,
    setSort,
    setSearch,
    clearError,
  };

  return (
    <TodoContext.Provider value={value}>
      {children}
    </TodoContext.Provider>
  );
};

export const useTodos = () => {
  const context = useContext(TodoContext);
  if (!context) {
    throw new Error('useTodos must be used within a TodoProvider');
  }
  return context;
};

export default TodoContext;
