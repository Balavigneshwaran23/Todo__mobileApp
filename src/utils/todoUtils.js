// Import date functions at the top
import { isToday, isTomorrow, isPast, differenceInDays } from 'date-fns';

export const sortTodos = (todos, sortBy) => {
  const sorted = [...todos];

  switch (sortBy) {
    case 'title':
      return sorted.sort((a, b) => a.title.localeCompare(b.title));
    case '-title':
      return sorted.sort((a, b) => b.title.localeCompare(a.title));
    case 'createdAt':
      return sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    case '-createdAt':
      return sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    case 'dueDate':
      return sorted.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
    case '-dueDate':
      return sorted.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(b.dueDate) - new Date(a.dueDate);
      });
    case 'priority':
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return sorted.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    case '-priority':
      const priorityOrderDesc = { high: 3, medium: 2, low: 1 };
      return sorted.sort((a, b) => priorityOrderDesc[b.priority] - priorityOrderDesc[a.priority]);
    default:
      return sorted;
  }
};

export const filterTodos = (todos, filters) => {
  return todos.filter(todo => {
    // Filter by completion status
    if (filters.completed !== null && todo.completed !== filters.completed) {
      return false;
    }

    // Filter by priority
    if (filters.priority && todo.priority !== filters.priority) {
      return false;
    }

    // Filter by category
    if (filters.category && todo.category !== filters.category) {
      return false;
    }

    // Filter by due date
    if (filters.dueDate) {
      const today = new Date();
      const todoDate = todo.dueDate ? new Date(todo.dueDate) : null;

      switch (filters.dueDate) {
        case 'today':
          if (!todoDate || !isToday(todoDate)) return false;
          break;
        case 'tomorrow':
          if (!todoDate || !isTomorrow(todoDate)) return false;
          break;
        case 'week':
          if (!todoDate || differenceInDays(todoDate, today) > 7) return false;
          break;
        case 'overdue':
          if (!todoDate || !isPast(todoDate) || todo.completed) return false;
          break;
      }
    }

    return true;
  });
};

export const searchTodos = (todos, searchTerm) => {
  if (!searchTerm.trim()) return todos;

  const term = searchTerm.toLowerCase();
  return todos.filter(todo => 
    todo.title.toLowerCase().includes(term) ||
    (todo.description && todo.description.toLowerCase().includes(term)) ||
    (todo.tags && todo.tags.some(tag => tag.toLowerCase().includes(term)))
  );
};

export const groupTodosByDate = (todos) => {
  const groups = {
    overdue: [],
    today: [],
    tomorrow: [],
    thisWeek: [],
    later: [],
    noDueDate: []
  };

  todos.forEach(todo => {
    if (!todo.dueDate) {
      groups.noDueDate.push(todo);
      return;
    }

    const dueDate = new Date(todo.dueDate);
    const today = new Date();

    if (isPast(dueDate) && !todo.completed) {
      groups.overdue.push(todo);
    } else if (isToday(dueDate)) {
      groups.today.push(todo);
    } else if (isTomorrow(dueDate)) {
      groups.tomorrow.push(todo);
    } else if (differenceInDays(dueDate, today) <= 7) {
      groups.thisWeek.push(todo);
    } else {
      groups.later.push(todo);
    }
  });

  return groups;
};

export const groupTodosByCategory = (todos) => {
  const groups = {};
  
  todos.forEach(todo => {
    const category = todo.category || 'other';
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category].push(todo);
  });

  return groups;
};

export const groupTodosByPriority = (todos) => {
  return {
    high: todos.filter(todo => todo.priority === 'high'),
    medium: todos.filter(todo => todo.priority === 'medium'),
    low: todos.filter(todo => todo.priority === 'low'),
  };
};
