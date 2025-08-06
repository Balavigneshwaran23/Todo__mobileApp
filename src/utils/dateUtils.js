import { format, isToday, isTomorrow, isYesterday, isPast, isFuture, differenceInDays, differenceInYears } from 'date-fns';

export const formatDate = (date, formatStr = 'MMM dd, yyyy') => {
  if (!date) return '';
  return format(new Date(date), formatStr);
};

export const formatDateTime = (date) => {
  if (!date) return '';
  return format(new Date(date), 'MMM dd, yyyy \'at\' hh:mm a');
};

// Calculate age from date of birth
export const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  
  try {
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    
    // Check if the date is valid
    if (isNaN(birthDate.getTime())) return null;
    
    const age = differenceInYears(today, birthDate);
    return age >= 0 ? age : null;
  } catch (error) {
    console.error('Error calculating age:', error);
    return null;
  }
};

// Format age with appropriate suffix
export const formatAge = (dateOfBirth) => {
  const age = calculateAge(dateOfBirth);
  if (age === null) return '';
  
  if (age === 0) return 'Less than 1 year';
  if (age === 1) return '1 year old';
  return `${age} years old`;
};

export const formatRelativeDate = (date) => {
  if (!date) return '';
  
  const dateObj = new Date(date);
  
  if (isToday(dateObj)) {
    return 'Today';
  }
  
  if (isTomorrow(dateObj)) {
    return 'Tomorrow';
  }
  
  if (isYesterday(dateObj)) {
    return 'Yesterday';
  }
  
  const daysDiff = differenceInDays(dateObj, new Date());
  
  if (daysDiff > 0 && daysDiff <= 7) {
    return `In ${daysDiff} day${daysDiff === 1 ? '' : 's'}`;
  }
  
  if (daysDiff < 0 && daysDiff >= -7) {
    return `${Math.abs(daysDiff)} day${Math.abs(daysDiff) === 1 ? '' : 's'} ago`;
  }
  
  return formatDate(date);
};

export const isOverdue = (date) => {
  if (!date) return false;
  return isPast(new Date(date));
};

export const isDueToday = (date) => {
  if (!date) return false;
  return isToday(new Date(date));
};

export const isDueTomorrow = (date) => {
  if (!date) return false;
  return isTomorrow(new Date(date));
};

export const getDaysUntilDue = (date) => {
  if (!date) return null;
  return differenceInDays(new Date(date), new Date());
};

export const formatTimeOnly = (date) => {
  if (!date) return '';
  return format(new Date(date), 'hh:mm a');
};

export const formatDateOnly = (date) => {
  if (!date) return '';
  return format(new Date(date), 'MMM dd, yyyy');
};

export const formatRelativeTime = (date) => {
  if (!date) return '';
  
  const now = new Date();
  const targetDate = new Date(date);
  const diffInMinutes = Math.floor((targetDate - now) / (1000 * 60));
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInMinutes < 0) {
    const absDiffInMinutes = Math.abs(diffInMinutes);
    const absDiffInHours = Math.abs(diffInHours);
    const absDiffInDays = Math.abs(diffInDays);

    if (absDiffInMinutes < 60) {
      return `${absDiffInMinutes} minute${absDiffInMinutes === 1 ? '' : 's'} ago`;
    } else if (absDiffInHours < 24) {
      return `${absDiffInHours} hour${absDiffInHours === 1 ? '' : 's'} ago`;
    } else {
      return `${absDiffInDays} day${absDiffInDays === 1 ? '' : 's'} ago`;
    }
  } else {
    if (diffInMinutes < 60) {
      return `in ${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'}`;
    } else if (diffInHours < 24) {
      return `in ${diffInHours} hour${diffInHours === 1 ? '' : 's'}`;
    } else {
      return `in ${diffInDays} day${diffInDays === 1 ? '' : 's'}`;
    }
  }
};
